import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { callEndpoint } from './call'
import { ENDPOINTS } from './endpoints'

const returning = (value: unknown) => (async () => value) as never

describe('callEndpoint', () => {
  it('turns a malformed payload into a handled error', async () => {
    await expect(callEndpoint(returning({ nope: 1 }), ENDPOINTS.users.me, { schema: z.object({ id: z.number() }) })).rejects.toMatchObject({ kind: 'malformed' })
  })
  it('returns validated data', async () => {
    expect(await callEndpoint(returning({ id: 7 }), ENDPOINTS.users.me, { schema: z.object({ id: z.number() }) })).toEqual({ id: 7 })
  })
})
