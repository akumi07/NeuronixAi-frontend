import { useCallback, useEffect, useState } from 'react'
import { useApi } from '../../api/call'
import { documentList, type DocumentRecord } from '../../api/contracts/documents'
import { knowledgeBaseList, type KnowledgeBase } from '../../api/contracts/knowledgeBases'
import { ENDPOINTS } from '../../api/endpoints'
import { describeFailure, isAborted, type Failure } from '../../api/failures'

export interface Library {
  bases: KnowledgeBase[] | null
  documents: DocumentRecord[] | null
  failure: Failure | null
  retry: () => void
}

/** What a user can attach. Loads when it is needed, and again each time `needed` changes to true. */
export function useLibrary(needed: boolean): Library {
  const call = useApi()
  const [state, setState] = useState<Omit<Library, 'retry'>>({ bases: null, documents: null, failure: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!needed) return
    const controller = new AbortController()
    const { signal } = controller
    Promise.all([
      call(ENDPOINTS.knowledgeBases.list, { signal, query: { size: 100 }, schema: knowledgeBaseList }),
      call(ENDPOINTS.documents.list, { signal, schema: documentList }),
    ]).then(
      ([bases, documents]) => setState({ bases, documents, failure: null }),
      (e) => { if (!isAborted(e)) setState((old) => ({ ...old, failure: describeFailure(e) })) },
    )
    return () => controller.abort()
  }, [call, needed, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { ...state, retry }
}
