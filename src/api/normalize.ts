import { isApiError } from './errors'

export type ErrorCategory =
  | 'network' | 'timeout' | 'aborted' | 'malformed'
  | 'auth' | 'validation' | 'forbidden' | 'not_found' | 'method_not_allowed'
  | 'conflict' | 'rate_limited' | 'server' | 'bad_gateway' | 'service_unavailable'

export function categorize(error: unknown): ErrorCategory {
  if (!isApiError(error)) return 'server'
  if (error.kind !== 'http') return error.kind
  const status = error.status
  if (status === 401) return 'auth'
  if (status === 400 || status === 422) return 'validation'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not_found'
  if (status === 405) return 'method_not_allowed'
  if (status === 409) return 'conflict'
  if (status === 429) return 'rate_limited'
  if (status === 502 || status === 504) return 'bad_gateway'
  if (status === 503) return 'service_unavailable'
  return 'server'
}

export interface NormalizedError {
  category: ErrorCategory
  code?: string
  title: string
  message: string
  retryAfterSeconds?: number
}

const COPY: Record<ErrorCategory, { title: string; message: string }> = {
  network: { title: 'Can’t reach NeuronixAI', message: 'Check your connection and try again.' },
  timeout: { title: 'That took too long', message: 'The server didn’t respond in time.' },
  aborted: { title: 'Request cancelled', message: 'The request was cancelled.' },
  malformed: { title: 'Unexpected response', message: 'The server sent a response this app couldn’t understand.' },
  auth: { title: 'Please sign in again', message: 'Your session is no longer valid.' },
  validation: { title: 'Check your input', message: 'The server couldn’t accept that request.' },
  forbidden: { title: 'No permission', message: 'Your account isn’t allowed to do that.' },
  not_found: { title: 'Not found', message: 'That item is no longer available.' },
  method_not_allowed: { title: 'Not supported', message: 'The server doesn’t support that action.' },
  conflict: { title: 'Conflict', message: 'That conflicts with the current state. Refresh and try again.' },
  rate_limited: { title: 'Too many requests', message: 'Please wait a moment and try again.' },
  server: { title: 'Something went wrong on our side', message: 'Please try again in a moment.' },
  bad_gateway: { title: 'Service unavailable', message: 'An upstream service didn’t respond. Please try again shortly.' },
  service_unavailable: { title: 'Temporarily unavailable', message: 'The service is busy or restarting. Please try again shortly.' },
}

/** Copy for the codes of the backend. Unknown codes fall back to the category copy. */
const CODE_COPY: Record<string, { title: string; message: string }> = {
  DOCUMENT_NOT_FOUND: { title: 'Document not found', message: 'That document no longer exists or isn’t available to you.' },
  DOCUMENT_ALREADY_PROCESSED: { title: 'Already processed', message: 'This document has already been processed.' },
  DOCUMENT_BEING_PROCESSED: { title: 'Already in progress', message: 'This document is already being processed. We’ll tell you when it is ready.' },
  DOCUMENT_LIMIT_REACHED: { title: 'Document limit reached', message: 'Delete a document you no longer need, then try again.' },
  CONVERSATION_BUSY: { title: 'Still answering', message: 'The last message in this chat is still being answered. Wait for it, or stop it.' },
  TOO_MANY_RUNNING_TASKS: { title: 'Three tasks are running', message: 'Wait until one of them is finished, then send this again.' },
  DOCUMENTS_NOT_READY: { title: 'Your documents aren’t ready', message: 'None of the attached documents can be searched yet. Wait until one is ready, or remove them.' },
  DOCUMENTS_UNAVAILABLE: { title: 'Can’t read your documents', message: 'Searching your documents didn’t work. Please try again in a moment.' },
  AI_UNAVAILABLE: { title: 'The AI service isn’t available', message: 'Nothing was changed. Please try again in a few minutes.' },
  AGENTS_TURNED_OFF: { title: 'Agents are turned off', message: 'This server only offers simple chat. Choose “Auto” and remove attachments.' },
  TURN_TIMEOUT: { title: 'That took too long', message: 'The agents didn’t finish in time. Try a smaller task.' },
  TURN_LIMIT_REACHED: { title: 'This task is too big for one message', message: 'Split it into smaller parts and send them one after another.' },
  DAILY_LIMIT_REACHED: { title: 'Daily limit reached', message: 'You have used all your AI tokens for today.' },
  KNOWLEDGE_BASE_NOT_FOUND: { title: 'Knowledge base not found', message: 'That knowledge base no longer exists.' },
  KNOWLEDGE_BASE_NAME_TAKEN: { title: 'Name already used', message: 'You already have a knowledge base with this name.' },
  KNOWLEDGE_BASE_LIMIT_REACHED: { title: 'Limit reached', message: 'Delete a knowledge base you no longer need, then try again.' },
  FILE_TOO_LARGE: { title: 'File too large', message: 'This file is bigger than the server accepts.' },
  STORAGE_UNAVAILABLE: { title: 'File storage isn’t available', message: 'Please try again in a few minutes.' },
  CONVERSATION_NOT_FOUND: { title: 'Conversation not found', message: 'That conversation no longer exists or isn’t available to you.' },
}

/** 40 seconds, 5 minutes, 3 hours. Rounded up, so that trying again then works. */
export function waitingTime(seconds: number): string {
  const [n, unit] = seconds < 90 ? [seconds, 'second'] : seconds < 5400 ? [Math.ceil(seconds / 60), 'minute'] : [Math.ceil(seconds / 3600), 'hour']
  return `${n} ${unit}${n === 1 ? '' : 's'}`
}

/** Safe, user-facing description. Server prose, stack traces, SQL or provider details are never included. */
export function normalizeError(error: unknown): NormalizedError {
  const category = categorize(error)
  const base = COPY[category]
  const api = isApiError(error) ? error : null
  let message = base.message
  let title = base.title
  const coded = api?.code ? CODE_COPY[api.code] : undefined
  if (coded) { title = coded.title; message = coded.message }
  if (category === 'rate_limited' && api?.retryAfterSeconds) message = `${coded ? `${coded.message} ` : ''}Try again in ${waitingTime(api.retryAfterSeconds)}.`
  return { category, code: api?.code, title, message, retryAfterSeconds: api?.retryAfterSeconds }
}

/** Categories where retrying later can succeed without the user changing anything. */
export const isTransient = (c: ErrorCategory) => c === 'network' || c === 'timeout' || c === 'bad_gateway' || c === 'service_unavailable' || c === 'rate_limited'
