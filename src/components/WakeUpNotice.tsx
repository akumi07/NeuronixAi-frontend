import { useEffect, useState } from 'react'
import { API_BASE_URL } from '../api/config'

/**
 * On free hosting the backend sleeps when nobody visits. This wakes it as soon as the site is opened, before the
 * visitor has signed in, and explains the wait.
 */
export function WakeUpNotice() {
  const [waiting, setWaiting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const slow = setTimeout(() => setWaiting(true), 2500)
    fetch(`${API_BASE_URL}/actuator/health/liveness`, { signal: controller.signal, cache: 'no-store' })
      .catch(() => { /* the requests of the pages report problems */ })
      .finally(() => { clearTimeout(slow); if (!controller.signal.aborted) setWaiting(false) })
    return () => { clearTimeout(slow); controller.abort() }
  }, [])

  return (
    <div role="status" aria-label="Server" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {waiting && (
        <p className="rounded-2xl border border-line bg-surface px-4 py-2 text-sm shadow-lift">
          The server is waking up. This takes up to half a minute.
        </p>
      )}
    </div>
  )
}
