import { Page } from '../../../components/Page'
import { AccountSection } from '../components/AccountSection'
import { DeleteDataSection } from '../components/DeleteDataSection'
import { NotificationsSection } from '../components/NotificationsSection'
import { PreferencesSection } from '../components/PreferencesSection'
import { ProfileSection } from '../components/ProfileSection'
import { SecuritySection } from '../components/SecuritySection'

const NAV = [['profile', 'Profile'], ['security', 'Password'], ['notifications', 'Notifications'], ['preferences', 'Appearance'], ['account', 'Sign out'], ['data', 'Your data']] as const

export default function SettingsPage() {
  return (
    <Page title="Settings">
      <nav aria-label="Settings sections" className="mb-6 flex flex-wrap gap-2">
        {NAV.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-semibold hover:border-violet/40 hover:text-violet">{label}</a>
        ))}
      </nav>
      <div className="space-y-6">
        <ProfileSection />
        <SecuritySection />
        <NotificationsSection />
        <PreferencesSection />
        <AccountSection />
        <DeleteDataSection />
      </div>
    </Page>
  )
}
