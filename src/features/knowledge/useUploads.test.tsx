// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/errors'
import { useUploads } from './useUploads'

const auth = vi.hoisted(() => ({ authedUpload: vi.fn() }))
vi.mock('../auth/context/AuthContext', () => ({ useAuth: () => auth }))

const pdf = (name: string) => new File(['%PDF-1.4'], name, { type: 'application/pdf' })
const stored = { id: 1, fileName: 'a.pdf', fileType: 'application/pdf', fileSize: 8, status: 'UPLOADED', chunkCount: 0, createdAt: '', updatedAt: '' }

describe('useUploads', () => {
  beforeEach(() => { auth.authedUpload.mockReset() })
  afterEach(cleanup)

  it('sends two files at a time, into the open knowledge base', async () => {
    const finish: Array<(value: unknown) => void> = []
    auth.authedUpload.mockImplementation(() => new Promise((resolve) => finish.push(resolve)))
    const onStored = vi.fn()
    const { result } = renderHook(() => useUploads(onStored))
    act(() => result.current.add([pdf('a.pdf'), pdf('b.pdf'), pdf('c.pdf')], 7))
    await waitFor(() => expect(finish).toHaveLength(2))
    expect(result.current.uploads.map((u) => u.state)).toEqual(['sending', 'sending', 'waiting'])
    expect(auth.authedUpload.mock.calls[0][0]).toBe('/api/v1/documents?knowledgeBaseId=7')

    await act(async () => finish[0](stored))
    await waitFor(() => expect(finish).toHaveLength(3))
    expect(result.current.uploads.map((u) => u.file.name)).toEqual(['b.pdf', 'c.pdf'])
    expect(onStored).toHaveBeenCalledOnce()
  })

  it('keeps a failed file, so it can be sent again', async () => {
    auth.authedUpload.mockRejectedValueOnce(new ApiError('network')).mockResolvedValueOnce(stored)
    const { result } = renderHook(() => useUploads(() => {}))
    act(() => result.current.add([pdf('a.pdf')], null))
    await waitFor(() => expect(result.current.uploads[0]?.state).toBe('failed'))
    act(() => result.current.retry(result.current.uploads[0].key))
    await waitFor(() => expect(result.current.uploads).toEqual([]))
    expect(auth.authedUpload).toHaveBeenCalledTimes(2)
  })

  it('does not send a file that is not a PDF', async () => {
    const { result } = renderHook(() => useUploads(() => {}))
    act(() => result.current.add([new File(['hello'], 'fake.pdf', { type: 'application/pdf' })], null))
    await waitFor(() => expect(result.current.uploads[0]?.problem).toMatch(/valid PDF/))
    expect(auth.authedUpload).not.toHaveBeenCalled()
  })
})
