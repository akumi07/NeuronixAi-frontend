// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { WakeUpNotice } from './WakeUpNotice'

let answer: () => void

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', vi.fn(() => new Promise((resolve) => { answer = () => resolve(new Response()) })))
})
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals() })

it('says that the server is waking up until it answers', async () => {
  render(<WakeUpNotice />)
  expect(fetch).toHaveBeenCalledWith('/actuator/health/liveness', expect.anything())
  act(() => { vi.advanceTimersByTime(2600) })
  expect(screen.getByText(/waking up/)).toBeTruthy()
  await act(async () => { answer() })
  expect(screen.queryByText(/waking up/)).toBeNull()
})

it('says nothing when the server is awake', async () => {
  render(<WakeUpNotice />)
  await act(async () => { answer() })
  act(() => { vi.advanceTimersByTime(5000) })
  expect(screen.queryByText(/waking up/)).toBeNull()
})
