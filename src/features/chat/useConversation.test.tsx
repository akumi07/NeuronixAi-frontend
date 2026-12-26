// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { chatMessage } from '../../api/contracts/chat'
import { newTurn, type Turn } from './lib/turns'
import { useConversation } from './useConversation'

const running = chatMessage.parse({ id: 4, role: 'ASSISTANT', content: '', createdAt: '', status: 'RUNNING' })
const call = vi.hoisted(() => vi.fn())
vi.mock('../../api/call', () => ({ useApi: () => call }))
call.mockImplementation(async (_endpoint, options: { query?: unknown }) => (options.query ? [running] : { knowledgeBaseIds: [], documentIds: [] }))

afterEach(cleanup)

const load = async (own: Turn[]) => {
  const { result } = renderHook(() => useConversation(9, 0, own))
  await waitFor(() => expect(result.current.messages).toHaveLength(1))
  return result.current
}
const turn: Turn = { ...newTurn(1, 9, 'Hi'), answerId: 4 }

describe('useConversation', () => {
  it('sees an answer that another tab asked for', async () => expect((await load([])).answeringElsewhere).toBe(true))
  it('knows the state of its own answers better than the saved messages', async () => {
    expect((await load([turn])).answeringElsewhere).toBe(false)
    expect((await load([{ ...turn, result: { ...running, status: 'COMPLETED' } }])).answeringElsewhere).toBe(false)
  })
})
