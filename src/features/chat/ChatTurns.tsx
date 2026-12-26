import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AgentName, Attachments } from '../../api/contracts/chat'
import { ENDPOINTS } from '../../api/endpoints'
import { ApiError } from '../../api/errors'
import { describeFailure, isAborted, type Failure } from '../../api/failures'
import { useAuth } from '../auth/context/AuthContext'
import { applyEvent, newTurn, parseTurnEvent, type Turn } from './lib/turns'

/** Drawing every single word would make long answers slow. */
const DRAW_EVERY_MS = 60

export interface Question {
  conversationId: number | null
  message: string
  /** null lets NeuronixAI choose. */
  agent: AgentName | null
  /** Left out when they did not change. */
  attachments?: Attachments
}

export interface Rejected { question: Question; failure: Failure }

interface AskOptions {
  /** The question is saved. For a new chat this is the moment it gets its id. */
  onStart?: (conversationId: number) => void
  /** Nothing was saved. If the chat was new, the id it had for a moment is gone again. */
  onRejected?: (goneConversationId: number | null) => void
  onEnd?: () => void
}

interface ChatTurnsValue {
  turns: Turn[]
  /** The last question of a chat (null: a new chat) that was not answered. The server has not kept it. */
  rejected: ReadonlyMap<number | null, Rejected>
  /** Counts up when the connection broke while the server was still answering. */
  lostConnections: number
  ask: (question: Question, options?: AskOptions) => void
  dismiss: (conversationId: number | null) => void
}

const ChatTurnsContext = createContext<ChatTurnsValue | null>(null)

/**
 * Runs the questions of this tab. It sits above the pages, so an answer goes on arriving while the user looks at
 * another chat or page.
 */
export function ChatTurnsProvider({ children }: { children: ReactNode }) {
  const { authedStream } = useAuth()
  const [turns, setTurns] = useState<Turn[]>([])
  const [rejected, setRejected] = useState<ReadonlyMap<number | null, Rejected>>(new Map())
  const [lostConnections, setLostConnections] = useState(0)
  const nextKey = useRef(1)
  const leave = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    leave.current = controller
    return () => controller.abort()
  }, [])

  const dismiss = useCallback((id: number | null) => setRejected((all) => {
    const next = new Map(all)
    next.delete(id)
    return next
  }), [])

  const ask = useCallback((question: Question, { onStart, onRejected, onEnd }: AskOptions = {}) => {
    const signal = leave.current?.signal
    if (!signal || signal.aborted) return
    const chat = question.conversationId
    let turn = newTurn(nextKey.current++, chat, question.message)
    let failure: Failure | null = null
    let timer: number | undefined
    const draw = () => {
      window.clearTimeout(timer)
      timer = undefined
      setTurns((all) => all.map((t) => (t.key === turn.key ? turn : t)))
    }
    dismiss(chat)
    setTurns((all) => [...all, turn])

    const { message, agent, attachments } = question
    const body = { message, conversationId: chat ?? undefined, agent: agent ?? undefined, attachments }
    void authedStream(ENDPOINTS.chat.stream.path(), ({ event, data }) => {
      const e = parseTurnEvent(event, data)
      if (!e) return
      if (e.type === 'error') failure = describeFailure(new ApiError('http', e.data.status, { code: e.data.error }))
      turn = applyEvent(turn, e)
      if (e.type === 'token') timer ??= window.setTimeout(draw, DRAW_EVERY_MS)
      else draw()
      if (e.type === 'start') onStart?.(e.data.conversationId)
    }, signal, body).catch((e: unknown) => {
      if (!isAborted(e) && turn.answerId === null) failure = describeFailure(e)
    }).then(() => {
      window.clearTimeout(timer)
      if (signal.aborted) return
      if (!turn.result) {
        setTurns((all) => all.filter((t) => t.key !== turn.key))
        if (failure || turn.answerId === null) {
          const reason = failure ?? describeFailure(new ApiError('network'))
          setRejected((all) => new Map(all).set(chat, { question, failure: reason }))
          onRejected?.(chat === null ? turn.conversationId : null)
        } else {
          setLostConnections((n) => n + 1) // the server still finishes the answer
        }
      }
      onEnd?.()
    })
  }, [authedStream, dismiss])

  const value = useMemo(() => ({ turns, rejected, lostConnections, ask, dismiss }), [turns, rejected, lostConnections, ask, dismiss])
  return <ChatTurnsContext.Provider value={value}>{children}</ChatTurnsContext.Provider>
}

export function useChatTurns() {
  const value = useContext(ChatTurnsContext)
  if (!value) throw new Error('useChatTurns must be used within ChatTurnsProvider')
  return value
}
