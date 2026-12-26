import { useCallback, useEffect, useState } from 'react'
import { useApi } from '../../api/call'
import { attachments, messageList, NO_ATTACHMENTS, type Attachments, type ChatMessage } from '../../api/contracts/chat'
import { ENDPOINTS } from '../../api/endpoints'
import { ApiError } from '../../api/errors'
import { describeFailure, isAborted, type Failure } from '../../api/failures'
import type { Turn } from './lib/turns'

const PAGE = 50
const POLL_MS = 3000

/** The saved messages of a chat. Mounted once per chat (null: a new one). */
export function useConversation(id: number | null, lostConnections: number, own: Turn[]) {
  const call = useApi()
  const [messages, setMessages] = useState<ChatMessage[] | null>(id === null ? [] : null)
  const [attached, setAttached] = useState<Attachments>(NO_ATTACHMENTS)
  const [hasEarlier, setHasEarlier] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (id === null) return
    const { signal, abort } = withAbort()
    Promise.all([
      call(ENDPOINTS.conversations.messages, { params: id, query: { size: PAGE }, signal, schema: messageList }),
      call(ENDPOINTS.conversations.attachments, { params: id, signal, schema: attachments }),
    ]).then(([list, files]) => {
      setMessages((old) => merge(old, list))
      setHasEarlier((old) => old || list.length === PAGE)
      setAttached(files)
      setFailure(null)
    }, (e) => { if (!isAborted(e)) setFailure(describe(e)) })
    return abort
  }, [call, id, attempt, lostConnections])

  // After a reload, or when another tab asked: look until the answer is there.
  // The saved status of our own answers can be old: the messages may have been loaded while they were written.
  const last = messages?.at(-1)
  const answeringElsewhere = last?.status === 'RUNNING' && !own.some((t) => !t.result || t.answerId === last.id)
  useEffect(() => {
    if (!answeringElsewhere || id === null) return
    const { signal, abort } = withAbort()
    const timer = window.setInterval(() => {
      call(ENDPOINTS.conversations.messages, { params: id, query: { size: PAGE }, signal, schema: messageList })
        .then((list) => setMessages((old) => merge(old, list)), () => { /* the next one may work */ })
    }, POLL_MS)
    return () => { window.clearInterval(timer); abort() }
  }, [answeringElsewhere, call, id])

  const loadEarlier = useCallback(async () => {
    const first = messages?.[0]
    if (id === null || !first) return
    try {
      const list = await call(ENDPOINTS.conversations.messages, { params: id, query: { before: first.id, size: PAGE }, schema: messageList })
      setMessages((old) => merge(old, list))
      setHasEarlier(list.length === PAGE)
    } catch (e) {
      setFailure(describe(e))
    }
  }, [call, id, messages])

  const retry = useCallback(() => { setFailure(null); setAttempt((n) => n + 1) }, [])
  return { messages, attached, hasEarlier, failure, answeringElsewhere, loadEarlier, retry }
}

const withAbort = () => {
  const controller = new AbortController()
  return { signal: controller.signal, abort: () => controller.abort() }
}

const merge = (old: ChatMessage[] | null, list: ChatMessage[]) =>
  [...new Map([...(old ?? []), ...list].map((m) => [m.id, m])).values()].sort((a, b) => a.id - b.id)

const describe = (e: unknown): Failure => e instanceof ApiError && (e.status === 404 || e.status === 400)
  ? { title: 'Chat not found', message: 'It was deleted, or it isn’t yours.' }
  : describeFailure(e)
