/** Reads claims for display and scheduling only. This does NOT verify the token; the backend decides if it is valid. */
function readClaims(token: string): { exp?: unknown; sub?: unknown } {
  try {
    const payload = token.split('.')[1] ?? ''
    const bytes = Uint8Array.from(atob(payload.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes)) as { exp?: unknown; sub?: unknown }
  } catch {
    return {}
  }
}

export function readTokenExpiryMs(token: string): number | null {
  const { exp } = readClaims(token)
  return typeof exp === 'number' ? exp * 1000 : null
}

export function readTokenEmail(token: string): string | null {
  const { sub } = readClaims(token)
  return typeof sub === 'string' ? sub : null
}
