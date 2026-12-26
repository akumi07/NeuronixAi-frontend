import { useState } from 'react'
import { useMatch, useNavigate } from 'react-router-dom'
import { Loader2, Pencil, Search, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Conversation } from '../../../api/contracts/chat'
import { describeFailure } from '../../../api/failures'
import { Button, IconButton } from '../../../components/ui/Button'
import { TextField } from '../../../components/ui/Field'
import { ConfirmDialog, Modal } from '../../../components/ui/Modal'
import { useToast } from '../../../components/ui/Toast'
import { ErrorNotice, Skeleton } from '../../../components/ui/State'
import { useChatTurns } from '../ChatTurns'
import { useConversations } from '../Conversations'

const MAX_TITLE = 255

export function ConversationList({ onNavigate }: { onNavigate: () => void }) {
  const { items, hasMore, failure, search, setSearch, loadMore, refresh, rename, remove } = useConversations()
  const { turns } = useChatTurns()
  const activeId = Number(useMatch('/app/chat/:id')?.params.id)
  const navigate = useNavigate()
  const toast = useToast()
  const [editing, setEditing] = useState<Conversation | null>(null)
  const [title, setTitle] = useState('')
  const [deleting, setDeleting] = useState<Conversation | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<void>, done: string) => {
    setBusy(true)
    try {
      await action()
      toast(done)
      setEditing(null)
      setDeleting(null)
    } catch (e) {
      const f = describeFailure(e)
      toast(`${f.title}. ${f.message}`, { tone: 'error' })
    }
    setBusy(false)
  }
  const saveTitle = () => {
    if (editing && title.trim()) void run(() => rename(editing.id, title.trim()), 'Chat renamed')
  }

  return (
    <nav aria-label="Chats" className="space-y-2">
      <label className="flex items-center gap-2 rounded-xl border border-line px-3 focus-within:border-violet/60">
        <Search size={15} className="shrink-0 text-muted" aria-hidden="true" />
        <span className="sr-only">Search your chats</span>
        <input type="search" value={search} maxLength={100} onChange={(e) => setSearch(e.target.value)} placeholder="Search chats" className="w-full min-w-0 bg-transparent py-2 text-sm outline-none placeholder:text-muted" />
      </label>
      {failure && <ErrorNotice failure={failure} onRetry={refresh} />}
      {!items && !failure && <div aria-busy="true" className="space-y-2"><Skeleton className="h-8" /><Skeleton className="h-8" /><Skeleton className="h-8" /></div>}
      {items?.length === 0 && <p className="px-2 py-1 text-sm text-muted">{search ? 'No chat matches your search.' : 'Your chats will appear here.'}</p>}
      <ul className="space-y-0.5">
        {items?.map((c) => (
          <li key={c.id} className={`group flex items-center rounded-lg pr-1 ${c.id === activeId ? 'bg-violet/10' : 'hover:bg-canvas'}`}>
            <Link to={`/app/chat/${c.id}`} onClick={onNavigate} aria-current={c.id === activeId ? 'page' : undefined} title={c.title} className={`flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-sm ${c.id === activeId ? 'font-semibold text-violet' : ''}`}>
              <span className="truncate">{c.title}</span>
              {turns.some((t) => t.conversationId === c.id && !t.result) && <Loader2 size={13} className="shrink-0 animate-spin text-violet" aria-label="Being answered" />}
            </Link>
            <span className="flex shrink-0 lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
              <IconButton label={`Rename “${c.title}”`} className="!size-7" onClick={() => { setTitle(c.title); setEditing(c) }}><Pencil size={13} aria-hidden="true" /></IconButton>
              <IconButton label={`Delete “${c.title}”`} className="!size-7" onClick={() => setDeleting(c)}><Trash2 size={13} aria-hidden="true" /></IconButton>
            </span>
          </li>
        ))}
      </ul>
      {hasMore && <Button variant="ghost" size="sm" onClick={loadMore} className="w-full">Show more</Button>}

      {editing && (
        <Modal title="Rename chat" busy={busy} onClose={() => setEditing(null)} footer={<><Button disabled={busy} onClick={() => setEditing(null)}>Cancel</Button><Button variant="primary" busy={busy} disabled={!title.trim()} onClick={saveTitle}>Save</Button></>}>
          <form onSubmit={(e) => { e.preventDefault(); saveTitle() }}>
            <TextField label="Name" data-autofocus value={title} maxLength={MAX_TITLE} onChange={(e) => setTitle(e.target.value)} />
          </form>
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog title="Delete this chat?" body={`“${deleting.title}” and all its messages will be deleted. This can’t be undone.`} confirmLabel="Delete chat" busy={busy} onCancel={() => setDeleting(null)}
          onConfirm={() => void run(async () => { await remove(deleting.id); if (deleting.id === activeId) navigate('/app/chat', { replace: true }) }, 'Chat deleted')} />
      )}
    </nav>
  )
}
