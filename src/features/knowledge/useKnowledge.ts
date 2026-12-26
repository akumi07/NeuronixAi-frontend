import { useCallback, useEffect, useMemo, useState } from 'react'
import { useApi } from '../../api/call'
import { documentList, documentPhase, type DocumentRecord } from '../../api/contracts/documents'
import { knowledgeBase, knowledgeBaseList, type KnowledgeBase } from '../../api/contracts/knowledgeBases'
import { ENDPOINTS } from '../../api/endpoints'
import { describeFailure, isAborted, type Failure } from '../../api/failures'

const POLL_MS = 2500
const MOST = 100

interface Data {
  bases: KnowledgeBase[]
  /** All documents of the user. */
  all: DocumentRecord[]
  /** The documents of the open knowledge base; the same as `all` when none is open. */
  shown: DocumentRecord[]
  baseId: number | null
}

export function useKnowledge(baseId: number | null) {
  const call = useApi()
  const [data, setData] = useState<Data | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal, query: { size: MOST } }
    Promise.all([
      call(ENDPOINTS.knowledgeBases.list, { ...options, schema: knowledgeBaseList }),
      call(ENDPOINTS.documents.list, { ...options, schema: documentList }),
      baseId === null ? null : call(ENDPOINTS.knowledgeBases.documents, { ...options, params: baseId, schema: documentList }),
    ]).then(
      ([bases, all, inBase]) => { setData({ bases, all, shown: inBase ?? all, baseId }); setFailure(null) },
      (e) => { if (!isAborted(e)) setFailure(describeFailure(e)) },
    )
    return () => controller.abort()
  }, [call, baseId, version])

  const refresh = useCallback(() => setVersion((n) => n + 1), [])

  const working = data?.all.some((d) => documentPhase(d.status) === 'processing') ?? false
  useEffect(() => {
    if (!working) return
    const timer = window.setInterval(refresh, POLL_MS)
    return () => window.clearInterval(timer)
  }, [working, refresh])

  const actions = useMemo(() => {
    const then = async <T,>(work: Promise<T>) => { const result = await work; refresh(); return result }
    return {
      createBase: (body: { name: string; description: string }) => then(call(ENDPOINTS.knowledgeBases.create, { body, schema: knowledgeBase })),
      updateBase: (id: number, body: { name: string; description: string }) => then(call(ENDPOINTS.knowledgeBases.update, { params: id, body, schema: knowledgeBase })),
      deleteBase: (id: number) => then(call(ENDPOINTS.knowledgeBases.remove, { params: id })),
      addToBase: (id: number, documentIds: number[]) =>
        then(Promise.all(documentIds.map((documentId) => call(ENDPOINTS.knowledgeBases.addDocument, { params: { id, documentId } })))),
      removeFromBase: (id: number, documentId: number) => then(call(ENDPOINTS.knowledgeBases.removeDocument, { params: { id, documentId } })),
      processAgain: (id: number) => then(call(ENDPOINTS.documents.process, { params: id })),
      deleteDocument: (id: number) => then(call(ENDPOINTS.documents.remove, { params: id })),
    }
  }, [call, refresh])

  return { data: data?.baseId === baseId ? data : null, bases: data?.bases ?? null, failure, refresh, ...actions }
}
export type Knowledge = ReturnType<typeof useKnowledge>
