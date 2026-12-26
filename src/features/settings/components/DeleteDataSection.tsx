import { useState } from 'react'
import { useApi } from '../../../api/call'
import { ENDPOINTS } from '../../../api/endpoints'
import { isApiError } from '../../../api/errors'
import { describeFailure } from '../../../api/failures'
import { Button } from '../../../components/ui/Button'
import { PasswordField } from '../../../components/ui/Field'
import { Modal } from '../../../components/ui/Modal'
import { useToast } from '../../../components/ui/Toast'
import { useConversations } from '../../chat/Conversations'
import { SettingsSection } from './SettingsParts'

const DELETE_MS = 60_000

export function DeleteDataSection() {
  const call = useApi()
  const toast = useToast()
  const { refresh } = useConversations()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState<string>()
  const [busy, setBusy] = useState(false)

  const close = () => { setOpen(false); setPassword(''); setProblem(undefined) }
  const deleteAll = async () => {
    if (!password) return
    setBusy(true)
    try {
      await call({ ...ENDPOINTS.users.deleteData, timeoutMs: DELETE_MS }, { body: { password } })
      close()
      refresh()
      toast('All your data was deleted')
    } catch (e) {
      setProblem(isApiError(e) && e.code === 'CURRENT_PASSWORD_INCORRECT' ? 'This password is not correct' : describeFailure(e).message)
    }
    setBusy(false)
  }

  return (
    <SettingsSection id="data" title="Your data" description="Delete everything you have stored here.">
      <p className="text-sm text-muted">This deletes all your chats, documents, knowledge bases and notifications. Your account stays, so you can start again.</p>
      <Button onClick={() => setOpen(true)} className="!text-danger">Delete all my data</Button>
      {open && (
        <Modal title="Delete all your data?" role="alertdialog" busy={busy} onClose={close} footer={(
          <>
            <Button disabled={busy} onClick={close}>Cancel</Button>
            <Button variant="danger" busy={busy} disabled={!password} onClick={() => void deleteAll()}>Delete everything</Button>
          </>
        )}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void deleteAll() }}>
            <p className="text-sm text-muted">This can’t be undone. Enter your password to confirm.</p>
            <PasswordField label="Password" data-autofocus autoComplete="current-password" value={password} error={problem} onChange={(e) => { setPassword(e.target.value); setProblem(undefined) }} />
          </form>
        </Modal>
      )}
    </SettingsSection>
  )
}
