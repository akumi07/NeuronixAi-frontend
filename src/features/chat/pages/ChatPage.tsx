import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, RotateCw, Pencil } from 'lucide-react'
import { useApi } from '../../../api/call'
import type { AgentName, Attachments } from '../../../api/contracts/chat'
import { ENDPOINTS } from '../../../api/endpoints'
import { describeFailure } from '../../../api/failures'
import { Button } from '../../../components/ui/Button'
import { useToast } from '../../../components/ui/Toast'
import { AGENTS } from '../../../lib/agents'
import { usePageTitle } from '../../../lib/usePageTitle'
import NotFoundPage from '../../../pages/NotFoundPage'
import { ErrorNotice, Skeleton } from '../../../components/ui/State'
import { useChatTurns, type Question } from '../ChatTurns'
import { useConversations } from '../Conversations'
import { Answer } from '../components/Answer'
import { AttachmentPicker } from '../components/AttachmentPicker'
import { Composer } from '../components/Composer'
import { activity, buildThread } from '../lib/turns'
import { useConversation } from '../useConversation'
import { useLibrary } from '../useLibrary'
import { useStickToBottom } from '../useStickToBottom'

const STARTERS: Record<AgentName, string> = {
  general: 'Write a friendly email that asks for a day off',
  knowledge: 'What are the most important points in my documents?',
  planning: 'Plan a four-week schedule to learn Spring Boot',
  coding: 'Write a REST endpoint in Java that uploads a file',
  research: 'What is new in the latest version of React?',
}
const pathOf = (id: number | null) => (id === null ? '/app/chat' : `/app/chat/${id}`)

export default function ChatPage() {
  const { conversationId } = useParams()
  if (conversationId !== undefined && !/^\d{1,15}$/.test(conversationId)) return <NotFoundPage />
  const id = conversationId === undefined ? null : Number(conversationId)
  return <Chat key={id} id={id} />
}

function Chat({ id }: { id: number | null }) {
  usePageTitle('Chat')
  const call = useApi()
  const navigate = useNavigate()
  const toast = useToast()
  const { refresh } = useConversations()
  const { turns, rejected, lostConnections, ask, continueAnswer, dismiss } = useChatTurns()
  const own = useMemo(() => turns.filter((t) => t.conversationId === id), [turns, id])
  const live = own.find((t) => !t.result) ?? null
  const { messages, attached, hasEarlier, failure, answeringElsewhere, loadEarlier, retry } = useConversation(id, lostConnections, own)
  const refused = rejected.get(id) ?? null

  const [text, setText] = useState('')
  const [agent, setAgent] = useState<AgentName | null>(null)
  const [changedAttachments, setChangedAttachments] = useState<Attachments | null>(null)
  const [picking, setPicking] = useState(false)
  const [stopping, setStopping] = useState(false)
  const textarea = useRef<HTMLTextAreaElement>(null)

  const chosen = changedAttachments ?? attached
  const library = useLibrary(picking || chosen.knowledgeBaseIds.length + chosen.documentIds.length > 0)
  const thread = useMemo(() => buildThread(messages ?? [], own), [messages, own])
  const { atBottom, toBottom } = useStickToBottom(thread)
  const empty = id === null && thread.length === 0 && !refused

  useEffect(() => { if (window.matchMedia('(min-width: 1024px)').matches) textarea.current?.focus() }, [])

  const send = useCallback((question: Question) => {
    const isOpen = (chat: number | null) => window.location.pathname === pathOf(chat)
    setStopping(false)
    toBottom()
    ask(question, {
      onStart: (started) => {
        refresh()
        if (question.conversationId === null && isOpen(null)) navigate(pathOf(started), { replace: true })
      },
      onRejected: (gone) => { if (gone !== null && isOpen(gone)) navigate(pathOf(null), { replace: true }) },
      onEnd: refresh,
    })
  }, [ask, navigate, refresh, toBottom])

  const sendText = () => {
    send({ conversationId: id, message: text.trim(), agent, attachments: changedAttachments ?? undefined })
    setText('')
  }

  const stop = async () => {
    if (id === null) return
    setStopping(true)
    try {
      await call(ENDPOINTS.conversations.stop, { params: id })
    } catch (e) {
      setStopping(false)
      toast(describeFailure(e).message, { tone: 'error' })
    }
  }

  const chips = [
    ...chosen.knowledgeBaseIds.map((n) => ({
      key: `b${n}`, label: library.bases?.find((b) => b.id === n)?.name ?? 'Knowledge base',
      onRemove: () => setChangedAttachments({ ...chosen, knowledgeBaseIds: chosen.knowledgeBaseIds.filter((x) => x !== n) }),
    })),
    ...chosen.documentIds.map((n) => ({
      key: `d${n}`, label: library.documents?.find((d) => d.id === n)?.fileName ?? 'Document',
      onRemove: () => setChangedAttachments({ ...chosen, documentIds: chosen.documentIds.filter((x) => x !== n) }),
    })),
  ]

  const [question, answer] = thread.slice(-2).map((item) => item.message)
  const continueTask = useCallback(() => {
    if (id === null || !answer) return
    setStopping(false)
    toBottom()
    continueAnswer({ conversationId: id, question, answer }, { onEnd: refresh })
  }, [id, question, answer, continueAnswer, refresh, toBottom])
  const refusedQuestion = refused?.question ?? null
  const latest = own.at(-1)?.result

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-3xl flex-col px-4 sm:px-6 lg:min-h-dvh">
      <h1 className="sr-only">Chat</h1>
      <div className={`flex flex-1 flex-col gap-7 py-6 ${empty ? 'justify-center' : ''}`}>
        {empty && (
          <div className="text-center">
            <p className="font-display text-3xl font-bold sm:text-4xl">What would you like to get done?</p>
            <p className="mt-2 text-muted">Ask a question, or attach a PDF and let the agents work with it.</p>
            <ul className="mx-auto mt-7 grid max-w-2xl gap-2 text-left sm:grid-cols-2">
              {AGENTS.map(({ id: name, Icon, color }) => (
                <li key={name} className="last:sm:col-span-2">
                  <button type="button" onClick={() => { setText(STARTERS[name]); textarea.current?.focus() }} className="flex h-full w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left text-sm hover:border-violet/50">
                    <Icon size={18} className="shrink-0" style={{ color }} aria-hidden="true" /> {STARTERS[name]}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {failure && <ErrorNotice failure={failure} onRetry={failure.title === 'Chat not found' ? undefined : retry} />}
        {!messages && !failure && !live && <div aria-busy="true" className="space-y-4"><Skeleton className="ml-auto h-12 w-2/3" /><Skeleton className="h-28" /></div>}
        {hasEarlier && <Button variant="ghost" size="sm" onClick={() => void loadEarlier()} className="self-center">Show earlier messages</Button>}
        {thread.length > 0 && (
          <ol aria-label="Messages" className="flex flex-col gap-7">
            {thread.map(({ message, live: turn }, i) => (
              <li key={message.id}>
                {message.role === 'USER'
                  ? <UserMessage text={message.content} />
                  : <Answer message={message} live={turn} onContinue={i === thread.length - 1 && !refused ? continueTask : undefined} />}
              </li>
            ))}
          </ol>
        )}
        {refused && !refusedQuestion && <ErrorNotice failure={refused.failure} onRetry={continueTask} />}
        {refused && refusedQuestion && (
          <div className="space-y-3">
            <UserMessage text={refusedQuestion.message} />
            <ErrorNotice failure={refused.failure} />
            <div className="flex justify-end gap-2">
              <Button size="sm" onClick={() => {
                setText(refusedQuestion.message)
                setAgent(refusedQuestion.agent)
                if (refusedQuestion.attachments) setChangedAttachments(refusedQuestion.attachments)
                dismiss(id)
                textarea.current?.focus()
              }}><Pencil size={13} aria-hidden="true" /> Edit</Button>
              <Button size="sm" onClick={() => send(refusedQuestion)}><RotateCw size={13} aria-hidden="true" /> Try again</Button>
            </div>
          </div>
        )}
        <p role="status" className="sr-only">{live ? activity(live) : latest ? (latest.status === 'INTERRUPTED' ? 'The answer was stopped' : 'The answer is complete') : ''}</p>
      </div>

      <div className="sticky bottom-0 z-10 bg-gradient-to-t from-canvas from-80% to-transparent pb-3 pt-4">
        {!atBottom && thread.length > 0 && (
          <button type="button" onClick={toBottom} aria-label="Go to the newest message" className="absolute -top-7 left-1/2 grid size-9 -translate-x-1/2 place-items-center rounded-full border border-line bg-surface shadow-lift hover:text-violet"><ArrowDown size={17} aria-hidden="true" /></button>
        )}
        <Composer text={text} onText={setText} onSend={sendText} agent={agent} onAgent={setAgent} chips={chips} onAttach={() => setPicking(true)}
          answering={live !== null} stopping={stopping} onStop={() => void stop()} textareaRef={textarea} />
        <p className="mt-2 text-center text-xs text-muted">
          {answeringElsewhere ? <button type="button" onClick={() => void stop()} className="font-semibold text-violet underline">Stop the running answer</button> : 'NeuronixAI can make mistakes. Check important answers.'}
        </p>
      </div>

      {picking && <AttachmentPicker library={library} value={chosen} onClose={() => setPicking(false)} onSave={(v) => { setChangedAttachments(v); setPicking(false); textarea.current?.focus() }} />}
    </div>
  )
}

function UserMessage({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[88%] whitespace-pre-wrap break-words rounded-3xl rounded-br-lg bg-violet/12 px-4 py-2.5 leading-relaxed"><span className="sr-only">You: </span>{text}</p>
    </div>
  )
}
