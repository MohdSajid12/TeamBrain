import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { User, Lock, Mail, XCircle } from 'lucide-react'
import { Button, Input, Spinner, Avatar } from '../../components/ui'
import { authService } from '../../services/auth.service'
import { acceptInvitation } from '../../redux/slices/authSlice'
import { useAuth } from '../../hooks/useAuth'
import { useFetch } from '../../hooks/useFetch'
import { validatePassword } from '../../utils/validation'
import { ROLE_LABELS } from '../../utils/constants'

export default function AcceptInvite() {
  const { token } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { loading, error } = useAuth()
  const { data: invite, loading: loadingInvite, error: inviteError } = useFetch(() => authService.getInvitation(token), [token])
  const [form, setForm] = useState({ name: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})

  if (loadingInvite) return <Spinner label="Checking your invitation..." />

  if (inviteError) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <XCircle className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-navy-900">Invitation unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">{inviteError}. Ask your workspace admin to send a new invitation.</p>
        <Link to="/login" className="mt-6 inline-block text-sm font-semibold text-brand-600">
          Go to login
        </Link>
      </div>
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = 'Full name is required'
    const pw = validatePassword(form.password)
    if (pw) next.password = pw
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match'
    setErrors(next)
    if (Object.keys(next).length) return
    const result = await dispatch(acceptInvitation({ token, data: form }))
    if (acceptInvitation.fulfilled.match(result)) navigate('/dashboard', { replace: true })
  }

  return (
    <>
      <div className="mb-6 flex items-center gap-3 rounded-2xl bg-lavender p-4 ring-1 ring-brand-100">
        <Avatar name={invite.workspace?.name} src={invite.workspace?.logo} square />
        <div className="text-sm">
          <p className="text-slate-500">You’ve been invited to join</p>
          <p className="font-bold text-navy-900">
            {invite.workspace?.name} <span className="font-medium text-slate-500">as {ROLE_LABELS[invite.role]}</span>
          </p>
        </div>
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">Create your account</h1>
      {error && <div className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}
      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <Input label="Work email" icon={Mail} value={invite.email} disabled />
        <Input label="Full name" icon={User} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} maxLength={100} autoFocus />
        <Input label="Password" type="password" icon={Lock} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} hint="8+ characters with a letter and a number." />
        <Input label="Confirm password" type="password" icon={Lock} autoComplete="new-password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} error={errors.confirmPassword} />
        <Button type="submit" size="lg" className="w-full !mt-6" loading={loading}>
          Join workspace
        </Button>
      </form>
    </>
  )
}
