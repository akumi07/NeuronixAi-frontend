import { useRef, useState } from 'react'
import { FileUp, Loader2 } from 'lucide-react'
import type { Failure } from '../../dashboard/api/failures'
import { ErrorNotice } from '../../dashboard/components/StateViews'
import { MAX_FILE_BYTES, formatBytes } from '../lib/validateFile'

interface Props {
  uploading: string | null
  progress: number | null
  invalid: string | null
  failure: Failure | null
  note: string | null
  onChoose: (file: File) => void
}

export function UploadPanel({ uploading, progress, invalid, failure, note, onChoose }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const busy = uploading !== null

  const pick = (files: FileList | null) => {
    const f = files?.[0]
    if (f && !busy) onChoose(f)
    if (input.current) input.current.value = '' // allow re-selecting the same file
  }

  return (
    <section aria-label="Upload a document" className="rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6">
      <h2 className="font-display text-xl font-bold">Upload a PDF</h2>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files) }}
        className={`mt-4 rounded-2xl border-2 border-dashed p-8 text-center transition ${dragging ? 'border-violet bg-violet/5' : 'border-line bg-canvas'}`}
      >
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-mint/20 text-success">
          {busy ? <Loader2 size={22} className="animate-spin" aria-hidden="true" /> : <FileUp size={22} aria-hidden="true" />}
        </span>
        <p className="mt-3 font-semibold">{busy ? `Uploading ${uploading}…` : 'Drag a PDF here, or'}</p>
        {busy && progress !== null && (
          <div className="mx-auto mt-3 max-w-xs" role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gradient-to-r from-violet to-blue transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            <p className="mt-1 text-xs text-muted">{progress >= 1 ? 'Sent. Waiting for the server to confirm…' : `${Math.round(progress * 100)}% sent`}</p>
          </div>
        )}
        <label className={`mt-3 inline-block cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold shadow-sm hover:border-violet/40 hover:text-violet focus-within:ring-4 focus-within:ring-violet/15 ${busy ? 'pointer-events-none opacity-60' : ''}`}>
          Choose file
          <input ref={input} type="file" accept=".pdf,application/pdf" disabled={busy} onChange={(e) => pick(e.target.files)} className="sr-only" />
        </label>
        <p className="mt-3 text-xs text-muted">PDF only · up to {formatBytes(MAX_FILE_BYTES)} here. These checks are for convenience; the server decides what it accepts.</p>
      </div>

      <div className="mt-4 space-y-3" aria-live="polite">
        {invalid && <ErrorNotice failure={{ title: 'This file can’t be uploaded', message: invalid }} />}
        {failure && <ErrorNotice failure={failure} />}
        {note && <p className="rounded-2xl border border-line bg-canvas p-4 text-sm">{note}</p>}
      </div>
    </section>
  )
}
