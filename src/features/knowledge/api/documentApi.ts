import { useMemo } from 'react'
import { parseResponse, useApi } from '../../../api/call'
import { documentList, documentRecord, type DocumentRecord } from '../../../api/contracts/documents'
import { ENDPOINTS } from '../../../api/endpoints'
import { useAuth } from '../../auth/context/AuthContext'

export type { DocumentRecord }

export function useDocumentApi() {
  const call = useApi()
  const { authedUpload } = useAuth()
  return useMemo(() => ({
    upload: async (file: File, o: { signal?: AbortSignal; onProgress?: (fraction: number) => void }): Promise<DocumentRecord> => {
      const form = new FormData()
      form.append('file', file)
      const raw = await authedUpload<unknown>(ENDPOINTS.documents.upload.path(), form, { ...o, timeoutMs: ENDPOINTS.documents.upload.timeoutMs })
      return parseResponse(documentRecord, raw)
    },
    list: (signal?: AbortSignal) => call(ENDPOINTS.documents.list, { signal, schema: documentList }),
    remove: (id: string) => call(ENDPOINTS.documents.remove, { params: id }),
    process: (id: string) => call(ENDPOINTS.documents.process, { params: id, schema: documentRecord }),
  }), [call, authedUpload])
}
