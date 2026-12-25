import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/** Shown after a page load, so a signed-in user does not see the login page flash by. */
function RestoringSession() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center text-muted">
      <Loader2 size={24} className="animate-spin" aria-hidden="true" />
      <span className="sr-only">Restoring your session</span>
    </div>
  )
}

/**
 * UX convenience only: it keeps signed-out users off private screens. It is NOT access control;
 * the Spring Boot API enforces authentication on every protected endpoint.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, isRestoring } = useAuth()
  const location = useLocation()
  if (isRestoring) return <RestoringSession />
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

/** Sends already signed-in users away from the auth screens. */
export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const { isAuthenticated, isRestoring } = useAuth()
  if (isRestoring) return <RestoringSession />
  if (isAuthenticated) return <Navigate to="/app" replace />
  return children
}
