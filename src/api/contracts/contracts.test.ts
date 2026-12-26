import { describe, expect, it } from 'vitest'
import { registerResponse, verifyResetOtpResponse } from './auth'
import { documentPhase, documentRecord } from './documents'

describe('document contract', () => {
  it('treats UPLOADED as not ready and only the ready vocabulary as ready', () => {
    expect(documentPhase('UPLOADED')).toBe('uploaded')
    expect(documentPhase('READY')).toBe('ready')
    expect(documentPhase('QUEUED')).toBe('processing')
    expect(documentPhase('PROCESSING')).toBe('processing')
    expect(documentPhase('FAILED')).toBe('failed')
    expect(documentPhase('SOMETHING_ELSE')).toBe('unknown')
  })
  it('parses the verified upload response', () => {
    const d = documentRecord.parse({ id: 4, fileName: 'a.pdf', fileType: 'application/pdf', fileSize: 10, status: 'UPLOADED', createdAt: '2026-10-20T08:00:00', updatedAt: '2026-10-20T08:00:00' })
    expect(d.id).toBe('4')
  })
})

describe('auth contract', () => {
  it('accepts a token (current backend) or a pending state (OTP backend)', () => {
    expect(registerResponse.safeParse({ accessToken: 'x' }).success).toBe(true)
    expect(registerResponse.safeParse({ status: 'PENDING_VERIFICATION', maskedEmail: 'u***@x.com' }).success).toBe(true)
    expect(registerResponse.safeParse({}).success).toBe(false)
  })
  it('requires a reset token after OTP verification (not an access token field)', () => {
    expect(verifyResetOtpResponse.safeParse({ resetToken: 'r' }).success).toBe(true)
    expect(verifyResetOtpResponse.safeParse({ accessToken: 'a' }).success).toBe(false)
  })
})
