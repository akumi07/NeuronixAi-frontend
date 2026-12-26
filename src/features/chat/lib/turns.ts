import type { z } from 'zod'
import { turnEvents, type AgentName, type ChatMessage } from '../../../api/contracts/chat'

export interface Stage { agent: AgentName; done: boolean }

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
  stages: Stage[]
  /** The tool the agent is using right now. */
  tool: string | null
  /** The saved answer, once the turn is over. */
  result: ChatMessage | null
}

export const newTurn = (key: number, conversationId: number | null, question: string): Turn => ({
  key, conversationId, question, questionId: null, answerId: null, text: '', agent: null, routeReason: null, stages: [], tool: null, result: null,
})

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
    case 'route': return { ...turn, agent: e.data.agent, routeReason: e.data.routeReason ?? null }
    case 'stage': return { ...turn, stages: [...turn.stages.filter((s) => s.agent !== e.data.agent), { agent: e.data.agent, done: e.data.status === 'completed' }] }
    case 'tool': return { ...turn, tool: e.data.status === 'started' ? e.data.name : null }
    case 'token': return { ...turn, text: turn.text + e.data.text }
    case 'done': return { ...turn, conversationId: e.data.conversationId, tool: null, result: e.data.message }
    case 'error': return turn
  }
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
    const base = { createdAt: '', citations: [], sources: [], stages: [], agent: null, routeReason: null }
    const questionId = turn.questionId ?? Number.MAX_SAFE_INTEGER - 1 // not saved yet, so it is the newest
    items.set(questionId, { live: null, message: { ...base, id: questionId, role: 'USER', content: turn.question, status: 'COMPLETED' } })
    const answerId = turn.answerId ?? Number.MAX_SAFE_INTEGER
    items.set(answerId, { live, message: turn.result ?? { ...base, id: answerId, role: 'ASSISTANT', content: turn.text, status: 'RUNNING', agent: turn.agent, routeReason: turn.routeReason } })
  }
  return [...items.values()].sort((a, b) => a.message.id - b.message.id)
}

const FLOW: AgentName[] = ['knowledge', 'planning', 'coding']
export type StageState = 'done' | 'active' | 'waiting'

/** The three steps from documents to code. When a task is continued, only the missing steps are reported. */
export function flowStages(stages: Stage[]): Array<{ agent: AgentName; state: StageState }> {
  const last = Math.max(-1, ...stages.map((s) => FLOW.indexOf(s.agent)))
  return FLOW.map((agent, i) => {
    const seen = stages.find((s) => s.agent === agent)
    return { agent, state: seen?.done || i < last ? 'done' : seen ? 'active' : 'waiting' }
  })
}
