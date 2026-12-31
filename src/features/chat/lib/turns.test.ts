import { describe, expect, it } from 'vitest'
import { chatMessage } from '../../../api/contracts/chat'
import { activity, applyEvent, buildThread, continuedTurn, flowStages, newTurn, parseTurnEvent, savedStages, type Turn, type TurnEvent } from './turns'

const play = (turn: Turn, ...events: Array<[string, unknown]>) =>
  events.reduce((t, [name, data]) => applyEvent(t, parseTurnEvent(name, JSON.stringify(data)) as TurnEvent), turn)
const saved = (id: number, extra = {}) => chatMessage.parse({ id, role: id % 2 ? 'USER' : 'ASSISTANT', content: `m${id}`, createdAt: '', ...extra })
const START: [string, unknown] = ['start', { conversationId: 9, questionId: 3, answerId: 4 }]

describe('events of an answer', () => {
  it('collects agent, tool and text', () => {
    const turn = play(newTurn(1, null, 'Hi'), START, ['route', { agent: 'planning', routeReason: 'A plan' }], ['tool', { name: 'calendar', status: 'started' }], ['token', { text: 'He' }], ['token', { text: 'llo' }])
    expect(turn).toMatchObject({ conversationId: 9, agent: 'planning', routeReason: 'A plan', tool: 'calendar', text: 'Hello', result: null })
    expect(play(turn, ['tool', { name: 'calendar', status: 'completed' }]).tool).toBeNull()
  })
  it('ignores unknown and damaged events', () => {
    expect(parseTurnEvent('later-version', '{}')).toBeNull()
    expect(parseTurnEvent('toString', '{}')).toBeNull()
    expect(parseTurnEvent('token', '{"text"')).toBeNull()
    expect(parseTurnEvent('token', '{"text":5}')).toBeNull()
  })
})

describe('buildThread', () => {
  it('shows the question at once, before the server has saved it', () => {
    const items = buildThread([saved(1), saved(2)], [newTurn(1, 9, 'New')])
    expect(items.map((i) => i.message.content)).toEqual(['m1', 'm2', 'New', ''])
    expect(items[3].live).not.toBeNull()
  })
  it('does not show a message twice when it was loaded while the answer was written', () => {
    const turn = play(newTurn(1, 9, 'New'), START, ['token', { text: 'Half' }])
    const items = buildThread([saved(3, { content: 'New' }), saved(4, { content: '', status: 'RUNNING' })], [turn])
    expect(items.map((i) => i.message.content)).toEqual(['New', 'Half'])
  })
  it('uses the saved answer at the end', () => {
    const turn = play(newTurn(1, 9, 'New'), START, ['token', { text: 'Half' }], ['done', { conversationId: 9, message: saved(4, { content: 'Whole', status: 'INTERRUPTED' }) }])
    expect(buildThread([], [turn])[1]).toMatchObject({ live: null, message: { id: 4, content: 'Whole', status: 'INTERRUPTED' } })
  })
})

describe('a team of agents', () => {
  const STEP = { agent: 'planning', status: 'completed', startedAt: '2026-12-31T10:00:00Z', finishedAt: '2026-12-31T10:00:04.2Z' }
  const team = ['planning', 'coding']
  const states = (turn: Turn) => flowStages(turn.stages, turn.team).map((s) => `${s.agent} ${s.state}`)

  it('shows every step from the beginning, and who is working', () => {
    let turn = newTurn(1, 9, 'Plan and code')
    expect(activity(turn)).toBe('Finding the right agent…')
    turn = play(turn, START, ['route', { agent: 'coding', team }], ['stage', { agent: 'planning', status: 'started' }])
    expect(states(turn)).toEqual(['planning active', 'coding waiting'])
    expect(activity(turn)).toBe('The Planning agent is working…')
    turn = play(turn, ['stage', { agent: 'planning', status: 'completed', result: STEP }], ['stage', { agent: 'coding', status: 'started' }])
    expect(states(turn)).toEqual(['planning done', 'coding active'])
    expect(flowStages(turn.stages, turn.team)[0].seconds).toBe(4)
    expect(states(play(turn, ['stage', { agent: 'coding', status: 'failed' }]))).toEqual(['planning done', 'coding failed'])
  })
  it('shows answers from before teams existed', () => {
    expect(flowStages(savedStages(saved(2, { stages: ['knowledge', 'planning'] })), []).map((s) => s.state)).toEqual(['done', 'done', 'waiting'])
  })
  it('counts a step that failed first and then finished', () => {
    expect(savedStages(saved(2, { stages: ['planning'], steps: [{ ...STEP, status: 'failed' }, STEP] }))).toEqual([{ agent: 'planning', state: 'done', seconds: 4 }])
  })
})

describe('a continued answer', () => {
  const stopped = saved(4, { content: 'Plan. Code: ab', status: 'INTERRUPTED', team: ['planning', 'coding'], stages: ['planning'], citations: [{ number: 1, documentId: 5, documentName: 'a.pdf', page: 1, snippet: 's' }] })
  const turn = continuedTurn(2, 9, saved(3), stopped)

  it('goes on in the same message', () => {
    const items = buildThread([saved(3), stopped], [play(turn, START, ['resume', { keep: 12, restarted: false }], ['token', { text: 'xyz' }])])
    expect(items.map((i) => i.message.content)).toEqual(['m3', 'Plan. Code: xyz'])
    expect(items[1].message.citations).toHaveLength(1)
    expect(flowStages(turn.stages, turn.team).map((s) => s.state)).toEqual(['done', 'waiting'])
  })
  it('drops everything old when the task starts again', () => {
    const again = play(turn, START, ['resume', { keep: 0, restarted: true }], ['token', { text: 'New' }])
    expect(again).toMatchObject({ text: 'New', stages: [], before: null })
  })
})
