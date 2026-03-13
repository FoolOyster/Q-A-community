import type { PropsWithChildren } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { hasAuthToken } from '../utils/auth'

export function ProtectedRoute({ children }: PropsWithChildren) {
  const location = useLocation()

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace state={{ redirectTo: location.pathname }} />
  }

  return <>{children}</>
}
