import { describe, expect, it } from 'vitest'
import { chatMessage } from '../../../api/contracts/chat'
import { applyEvent, buildThread, flowStages, newTurn, parseTurnEvent, type Turn, type TurnEvent } from './turns'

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

describe('flowStages', () => {
  const states = (...stages: Array<['knowledge' | 'planning' | 'coding', boolean]>) => flowStages(stages.map(([agent, done]) => ({ agent, done }))).map((s) => s.state)
  it('follows the task', () => {
    expect(states(['knowledge', false])).toEqual(['active', 'waiting', 'waiting'])
    expect(states(['knowledge', true], ['planning', false])).toEqual(['done', 'active', 'waiting'])
  })
  it('shows earlier steps as finished when a task is continued', () => expect(states(['coding', false])).toEqual(['done', 'done', 'active']))
})
