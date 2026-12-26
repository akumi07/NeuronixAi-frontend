import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Sparkles } from 'lucide-react'
import type { AgentName } from '../../../api/contracts/chat'
import { AGENTS, agentInfo } from '../../../lib/agents'

const OPTIONS = [{ id: null, name: 'Auto', description: 'NeuronixAI chooses the right agent', color: '#8B66F5', Icon: Sparkles }, ...AGENTS]

export function AgentPicker({ value, onChange }: { value: AgentName | null; onChange: (agent: AgentName | null) => void }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    root.current?.querySelector<HTMLInputElement>('input:checked')?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); setOpen(false); button.current?.focus() } }
    const onPointer = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onPointer) }
  }, [open])

  const current = value ? agentInfo(value) : OPTIONS[0]
  return (
    <div ref={root} className="relative">
      <button ref={button} type="button" aria-expanded={open} aria-label={`Agent: ${current.name}`} onClick={() => setOpen(!open)} className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm font-semibold hover:border-violet/50">
        <current.Icon size={16} style={{ color: current.color }} aria-hidden="true" /> {current.name} <ChevronDown size={14} className="text-muted" aria-hidden="true" />
      </button>
      {open && (
        <fieldset className="absolute bottom-full left-0 z-20 mb-2 w-80 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-line bg-surface p-1.5 shadow-lift">
          <legend className="sr-only">Choose who answers</legend>
          {OPTIONS.map((o) => (
            <label key={o.name} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 hover:bg-canvas has-[:checked]:bg-violet/10 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-violet">
              <input type="radio" name="agent" className="sr-only" checked={o.id === value} onChange={() => onChange(o.id)} onClick={(e) => { if (e.detail > 0) setOpen(false) }} />
              <o.Icon size={18} className="shrink-0" style={{ color: o.color }} aria-hidden="true" />
              <span className="min-w-0"><span className="block text-sm font-semibold">{o.name}</span><span className="block text-xs text-muted">{o.description}</span></span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  )
}
