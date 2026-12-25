import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { documentPhase, type DocumentPhase } from '../../../api/contracts/documents'
import { ApiError, effectiveStatus, isApiError } from '../../../api/errors'
import { getSelectedDocuments, setSelectedDocuments } from '../../../lib/documentSelection'
import { describeFailure, isAborted, type Failure } from '../../dashboard/api/failures'
import { useDocumentApi, type DocumentRecord } from '../api/documentApi'
import { validatePdf } from '../lib/validateFile'

const POLL_MS = 2500

function describeUploadFailure(e: unknown): Failure {
  if (isApiError(e) && e.kind === 'http' && !e.code?.startsWith('DOCUMENT_')) {
    const status = effectiveStatus(e)
    if (status === 413) return { title: 'File too large', message: 'The server rejected this file because it exceeds its size limit.', category: 'validation' }
    if (status === 400 || status === 415) return { title: 'Upload failed', message: 'The server couldn’t accept this file. Make sure it is a valid PDF and try again.', category: 'validation' }
  }
  return describeFailure(e)
}

export type ListState = { phase: 'loading' } | { phase: 'ready' } | { phase: 'error'; failure: Failure }
export interface ProcessState { running: boolean; failure: Failure | null }
export interface AskState { phase: 'idle' | 'loading' | 'ready' | 'error'; answer?: string; failure?: Failure; question?: string }
export interface Displayed extends DocumentRecord { phase: DocumentPhase }

/** Knowledge screen state. The document list and every status come from the backend; nothing is inferred. */
export function useKnowledge(email: string) {
  const api = useDocumentApi()
  const [list, setList] = useState<ListState>({ phase: 'loading' })
  const [records, setRecords] = useState<DocumentRecord[]>([])
  const [process, setProcess] = useState<Record<string, ProcessState>>({})
  const [uploading, setUploading] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [invalid, setInvalid] = useState<string | null>(null)
  const [uploadFailure, setUploadFailure] = useState<Failure | null>(null)
  const [uploadNote, setUploadNote] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(() => new Set(getSelectedDocuments(email).map((d) => d.id)))
  const [deleteFailure, setDeleteFailure] = useState<Failure | null>(null)
  const [ask, setAsk] = useState<AskState>({ phase: 'idle' })
  const [attempt, setAttempt] = useState(0)
  const inflight = useRef<AbortController | null>(null)

  const refreshList = useCallback((signal?: AbortSignal) => {
    api.list(signal).then(
      (docs) => { setRecords(docs); setList({ phase: 'ready' }) },
      (e) => { if (!isAborted(e)) setList({ phase: 'error', failure: describeFailure(e) }) },
    )
  }, [api])

  useEffect(() => {
    const c = new AbortController()
    refreshList(c.signal)
    return () => c.abort()
  }, [refreshList, attempt])

  useEffect(() => () => inflight.current?.abort(), [])

  // While the backend is working on a document, re-read the list so the real status appears.
  const anyProcessing = records.some((d) => documentPhase(d.status) === 'processing')
  useEffect(() => {
    if (!anyProcessing || list.phase !== 'ready') return
    const id = window.setInterval(() => refreshList(), POLL_MS)
    return () => window.clearInterval(id)
  }, [anyProcessing, list.phase, refreshList])

  const recheckList = useCallback(() => { setList({ phase: 'loading' }); setAttempt((n) => n + 1) }, [])

  const docs: Displayed[] = useMemo(() => records.map((d) => ({ ...d, phase: documentPhase(d.status) })), [records])

  // Share the chosen documents with the workspace (in memory, account-bound).
  useEffect(() => {
    if (list.phase !== 'ready') return // don't overwrite the shared selection before we know which documents exist
    setSelectedDocuments(email, docs.filter((d) => selected.has(d.id)).map((d) => ({ id: d.id, name: d.fileName })))
  }, [email, docs, selected, list.phase])

  const toggleSelected = useCallback((id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n }), [])

  const showRecord = useCallback((doc: DocumentRecord) => setRecords((all) =>
    all.some((d) => d.id === doc.id) ? all.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...all]), [])

  const choose = useCallback(async (file: File) => {
    setInvalid(null); setUploadFailure(null); setUploadNote(null)
    const check = await validatePdf(file)
    if (!check.ok) { setInvalid(check.message); return }
    const controller = new AbortController()
    inflight.current = controller
    setUploading(file.name); setProgress(0)
    try {
      const doc = await api.upload(file, { signal: controller.signal, onProgress: setProgress })
      if (records.some((d) => d.id === doc.id)) setUploadNote(`You already have this file as “${doc.fileName}”, so no copy was made.`)
      showRecord(doc)
    } catch (e) {
      if (!(e instanceof ApiError && e.kind === 'aborted')) setUploadFailure(describeUploadFailure(e))
    } finally {
      setUploading(null); setProgress(null); inflight.current = null
    }
  }, [api, records, showRecord])

  const processDocument = useCallback(async (id: string) => {
    setProcess((m) => ({ ...m, [id]: { running: true, failure: null } }))
    let failure: Failure | null = null
    try {
      showRecord(await api.process(id))
    } catch (e) {
      failure = describeFailure(e)
      refreshList()
    }
    setProcess((m) => ({ ...m, [id]: { running: false, failure } }))
  }, [api, refreshList, showRecord])

  const deleteDocument = useCallback(async (id: string): Promise<boolean> => {
    setDeleteFailure(null)
    try {
      await api.remove(id)
    } catch (e) {
      const alreadyGone = isApiError(e) && e.code === 'DOCUMENT_NOT_FOUND'
      if (!alreadyGone) { setDeleteFailure(describeFailure(e)); return false }
    }
    setRecords((all) => all.filter((d) => d.id !== id))
    setSelected((s) => { const n = new Set(s); n.delete(id); return n })
    return true
  }, [api])

  const askDocument = useCallback(async (id: string, question: string, topK: number) => {
    setAsk({ phase: 'loading', question })
    const controller = new AbortController()
    inflight.current = controller
    try {
      setAsk({ phase: 'ready', answer: await api.askTest(id, question, topK, controller.signal), question })
    } catch (e) {
      if (!isAborted(e)) setAsk({ phase: 'error', question, failure: describeFailure(e) })
    } finally {
      inflight.current = null
    }
  }, [api])

  return {
    list, docs, recheckList,
    uploading, progress, invalid, uploadFailure, uploadNote, choose,
    selected, toggleSelected,
    process, processDocument,
    deleteDocument, deleteFailure,
    ask, askDocument, resetAsk: () => setAsk({ phase: 'idle' }),
  }
}
export type KnowledgeApi = ReturnType<typeof useKnowledge>
