import { ApiError } from './errors'
import { normalizeError, type ErrorCategory } from './normalize'

export interface Failure {
  title: string
  message: string
  category?: ErrorCategory
}

/** Safe, generic copy for failed calls (see src/api/normalize.ts). Server text and record data are never shown. */
export function describeFailure(error: unknown): Failure {
  const n = normalizeError(error)
  return { title: n.title, message: n.message, category: n.category }
}

export const isAborted = (e: unknown) => e instanceof ApiError && e.kind === 'aborted'
