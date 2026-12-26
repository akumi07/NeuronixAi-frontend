import { describe, expect, it } from 'vitest'
import { ApiError } from './errors'
import { categorize, normalizeError } from './normalize'

const http = (status: number, extra = {}) => new ApiError('http', status, extra)

describe('categorize: status matrix', () => {
  const cases: Array<[number, string]> = [
    [400, 'validation'], [401, 'auth'], [403, 'forbidden'], [404, 'not_found'], [405, 'method_not_allowed'], [409, 'conflict'],
    [429, 'rate_limited'], [500, 'server'], [502, 'bad_gateway'], [503, 'service_unavailable'],
  ]
  it.each(cases)('HTTP %i → %s', (status, expected) => expect(categorize(http(status))).toBe(expected))
})

describe('401 handling', () => {
  it('a genuine 401 is an auth problem', () => expect(categorize(http(401))).toBe('auth'))
})

describe('transport errors and safety', () => {
  it('maps transport kinds', () => {
    expect(categorize(new ApiError('network'))).toBe('network')
    expect(categorize(new ApiError('timeout'))).toBe('timeout')
    expect(categorize(new ApiError('malformed'))).toBe('malformed')
  })
  it('treats non-API errors as server errors', () => expect(categorize(new Error('boom'))).toBe('server'))
  it('uses the Retry-After value for 429', () => expect(normalizeError(http(429, { retryAfterSeconds: 12 })).message).toContain('12 seconds'))
  it('says how long to wait after the daily limit', () =>
    expect(normalizeError(http(429, { code: 'DAILY_LIMIT_REACHED', retryAfterSeconds: 7201 })).message).toContain('Try again in 3 hours'))
  it('never leaks server prose or internals', () => {
    const n = normalizeError(http(500))
    expect(JSON.stringify(n)).not.toMatch(/exception|sql|stack|java\./i)
  })
})

describe('stable backend codes', () => {
  it('shows resource-specific copy for coded 404/409', () => {
    expect(normalizeError(http(404, { code: 'DOCUMENT_NOT_FOUND' })).title).toBe('Document not found')
    expect(normalizeError(http(409, { code: 'CONVERSATION_BUSY' })).title).toBe('Still answering')
  })
  it('keeps unknown codes on the category copy', () => expect(normalizeError(http(500, { code: 'SOMETHING_ELSE' })).title).toBe('Something went wrong on our side'))
})
