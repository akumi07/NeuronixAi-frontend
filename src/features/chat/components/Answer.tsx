import { memo, useMemo, useState } from 'react'
import { Check, FileText, Globe, Loader2, Play, Wrench, X } from 'lucide-react'
import type { AgentName, ChatMessage, Citation } from '../../../api/contracts/chat'
import { Button } from '../../../components/ui/Button'
import { Modal } from '../../../components/ui/Modal'
import { agentInfo } from '../../../lib/agents'
import { activity, flowStages, savedStages, type Stage, type Turn } from '../lib/turns'
import { CopyButton, Markdown } from './Markdown'

const STAGE_LABEL: Record<AgentName, string> = { general: 'Answer', knowledge: 'Documents', research: 'Research', planning: 'Plan', coding: 'Code' }
const STATE_TEXT = { done: 'finished', active: 'in progress', waiting: 'waiting', failed: 'failed' }
const STATE_STYLE = { done: 'bg-mint/25 text-success', active: 'bg-violet/15 text-violet', waiting: 'bg-line text-muted', failed: 'bg-coral/15 text-danger' }
const labelOf = (agent: AgentName, flow: AgentName[]) => (agent === 'knowledge' && flow.includes('coding') ? 'Requirements' : STAGE_LABEL[agent])
const list = new Intl.ListFormat('en', { type: 'conjunction' })

export function StageView({ stages, team, live }: { stages: Stage[]; team: AgentName[]; live: boolean }) {
  const flow = flowStages(stages, team)
  return (
    <ol aria-label="Steps" className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl border border-line bg-canvas px-3 py-2 text-sm">
      {flow.map(({ agent, state, seconds }, i) => {
        const shown = state === 'active' && !live ? 'waiting' : state
        return (
          <li key={agent} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className="h-px w-4 bg-muted/50 sm:w-8" />}
            <span className={`grid size-6 place-items-center rounded-full text-xs font-bold ${STATE_STYLE[shown]}`} aria-hidden="true">
              {shown === 'done' ? <Check size={14} /> : shown === 'active' ? <Loader2 size={14} className="animate-spin" /> : shown === 'failed' ? <X size={14} /> : i + 1}
            </span>
            <span className={shown === 'waiting' ? 'text-muted' : 'font-semibold'}>{labelOf(agent, flow.map((s) => s.agent))}<span className={shown === 'failed' ? 'text-danger' : 'sr-only'}>, {STATE_TEXT[shown]}</span></span>
            {seconds !== undefined && <span className="text-xs text-muted">{seconds} s</span>}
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
  const agents = (message.team.length > 0 ? message.team : message.agent ? [message.agent] : []).map(agentInfo)
  const names = list.format(agents.map((a) => a.name))
  const running = message.status === 'RUNNING'
  const { citations } = message
  const sources = useMemo(() => message.sources.filter((s) => /^https?:\/\//i.test(s.url)), [message.sources])
  const stages: Stage[] = live?.stages ?? savedStages(message)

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
    <article aria-label={agents.length > 0 ? `Answer from the ${names} agent${agents.length > 1 ? 's' : ''}` : 'Answer'} aria-busy={running} className="space-y-3">
      {agents.length > 0 && (
        <header className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5 font-semibold">{agents.map((a) => <a.Icon key={a.id} size={17} style={{ color: a.color }} aria-hidden="true" />)} {names}</span>
          {message.routeReason && <span className="text-muted">{message.routeReason}</span>}
        </header>
      )}
      {(message.team.length > 0 || stages.length > 0) && <StageView stages={stages} team={message.team} live={running} />}
      {message.content && <Markdown text={message.content} cite={cite} />}
      {running && (
        <p className="flex items-center gap-2 text-sm text-muted">
          {live?.tool ? <Wrench size={15} aria-hidden="true" /> : <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
          {live ? activity(live) : 'Still being answered. If nothing happens for six minutes, send “continue”.'}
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
