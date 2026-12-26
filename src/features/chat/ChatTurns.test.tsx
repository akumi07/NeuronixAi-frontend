// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/errors'
import type { AuthedStream } from '../auth/context/AuthContext'
import { ChatTurnsProvider, useChatTurns, type Question } from './ChatTurns'

const auth = vi.hoisted(() => ({ authedStream: vi.fn() }))
vi.mock('../auth/context/AuthContext', () => ({ useAuth: () => auth }))

type Send = (event: string, data: unknown) => void
const QUESTION: Question = { conversationId: null, message: 'Hi', agent: null }
const MESSAGE = { id: 4, role: 'ASSISTANT', content: 'Hello', createdAt: '', status: 'COMPLETED' }

/** Makes the server answer with the events of `script`, and asks a question. */
async function ask(script: (send: Send) => void, question = QUESTION) {
  auth.authedStream.mockImplementationOnce(async (_path, onEvent) => {
    script((event, data) => onEvent({ event, data: JSON.stringify(data) }))
  }).mockName('stream')
  const { result, unmount } = renderHook(useChatTurns, { wrapper: ChatTurnsProvider })
  const calls = { onStart: vi.fn(), onRejected: vi.fn(), onEnd: vi.fn() }
  await act(async () => result.current.ask(question, calls))
  return { state: result.current, ...calls, unmount }
}
const start: Parameters<typeof ask>[0] = (send) => send('start', { conversationId: 9, questionId: 3, answerId: 4 })

describe('ChatTurnsProvider', () => {
  beforeEach(() => { auth.authedStream.mockReset() })
  afterEach(cleanup)

  it('keeps the finished answer', async () => {
    const { state, onStart, onEnd } = await ask((send) => { start(send); send('token', { text: 'Hel' }); send('done', { conversationId: 9, message: MESSAGE }) })
    expect(state.turns).toHaveLength(1)
    expect(state.turns[0]).toMatchObject({ conversationId: 9, result: { content: 'Hello' } })
    expect(onStart).toHaveBeenCalledWith(9)
    expect(onEnd).toHaveBeenCalledOnce()
    const body = (auth.authedStream.mock.calls[0] as Parameters<AuthedStream>)[3]
    expect(JSON.parse(JSON.stringify(body))).toEqual({ message: 'Hi' }) // nothing the user did not choose
  })

  it('gives a refused question back', async () => {
    const { state, onRejected } = await ask(() => { throw new ApiError('http', 429, { code: 'DAILY_LIMIT_REACHED', retryAfterSeconds: 7200 }) })
    expect(state.turns).toEqual([])
    expect(state.rejected.get(null)).toMatchObject({ question: QUESTION, failure: { title: 'Daily limit reached' } })
    expect(onRejected).toHaveBeenCalledWith(null)
  })

  it('tells which new chat is gone when the agents fail', async () => {
    const { state, onRejected } = await ask((send) => { start(send); send('error', { status: 503, error: 'AI_UNAVAILABLE' }) })
    expect(state.rejected.get(null)?.failure.title).toBe('The AI service isn’t available')
    expect(onRejected).toHaveBeenCalledWith(9)
  })

  it('looks for the answer on the server when the connection breaks', async () => {
    const { state } = await ask((send) => { start(send); throw new ApiError('network') })
    expect(state.turns).toEqual([])
    expect(state.rejected.size).toBe(0)
    expect(state.lostConnections).toBe(1)
  })
})
