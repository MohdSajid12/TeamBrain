import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { Button, Input } from '../../components/ui'
import { authService } from '../../services/auth.service'
import { getErrorMessage } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import { validatePassword } from '../../utils/validation'

export default function ResetPassword() {
  const { token } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({ password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    const pw = validatePassword(form.password)
    if (pw) next.password = pw
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match'
    setErrors(next)
    if (Object.keys(next).length) return

    setLoading(true)
    setError('')
    try {
      await authService.resetPassword(token, form)
      toast.success('Password updated. Please log in.')
      navigate('/login', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">Set a new password</h1>
      <p className="mt-2 text-sm text-slate-500">Choose a strong password you haven’t used before.</p>
      {error && <div className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}
      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Input label="New password" type="password" icon={Lock} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} hint="8+ characters with a letter and a number." autoFocus />
        <Input label="Confirm new password" type="password" icon={Lock} autoComplete="new-password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} error={errors.confirmPassword} />
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Update password
        </Button>
      </form>
      <p className="mt-8 text-center text-sm">
        <Link to="/login" className="font-semibold text-brand-600">
          Back to login
        </Link>
      </p>
    </>
  )
}
