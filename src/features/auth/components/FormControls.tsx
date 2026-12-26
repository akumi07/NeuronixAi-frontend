import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'

export { PasswordField, TextField } from '../../../components/ui/Field'

export function SubmitButton({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={loading}
      aria-busy={loading}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-brand to-brand-deep px-5 py-3.5 font-semibold text-white shadow-[0_10px_24px_-8px_rgb(112_71_235/0.65)] transition hover:-translate-y-0.5 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
    >
      {loading && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

type Tone = 'error' | 'success' | 'info'
const tones: Record<Tone, { cls: string; Icon: typeof AlertCircle }> = {
  error: { cls: 'border-coral/40 bg-coral/10 text-danger', Icon: AlertCircle },
  success: { cls: 'border-mint/50 bg-mint/15 text-success', Icon: CheckCircle2 },
  info: { cls: 'border-blue/30 bg-blue/10 text-info', Icon: AlertCircle },
}

export function FormAlert({ tone, title, children }: { tone: Tone; title: string; children?: ReactNode }) {
  const { cls, Icon } = tones[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl border p-4 text-sm ${cls}`}>
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-0.5 opacity-90">{children}</div>}
      </div>
    </div>
  )
}
