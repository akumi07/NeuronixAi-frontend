import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFERENCES, sanitizePreferences } from './preferences'

describe('sanitizePreferences', () => {
  it('keeps known values', () => expect(sanitizePreferences({ motion: 'reduce', textSize: 'large' })).toEqual({ theme: 'system', motion: 'reduce', textSize: 'large', onDeviceVoice: false }))
  it('only accepts a real boolean for voice consent', () => {
    expect(sanitizePreferences({ onDeviceVoice: true }).onDeviceVoice).toBe(true)
    expect(sanitizePreferences({ onDeviceVoice: 'true' }).onDeviceVoice).toBe(false)
  })
  it('keeps the theme', () => expect(sanitizePreferences({ theme: 'dark' }).theme).toBe('dark'))
  it('falls back to defaults for tampered or malformed storage', () => {
    expect(sanitizePreferences({ theme: 'pink', motion: '<script>', textSize: 99 })).toEqual(DEFAULT_PREFERENCES)
    expect(sanitizePreferences(null)).toEqual(DEFAULT_PREFERENCES)
    expect(sanitizePreferences('x')).toEqual(DEFAULT_PREFERENCES)
  })
})
