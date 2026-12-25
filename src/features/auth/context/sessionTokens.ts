import { ApiError } from '../../../api/errors'
import { readTokenExpiryMs } from '../api/jwtExpiry'

/** Renew a little early, so a token does not expire on its way to the server. */
const EXPIRY_MARGIN_MS = 30_000

const isUnauthorized = (e: unknown) => e instanceof ApiError && e.kind === 'http' && e.status === 401

/**
 * Holds the access token in memory and renews it through the refresh cookie. Requests that need a new token at the
 * same moment share one refresh call.
 */
export class SessionTokens {
  private token: string | null = null
  private renewal: Promise<string> | null = null
  private readonly refresh: () => Promise<{ accessToken: string }>
  private readonly onExpired: () => void

  constructor(refresh: () => Promise<{ accessToken: string }>, onExpired: () => void) {
    this.refresh = refresh
    this.onExpired = onExpired
  }

  get current(): string | null {
    return this.token
  }

  set(token: string | null) {
    this.token = token
    this.renewal = null // a renewal still running belongs to the previous session
  }

  renew(): Promise<string> {
    if (this.renewal) return this.renewal
    const renewal: Promise<string> = this.refresh().then(
      ({ accessToken }) => {
        if (this.renewal !== renewal) throw new ApiError('aborted') // signed out or in again meanwhile
        this.set(accessToken)
        return accessToken
      },
      (e: unknown) => {
        if (this.renewal === renewal) {
          this.renewal = null
          // Only a clear "no" ends the session. A network problem does not.
          if (isUnauthorized(e) && this.token) { this.token = null; this.onExpired() }
        }
        throw e
      },
    )
    this.renewal = renewal
    return renewal
  }

  /** Runs a request with a valid token. If the server rejects the token, renews it and tries once more. */
  async run<T>(request: (token: string) => Promise<T>): Promise<T> {
    if (!this.token) throw new ApiError('http', 401)
    const expiresAt = readTokenExpiryMs(this.token)
    const expiring = expiresAt !== null && expiresAt - Date.now() < EXPIRY_MARGIN_MS
    const token = expiring ? await this.renew() : this.token
    try {
      return await request(token)
    } catch (e) {
      if (!isUnauthorized(e)) throw e
      // Another request may have renewed the token already.
      const fresh = this.token && this.token !== token ? this.token : await this.renew()
      return request(fresh)
    }
  }
}
