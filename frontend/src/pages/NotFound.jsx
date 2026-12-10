import { Link } from 'react-router-dom'
import { LogoMark } from '../components/common/Logo'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-lavender px-6 text-center">
      <LogoMark className="h-12 w-12" />
      <p className="mt-8 text-sm font-bold uppercase tracking-wider text-brand-600">404</p>
      <h1 className="mt-2 text-3xl font-extrabold text-navy-900">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you’re looking for doesn’t exist or was moved.</p>
      <Link to="/" className="mt-8 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
        Go home
      </Link>
    </div>
  )
}
