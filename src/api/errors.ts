export type ApiErrorKind = 'network' | 'timeout' | 'aborted' | 'malformed' | 'http'

export interface ApiErrorExtra {
  /** Stable machine-readable code from the backend error body (e.g. DOCUMENT_NOT_FOUND). Server prose is never kept. */
  code?: string
  retryAfterSeconds?: number
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number
  readonly code?: string
  readonly retryAfterSeconds?: number
  constructor(kind: ApiErrorKind, status = 0, extra: ApiErrorExtra = {}) {
    super(kind === 'http' ? `HTTP ${status}` : kind) // deliberately excludes server-supplied text
    this.kind = kind
    this.status = status
    this.code = extra.code
    this.retryAfterSeconds = extra.retryAfterSeconds
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError
