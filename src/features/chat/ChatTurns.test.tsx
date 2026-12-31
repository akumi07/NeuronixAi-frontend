// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chatMessage } from '../../api/contracts/chat'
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

  describe('Continue', () => {
    const question = chatMessage.parse({ ...MESSAGE, id: 3, role: 'USER', content: 'Hi' })
    const answer = chatMessage.parse({ ...MESSAGE, content: 'Hal', status: 'INTERRUPTED' })
    async function goOn(script: (send: Send) => void) {
      const { result } = renderHook(useChatTurns, { wrapper: ChatTurnsProvider })
      auth.authedStream.mockImplementationOnce(async (_path, onEvent) => { script((event, data) => onEvent({ event, data: JSON.stringify(data) })) })
      await act(async () => result.current.continueAnswer({ conversationId: 9, question, answer }))
      return result.current
    }

    it('uses the same question and answer, and sends no message', async () => {
      const state = await goOn((send) => { start(send); send('resume', { keep: 2, restarted: false }); send('token', { text: 'llo' }); send('done', { conversationId: 9, message: { ...MESSAGE, content: 'Hallo' } }) })
      const [path, , , body] = auth.authedStream.mock.calls[0] as Parameters<AuthedStream>
      expect(path).toBe('/api/v1/chat/9/continue')
      expect(body).toEqual({}) // without a body it would be a GET
      expect(state.turns).toHaveLength(1)
      expect(state.turns[0]).toMatchObject({ questionId: 3, answerId: 4, text: 'Hallo', result: { content: 'Hallo' } })
    })
    it('says that it failed, also after the start, and can be tried again', async () => {
      for (const script of [
        () => { throw new ApiError('http', 503, { code: 'AI_UNAVAILABLE' }) },
        (send: Send) => { start(send); send('error', { status: 503, error: 'AI_UNAVAILABLE' }) },
      ]) {
        const state = await goOn(script)
        expect(state.turns).toEqual([])
        expect(state.rejected.get(9)).toMatchObject({ question: null, failure: { title: 'The AI service isn’t available' } })
        cleanup()
      }
    })
    it('only loads the answer when another tab was faster, or the connection breaks', async () => {
      for (const script of [
        () => { throw new ApiError('http', 409, { code: 'NOTHING_TO_CONTINUE' }) },
        () => { throw new ApiError('http', 409, { code: 'CONVERSATION_BUSY' }) },
        (send: Send) => { start(send); throw new ApiError('network') },
      ]) {
        const state = await goOn(script)
        expect(state).toMatchObject({ turns: [], lostConnections: 1 })
        expect(state.rejected.size).toBe(0)
        cleanup()
      }
    })
  })

  it('looks for the answer on the server when the connection breaks', async () => {
    const { state } = await ask((send) => { start(send); throw new ApiError('network') })
    expect(state.turns).toEqual([])
    expect(state.rejected.size).toBe(0)
    expect(state.lostConnections).toBe(1)
  })
})
