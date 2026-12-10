import { useSelector } from 'react-redux'
import { ROLES } from '../utils/constants'

export function useAuth() {
  const auth = useSelector((s) => s.auth)
  const isAdmin = auth.role === ROLES.ADMIN
  const isManager = auth.role === ROLES.MANAGER
  return {
    ...auth,
    isAuthenticated: Boolean(auth.user),
    isAdmin,
    isManager,
    canEditContent: isAdmin || isManager,
    canManageTeam: isAdmin,
    canManageWorkspace: isAdmin,
    canModifyDocument: (doc) =>
      isAdmin || isManager || String(doc?.uploadedBy?._id || doc?.uploadedBy) === String(auth.user?._id),
  }
}
