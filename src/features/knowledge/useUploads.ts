import { useCallback, useEffect, useRef, useState } from 'react'
import { parseResponse } from '../../api/call'
import { documentRecord } from '../../api/contracts/documents'
import { ENDPOINTS } from '../../api/endpoints'
import { describeFailure, isAborted } from '../../api/failures'
import { useAuth } from '../auth/context/AuthContext'
import { validatePdf } from './lib/validateFile'

const AT_ONCE = 2

export interface Upload {
  key: number
  file: File
  knowledgeBaseId: number | null
  state: 'waiting' | 'sending' | 'failed'
  /** From 0 to 1. */
  progress: number
  problem?: string
}

/** Sends chosen files, two at a time. A finished file leaves the list, because it is then among the documents. */
export function useUploads(onStored: () => void) {
  const { authedUpload } = useAuth()
  const [uploads, setUploads] = useState<Upload[]>([])
  const nextKey = useRef(1)
  const started = useRef(new Set<number>())
  const leave = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    leave.current = controller
    return () => controller.abort()
  }, [])

  const change = useCallback((key: number, next: Partial<Upload>) =>
    setUploads((all) => all.map((u) => (u.key === key ? { ...u, ...next } : u))), [])
  const remove = useCallback((key: number) => setUploads((all) => all.filter((u) => u.key !== key)), [])

  const send = useCallback(async ({ key, file, knowledgeBaseId }: Upload) => {
    const check = await validatePdf(file)
    if (!check.ok) { change(key, { state: 'failed', problem: check.message }); return }
    const form = new FormData()
    form.append('file', file)
    try {
      const path = `${ENDPOINTS.documents.upload.path()}${knowledgeBaseId === null ? '' : `?knowledgeBaseId=${knowledgeBaseId}`}`
      parseResponse(documentRecord, await authedUpload<unknown>(path, form, {
        signal: leave.current?.signal, timeoutMs: ENDPOINTS.documents.upload.timeoutMs, onProgress: (progress) => change(key, { progress }),
      }))
      remove(key)
      onStored()
    } catch (e) {
      if (!isAborted(e)) change(key, { state: 'failed', problem: describeFailure(e).message })
    }
  }, [authedUpload, change, remove, onStored])

  useEffect(() => {
    const free = AT_ONCE - uploads.filter((u) => u.state === 'sending').length
    for (const upload of uploads.filter((u) => u.state === 'waiting' && !started.current.has(u.key)).slice(0, free)) {
      started.current.add(upload.key)
      change(upload.key, { state: 'sending', progress: 0 })
      void send(upload)
    }
  }, [uploads, change, send])

  const add = useCallback((files: File[], knowledgeBaseId: number | null) =>
    setUploads((all) => [...all, ...files.map((file): Upload => ({ key: nextKey.current++, file, knowledgeBaseId, state: 'waiting', progress: 0 }))]), [])
  const retry = useCallback((key: number) => { started.current.delete(key); change(key, { state: 'waiting', problem: undefined }) }, [change])

  return { uploads, add, retry, remove }
}
