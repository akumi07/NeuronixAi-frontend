import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Library } from 'lucide-react'
import type { Attachments } from '../../../api/contracts/chat'
import { documentPhase } from '../../../api/contracts/documents'
import { Button } from '../../../components/ui/Button'
import { Modal } from '../../../components/ui/Modal'
import { Badge, EmptyState } from '../../../components/ui/Surface'
import { ErrorNotice, Skeleton } from '../../../components/ui/State'
import type { Library as LibraryState } from '../useLibrary'

const toggle = (ids: number[], id: number) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])
const ROW = 'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-canvas has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60'

export function AttachmentPicker({ library, value, onSave, onClose }: { library: LibraryState; value: Attachments; onSave: (value: Attachments) => void; onClose: () => void }) {
  const [chosen, setChosen] = useState(value)
  const { bases, documents, failure, retry } = library
  const loaded = bases && documents
  const count = chosen.documentIds.length + chosen.knowledgeBaseIds.length

  return (
    <Modal title="Which documents may the agents read?" wide onClose={onClose} footer={(
      <>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={() => onSave(chosen)}>{count === 0 ? 'Use no documents' : `Use ${count} selected`}</Button>
      </>
    )}>
      <p className="mb-4 text-sm text-muted">Your choice stays with this chat until you change it.</p>
      {failure && <ErrorNotice failure={failure} onRetry={retry} />}
      {!loaded && !failure && <div aria-busy="true" className="space-y-2"><Skeleton className="h-11" /><Skeleton className="h-11" /><Skeleton className="h-11" /></div>}
      {loaded && documents.length === 0 && (
        <EmptyState icon={<FileText size={22} aria-hidden="true" />} title="You have no documents yet" action={<Link to="/app/knowledge" className="font-semibold text-violet underline">Upload a PDF</Link>} />
      )}
      {loaded && documents.length > 0 && (
        <div className="space-y-5">
          {bases.length > 0 && (
            <fieldset>
              <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">Knowledge bases</legend>
              {bases.map((b) => (
                <label key={b.id} className={ROW}>
                  <input type="checkbox" className="size-4 accent-brand" checked={chosen.knowledgeBaseIds.includes(b.id)} onChange={() => setChosen({ ...chosen, knowledgeBaseIds: toggle(chosen.knowledgeBaseIds, b.id) })} />
                  <Library size={17} className="shrink-0 text-violet" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{b.name}</span>
                  <span className="text-xs text-muted">{b.readyDocumentCount} ready</span>
                </label>
              ))}
            </fieldset>
          )}
          <fieldset>
            <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">Documents</legend>
            {documents.map((d) => {
              const id = Number(d.id)
              const ready = documentPhase(d.status) === 'ready'
              const checked = chosen.documentIds.includes(id)
              return (
                <label key={d.id} className={ROW}>
                  <input type="checkbox" className="size-4 accent-brand" checked={checked} disabled={!ready && !checked} onChange={() => setChosen({ ...chosen, documentIds: toggle(chosen.documentIds, id) })} />
                  <FileText size={17} className="shrink-0 text-violet" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{d.fileName}</span>
                  {!ready && <Badge tone={documentPhase(d.status) === 'failed' ? 'danger' : 'warning'}>{documentPhase(d.status) === 'failed' ? 'Failed' : 'Not ready'}</Badge>}
                </label>
              )
            })}
          </fieldset>
        </div>
      )}
    </Modal>
  )
}
