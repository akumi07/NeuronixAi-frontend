import { Loader2 } from 'lucide-react'

export function PageLoading({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="grid min-h-dvh place-items-center text-muted">
      <Loader2 size={24} className="animate-spin" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  )
}
