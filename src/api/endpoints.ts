export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface Endpoint<P = void> {
  readonly method: HttpMethod
  readonly auth: 'public' | 'bearer'
  readonly path: (params: P) => string
  readonly timeoutMs?: number
}

const ep = <P = void>(method: HttpMethod, auth: Endpoint['auth'], path: (p: P) => string, extra: { timeoutMs?: number } = {}): Endpoint<P> =>
  ({ method, auth, path, ...extra })

const V1 = '/api/v1'

/** Every endpoint of the Spring Boot backend that the app uses. The browser talks to nothing else. */
export const ENDPOINTS = {
  auth: {
    login: ep('POST', 'public', () => `${V1}/auth/login`),
    register: ep('POST', 'public', () => `${V1}/auth/register`),
    logout: ep('POST', 'bearer', () => `${V1}/auth/logout`),
    refresh: ep('POST', 'public', () => `${V1}/auth/refresh`),
    changePassword: ep('POST', 'bearer', () => `${V1}/auth/change-password`),
    verifyEmailOtp: ep('POST', 'public', () => `${V1}/auth/verify-email-otp`),
    resendOtp: ep('POST', 'public', () => `${V1}/auth/resend-otp`),
    forgotRequest: ep('POST', 'public', () => `${V1}/auth/forgot-password/request`),
    forgotVerifyOtp: ep('POST', 'public', () => `${V1}/auth/forgot-password/verify-otp`),
    forgotReset: ep('POST', 'public', () => `${V1}/auth/forgot-password/reset`),
  },
  users: {
    me: ep('GET', 'bearer', () => `${V1}/users/me`),
    deleteData: ep('DELETE', 'bearer', () => `${V1}/users/me/data`),
  },
  conversations: {
    list: ep('GET', 'bearer', () => `${V1}/conversations`),
    messages: ep<number>('GET', 'bearer', (id) => `${V1}/conversations/${id}/messages`),
    remove: ep<number>('DELETE', 'bearer', (id) => `${V1}/conversations/${id}`),
    rename: ep<number>('PATCH', 'bearer', (id) => `${V1}/conversations/${id}`),
    attachments: ep<number>('GET', 'bearer', (id) => `${V1}/conversations/${id}/attachments`),
    stop: ep<number>('POST', 'bearer', (id) => `${V1}/conversations/${id}/stop`),
  },
  chat: {
    stream: ep('POST', 'bearer', () => `${V1}/chat/stream`),
    continue: ep<number>('POST', 'bearer', (id) => `${V1}/chat/${id}/continue`),
  },
  knowledgeBases: {
    list: ep('GET', 'bearer', () => `${V1}/knowledge-bases`),
    create: ep('POST', 'bearer', () => `${V1}/knowledge-bases`),
    update: ep<number>('PUT', 'bearer', (id) => `${V1}/knowledge-bases/${id}`),
    remove: ep<number>('DELETE', 'bearer', (id) => `${V1}/knowledge-bases/${id}`),
    documents: ep<number>('GET', 'bearer', (id) => `${V1}/knowledge-bases/${id}/documents`),
    addDocument: ep<{ id: number; documentId: number }>('PUT', 'bearer', ({ id, documentId }) => `${V1}/knowledge-bases/${id}/documents/${documentId}`),
    removeDocument: ep<{ id: number; documentId: number }>('DELETE', 'bearer', ({ id, documentId }) => `${V1}/knowledge-bases/${id}/documents/${documentId}`),
  },
  documents: {
    upload: ep('POST', 'bearer', () => `${V1}/documents`, { timeoutMs: 60_000 }),
    list: ep('GET', 'bearer', () => `${V1}/documents`),
    remove: ep<number>('DELETE', 'bearer', (id) => `${V1}/documents/${id}`),
    process: ep<number>('POST', 'bearer', (id) => `${V1}/documents/${id}/process`),
  },
  usage: ep('GET', 'bearer', () => `${V1}/usage`),
  notifications: {
    list: ep('GET', 'bearer', () => `${V1}/notifications`),
    unreadCount: ep('GET', 'bearer', () => `${V1}/notifications/unread-count`),
    read: ep('POST', 'bearer', () => `${V1}/notifications/read`),
    preferences: ep('GET', 'bearer', () => `${V1}/notifications/preferences`),
    changePreferences: ep('PUT', 'bearer', () => `${V1}/notifications/preferences`),
    stream: ep('GET', 'bearer', () => `${V1}/notifications/stream`),
  },
} as const
