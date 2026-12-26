import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { IconButton } from './Button'

type Tone = 'success' | 'error' | 'info'
interface Toast { id: number; tone: Tone; text: string; to?: string }

const SHOWN_MS = 6000
const MAX_SHOWN = 3
const LOOK = {
  success: { Icon: CheckCircle2, cls: 'text-success' },
  error: { Icon: AlertCircle, cls: 'text-danger' },
  info: { Icon: Info, cls: 'text-info' },
}

const ToastContext = createContext<(text: string, options?: { tone?: Tone; to?: string }) => void>(() => {})
let nextId = 0

/** Short messages at the edge of the screen. Use them for results; errors that need an action belong next to the action. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const remove = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), [])
  const show = useCallback((text: string, { tone = 'success', to }: { tone?: Tone; to?: string } = {}) => {
    const id = ++nextId
    setToasts((all) => [...all, { id, tone, text, to }].slice(-MAX_SHOWN))
    window.setTimeout(() => remove(id), SHOWN_MS)
  }, [remove])
  const list = useMemo(() => toasts.map(({ id, tone, text, to }) => {
    const { Icon, cls } = LOOK[tone]
    return (
      <li key={id} className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-line bg-surface p-3 pl-4 text-sm shadow-lift">
        <Icon size={18} className={`mt-1.5 shrink-0 ${cls}`} aria-hidden="true" />
        <p className="min-w-0 flex-1 break-words py-1.5">
          {to ? <Link to={to} onClick={() => remove(id)} className="font-semibold hover:text-violet hover:underline">{text}</Link> : text}
        </p>
        <IconButton label="Dismiss" onClick={() => remove(id)} className="!size-8"><X size={15} aria-hidden="true" /></IconButton>
      </li>
    )
  }), [toasts, remove])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" aria-label="News" className="pointer-events-none fixed bottom-4 right-4 z-[60] w-80 max-w-[calc(100vw-2rem)]">
        {list.length > 0 && <ul className="space-y-2">{list}</ul>}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
