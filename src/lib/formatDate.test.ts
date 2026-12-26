import { describe, expect, it } from 'vitest'
import { formatDay } from './formatDate'

describe('formatDay', () => {
  it('reads times without a zone as UTC', () => expect(formatDay(new Date().toISOString().replace('Z', ''))).toMatch(/today/i))
  it('shows nothing for a broken date', () => expect(formatDay('nope')).toBe(''))
})
