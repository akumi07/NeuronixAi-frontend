import type { ReactNode } from 'react'
import { usePageTitle } from '../lib/usePageTitle'

/** The frame of an ordinary page inside the app: heading and content in the middle. */
export function Page({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  usePageTitle(title)
  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:px-8 lg:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}
