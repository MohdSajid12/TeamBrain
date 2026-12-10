import { Link, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { Menu, Settings, LogOut, ChevronDown } from 'lucide-react'
import { Avatar, Badge, roleTone } from '../components/ui'
import Dropdown from '../components/ui/Dropdown'
import GlobalSearch from './GlobalSearch'
import { setSidebarOpen } from '../redux/slices/uiSlice'
import { logout } from '../redux/slices/authSlice'
import { useAuth } from '../hooks/useAuth'
import { ROLE_LABELS } from '../utils/constants'

export default function Topbar() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, role } = useAuth()

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur sm:px-6">
      <button onClick={() => dispatch(setSidebarOpen(true))} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </button>
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-3">
        <Link to="/settings" className="hidden items-center gap-3 sm:flex">
          <div className="text-right">
            <p className="max-w-40 truncate text-sm font-semibold text-navy-900">{user?.name}</p>
            <Badge tone={roleTone[role]} className="!px-2 !py-0 text-[10px]">
              {ROLE_LABELS[role]}
            </Badge>
          </div>
          <Avatar name={user?.name} src={user?.avatar} size="md" />
        </Link>
        <Dropdown
          label="Account menu"
          trigger={
            <span className="flex items-center gap-1">
              <span className="sm:hidden">
                <Avatar name={user?.name} src={user?.avatar} size="sm" />
              </span>
              <ChevronDown className="h-4 w-4" />
            </span>
          }
          items={[
            { label: 'Settings', icon: Settings, onClick: () => navigate('/settings') },
            { label: 'Logout', icon: LogOut, onClick: () => dispatch(logout()), danger: true },
          ]}
        />
      </div>
    </header>
  )
}
