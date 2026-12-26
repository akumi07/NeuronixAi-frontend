import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi } from '../api/authApi'
import { ApiError, apiRequest, apiStream, apiUpload, type HttpMethod } from '../api/httpClient'
import { readTokenEmail } from '../api/jwtExpiry'
import { SessionTokens } from './sessionTokens'
import { clearHandoffDraft } from '../../../lib/handoffDraft'
import { clearHeldExecution } from '../../../lib/executionHandoff'
import { clearSelectedDocuments } from '../../../lib/documentSelection'
import { clearAllAvailability } from '../../../api/availability'
import type { StreamEvent } from '../../../lib/eventStream'

/** Everything private or session-specific that lives outside React state. */
const clearPrivateMemory = () => { clearHandoffDraft(); clearHeldExecution(); clearSelectedDocuments(); clearAllAvailability() }

/**
 * The access token (15 minutes) lives in memory only. The refresh token is in an HttpOnly cookie that this code cannot
 * read, and brings the session back after a page reload.
 *
 * SESSION_HINT only remembers that a session may exist, so visitors who never signed in don't trigger a refresh call.
 */
const SESSION_HINT = 'neuronix.hasSession'

const hint = {
  get: () => { try { return localStorage.getItem(SESSION_HINT) === '1' } catch { return false } },
  set: (on: boolean) => {
    try { if (on) localStorage.setItem(SESSION_HINT, '1'); else localStorage.removeItem(SESSION_HINT) } catch { /* storage blocked */ }
  },
}

type Status = 'restoring' | 'signedIn' | 'signedOut'

export type AuthedRequest = <T>(
  method: HttpMethod,
  path: string,
  options?: { body?: unknown; timeoutMs?: number; signal?: AbortSignal; query?: Record<string, string | number | undefined> },
) => Promise<T>

export type RegisterOutcome =
  | { kind: 'signedIn' }
  | { kind: 'pendingVerification'; maskedEmail?: string; resendAvailableInSeconds?: number }

export type AuthedUpload = <T>(path: string, form: FormData, options?: { signal?: AbortSignal; onProgress?: (fraction: number) => void; timeoutMs?: number }) => Promise<T>

/** Ends when the server closes the stream. */
export type AuthedStream = (path: string, onEvent: (e: StreamEvent) => void, signal: AbortSignal, body?: unknown) => Promise<void>

interface AuthContextValue {
  authedStream: AuthedStream
  /** Multipart upload with progress; same session handling as authedRequest. */
  authedUpload: AuthedUpload
  /** Sends a request with the access token, renewing it when needed. Signs the user out if it cannot be renewed. */
  authedRequest: AuthedRequest
  email: string | null
  isAuthenticated: boolean
  /** True for a moment after a page load, while the session is being restored. */
  isRestoring: boolean
  /** True when the last sign-out was caused by token expiry. */
  sessionExpired: boolean
  login: (email: string, password: string) => Promise<void>
  /** Current backend: signs in immediately. OTP-enabled backend: returns pendingVerification and creates no session. */
  register: (email: string, password: string) => Promise<RegisterOutcome>
  /** Adopts an access token issued by the backend after a verified flow (e.g. OTP registration). */
  startSession: (email: string, accessToken: string) => void
  logout: () => Promise<void>
  clearSessionExpired: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(() => (hint.get() ? 'restoring' : 'signedOut'))
  const [email, setEmail] = useState<string | null>(null)
  const [sessionExpired, setSessionExpired] = useState(false)

  const signOutLocally = useCallback((expired: boolean) => {
    hint.set(false)
    setEmail(null)
    setStatus('signedOut')
    setSessionExpired(expired)
    clearPrivateMemory()
  }, [])

  const [tokens] = useState(() => new SessionTokens(authApi.refresh, () => signOutLocally(true)))

  const startSession = useCallback((address: string, accessToken: string) => {
    tokens.set(accessToken)
    hint.set(true)
    setEmail(address)
    setSessionExpired(false)
    setStatus('signedIn')
  }, [tokens])

  useEffect(() => {
    if (status !== 'restoring') return
    let active = true
    tokens.renew().then(
      (token) => { if (active) startSession(readTokenEmail(token) ?? '', token) },
      (e: unknown) => {
        if (!active) return
        if (e instanceof ApiError && e.kind === 'http' && e.status === 401) hint.set(false)
        setStatus('signedOut')
      },
    )
    return () => { active = false }
  }, [status, tokens, startSession])

  const login = useCallback(async (address: string, password: string) => {
    const { accessToken } = await authApi.login(address, password)
    startSession(address, accessToken)
  }, [startSession])

  const register = useCallback(async (address: string, password: string): Promise<RegisterOutcome> => {
    const res = await authApi.register(address, password)
    if ('accessToken' in res) {
      startSession(address, res.accessToken)
      return { kind: 'signedIn' }
    }
    return { kind: 'pendingVerification', maskedEmail: res.maskedEmail, resendAvailableInSeconds: res.resendAvailableInSeconds }
  }, [startSession])

  const logout = useCallback(async () => {
    const token = tokens.current
    tokens.set(null) // always sign out locally, even if the network call fails
    signOutLocally(false)
    if (token) {
      try {
        await authApi.logout(token)
      } catch {
        /* best effort: the tokens expire on their own */
      }
    }
  }, [tokens, signOutLocally])

  const authedRequest = useCallback<AuthedRequest>(
    (method, path, options) => tokens.run((token) => apiRequest(method, path, { ...options, bearer: token })),
    [tokens],
  )
  const authedUpload = useCallback<AuthedUpload>(
    (path, form, options) => tokens.run((token) => apiUpload(path, form, { ...options, bearer: token })),
    [tokens],
  )

  const authedStream = useCallback<AuthedStream>(
    (path, onEvent, signal, body) => tokens.run((token) => apiStream(path, token, onEvent, signal, body)),
    [tokens],
  )

  const clearSessionExpired = useCallback(() => setSessionExpired(false), [])

  const value = useMemo<AuthContextValue>(
    () => ({
      authedRequest,
      authedUpload,
      authedStream,
      email,
      isAuthenticated: status === 'signedIn',
      isRestoring: status === 'restoring',
      sessionExpired,
      login,
      register,
      startSession,
      logout,
      clearSessionExpired,
    }),
    [authedRequest, authedUpload, authedStream, email, status, sessionExpired, login, register, startSession, logout, clearSessionExpired],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
