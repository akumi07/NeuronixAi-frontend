import type { FeatureKey } from './availability'

/**
 * Central registry of every backend endpoint the frontend knows about.
 *   implemented    : exists in the Spring Boot source (verified by reading controllers/DTOs)
 *   proposed       : contract defined by the frontend; NOT implemented in the backend yet
 *   internal-test  : exists but is a development test route; never used in production builds
 */
export type ContractStatus = 'implemented' | 'proposed' | 'internal-test'
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface Endpoint<P = void> {
  readonly method: HttpMethod
  readonly auth: 'public' | 'bearer'
  readonly status: ContractStatus
  readonly path: (params: P) => string
  readonly feature?: FeatureKey
  readonly timeoutMs?: number
}

const ep = <P = void>(method: HttpMethod, auth: Endpoint['auth'], status: ContractStatus, path: (p: P) => string, extra: { feature?: FeatureKey; timeoutMs?: number } = {}): Endpoint<P> =>
  ({ method, auth, status, path, ...extra })

const V1 = '/api/v1'
const enc = encodeURIComponent

export const ENDPOINTS = {
  auth: {
    login: ep('POST', 'public', 'implemented', () => `${V1}/auth/login`),
    register: ep('POST', 'public', 'implemented', () => `${V1}/auth/register`),
    logout: ep('POST', 'bearer', 'implemented', () => `${V1}/auth/logout`),
    refresh: ep('POST', 'public', 'implemented', () => `${V1}/auth/refresh`),
    changePassword: ep('POST', 'bearer', 'implemented', () => `${V1}/auth/change-password`),
    verifyEmailOtp: ep('POST', 'public', 'implemented', () => `${V1}/auth/verify-email-otp`),
    resendOtp: ep('POST', 'public', 'implemented', () => `${V1}/auth/resend-otp`),
    forgotRequest: ep('POST', 'public', 'implemented', () => `${V1}/auth/forgot-password/request`),
    forgotVerifyOtp: ep('POST', 'public', 'implemented', () => `${V1}/auth/forgot-password/verify-otp`),
    forgotReset: ep('POST', 'public', 'implemented', () => `${V1}/auth/forgot-password/reset`),
  },
  users: {
    me: ep('GET', 'bearer', 'implemented', () => `${V1}/users/me`),
  },
  conversations: {
    list: ep('GET', 'bearer', 'implemented', () => `${V1}/conversations`),
    messages: ep<number>('GET', 'bearer', 'implemented', (id) => `${V1}/conversations/${id}/messages`),
    remove: ep<number>('DELETE', 'bearer', 'implemented', (id) => `${V1}/conversations/${id}`),
    rename: ep<number>('PATCH', 'bearer', 'implemented', (id) => `${V1}/conversations/${id}`),
    attachments: ep<number>('GET', 'bearer', 'implemented', (id) => `${V1}/conversations/${id}/attachments`),
    stop: ep<number>('POST', 'bearer', 'implemented', (id) => `${V1}/conversations/${id}/stop`),
    executions: ep<number>('GET', 'bearer', 'proposed', (id) => `${V1}/conversations/${id}/executions`, { feature: 'executions' }),
  },
  chat: {
    stream: ep('POST', 'bearer', 'implemented', () => `${V1}/chat/stream`),
    send: ep('POST', 'bearer', 'implemented', () => `${V1}/chat`, { timeoutMs: 90_000 }),
  },
  orchestrations: {
    start: ep('POST', 'bearer', 'proposed', () => `${V1}/orchestrations`, { feature: 'orchestration', timeoutMs: 30_000 }),
    get: ep<string>('GET', 'bearer', 'proposed', (id) => `${V1}/orchestrations/${enc(id)}`, { feature: 'orchestration' }),
    cancel: ep<string>('POST', 'bearer', 'proposed', (id) => `${V1}/orchestrations/${enc(id)}/cancel`, { feature: 'orchestration' }),
  },
  knowledgeBases: {
    list: ep('GET', 'bearer', 'implemented', () => `${V1}/knowledge-bases`),
  },
  documents: {
    upload: ep('POST', 'bearer', 'implemented', () => `${V1}/documents`, { timeoutMs: 60_000 }),
    list: ep('GET', 'bearer', 'implemented', () => `${V1}/documents`),
    remove: ep<string>('DELETE', 'bearer', 'implemented', (id) => `${V1}/documents/${enc(id)}`),
    process: ep<string>('POST', 'bearer', 'implemented', (id) => `${V1}/documents/${enc(id)}/process`),
  },
  /** Backend development test route. Used only when ENABLE_RAG_TEST_ENDPOINTS is on (dev builds). */
  ragTest: {
    ask: ep<string>('GET', 'bearer', 'internal-test', (id) => `${V1}/rag/test/documents/${enc(id)}/ask`, { timeoutMs: 90_000 }),
  },
  notifications: {
    list: ep('GET', 'bearer', 'implemented', () => `${V1}/notifications`),
    unreadCount: ep('GET', 'bearer', 'implemented', () => `${V1}/notifications/unread-count`),
    read: ep('POST', 'bearer', 'implemented', () => `${V1}/notifications/read`),
    preferences: ep('GET', 'bearer', 'implemented', () => `${V1}/notifications/preferences`),
    changePreferences: ep('PUT', 'bearer', 'implemented', () => `${V1}/notifications/preferences`),
    stream: ep('GET', 'bearer', 'implemented', () => `${V1}/notifications/stream`),
  },
  system: {
    health: ep('GET', 'public', 'implemented', () => '/actuator/health', { timeoutMs: 8000 }),
  },
} as const
