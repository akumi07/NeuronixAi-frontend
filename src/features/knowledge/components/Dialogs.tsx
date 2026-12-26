import { useState } from 'react'
import type { DocumentRecord } from '../../../api/contracts/documents'
import type { KnowledgeBase } from '../../../api/contracts/knowledgeBases'
import { describeFailure, type Failure } from '../../../api/failures'
import { Button } from '../../../components/ui/Button'
import { TextField } from '../../../components/ui/Field'
import { Modal } from '../../../components/ui/Modal'
import { ErrorNotice } from '../../../components/ui/State'

/** Runs the action of a dialog. When it fails, the dialog stays open and shows why. */
function useAction() {
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setFailure(null)
    try { await action() } catch (e) { setFailure(describeFailure(e)); setBusy(false) }
  }
  return { busy, failure, run }
}

interface BaseDialogProps {
  /** null creates a new one. */
  base: KnowledgeBase | null
  onSave: (values: { name: string; description: string }) => Promise<unknown>
  onClose: () => void
}

export function BaseDialog({ base, onSave, onClose }: BaseDialogProps) {
  const [name, setName] = useState(base?.name ?? '')
  const [description, setDescription] = useState(base?.description ?? '')
  const { busy, failure, run } = useAction()
  const save = () => { if (name.trim()) void run(() => onSave({ name: name.trim(), description: description.trim() })) }
  return (
    <Modal title={base ? 'Edit knowledge base' : 'New knowledge base'} busy={busy} onClose={onClose} footer={(
      <>
        <Button disabled={busy} onClick={onClose}>Cancel</Button>
        <Button variant="primary" busy={busy} disabled={!name.trim()} onClick={save}>{base ? 'Save' : 'Create'}</Button>
      </>
    )}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save() }}>
        <TextField label="Name" data-autofocus maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Description (optional)" maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
        <button type="submit" hidden />
        {failure && <ErrorNotice failure={failure} />}
      </form>
    </Modal>
  )
}

export function AddDocumentsDialog({ base, candidates, onAdd, onClose }: { base: KnowledgeBase; candidates: DocumentRecord[]; onAdd: (ids: number[]) => Promise<unknown>; onClose: () => void }) {
  const [chosen, setChosen] = useState<number[]>([])
  const { busy, failure, run } = useAction()
  return (
    <Modal title={`Add documents to “${base.name}”`} wide busy={busy} onClose={onClose} footer={(
      <>
        <Button disabled={busy} onClick={onClose}>Cancel</Button>
        <Button variant="primary" busy={busy} disabled={chosen.length === 0} onClick={() => void run(() => onAdd(chosen))}>Add {chosen.length || ''}</Button>
      </>
    )}>
      {candidates.map((d) => (
        <label key={d.id} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-canvas">
          <input type="checkbox" className="size-4 accent-brand" checked={chosen.includes(d.id)} onChange={() => setChosen(chosen.includes(d.id) ? chosen.filter((x) => x !== d.id) : [...chosen, d.id])} />
          <span className="min-w-0 truncate text-sm font-semibold">{d.fileName}</span>
        </label>
      ))}
      {failure && <ErrorNotice failure={failure} />}
    </Modal>
  )
}
