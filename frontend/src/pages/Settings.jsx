import { useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { User, Lock, Building2, Camera, Trash2 } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import { Button, Input, Textarea, Avatar, Badge, roleTone } from '../components/ui'
import { profileService, workspaceService } from '../services/workspace.service'
import { getErrorMessage, getFieldErrors } from '../services/api'
import { setUser, setWorkspace } from '../redux/slices/authSlice'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { tokenStorage } from '../utils/storage'
import { validatePassword } from '../utils/validation'
import { ROLE_LABELS, MAX_IMAGE_SIZE_MB } from '../utils/constants'
import { formatDate } from '../utils/format'

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

function ImagePicker({ name, src, square, onUpload, onRemove, label }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const pick = async (file) => {
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) return toast.error('Please choose a PNG, JPG or WEBP image')
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) return toast.error(`Image must be smaller than ${MAX_IMAGE_SIZE_MB} MB`)
    setBusy(true)
    try {
      await onUpload(file)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await onRemove()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center gap-5">
      <div className="relative">
        <Avatar name={name} src={src} size="xl" square={square} />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white shadow ring-2 ring-white hover:bg-brand-700"
          aria-label={`Change ${label}`}
        >
          <Camera className="h-4 w-4" />
        </button>
      </div>
      <div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()} loading={busy}>
            Upload {label}
          </Button>
          {src && (
            <Button size="sm" variant="ghost" icon={Trash2} onClick={remove} disabled={busy}>
              Remove
            </Button>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-500">PNG, JPG or WEBP, up to {MAX_IMAGE_SIZE_MB} MB.</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files[0])
          e.target.value = ''
        }}
      />
    </div>
  )
}

function Section({ icon: Icon, title, description, children }) {
  return (
    <section className="card grid gap-6 p-5 sm:p-8 lg:grid-cols-3">
      <div>
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-brand-600" />
          <h2 className="text-base font-bold text-navy-900">{title}</h2>
        </div>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <div className="lg:col-span-2">{children}</div>
    </section>
  )
}

function ProfileSection() {
  const dispatch = useDispatch()
  const toast = useToast()
  const { user, role } = useAuth()
  const [name, setName] = useState(user.name)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    if (!name.trim()) return setError('Full name is required')
    setSaving(true)
    setError('')
    try {
      dispatch(setUser(await profileService.update({ name: name.trim() })))
      toast.success('Profile updated')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section icon={User} title="Profile" description="Your name and photo are visible to your teammates.">
      <div className="space-y-6">
        <ImagePicker
          name={user.name}
          src={user.avatar}
          label="photo"
          onUpload={async (file) => {
            dispatch(setUser(await profileService.uploadAvatar(file)))
            toast.success('Profile picture updated')
          }}
          onRemove={async () => {
            dispatch(setUser(await profileService.removeAvatar()))
            toast.success('Profile picture removed')
          }}
        />
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={error} maxLength={100} />
            <Input label="Email" value={user.email} disabled hint="Contact your admin to change your email." />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
            Role: <Badge tone={roleTone[role]}>{ROLE_LABELS[role]}</Badge>
            <span>· Member since {formatDate(user.createdAt)}</span>
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={saving} disabled={name.trim() === user.name}>
              Save profile
            </Button>
          </div>
        </form>
      </div>
    </Section>
  )
}

function PasswordSection() {
  const toast = useToast()
  const empty = { currentPassword: '', newPassword: '', confirmPassword: '' }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.currentPassword) next.currentPassword = 'Current password is required'
    const pw = validatePassword(form.newPassword)
    if (pw) next.newPassword = pw
    if (form.newPassword !== form.confirmPassword) next.confirmPassword = 'Passwords do not match'
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    try {
      const res = await profileService.changePassword(form)
      // Other sessions are signed out; keep this one alive with the fresh token.
      tokenStorage.replace(res.data.token)
      setForm(empty)
      toast.success('Password changed. Other devices have been signed out.')
    } catch (err) {
      const fields = getFieldErrors(err)
      setErrors(Object.keys(fields).length ? fields : { currentPassword: getErrorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  return (
    <Section icon={Lock} title="Change password" description="Changing your password signs you out on other devices.">
      <form onSubmit={save} className="space-y-4">
        <Input label="Current password" type="password" autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} error={errors.currentPassword} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="New password" type="password" autoComplete="new-password" value={form.newPassword} onChange={set('newPassword')} error={errors.newPassword} hint="8+ characters with a letter and a number." />
          <Input label="Confirm new password" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            Update password
          </Button>
        </div>
      </form>
    </Section>
  )
}

function WorkspaceSection() {
  const dispatch = useDispatch()
  const toast = useToast()
  const { workspace } = useAuth()
  const [form, setForm] = useState({ name: workspace.name, description: workspace.description || '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setErrors({ name: 'Company name is required' })
    setSaving(true)
    setErrors({})
    try {
      dispatch(setWorkspace(await workspaceService.update({ name: form.name.trim(), description: form.description })))
      toast.success('Workspace updated')
    } catch (err) {
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const unchanged = form.name.trim() === workspace.name && form.description === (workspace.description || '')

  return (
    <Section icon={Building2} title="Workspace" description="Your company’s name, logo and description. Only admins can change these.">
      <div className="space-y-6">
        <ImagePicker
          name={workspace.name}
          src={workspace.logo}
          square
          label="logo"
          onUpload={async (file) => {
            dispatch(setWorkspace(await workspaceService.uploadLogo(file)))
            toast.success('Logo updated')
          }}
          onRemove={async () => {
            dispatch(setWorkspace(await workspaceService.removeLogo()))
            toast.success('Logo removed')
          }}
        />
        <form onSubmit={save} className="space-y-4">
          <Input label="Company name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} maxLength={120} />
          <Textarea
            label="Workspace description"
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            error={errors.description}
            maxLength={1000}
            hint={`${form.description.length}/1000`}
          />
          <div className="flex justify-end">
            <Button type="submit" loading={saving} disabled={unchanged}>
              Save workspace
            </Button>
          </div>
        </form>
      </div>
    </Section>
  )
}

export default function Settings() {
  const { canManageWorkspace } = useAuth()
  return (
    <>
      <PageHeader title="Settings" description="Manage your profile and workspace." />
      <div className="space-y-6">
        <ProfileSection />
        <PasswordSection />
        {canManageWorkspace && <WorkspaceSection />}
      </div>
    </>
  )
}
