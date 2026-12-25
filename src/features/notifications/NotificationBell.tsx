import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { formatDay } from '../dashboard/data/formatDate'
import { describeNotification } from './describe'
import { useNotifications } from './NotificationsContext'

export function NotificationBell({ align = 'left' }: { align?: 'left' | 'right' }) {
  const { items, unread, latest, markAllRead } = useNotifications()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus() } }
    const onPointer = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onPointer) }
  }, [open])

  const toggle = () => {
    if (!open && unread > 0) markAllRead()
    setOpen(!open)
  }

  return (
    <div ref={root} className="relative">
      <button ref={button} type="button" onClick={toggle} aria-expanded={open} aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'} className="relative grid size-10 place-items-center rounded-lg border border-line bg-surface hover:border-violet/40 hover:text-violet">
        <Bell size={18} aria-hidden="true" />
        {unread > 0 && <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-brand px-1 text-center text-[11px] font-bold leading-5 text-white">{unread > 99 ? '99+' : unread}</span>}
      </button>
      <p aria-live="polite" className="sr-only">{latest && describeNotification(latest).text}</p>
      {open && (
        <section aria-label="Notifications" className={`absolute top-12 z-50 max-h-96 w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-lift ${align === 'left' ? 'left-0' : 'right-0'}`}>
          {items.length === 0 ? (
            <p className="p-4 text-sm text-muted">Nothing yet. We’ll tell you when a document is ready.</p>
          ) : (
            <ul>
              {items.map((n) => {
                const { text, to } = describeNotification(n)
                return (
                  <li key={n.id}>
                    <Link to={to} onClick={() => setOpen(false)} className="block rounded-xl p-3 text-sm hover:bg-canvas">
                      <span className="break-words">{text}</span>
                      <span className="mt-0.5 block text-xs text-muted">{formatDay(n.createdAt)}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
