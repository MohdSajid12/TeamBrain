import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { FullPageSpinner } from '../components/ui'

export function ProtectedRoute() {
  const { isAuthenticated, initialized } = useAuth()
  const location = useLocation()
  if (!initialized) return <FullPageSpinner />
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

export function GuestRoute() {
  const { isAuthenticated, initialized } = useAuth()
  if (!initialized) return <FullPageSpinner />
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return <Outlet />
}

export function RoleRoute({ roles }) {
  const { role } = useAuth()
  if (!roles.includes(role)) return <Navigate to="/dashboard" replace />
  return <Outlet />
}
