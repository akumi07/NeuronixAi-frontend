import { useCallback, useEffect, useState } from 'react'
import { useApi } from '../../../api/call'
import { notificationPreferences, type NotificationPreferences } from '../../../api/contracts/notifications'
import { ENDPOINTS } from '../../../api/endpoints'
import { describeFailure, isAborted, type Failure } from '../../dashboard/api/failures'
import { ErrorNotice, Skeleton } from '../../dashboard/components/StateViews'
import { SettingsSection } from './SettingsParts'

const LABELS: Array<[string, string]> = [
  ['DOCUMENT_READY', 'A document is ready'],
  ['DOCUMENT_FAILED', 'A document couldn’t be processed'],
  ['TASK_DONE', 'A task is finished'],
]

export function NotificationsSection() {
  const call = useApi()
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback((signal?: AbortSignal) => {
    call(ENDPOINTS.notifications.preferences, { signal, schema: notificationPreferences }).then(
      (p) => { setPrefs(p); setFailure(null) },
      (e) => { if (!isAborted(e)) setFailure(describeFailure(e)) },
    )
  }, [call])

  useEffect(() => {
    const c = new AbortController()
    load(c.signal)
    return () => c.abort()
  }, [load])

  const change = async (type: string, on: boolean) => {
    const before = prefs
    setSaving(true)
    setPrefs({ ...prefs, [type]: on })
    try {
      setPrefs(await call(ENDPOINTS.notifications.changePreferences, { body: { [type]: on }, schema: notificationPreferences }))
      setFailure(null)
    } catch (e) {
      setPrefs(before)
      setFailure(describeFailure(e))
    }
    setSaving(false)
  }

  return (
    <SettingsSection id="notifications" title="Notifications" description="Choose what appears under the bell. Saved to your account.">
      {failure && <ErrorNotice failure={failure} onRetry={() => load()} />}
      {!prefs && !failure && <Skeleton className="h-24" />}
      {prefs && LABELS.map(([type, label]) => (
        <label key={type} className="flex items-center gap-3 text-sm font-semibold">
          <input type="checkbox" checked={prefs[type] ?? true} disabled={saving} onChange={(e) => void change(type, e.target.checked)} className="size-4 accent-violet" />
          {label}
        </label>
      ))}
    </SettingsSection>
  )
}
