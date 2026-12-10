import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { Button, Input } from '../../components/ui'
import { authService } from '../../services/auth.service'
import { getErrorMessage } from '../../services/api'
import { isEmail } from '../../utils/validation'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    if (!isEmail(email)) return setError('Enter a valid email address')
    setError('')
    setLoading(true)
    try {
      setResult(await authService.forgotPassword(email))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (result) {
    const devPath = result.devResetUrl && new URL(result.devResetUrl).pathname
    return (
      <div className="text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-navy-900">Check your reset link</h1>
        <p className="mt-2 text-sm text-slate-500">{result.message}</p>
        <p className="mt-2 text-sm text-slate-500">Your workspace admin can also help you regain access.</p>
        {devPath && (
          <div className="mt-6 rounded-xl border border-dashed border-amber-300 bg-amber-50 p-4 text-left text-sm text-amber-800">
            <p className="font-semibold">Development mode</p>
            <p className="mt-1">No email service is configured, so here is the reset link:</p>
            <Link to={devPath} className="mt-2 block break-all font-semibold text-brand-700 underline">
              Reset my password
            </Link>
          </div>
        )}
        <Link to="/login" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Back to login
        </Link>
      </div>
    )
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">Forgot password?</h1>
      <p className="mt-2 text-sm text-slate-500">Enter your account email and we’ll create a password reset link.</p>
      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Input label="Email" type="email" icon={Mail} placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} error={error} autoFocus />
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Send reset link
        </Button>
      </form>
      <Link to="/login" className="mt-8 flex items-center justify-center gap-2 text-sm font-semibold text-brand-600">
        <ArrowLeft className="h-4 w-4" /> Back to login
      </Link>
    </>
  )
}
