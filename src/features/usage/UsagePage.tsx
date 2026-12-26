import { useCallback, useEffect, useState } from 'react'
import { z } from 'zod'
import { useApi } from '../../api/call'
import { ENDPOINTS } from '../../api/endpoints'
import { describeFailure, isAborted, type Failure } from '../../api/failures'
import { Page } from '../../components/Page'
import { ErrorNotice, Skeleton } from '../../components/ui/State'
import { Card } from '../../components/ui/Surface'

const usage = z.object({ tokensUsed: z.number(), tokensPerDay: z.number(), messages: z.number(), documents: z.number(), maxDocuments: z.number() })

const number = new Intl.NumberFormat()

function Meter({ title, used, limit, note }: { title: string; used: number; limit: number; note: string }) {
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100
  return (
    <Card>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-3"><span className="font-display text-3xl font-bold">{number.format(used)}</span> <span className="text-muted">of {number.format(limit)}</span></p>
      <div role="meter" aria-label={title} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(used, limit)} aria-valuetext={`${percent}% used`} className="mt-3 h-2.5 overflow-hidden rounded-full bg-line">
        <div className={`h-full rounded-full ${percent >= 90 ? 'bg-coral' : 'bg-violet'}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-3 text-sm text-muted">{note}</p>
    </Card>
  )
}

export default function UsagePage() {
  const call = useApi()
  const [data, setData] = useState<z.infer<typeof usage> | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    call(ENDPOINTS.usage, { signal: controller.signal, schema: usage }).then(
      (u) => { setData(u); setFailure(null) },
      (e) => { if (!isAborted(e)) setFailure(describeFailure(e)) },
    )
    return () => controller.abort()
  }, [call, attempt])
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  return (
    <Page title="Usage" description="What you have used, and how much is left.">
      {failure && <ErrorNotice failure={failure} onRetry={retry} />}
      {!data && !failure && <div aria-busy="true" className="grid gap-5 sm:grid-cols-2"><Skeleton className="h-44" /><Skeleton className="h-44" /></div>}
      {data && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Meter title="AI tokens, last 24 hours" used={data.tokensUsed} limit={data.tokensPerDay}
            note={`For ${number.format(data.messages)} ${data.messages === 1 ? 'message' : 'messages'}. A token is about three quarters of a word. Each one becomes free again after 24 hours.`} />
          <Meter title="Documents" used={data.documents} limit={data.maxDocuments} note="Delete documents you no longer need to make room for new ones." />
        </div>
      )}
    </Page>
  )
}
