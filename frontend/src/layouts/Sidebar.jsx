import { NavLink } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { LayoutDashboard, FileText, Folder, BookOpen, Users, Activity, Settings, LogOut, X } from 'lucide-react'
import Logo from '../components/common/Logo'
import { Avatar } from '../components/ui'
import { logout } from '../redux/slices/authSlice'
import { setSidebarOpen } from '../redux/slices/uiSlice'
import { useAuth } from '../hooks/useAuth'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/folders', label: 'Folders', icon: Folder },
  { to: '/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { to: '/team', label: 'Team Members', icon: Users },
  { to: '/activity', label: 'Activity', icon: Activity },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  const dispatch = useDispatch()
  const open = useSelector((s) => s.ui.sidebarOpen)
  const { workspace } = useAuth()
  const close = () => dispatch(setSidebarOpen(false))

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-navy-900/40 lg:hidden" onClick={close} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-900 text-slate-300 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo to="/dashboard" light />
          <button onClick={close} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-4 mb-4 mt-2 flex items-center gap-3 rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
          <Avatar name={workspace?.name} src={workspace?.logo} size="sm" square />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{workspace?.name}</p>
            <p className="text-xs text-slate-400">Workspace</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={close}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-600 text-white shadow-lg shadow-brand-900/30' : 'hover:bg-white/[0.06] hover:text-white'}`
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            onClick={() => dispatch(logout())}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition hover:bg-white/[0.06] hover:text-white"
          >
            <LogOut className="h-[18px] w-[18px]" />
            Logout
          </button>
        </div>
      </aside>
    </>
  )
}
