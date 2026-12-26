import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Files, FileText, FolderPlus, Library, Pencil, Plus, Trash2 } from 'lucide-react'
import type { DocumentRecord } from '../../../api/contracts/documents'
import { describeFailure } from '../../../api/failures'
import { Page } from '../../../components/Page'
import { Button, IconButton } from '../../../components/ui/Button'
import { ConfirmDialog } from '../../../components/ui/Modal'
import { ErrorNotice, Skeleton } from '../../../components/ui/State'
import { Card, EmptyState } from '../../../components/ui/Surface'
import { useToast } from '../../../components/ui/Toast'
import { AddDocumentsDialog, BaseDialog } from '../components/Dialogs'
import { DocumentList } from '../components/DocumentList'
import { UploadArea, UploadList } from '../components/UploadArea'
import { useKnowledge } from '../useKnowledge'
import { useUploads } from '../useUploads'

type Dialog = 'create' | 'edit' | 'delete' | 'add' | null

export default function KnowledgePage() {
  const [params, setParams] = useSearchParams()
  const baseId = Number(params.get('base')) || null
  const k = useKnowledge(baseId)
  const { uploads, add, retry, remove } = useUploads(k.refresh)
  const toast = useToast()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [deleting, setDeleting] = useState<DocumentRecord | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)

  const open = useCallback((id: number | null) => setParams(id === null ? {} : { base: String(id) }), [setParams])
  const close = useCallback(() => setDialog(null), [])
  const base = k.bases?.find((b) => b.id === baseId) ?? null
  const shown = k.data?.shown
  const addable = k.data?.all.filter((d) => !k.data?.shown.some((s) => s.id === d.id)) ?? []

  const run = async (action: () => Promise<unknown>, done?: string) => {
    try {
      await action()
      if (done) toast(done)
    } catch (e) {
      const f = describeFailure(e)
      toast(`${f.title}. ${f.message}`, { tone: 'error' })
    }
  }
  const forDocument = async (d: DocumentRecord, action: () => Promise<unknown>, done?: string) => {
    setBusyId(d.id)
    await run(action, done)
    setBusyId(null)
  }

  const tab = (active: boolean) => `flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm ${active ? 'bg-violet/10 font-semibold text-violet' : 'hover:bg-canvas'}`

  return (
    <Page title="Knowledge" description="Upload PDFs and group them in knowledge bases. Attach them to a chat to get answers with page numbers."
      action={<Button onClick={() => setDialog('create')}><FolderPlus size={16} aria-hidden="true" /> New knowledge base</Button>}>
      {k.failure && <div className="mb-5"><ErrorNotice failure={k.failure} onRetry={baseId && k.failure.title === 'Knowledge base not found' ? () => open(null) : k.refresh} /></div>}
      <div className="grid items-start gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
        <Card className="!p-2.5">
          <nav aria-label="Knowledge bases">
            <ul className="space-y-0.5">
              <li><button type="button" aria-current={baseId === null ? 'true' : undefined} onClick={() => open(null)} className={tab(baseId === null)}><Files size={16} className="shrink-0" aria-hidden="true" /> All documents</button></li>
              {k.bases?.map((b) => (
                <li key={b.id}>
                  <button type="button" aria-current={b.id === baseId ? 'true' : undefined} onClick={() => open(b.id)} className={tab(b.id === baseId)}>
                    <Library size={16} className="shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{b.name}</span>
                    <span className="text-xs text-muted" aria-label={`${b.documentCount} documents`}>{b.documentCount}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words text-xl font-bold">{base?.name ?? 'All documents'}</h2>
              {base?.description && <p className="mt-0.5 break-words text-sm text-muted">{base.description}</p>}
            </div>
            {base && (
              <div className="flex shrink-0 items-center">
                {addable.length > 0 && <Button size="sm" onClick={() => setDialog('add')} className="mr-1"><Plus size={14} aria-hidden="true" /> Add documents</Button>}
                <IconButton label="Edit knowledge base" onClick={() => setDialog('edit')}><Pencil size={16} aria-hidden="true" /></IconButton>
                <IconButton label="Delete knowledge base" onClick={() => setDialog('delete')} className="hover:!text-danger"><Trash2 size={16} aria-hidden="true" /></IconButton>
              </div>
            )}
          </div>
          <UploadArea target={base?.name ?? null} onFiles={(files) => add(files, base?.id ?? null)} />
          <UploadList uploads={uploads} onRetry={retry} onRemove={remove} />
          {!shown && !k.failure && <div aria-busy="true" className="space-y-3"><Skeleton className="h-14" /><Skeleton className="h-14" /></div>}
          {shown?.length === 0 && uploads.length === 0 && <EmptyState icon={<FileText size={22} aria-hidden="true" />} title="No documents here yet">Upload a PDF. We’ll tell you when it is ready.</EmptyState>}
          {shown && shown.length > 0 && (
            <DocumentList documents={shown} busyId={busyId} onDelete={setDeleting}
              onProcess={(d) => void forDocument(d, () => k.processAgain(d.id))}
              onTakeOut={base ? (d) => void forDocument(d, () => k.removeFromBase(base.id, d.id), `Taken out of “${base.name}”`) : undefined} />
          )}
        </Card>
      </div>

      {dialog === 'create' && <BaseDialog base={null} onClose={close} onSave={async (values) => { const created = await k.createBase(values); close(); open(created.id) }} />}
      {dialog === 'edit' && base && <BaseDialog base={base} onClose={close} onSave={async (values) => { await k.updateBase(base.id, values); close() }} />}
      {dialog === 'add' && base && <AddDocumentsDialog base={base} candidates={addable} onClose={close} onAdd={async (ids) => { await k.addToBase(base.id, ids); close() }} />}
      {dialog === 'delete' && base && (
        <ConfirmDialog title="Delete this knowledge base?" body={`“${base.name}” will be deleted. Its documents stay under “All documents”.`} confirmLabel="Delete knowledge base" busy={busy} onCancel={close}
          onConfirm={async () => { setBusy(true); await run(async () => { await k.deleteBase(base.id); open(null) }, 'Knowledge base deleted'); setBusy(false); close() }} />
      )}
      {deleting && (
        <ConfirmDialog title="Delete this document?" body={`“${deleting.fileName}” will be deleted, also from your knowledge bases and chats. This can’t be undone.`} confirmLabel="Delete document" busy={busy} onCancel={() => setDeleting(null)}
          onConfirm={async () => { setBusy(true); await run(() => k.deleteDocument(deleting.id), 'Document deleted'); setBusy(false); setDeleting(null) }} />
      )}
    </Page>
  )
}
