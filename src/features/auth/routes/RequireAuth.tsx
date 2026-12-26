import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { PageLoading } from '../../../components/ui/PageLoading'
import { useAuth } from '../context/AuthContext'

/**
 * UX convenience only: it keeps signed-out users off private screens. It is NOT access control;
 * the Spring Boot API enforces authentication on every protected endpoint.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, isRestoring } = useAuth()
  const location = useLocation()
  if (isRestoring) return <PageLoading label="Restoring your session" />
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

/** Sends already signed-in users away from the auth screens. */
export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const { isAuthenticated, isRestoring } = useAuth()
  if (isRestoring) return <PageLoading label="Restoring your session" />
  if (isAuthenticated) return <Navigate to="/app" replace />
  return children
}
