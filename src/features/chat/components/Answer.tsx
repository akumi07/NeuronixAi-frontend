import { memo, useMemo, useState } from 'react'
import { Check, FileText, Globe, Loader2, Play, Wrench } from 'lucide-react'
import type { AgentName, ChatMessage, Citation } from '../../../api/contracts/chat'
import { Button } from '../../../components/ui/Button'
import { Modal } from '../../../components/ui/Modal'
import { agentInfo } from '../../../lib/agents'
import { flowStages, type Stage, type Turn } from '../lib/turns'
import { CopyButton, Markdown } from './Markdown'

const STAGE_LABEL: Partial<Record<AgentName, string>> = { knowledge: 'Requirements', planning: 'Plan', coding: 'Code' }
const STATE_TEXT = { done: 'finished', active: 'in progress', waiting: 'waiting' }

export function StageView({ stages, live }: { stages: Stage[]; live: boolean }) {
  return (
    <ol aria-label="Steps" className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl border border-line bg-canvas px-3 py-2 text-sm">
      {flowStages(stages).map(({ agent, state }, i) => {
        const shown = state === 'active' && !live ? 'waiting' : state
        return (
          <li key={agent} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className="h-px w-4 bg-muted/50 sm:w-8" />}
            <span className={`grid size-6 place-items-center rounded-full text-xs font-bold ${shown === 'done' ? 'bg-mint/25 text-success' : shown === 'active' ? 'bg-violet/15 text-violet' : 'bg-line text-muted'}`} aria-hidden="true">
              {shown === 'done' ? <Check size={14} /> : shown === 'active' ? <Loader2 size={14} className="animate-spin" /> : i + 1}
            </span>
            <span className={shown === 'waiting' ? 'text-muted' : 'font-semibold'}>{STAGE_LABEL[agent]}<span className="sr-only">, {STATE_TEXT[shown]}</span></span>
          </li>
        )
      })}
    </ol>
  )
}

function CitationDialog({ citation, onClose }: { citation: Citation; onClose: () => void }) {
  return (
    <Modal title={citation.documentName} wide onClose={onClose}>
      <p className="text-sm font-semibold text-muted">Page {citation.page}</p>
      <blockquote className="mt-3 whitespace-pre-wrap border-l-4 border-violet/40 pl-4 text-sm leading-relaxed">{citation.snippet}</blockquote>
      <p className="mt-4 text-xs text-muted">This is the part of the document that the answer is based on.</p>
    </Modal>
  )
}

const CHIP = 'inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold hover:border-violet/50 hover:text-violet'
const NUMBER = 'mx-0.5 inline-grid min-w-4 place-items-center rounded bg-violet/15 px-1 align-super text-[0.65rem] font-bold leading-4 text-violet hover:bg-violet/25'
const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }

interface Props {
  message: ChatMessage
  live: Turn | null
  /** Shown for the last answer of a chat, when it was stopped. */
  onContinue?: () => void
}

export const Answer = memo(function Answer({ message, live, onContinue }: Props) {
  const [open, setOpen] = useState<Citation | null>(null)
  const agent = message.agent ? agentInfo(message.agent) : null
  const running = message.status === 'RUNNING'
  const { citations } = message
  const sources = useMemo(() => message.sources.filter((s) => /^https?:\/\//i.test(s.url)), [message.sources])
  const stages: Stage[] = live?.stages ?? message.stages.map((name) => ({ agent: name, done: true }))

  const cite = useMemo(() => citations.length + sources.length === 0 ? undefined : {
    known: new Set([...citations, ...sources].map((c) => c.number)),
    render: (number: number) => {
      const citation = citations.find((c) => c.number === number)
      if (citation) return <button type="button" onClick={() => setOpen(citation)} aria-label={`Source ${number}: ${citation.documentName}, page ${citation.page}`} className={NUMBER}>{number}</button>
      const web = sources.find((s) => s.number === number)
      return web && <a href={web.url} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Source ${number}: ${web.title}`} className={NUMBER}>{number}</a>
    },
  }, [citations, sources])

  return (
    <article aria-label={agent ? `Answer from the ${agent.name} agent` : 'Answer'} aria-busy={running} className="space-y-3">
      {agent && (
        <header className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5 font-semibold"><agent.Icon size={17} style={{ color: agent.color }} aria-hidden="true" /> {agent.name}</span>
          {message.routeReason && <span className="text-muted">{message.routeReason}</span>}
        </header>
      )}
      {stages.length > 0 && <StageView stages={stages} live={running} />}
      {message.content && <Markdown text={message.content} cite={cite} />}
      {running && (
        <p className="flex items-center gap-2 text-sm text-muted">
          {live?.tool ? <Wrench size={15} aria-hidden="true" /> : <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
          {live?.tool ? `Using ${live.tool}…` : live ? 'Working on it…' : 'Still being answered. If nothing happens for six minutes, send “continue”.'}
        </p>
      )}
      {(citations.length > 0 || sources.length > 0) && (
        <ul aria-label="Sources" className="flex flex-wrap gap-2">
          {citations.map((c) => (
            <li key={`d${c.number}`} className="min-w-0"><button type="button" onClick={() => setOpen(c)} className={CHIP}><FileText size={13} className="shrink-0" aria-hidden="true" /><span className="truncate">{c.number}. {c.documentName}</span><span className="shrink-0 text-muted">page {c.page}</span></button></li>
          ))}
          {sources.map((s) => (
            <li key={`w${s.number}`} className="min-w-0"><a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className={CHIP}><Globe size={13} className="shrink-0" aria-hidden="true" /><span className="truncate">{s.number}. {s.title}</span><span className="shrink-0 text-muted">{hostOf(s.url)}</span></a></li>
          ))}
        </ul>
      )}
      {message.status === 'INTERRUPTED' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber/50 bg-amber/10 px-4 py-2.5 text-sm">
          <p>This answer was stopped before it was finished.</p>
          {onContinue && <Button size="sm" onClick={onContinue}><Play size={13} aria-hidden="true" /> Continue</Button>}
        </div>
      )}
      {!running && message.content && <CopyButton text={message.content} label="Copy answer" />}
      {open && <CitationDialog citation={open} onClose={() => setOpen(null)} />}
    </article>
  )
})
