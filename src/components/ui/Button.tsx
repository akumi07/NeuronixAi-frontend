import type { ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

const BASE = 'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-50'
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-gradient-to-br from-brand to-brand-deep text-white shadow-[0_8px_20px_-8px_rgb(112_71_235/0.7)] enabled:hover:brightness-110',
  secondary: 'border border-line bg-surface text-ink enabled:hover:border-violet/50 enabled:hover:text-violet',
  ghost: 'text-muted enabled:hover:bg-line/60 enabled:hover:text-ink',
  danger: 'bg-danger-solid text-white enabled:hover:brightness-110',
}
const SIZES: Record<Size, string> = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2.5 text-sm' }

export const buttonClass = (variant: Variant = 'secondary', size: Size = 'md') => `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  /** Shows a spinner and blocks further clicks. */
  busy?: boolean
}

export function Button({ variant, size, busy = false, disabled, className = '', type = 'button', children, ...rest }: Props) {
  return (
    <button type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={`${buttonClass(variant, size)} ${className}`} {...rest}>
      {busy && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

/** A square button with only an icon. The label is read by screen readers and shown as a tooltip. */
export function IconButton({ label, className = '', type = 'button', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type={type} aria-label={label} title={label} className={`grid size-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-line/60 hover:text-ink disabled:opacity-50 ${className}`} {...rest}>
      {children}
    </button>
  )
}
