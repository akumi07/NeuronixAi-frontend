import { callEndpoint } from '../../../api/call'
import { accessTokenResponse, registerResponse, type AccessTokenResponse, type RegisterResponse } from '../../../api/contracts/auth'
import { ENDPOINTS } from '../../../api/endpoints'
import { apiRequest } from './httpClient'

/** Login, registration and refresh also set the HttpOnly refresh cookie, which this code never sees. */
const publicRequester = apiRequest as never

export const authApi = {
  login: (email: string, password: string): Promise<AccessTokenResponse> =>
    callEndpoint(publicRequester, ENDPOINTS.auth.login, { body: { email, password }, schema: accessTokenResponse }),
  register: (email: string, password: string): Promise<RegisterResponse> =>
    callEndpoint(publicRequester, ENDPOINTS.auth.register, { body: { email, password }, schema: registerResponse }),
  refresh: (): Promise<AccessTokenResponse> =>
    callEndpoint(publicRequester, ENDPOINTS.auth.refresh, { schema: accessTokenResponse }),
  logout: (token: string) => apiRequest<void>('POST', ENDPOINTS.auth.logout.path(), { bearer: token }),
}
