import { useRef, useState } from 'react'
import { FileUp, RotateCw, X } from 'lucide-react'
import { Button, IconButton } from '../../../components/ui/Button'
import { formatBytes, MAX_FILE_BYTES } from '../lib/validateFile'
import type { Upload } from '../useUploads'

export function UploadArea({ target, onFiles }: { target: string | null; onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const pick = (files: FileList | null) => {
    if (files?.length) onFiles([...files])
    if (input.current) input.current.value = '' // so the same file can be chosen again
  }
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files) }}
      className={`flex flex-wrap items-center gap-4 rounded-2xl border-2 border-dashed p-5 transition ${dragging ? 'border-violet bg-violet/5' : 'border-line'}`}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-violet/10 text-violet"><FileUp size={21} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1 basis-52">
        <p className="break-words font-semibold">{target ? `Drop PDFs here to add them to “${target}”` : 'Drop your PDFs here'}</p>
        <p className="text-sm text-muted">Several at once, up to {formatBytes(MAX_FILE_BYTES)} each</p>
      </div>
      <Button variant="primary" onClick={() => input.current?.click()}>Choose files</Button>
      <input ref={input} type="file" multiple accept=".pdf,application/pdf" aria-label="Choose PDF files" tabIndex={-1} onChange={(e) => pick(e.target.files)} className="sr-only" />
    </div>
  )
}

export function UploadList({ uploads, onRetry, onRemove }: { uploads: Upload[]; onRetry: (key: number) => void; onRemove: (key: number) => void }) {
  if (uploads.length === 0) return null
  return (
    <ul aria-label="Uploads" className="divide-y divide-line rounded-2xl border border-line">
      {uploads.map((u) => {
        const percent = Math.round(u.progress * 100)
        return (
          <li key={u.key} className="flex items-center gap-3 px-4 py-2.5 text-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{u.file.name}</p>
              {u.state === 'failed' && <p role="alert" className="text-danger">{u.problem}</p>}
              {u.state === 'waiting' && <p className="text-muted">Waiting</p>}
              {u.state === 'sending' && (
                <div role="progressbar" aria-label={`Upload of ${u.file.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-violet transition-[width]" style={{ width: `${percent}%` }} />
                </div>
              )}
            </div>
            {u.state === 'sending' && <span className="text-xs text-muted">{percent === 100 ? 'Saving…' : `${percent}%`}</span>}
            {u.state === 'failed' && <Button size="sm" onClick={() => onRetry(u.key)}><RotateCw size={13} aria-hidden="true" /> Try again</Button>}
            {u.state !== 'sending' && <IconButton label={`Remove ${u.file.name} from the list`} onClick={() => onRemove(u.key)}><X size={15} aria-hidden="true" /></IconButton>}
          </li>
        )
      })}
    </ul>
  )
}
