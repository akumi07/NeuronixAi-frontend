import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useApi } from '../../api/call'
import { conversationList, type Conversation } from '../../api/contracts/chat'
import { ENDPOINTS } from '../../api/endpoints'
import { describeFailure, isAborted, type Failure } from '../../api/failures'

const PAGE = 50
const SEARCH_DELAY_MS = 250

interface ConversationsValue {
  /** null while they load for the first time. */
  items: Conversation[] | null
  hasMore: boolean
  failure: Failure | null
  search: string
  setSearch: (text: string) => void
  loadMore: () => void
  /** Reads the list again, for example after a message changed the order. */
  refresh: () => void
  rename: (id: number, title: string) => Promise<void>
  remove: (id: number) => Promise<void>
}

const ConversationsContext = createContext<ConversationsValue | null>(null)

export function ConversationsProvider({ children }: { children: ReactNode }) {
  const call = useApi()
  const [items, setItems] = useState<Conversation[] | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [search, setSearch] = useState('')
  const [pages, setPages] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const lists = await Promise.all(Array.from({ length: pages }, (_, page) =>
          call(ENDPOINTS.conversations.list, { signal: controller.signal, query: { query: search.trim(), page, size: PAGE }, schema: conversationList })))
        setItems([...new Map(lists.flat().map((c) => [c.id, c])).values()])
        setHasMore(lists[lists.length - 1].length === PAGE)
        setFailure(null)
      } catch (e) {
        if (!isAborted(e)) setFailure(describeFailure(e))
      }
    }, search ? SEARCH_DELAY_MS : 0)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [call, search, pages, version])

  const refresh = useCallback(() => setVersion((n) => n + 1), [])
  const rename = useCallback(async (id: number, title: string) => {
    await call(ENDPOINTS.conversations.rename, { params: id, body: { title } })
    refresh()
  }, [call, refresh])
  const remove = useCallback(async (id: number) => {
    await call(ENDPOINTS.conversations.remove, { params: id })
    refresh()
  }, [call, refresh])

  const value = useMemo<ConversationsValue>(() => ({
    items, hasMore, failure, search, refresh, rename, remove,
    setSearch: (text) => { setSearch(text); setPages(1) },
    loadMore: () => setPages((n) => n + 1),
  }), [items, hasMore, failure, search, refresh, rename, remove])
  return <ConversationsContext.Provider value={value}>{children}</ConversationsContext.Provider>
}

export function useConversations() {
  const value = useContext(ConversationsContext)
  if (!value) throw new Error('useConversations must be used within ConversationsProvider')
  return value
}
