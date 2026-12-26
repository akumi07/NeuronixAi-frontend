import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useFocusTrap } from '../../lib/useFocusTrap'
import { Button, IconButton } from './Button'

interface ModalProps {
  title: string
  onClose: () => void
  /** While true, the dialog can't be closed. */
  busy?: boolean
  role?: 'dialog' | 'alertdialog'
  wide?: boolean
  children: ReactNode
  footer?: ReactNode
}

/** Keeps the focus inside, closes with Escape or a click outside, and gives the focus back at the end. */
export function Modal({ title, onClose, busy = false, role = 'dialog', wide = false, children, footer }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useFocusTrap(ref, true)

  useEffect(() => {
    const root = ref.current
    if (root && !root.contains(document.activeElement)) (root.querySelector<HTMLElement>('[data-autofocus]') ?? root).focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={busy ? undefined : onClose} aria-hidden="true" />
      <div ref={ref} tabIndex={-1} role={role} aria-modal="true" aria-labelledby={titleId} className={`relative flex max-h-[85dvh] w-full flex-col rounded-3xl border border-line bg-surface shadow-lift outline-none ${wide ? 'max-w-xl' : 'max-w-md'}`}>
        <div className="flex items-start justify-between gap-3 px-6 pt-5">
          <h2 id={titleId} className="min-w-0 break-words text-xl font-bold">{title}</h2>
          <IconButton label="Close" onClick={onClose} disabled={busy} className="-mr-2"><X size={18} aria-hidden="true" /></IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 pt-2">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}

interface ConfirmProps {
  title: string
  body: string
  confirmLabel: string
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Asks before something is deleted. The focus starts on the safe choice. */
export function ConfirmDialog({ title, body, confirmLabel, busy, onConfirm, onCancel }: ConfirmProps) {
  return (
    <Modal title={title} role="alertdialog" busy={busy} onClose={onCancel} footer={(
      <>
        <Button data-autofocus disabled={busy} onClick={onCancel}>Cancel</Button>
        <Button variant="danger" busy={busy} onClick={onConfirm}>{confirmLabel}</Button>
      </>
    )}>
      <p className="break-words text-sm text-muted">{body}</p>
    </Modal>
  )
}
