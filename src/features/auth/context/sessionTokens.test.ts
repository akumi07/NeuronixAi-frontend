import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../api/errors'
import { readTokenEmail } from '../api/jwtExpiry'
import { SessionTokens } from './sessionTokens'

const jwt = (secondsLeft: number, id = 'x') =>
  `h.${btoa(JSON.stringify({ sub: 'user@example.com', exp: Date.now() / 1000 + secondsLeft, id }))}.s`
const unauthorized = () => new ApiError('http', 401)

const setup = (refresh: () => Promise<{ accessToken: string }>) => {
  const call = vi.fn(refresh)
  const onExpired = vi.fn()
  return { tokens: new SessionTokens(call, onExpired), call, onExpired }
}

describe('SessionTokens', () => {
  it('uses a valid token without refreshing', async () => {
    const { tokens, call } = setup(async () => ({ accessToken: 'new' }))
    const token = jwt(600)
    tokens.set(token)
    expect(await tokens.run(async (t) => t)).toBe(token)
    expect(call).not.toHaveBeenCalled()
  })

  it('renews an expiring token before the request, once for parallel requests', async () => {
    const { tokens, call } = setup(async () => ({ accessToken: 'new' }))
    tokens.set(jwt(5))
    expect(await Promise.all([tokens.run(async (t) => t), tokens.run(async (t) => t)])).toEqual(['new', 'new'])
    expect(call).toHaveBeenCalledTimes(1)
  })

  it('renews and retries once after a 401', async () => {
    const { tokens, onExpired } = setup(async () => ({ accessToken: 'new' }))
    tokens.set(jwt(600))
    const request = vi.fn(async (t: string) => { if (t !== 'new') throw unauthorized(); return 'ok' })
    expect(await tokens.run(request)).toBe('ok')
    expect(request).toHaveBeenCalledTimes(2)
    expect(onExpired).not.toHaveBeenCalled()
  })

  it('ends the session once when the refresh is rejected', async () => {
    const { tokens, onExpired } = setup(async () => { throw unauthorized() })
    tokens.set(jwt(600))
    const request = async () => { throw unauthorized() }
    await Promise.allSettled([tokens.run(request), tokens.run(request)])
    expect(onExpired).toHaveBeenCalledTimes(1)
    expect(tokens.current).toBeNull()
  })

  it('keeps the session when the network fails during a refresh', async () => {
    const { tokens, onExpired } = setup(async () => { throw new ApiError('network') })
    tokens.set(jwt(5))
    await expect(tokens.run(async (t) => t)).rejects.toMatchObject({ kind: 'network' })
    expect(onExpired).not.toHaveBeenCalled()
    expect(tokens.current).not.toBeNull()
  })

  it('does not bring a session back after signing out', async () => {
    let finish: (value: { accessToken: string }) => void = () => {}
    const { tokens } = setup(() => new Promise((resolve) => { finish = resolve }))
    tokens.set(jwt(5))
    const pending = tokens.run(async (t) => t)
    tokens.set(null)
    finish({ accessToken: 'new' })
    await expect(pending).rejects.toMatchObject({ kind: 'aborted' })
    expect(tokens.current).toBeNull()
  })

  it('does not retry other errors', async () => {
    const { tokens, call } = setup(async () => ({ accessToken: 'new' }))
    tokens.set(jwt(600))
    await expect(tokens.run(async () => { throw new ApiError('http', 500) })).rejects.toMatchObject({ status: 500 })
    expect(call).not.toHaveBeenCalled()
  })
})

it('reads the email from a token and survives garbage', () => {
  expect(readTokenEmail(jwt(1))).toBe('user@example.com')
  expect(readTokenEmail('garbage')).toBeNull()
})
