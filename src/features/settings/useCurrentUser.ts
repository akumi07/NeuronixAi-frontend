import { useCallback, useEffect, useState } from 'react'
import { z } from 'zod'
import { useApi } from '../../api/call'
import { ENDPOINTS } from '../../api/endpoints'
import { describeFailure, isAborted, type Failure } from '../../api/failures'

const currentUser = z.object({ email: z.string(), createdAt: z.string() })

export function useCurrentUser() {
  const call = useApi()
  const [user, setUser] = useState<z.infer<typeof currentUser> | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    call(ENDPOINTS.users.me, { signal: controller.signal, schema: currentUser }).then(
      (me) => { setUser(me); setFailure(null) },
      (e) => { if (!isAborted(e)) setFailure(describeFailure(e)) },
    )
    return () => controller.abort()
  }, [call, attempt])

  return { user, failure, retry: useCallback(() => setAttempt((n) => n + 1), []) }
}
