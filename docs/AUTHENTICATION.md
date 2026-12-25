# Authentication

Source of truth: `AuthController`, `SessionService` and `OtpService` in `akumi07/NeuronixAI`.

## Endpoints (all under `/api/v1/auth`)

| Endpoint | Request | Success |
|---|---|---|
| `POST /login` | `{email, password}` | `{accessToken}` + refresh cookie |
| `POST /register` | `{email, password}` | `{accessToken}` + refresh cookie, or `{status: "PENDING_VERIFICATION", …}` |
| `POST /refresh` | refresh cookie | `{accessToken}` + new refresh cookie |
| `POST /logout` | Bearer and/or refresh cookie | 204 |
| `POST /change-password` | Bearer, `{currentPassword, newPassword}` | 204, all sessions end |
| `POST /forgot-password/request` | `{email}` | `{maskedEmail, expiresInSeconds, resendAvailableInSeconds}` |
| `POST /forgot-password/verify-otp` | `{email, otp}` (6 digits) | `{resetToken, expiresInSeconds}` |
| `POST /forgot-password/reset` | `{resetToken, newPassword, confirmPassword}` | 204, all sessions end |
| `POST /verify-email-otp`, `/resend-otp` | see `docs/API_CONTRACT.md` | only used when the backend has email verification on |

## Session

- The access token lasts 15 minutes and is held in memory only.
- The refresh token lasts 14 days, in an `HttpOnly` cookie that JavaScript cannot read. Cookies are sent to `/api/v1/auth/` only.
- `SessionTokens` (`src/features/auth/context/sessionTokens.ts`) renews the token shortly before it expires, or after a 401, and repeats the request once. Parallel requests share one renewal.
- After a page reload the session is restored through `/refresh`. `localStorage` holds only the flag `neuronix.hasSession`, so visitors who never signed in don't trigger that call.
- The user is signed out only when the backend rejects the refresh token. A network failure does not sign anyone out.
- The cookie needs the frontend and the API on the same site. The Vite dev proxy takes care of that locally.

## Rules

- Server error text is never shown. Messages come from the stable code in the `error` field, or from the status.
- Login shows one message for every wrong email or password. Reset tokens and codes are never put in a URL.
- `RequireAuth` is a convenience for the user. The backend enforces access.
