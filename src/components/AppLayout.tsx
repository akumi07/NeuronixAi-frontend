import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Gauge, Library, Loader2, Menu, Plus, Settings, X } from 'lucide-react'
import { useAuth } from '../features/auth/context/AuthContext'
import { ChatTurnsProvider } from '../features/chat/ChatTurns'
import { ConversationsProvider } from '../features/chat/Conversations'
import { ConversationList } from '../features/chat/components/ConversationList'
import { AccountMenu } from './AccountMenu'
import { BrandLogo } from '../features/landing/components/BrandLogo'
import { NotificationBell } from '../features/notifications/NotificationBell'
import { useFocusTrap } from '../lib/useFocusTrap'
import { buttonClass, IconButton } from './ui/Button'

const NAV = [
  { to: '/app/knowledge', label: 'Knowledge', Icon: Library },
  { to: '/app/usage', label: 'Usage', Icon: Gauge },
  { to: '/app/settings', label: 'Settings', Icon: Settings },
]

/** The sidebar and everything that has to survive a change of page: running answers and the list of chats. */
export default function AppLayout() {
  const { email } = useAuth()
  return (
    <ChatTurnsProvider key={email}>
      <ConversationsProvider>
        <Shell />
      </ConversationsProvider>
    </ChatTurnsProvider>
  )
}

function Shell() {
  const [open, setOpen] = useState(false)
  const drawer = useRef<HTMLDivElement>(null)
  useFocusTrap(drawer, open)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const close = () => setOpen(false)
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[280px_minmax(0,1fr)]">
      <a href="#content" className="sr-only z-50 rounded-lg bg-surface px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <aside className="sticky top-0 z-20 hidden h-dvh border-r border-line bg-surface lg:block"><Sidebar onNavigate={close} bell /></aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
        <Link to="/app/chat" aria-label="NeuronixAI, new chat"><BrandLogo /></Link>
        <div className="flex items-center gap-2">
          <NotificationBell align="right" />
          <IconButton label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={20} aria-hidden="true" /></IconButton>
        </div>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={close} />
          <div ref={drawer} role="dialog" aria-modal="true" aria-label="Menu" className="absolute inset-y-0 left-0 w-80 max-w-[88%] bg-surface shadow-lift">
            <IconButton label="Close menu" onClick={close} className="!absolute right-3 top-4"><X size={20} aria-hidden="true" /></IconButton>
            <Sidebar onNavigate={close} />
          </div>
        </div>
      )}

      <main id="content" tabIndex={-1} className="min-w-0 outline-none">
        <Suspense fallback={<div role="status" className="grid min-h-[60dvh] place-items-center text-muted"><Loader2 size={24} className="animate-spin" aria-hidden="true" /><span className="sr-only">Loading</span></div>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}

function Sidebar({ onNavigate, bell = false }: { onNavigate: () => void; bell?: boolean }) {
  const { email, logout } = useAuth()
  const { pathname } = useLocation()
  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <div className="flex h-10 items-center justify-between">
        <Link to="/app/chat" onClick={onNavigate} aria-label="NeuronixAI, new chat"><BrandLogo /></Link>
        {bell && <NotificationBell />}
      </div>
      <Link to="/app/chat" onClick={onNavigate} className={buttonClass('primary')}><Plus size={17} aria-hidden="true" /> New chat</Link>
      <nav aria-label="Pages">
        <ul className="space-y-0.5">
          {NAV.map(({ to, label, Icon }) => (
            <li key={to}>
              <Link to={to} onClick={onNavigate} aria-current={pathname === to ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${pathname === to ? 'bg-violet/10 font-semibold text-violet' : 'font-medium hover:bg-canvas'}`}>
                <Icon size={17} aria-hidden="true" /> {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto border-t border-line px-1 pt-4"><ConversationList onNavigate={onNavigate} /></div>
      <AccountMenu email={email ?? ''} onLogout={logout} />
    </div>
  )
}
