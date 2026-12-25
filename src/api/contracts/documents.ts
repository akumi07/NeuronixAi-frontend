import { z } from 'zod'

/** Documents as the backend returns them (docs/API_CONTRACT.md). */
const id = z.union([z.string(), z.number()]).transform(String)

export const documentRecord = z.object({
  id: id,
  fileName: z.string(),
  fileType: z.string().optional().default(''),
  fileSize: z.number().optional().default(0),
  status: z.string(),
  createdAt: z.string().optional().default(''),
  updatedAt: z.string().optional().default(''),
  pageCount: z.number().nullish(),
  chunkCount: z.number().optional(),
  failureReason: z.string().nullish(),
}).passthrough()
export type DocumentRecord = z.infer<typeof documentRecord>
export const documentList = z.array(documentRecord)

/** A status this app doesn't know is shown as "not confirmed" and never as ready. */
const PHASES: Readonly<Record<string, DocumentPhase>> = {
  UPLOADED: 'uploaded', QUEUED: 'processing', PROCESSING: 'processing', READY: 'ready', FAILED: 'failed',
}

export type DocumentPhase = 'uploaded' | 'processing' | 'ready' | 'failed' | 'unknown'
export const documentPhase = (status: string): DocumentPhase => PHASES[status] ?? 'unknown'
