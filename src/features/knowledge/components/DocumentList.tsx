import { FileText, FolderMinus, Loader2, RotateCw, Trash2 } from 'lucide-react'
import { documentPhase, type DocumentPhase, type DocumentRecord } from '../../../api/contracts/documents'
import { Button, IconButton } from '../../../components/ui/Button'
import { Badge } from '../../../components/ui/Surface'
import { formatDay } from '../../../lib/formatDate'
import { formatBytes } from '../lib/validateFile'

const PHASE: Record<DocumentPhase, { label: string; tone: 'neutral' | 'warning' | 'success' | 'danger' }> = {
  uploaded: { label: 'Not processed', tone: 'neutral' },
  processing: { label: 'Processing', tone: 'warning' },
  ready: { label: 'Ready', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  unknown: { label: 'Unknown', tone: 'neutral' },
}

interface Props {
  documents: DocumentRecord[]
  /** The document an action is running for. */
  busyId: number | null
  onProcess: (d: DocumentRecord) => void
  onDelete: (d: DocumentRecord) => void
  /** Only inside a knowledge base. */
  onTakeOut?: (d: DocumentRecord) => void
}

export function DocumentList({ documents, busyId, onProcess, onDelete, onTakeOut }: Props) {
  return (
    <ul aria-label="Documents" className="divide-y divide-line">
      {documents.map((d) => {
        const phase = documentPhase(d.status)
        const busy = busyId === d.id
        const facts = [formatBytes(d.fileSize), d.pageCount && `${d.pageCount} ${d.pageCount === 1 ? 'page' : 'pages'}`, formatDay(d.createdAt)]
        return (
          <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet/10 text-violet"><FileText size={18} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1 basis-40">
              <p className="truncate font-semibold" title={d.fileName}>{d.fileName}</p>
              <p className="text-xs text-muted">{facts.filter(Boolean).join(' · ')}</p>
              {phase === 'failed' && d.failureReason && <p className="mt-0.5 text-xs text-danger">{d.failureReason}</p>}
            </div>
            <Badge tone={PHASE[phase].tone}>{phase === 'processing' && <Loader2 size={12} className="animate-spin" aria-hidden="true" />}{PHASE[phase].label}</Badge>
            <div className="flex items-center">
              {(phase === 'failed' || phase === 'uploaded') && <Button size="sm" busy={busy} onClick={() => onProcess(d)}>{!busy && <RotateCw size={13} aria-hidden="true" />}{phase === 'failed' ? 'Try again' : 'Process'}</Button>}
              {onTakeOut && <IconButton label={`Take ${d.fileName} out of this knowledge base`} disabled={busy} onClick={() => onTakeOut(d)}><FolderMinus size={16} aria-hidden="true" /></IconButton>}
              <IconButton label={`Delete ${d.fileName}`} disabled={busy} onClick={() => onDelete(d)} className="hover:!text-danger"><Trash2 size={16} aria-hidden="true" /></IconButton>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
