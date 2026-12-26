import { useEffect, useRef, type RefObject } from 'react'
import { ArrowUp, Paperclip, Square, X } from 'lucide-react'
import type { AgentName } from '../../../api/contracts/chat'
import { Button, IconButton } from '../../../components/ui/Button'
import { useVoiceInput } from '../../../lib/useVoiceInput'
import { VoiceButton, VoiceStatus } from './VoiceControls'
import { AgentPicker } from './AgentPicker'

export const MAX_MESSAGE_LENGTH = 8000

interface Props {
  text: string
  onText: (text: string) => void
  onSend: () => void
  agent: AgentName | null
  onAgent: (agent: AgentName | null) => void
  chips: Array<{ key: string; label: string; onRemove: () => void }>
  onAttach: () => void
  /** An answer is being written in this chat. */
  answering: boolean
  stopping: boolean
  onStop: () => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
}

export function Composer({ text, onText, onSend, agent, onAgent, chips, onAttach, answering, stopping, onStop, textareaRef }: Props) {
  const voice = useVoiceInput({ onText, maxLength: MAX_MESSAGE_LENGTH, currentText: text })
  const canSend = text.trim().length > 0 && !answering
  const form = useRef<HTMLFormElement>(null)

  // Grows with the text, up to a third of the screen.
  useEffect(() => {
    const box = textareaRef.current
    if (!box) return
    box.style.height = 'auto'
    box.style.height = `${box.scrollHeight}px`
  }, [text, textareaRef])

  return (
    <form
      ref={form}
      onSubmit={(e) => { e.preventDefault(); if (canSend) onSend() }}
      className="rounded-3xl border border-line bg-surface p-2 shadow-lift transition focus-within:border-violet/60"
    >
      {chips.length > 0 && (
        <ul aria-label="Attached" className="flex flex-wrap gap-1.5 px-2 pt-1.5">
          {chips.map((c) => (
            <li key={c.key} className="inline-flex max-w-full items-center gap-1 rounded-lg bg-violet/10 py-0.5 pl-2.5 pr-0.5 text-xs font-semibold text-violet">
              <span className="truncate">{c.label}</span>
              <IconButton label={`Remove ${c.label}`} onClick={c.onRemove} className="!size-6"><X size={13} aria-hidden="true" /></IconButton>
            </li>
          ))}
        </ul>
      )}
      <label htmlFor="message" className="sr-only">Your message</label>
      <textarea
        id="message"
        ref={textareaRef}
        rows={1}
        value={text}
        maxLength={MAX_MESSAGE_LENGTH}
        placeholder="Ask anything, or describe what you want to build"
        onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
          e.preventDefault()
          form.current?.requestSubmit()
        }}
        className="block max-h-[33dvh] min-h-12 w-full resize-none bg-transparent px-3 py-2.5 leading-relaxed outline-none placeholder:text-muted"
      />
      <div className="flex items-center justify-between gap-2 px-1 pb-1">
        <div className="flex items-center gap-1.5">
          <AgentPicker value={agent} onChange={onAgent} />
          <Button onClick={onAttach} aria-label="Attach documents" className="!px-3 !py-2"><Paperclip size={16} aria-hidden="true" /> <span className="hidden sm:inline">Attach</span></Button>
          <VoiceButton voice={voice} disabled={answering} />
        </div>
        <div className="flex items-center gap-2">
          {text.length > MAX_MESSAGE_LENGTH - 500 && <span className="text-xs text-muted">{text.length}/{MAX_MESSAGE_LENGTH}</span>}
          {answering
            ? <Button onClick={onStop} busy={stopping}>{!stopping && <Square size={13} aria-hidden="true" />}Stop</Button>
            : <Button type="submit" variant="primary" disabled={!canSend} aria-label="Send"><ArrowUp size={17} aria-hidden="true" /></Button>}
        </div>
      </div>
      <VoiceStatus voice={voice} />
    </form>
  )
}
