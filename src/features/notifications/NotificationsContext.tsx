import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useApi } from '../../api/call'
import { notification, notificationList, unreadCount, type Notification } from '../../api/contracts/notifications'
import { ENDPOINTS } from '../../api/endpoints'
import type { StreamEvent } from '../../lib/eventStream'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../auth/context/AuthContext'
import { describeNotification } from './describe'

const SHOWN = 20
const FIRST_RETRY_MS = 1_000
const MAX_RETRY_MS = 60_000

interface NotificationsValue {
  items: Notification[]
  unread: number
  markAllRead: () => void
}

const NotificationsContext = createContext<NotificationsValue>({ items: [], unread: 0, markAllRead: () => {} })

const pause = (ms: number, signal: AbortSignal) => new Promise<void>((resolve) => {
  const t = setTimeout(resolve, ms)
  signal.addEventListener('abort', () => { clearTimeout(t); resolve() }, { once: true })
})

/** Keeps one live connection while someone is signed in. Mounted with a key per account, so nothing leaks between accounts. */
function LiveNotifications({ children }: { children: ReactNode }) {
  const call = useApi()
  const { authedStream } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState<Notification[]>([])
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let retryMs = FIRST_RETRY_MS

    const reload = async () => {
      try {
        const [list, count] = await Promise.all([
          call(ENDPOINTS.notifications.list, { signal, query: { size: SHOWN }, schema: notificationList }),
          call(ENDPOINTS.notifications.unreadCount, { signal, schema: unreadCount }),
        ])
        setItems(list)
        setUnread(count.unread)
      } catch { /* the next connection tries again */ }
    }

    const onEvent = ({ event, data }: StreamEvent) => {
      if (event === 'connected') {
        retryMs = FIRST_RETRY_MS
        void reload() // anything that happened while we were not connected
      } else if (event === 'notification') {
        let json: unknown
        try { json = JSON.parse(data) } catch { return }
        const parsed = notification.safeParse(json)
        if (!parsed.success) return
        setItems((all) => [parsed.data, ...all.filter((n) => n.id !== parsed.data.id)].slice(0, SHOWN))
        setUnread((n) => n + 1)
        const { text, to } = describeNotification(parsed.data)
        toast(text, { to, tone: parsed.data.type === 'DOCUMENT_FAILED' ? 'error' : 'success' })
      }
    }

    const stayConnected = async () => {
      while (!signal.aborted) {
        try {
          await authedStream(ENDPOINTS.notifications.stream.path(), onEvent, signal)
        } catch { /* offline, or the server restarts */ }
        await pause(retryMs, signal)
        retryMs = Math.min(retryMs * 2, MAX_RETRY_MS)
      }
    }
    void stayConnected()
    return () => controller.abort()
  }, [call, authedStream, toast])

  const newest = items[0]?.id
  const markAllRead = useCallback(() => {
    if (newest === undefined) return
    setUnread(0)
    call(ENDPOINTS.notifications.read, { query: { upToId: newest } }).then(
      () => setItems((all) => all.map((n) => (n.id <= newest ? { ...n, read: true } : n))),
      () => { /* they stay unread on the server and show up again */ },
    )
  }, [call, newest])

  const value = useMemo(() => ({ items, unread, markAllRead }), [items, unread, markAllRead])
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, email } = useAuth()
  return isAuthenticated ? <LiveNotifications key={email}>{children}</LiveNotifications> : <>{children}</>
}

export const useNotifications = () => useContext(NotificationsContext)
