import type { z } from 'zod'
import { turnEvents, type AgentName, type ChatMessage, type Step } from '../../../api/contracts/chat'
import { agentInfo } from '../../../lib/agents'

export interface Stage { agent: AgentName; state: 'active' | 'done' | 'failed'; seconds?: number }

/** A question sent from this tab, and its answer as far as it has arrived. */
export interface Turn {
  key: number
  /** null until the server has created the conversation. */
  conversationId: number | null
  questionId: number | null
  answerId: number | null
  question: string
  text: string
  agent: AgentName | null
  routeReason: string | null
  /** Everyone who works on it, in order. Empty if one agent answers alone. */
  team: AgentName[]
  stages: Stage[]
  /** The tool the agent is using right now. */
  tool: string | null
  /** The saved answer, once the turn is over. */
  result: ChatMessage | null
  /** The stopped answer that this turn goes on with. */
  before: ChatMessage | null
}

export const newTurn = (key: number, conversationId: number | null, question: string): Turn => ({
  key, conversationId, question, questionId: null, answerId: null, text: '', agent: null, routeReason: null, team: [], stages: [], tool: null, result: null, before: null,
})

/** Goes on with a stopped answer. The question and the answer stay the same messages. */
export const continuedTurn = (key: number, conversationId: number, question: ChatMessage, answer: ChatMessage): Turn => ({
  ...newTurn(key, conversationId, question.content),
  questionId: question.id, answerId: answer.id, text: answer.content, agent: answer.agent ?? null, routeReason: answer.routeReason ?? null,
  team: answer.team, stages: savedStages(answer).filter((s) => s.state === 'done'), before: answer,
})

const toStage = (step: Step): Stage => {
  const seconds = Math.round((Date.parse(step.finishedAt) - Date.parse(step.startedAt)) / 1000)
  return { agent: step.agent, state: step.status === 'completed' ? 'done' : 'failed', seconds: seconds >= 0 ? seconds : undefined }
}
const put = (stages: Stage[], stage: Stage) => [...stages.filter((s) => s.agent !== stage.agent), stage]

/** An agent that failed and then finished counts as finished. */
export function savedStages({ stages, steps }: Pick<ChatMessage, 'stages' | 'steps'>): Stage[] {
  const all = steps.map(toStage).reduce(put, [])
  return stages.reduce((list, agent) => (list.some((s) => s.agent === agent && s.state === 'done') ? list : put(list, { agent, state: 'done' })), all)
}

export type TurnEvent = { [K in keyof typeof turnEvents]: { type: K; data: z.infer<(typeof turnEvents)[K]> } }[keyof typeof turnEvents]

/** null for events this version doesn't know, and for damaged ones. */
export function parseTurnEvent(event: string, data: string): TurnEvent | null {
  if (!Object.hasOwn(turnEvents, event)) return null
  try {
    const type = event as TurnEvent['type']
    const parsed = turnEvents[type].safeParse(JSON.parse(data))
    return parsed.success ? ({ type, data: parsed.data } as TurnEvent) : null
  } catch {
    return null
  }
}

export function applyEvent(turn: Turn, e: TurnEvent): Turn {
  switch (e.type) {
    case 'start': return { ...turn, ...e.data }
    case 'route': return { ...turn, agent: e.data.agent, routeReason: e.data.routeReason ?? null, team: e.data.team }
    case 'resume': return { ...turn, text: turn.text.slice(0, e.data.keep), ...(e.data.restarted && { stages: [], before: null }) }
    case 'stage': {
      const { agent, status, result } = e.data
      const stage: Stage = status === 'started' ? { agent, state: 'active' } : result ? toStage(result) : { agent, state: status === 'completed' ? 'done' : 'failed' }
      return { ...turn, tool: null, stages: put(turn.stages, stage) }
    }
    case 'tool': return { ...turn, tool: e.data.status === 'started' ? e.data.name : null }
    case 'token': return { ...turn, text: turn.text + e.data.text }
    case 'done': return { ...turn, conversationId: e.data.conversationId, tool: null, result: e.data.message }
    case 'error': return turn
  }
}

/** Says who is working right now. */
export function activity(turn: Turn): string {
  if (turn.tool) return `Using ${turn.tool}…`
  const agent = turn.stages.find((s) => s.state === 'active')?.agent ?? (turn.team.length > 0 ? null : turn.agent)
  if (agent) return `The ${agentInfo(agent).name} agent is working…`
  return turn.team.length > 0 ? 'The agents are working…' : 'Finding the right agent…'
}

export interface ThreadItem { message: ChatMessage; live: Turn | null }

/**
 * Saved messages plus the turns of this tab. Messages of a turn replace the saved ones, which may still be empty
 * because the answer was being written when they were loaded.
 */
export function buildThread(saved: ChatMessage[], turns: Turn[]): ThreadItem[] {
  const items = new Map<number, ThreadItem>(saved.map((message) => [message.id, { message, live: null }]))
  for (const turn of turns) {
    const live = turn.result ? null : turn
    const base = { createdAt: '', citations: [], sources: [], stages: [], team: [], steps: [], agent: null, routeReason: null }
    const questionId = turn.questionId ?? Number.MAX_SAFE_INTEGER - 1 // not saved yet, so it is the newest
    items.set(questionId, { live: null, message: { ...base, id: questionId, role: 'USER', content: turn.question, status: 'COMPLETED' } })
    const answerId = turn.answerId ?? Number.MAX_SAFE_INTEGER
    items.set(answerId, { live, message: turn.result ?? { ...base, id: answerId, role: 'ASSISTANT', content: turn.text, status: 'RUNNING', agent: turn.agent, routeReason: turn.routeReason, team: turn.team, citations: turn.before?.citations ?? [], sources: turn.before?.sources ?? [] } })
  }
  return [...items.values()].sort((a, b) => a.message.id - b.message.id)
}

const FLOW: AgentName[] = ['knowledge', 'planning', 'coding']
export type StageState = Stage['state'] | 'waiting'

/** Every step of a team task, also those that have not begun. Answers from before teams existed went from documents to code. */
export function flowStages(stages: Stage[], team: AgentName[]): Array<{ agent: AgentName; state: StageState; seconds?: number }> {
  const flow = team.length > 0 ? team : FLOW
  const last = Math.max(-1, ...stages.map((s) => flow.indexOf(s.agent)))
  return flow.map((agent, i) => {
    const seen = stages.find((s) => s.agent === agent)
    if (seen) return { agent, state: seen.state, seconds: seen.seconds }
    return { agent, state: i < last ? 'done' : 'waiting' }
  })
}
