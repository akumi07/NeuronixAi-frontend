import { ErrorNotice, Skeleton } from '../../../components/ui/State'
import { formatDay } from '../../../lib/formatDate'
import { useCurrentUser } from '../useCurrentUser'
import { Row, SettingsSection } from './SettingsParts'

export function ProfileSection() {
  const { user, failure, retry } = useCurrentUser()
  return (
    <SettingsSection id="profile" title="Profile" description="Your account.">
      {!user && !failure && <div aria-busy="true" className="space-y-3"><Skeleton className="h-6" /><Skeleton className="h-6" /></div>}
      {failure && <ErrorNotice failure={failure} onRetry={retry} />}
      {user && (
        <dl className="space-y-4">
          <Row label="Email">{user.email}</Row>
          <Row label="Member since">{formatDay(user.createdAt) || 'Unknown'}</Row>
        </dl>
      )}
    </SettingsSection>
  )
}
