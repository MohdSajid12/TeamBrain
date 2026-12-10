import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { fetchMe } from './redux/slices/authSlice'
import { ProtectedRoute, GuestRoute, RoleRoute } from './routes/guards'
import AuthLayout from './layouts/AuthLayout'
import DashboardLayout from './layouts/DashboardLayout'
import { Toaster, FullPageSpinner, Spinner } from './components/ui'
import { ROLES } from './utils/constants'

import Login from './pages/auth/Login'
import Signup from './pages/auth/Signup'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import AcceptInvite from './pages/auth/AcceptInvite'
import NotFound from './pages/NotFound'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Documents = lazy(() => import('./pages/Documents'))
const Folders = lazy(() => import('./pages/Folders'))
const FolderDetail = lazy(() => import('./pages/FolderDetail'))
const KnowledgeBase = lazy(() => import('./pages/knowledge/KnowledgeBase'))
const ArticleView = lazy(() => import('./pages/knowledge/ArticleView'))
const ArticleEditor = lazy(() => import('./pages/knowledge/ArticleEditor'))
const Team = lazy(() => import('./pages/Team'))
const Activity = lazy(() => import('./pages/Activity'))
const Settings = lazy(() => import('./pages/Settings'))

export default function App() {
  const dispatch = useDispatch()

  useEffect(() => {
    dispatch(fetchMe())
  }, [dispatch])

  return (
    <>
      <Suspense fallback={<FullPageSpinner />}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route element={<GuestRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password/:token" element={<ResetPassword />} />
              <Route path="/invite/:token" element={<AcceptInvite />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route element={<SuspensePage />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/documents" element={<Documents />} />
                <Route path="/folders" element={<Folders />} />
                <Route path="/folders/:id" element={<FolderDetail />} />
                <Route path="/knowledge-base" element={<KnowledgeBase />} />
                <Route element={<RoleRoute roles={[ROLES.ADMIN, ROLES.MANAGER]} />}>
                  <Route path="/knowledge-base/new" element={<ArticleEditor />} />
                  <Route path="/knowledge-base/:id/edit" element={<ArticleEditor />} />
                </Route>
                <Route path="/knowledge-base/:id" element={<ArticleView />} />
                <Route path="/team" element={<Team />} />
                <Route path="/activity" element={<Activity />} />
                <Route path="/settings" element={<Settings />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toaster />
    </>
  )
}

// Keeps the sidebar visible while a lazily loaded page downloads
function SuspensePage() {
  return (
    <Suspense fallback={<Spinner />}>
      <Outlet />
    </Suspense>
  )
}
