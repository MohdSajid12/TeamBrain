import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { Mail, Lock } from 'lucide-react'
import { Button, Input } from '../../components/ui'
import { login, clearError } from '../../redux/slices/authSlice'
import { useAuth } from '../../hooks/useAuth'

export default function Login() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { loading, error } = useAuth()
  const [form, setForm] = useState({ email: '', password: '', remember: true })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    dispatch(clearError())
  }, [dispatch])

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address'
    if (!form.password) next.password = 'Password is required'
    setErrors(next)
    if (Object.keys(next).length) return

    const result = await dispatch(login(form))
    if (login.fulfilled.match(result)) {
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    }
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">Welcome back</h1>
      <p className="mt-2 text-sm text-slate-500">Log in to your TeamBrain workspace.</p>

      {error && <div className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}

      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Input
          label="Email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@company.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          error={errors.email}
          autoFocus
        />
        <Input
          label="Password"
          type="password"
          icon={Lock}
          autoComplete="current-password"
          placeholder="Your password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          error={errors.password}
        />
        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={form.remember}
              onChange={(e) => setForm({ ...form, remember: e.target.checked })}
              className="h-4 w-4 rounded accent-brand-600"
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Log in
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        New to TeamBrain?{' '}
        <Link to="/signup" className="font-semibold text-brand-600 hover:text-brand-700">
          Create a workspace
        </Link>
      </p>
    </>
  )
}
