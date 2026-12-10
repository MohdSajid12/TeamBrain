import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { User, Building2, Mail, Lock } from 'lucide-react'
import { Button, Input } from '../../components/ui'
import { signup, clearError } from '../../redux/slices/authSlice'
import { useAuth } from '../../hooks/useAuth'
import { validatePassword } from '../../utils/validation'

export default function Signup() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { loading, error } = useAuth()
  const [form, setForm] = useState({ name: '', companyName: '', email: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    dispatch(clearError())
  }, [dispatch])

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = 'Full name is required'
    if (!form.companyName.trim()) next.companyName = 'Company name is required'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid work email'
    const pw = validatePassword(form.password)
    if (pw) next.password = pw
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match'
    setErrors(next)
    if (Object.keys(next).length) return

    const result = await dispatch(signup(form))
    if (signup.fulfilled.match(result)) navigate('/dashboard', { replace: true })
    else if (result.payload?.errors) {
      setErrors(Object.fromEntries(result.payload.errors.map((er) => [er.field, er.message])))
    }
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">Create your workspace</h1>
      <p className="mt-2 text-sm text-slate-500">Set up TeamBrain for your company in under a minute.</p>

      {error && <div className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}

      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" icon={User} autoComplete="name" placeholder="Jane Cooper" value={form.name} onChange={set('name')} error={errors.name} maxLength={100} autoFocus />
          <Input label="Company name" icon={Building2} autoComplete="organization" placeholder="Acme Inc." value={form.companyName} onChange={set('companyName')} error={errors.companyName} maxLength={100} />
        </div>
        <Input label="Work email" type="email" icon={Mail} autoComplete="email" placeholder="jane@acme.com" value={form.email} onChange={set('email')} error={errors.email} />
        <Input
          label="Password"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={form.password}
          onChange={set('password')}
          error={errors.password}
          hint="Use 8+ characters with at least one letter and one number."
        />
        <Input label="Confirm password" type="password" icon={Lock} autoComplete="new-password" placeholder="Repeat your password" value={form.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
        <Button type="submit" size="lg" className="w-full !mt-6" loading={loading}>
          Create workspace
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Log in
        </Link>
      </p>
    </>
  )
}
