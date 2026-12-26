import { useState } from 'react'
import { Loader2, LogOut } from 'lucide-react'
import { useAuth } from '../../auth/context/AuthContext'
import { SettingsSection } from './SettingsParts'

export function AccountSection() {
  const { logout } = useAuth()
  const [busy, setBusy] = useState(false)
  return (
    <SettingsSection id="account" title="Sign out" description="Ends your session in this browser.">
      <div>
        <button type="button" disabled={busy} onClick={async () => { setBusy(true); await logout() }} className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold hover:border-coral/50 hover:text-coral disabled:opacity-60">
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <LogOut size={15} aria-hidden="true" />} Sign out
        </button>
      </div>
    </SettingsSection>
  )
}
