import type { ReactNode } from 'react'

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6 ${className}`}>{children}</div>
}

const BADGE = {
  neutral: 'bg-line text-muted',
  violet: 'bg-violet/12 text-violet',
  success: 'bg-mint/20 text-success',
  warning: 'bg-amber/25 text-warning',
  danger: 'bg-coral/15 text-danger',
  info: 'bg-blue/12 text-info',
}

export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof BADGE; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${BADGE[tone]}`}>{children}</span>
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-6 py-10 text-center">
      {icon && <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-violet/10 text-violet">{icon}</div>}
      <p className="font-semibold">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
