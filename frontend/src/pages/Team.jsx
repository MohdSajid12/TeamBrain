import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { UserPlus, Mail, Users, Shield, UserX, UserCheck, Trash2, Copy, Check, Clock, Crown, X } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import SearchInput from '../components/common/SearchInput'
import { Button, Input, Select, Modal, Spinner, ErrorState, EmptyState, Badge, roleTone, Avatar, Dropdown, ConfirmDialog } from '../components/ui'
import { teamService } from '../services/team.service'
import { getErrorMessage, getFieldErrors } from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { ROLE_LABELS, ROLE_OPTIONS } from '../utils/constants'
import { formatDate, timeAgo } from '../utils/format'
import { isEmail, validatePassword } from '../utils/validation'

function InviteModal({ open, onClose, onInvited }) {
  const [form, setForm] = useState({ email: '', role: 'employee' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (open) {
      setForm({ email: '', role: 'employee' })
      setError('')
      setLink('')
      setCopied(false)
    }
  }, [open])

  const submit = async (e) => {
    e.preventDefault()
    if (!isEmail(form.email)) return setError('Enter a valid email address')
    setSaving(true)
    setError('')
    try {
      const { inviteUrl } = await teamService.invite(form)
      setLink(inviteUrl)
      onInvited()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const copy = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Modal open={open} onClose={onClose} title="Invite a teammate" description="They’ll set their own name and password when they accept." size="sm">
      {link ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
            Invitation created for <strong>{form.email}</strong>. Share this link with them. It expires in 7 days.
          </div>
          <div className="flex gap-2">
            <input readOnly value={link} className="input font-mono text-xs" onFocus={(e) => e.target.select()} />
            <Button variant="secondary" icon={copied ? Check : Copy} onClick={copy}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setLink('')}>Invite another</Button>
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Input label="Work email" type="email" icon={Mail} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={error} placeholder="colleague@company.com" autoFocus />
          <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={ROLE_OPTIONS} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={saving}>Create invitation</Button>
          </div>
        </form>
      )}
    </Modal>
  )
}

function AddMemberModal({ open, onClose, onAdded }) {
  const empty = { name: '', email: '', password: '', role: 'employee' }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  useEffect(() => {
    if (open) {
      setForm(empty)
      setErrors({})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = 'Full name is required'
    if (!isEmail(form.email)) next.email = 'Enter a valid email address'
    const pw = validatePassword(form.password)
    if (pw) next.password = pw
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try {
      await teamService.add(form)
      toast.success(`${form.name} was added to the workspace`)
      onAdded()
      onClose()
    } catch (err) {
      const fields = getFieldErrors(err)
      setErrors(Object.keys(fields).length ? fields : { email: getErrorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add an employee" description="Create the account now and share the temporary password with them." size="sm">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} maxLength={100} autoFocus />
        <Input label="Work email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
        <Input label="Temporary password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} hint="They can change it in Settings after logging in." />
        <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={ROLE_OPTIONS} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Add employee</Button>
        </div>
      </form>
    </Modal>
  )
}

function RoleModal({ member, onClose, onSaved }) {
  const [role, setRole] = useState(member?.role)
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  useEffect(() => setRole(member?.role), [member])

  const save = async () => {
    setSaving(true)
    try {
      await teamService.updateRole(member._id, role)
      toast.success(`${member.user.name} is now ${ROLE_LABELS[role]}`)
      onSaved()
      onClose()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const descriptions = {
    admin: 'Full access, including team management and workspace settings.',
    manager: 'Can manage folders, all documents and knowledge articles.',
    employee: 'Can upload documents and read published articles.',
  }

  return (
    <Modal
      open={Boolean(member)}
      onClose={onClose}
      title="Change role"
      description={member?.user.name}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={saving} disabled={role === member?.role}>Save role</Button>
        </>
      }
    >
      <div className="space-y-2">
        {ROLE_OPTIONS.map((r) => (
          <label key={r.value} className={`flex cursor-pointer gap-3 rounded-xl border p-3.5 transition ${role === r.value ? 'border-brand-400 bg-brand-50' : 'border-slate-200 hover:bg-slate-50'}`}>
            <input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} className="mt-0.5 accent-brand-600" />
            <span>
              <span className="block text-sm font-semibold text-navy-900">{r.label}</span>
              <span className="block text-xs text-slate-500">{descriptions[r.value]}</span>
            </span>
          </label>
        ))}
      </div>
    </Modal>
  )
}

export default function Team() {
  const { canManageTeam, user } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [inviteOpen, setInviteOpen] = useState(params.get('invite') === '1')
  const [addOpen, setAddOpen] = useState(false)
  const [roleMember, setRoleMember] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

  const members = useFetch(() => teamService.list(), [])
  const invitations = useFetch(() => (canManageTeam ? teamService.invitations() : Promise.resolve([])), [canManageTeam])

  useEffect(() => {
    if (params.get('invite')) setParams({}, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (members.data || []).filter(
      (m) => (!roleFilter || m.role === roleFilter) && (!q || m.user.name.toLowerCase().includes(q) || m.user.email.toLowerCase().includes(q))
    )
  }, [members.data, search, roleFilter])

  const runConfirm = async () => {
    setConfirmLoading(true)
    try {
      await confirm.action()
      setConfirm(null)
      members.reload()
      invitations.reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setConfirmLoading(false)
    }
  }

  const memberActions = (m) => {
    const isSelf = m.user._id === user?._id
    if (!canManageTeam || isSelf || m.isOwner) return []
    const active = m.status === 'active'
    return [
      { label: 'Change role', icon: Shield, onClick: () => setRoleMember(m) },
      {
        label: active ? 'Deactivate' : 'Activate',
        icon: active ? UserX : UserCheck,
        onClick: () =>
          setConfirm({
            title: active ? 'Deactivate account' : 'Activate account',
            message: active
              ? `${m.user.name} will be signed out and won’t be able to log in until reactivated.`
              : `${m.user.name} will be able to log in again.`,
            label: active ? 'Deactivate' : 'Activate',
            variant: active ? 'danger' : 'primary',
            action: async () => {
              await teamService.updateStatus(m._id, active ? 'inactive' : 'active')
              toast.success(`${m.user.name} ${active ? 'deactivated' : 'activated'}`)
            },
          }),
      },
      {
        label: 'Remove from workspace',
        icon: Trash2,
        danger: true,
        onClick: () =>
          setConfirm({
            title: 'Remove member',
            message: `${m.user.name}’s account will be deleted. Documents and articles they created stay in the workspace.`,
            label: 'Remove',
            variant: 'danger',
            action: async () => {
              await teamService.remove(m._id)
              toast.success(`${m.user.name} was removed`)
            },
          }),
      },
    ]
  }

  const pending = invitations.data || []

  return (
    <>
      <PageHeader
        title="Team Members"
        description={members.data ? `${members.data.length} member${members.data.length === 1 ? '' : 's'} in this workspace` : 'Everyone in your workspace'}
        actions={
          canManageTeam && (
            <>
              <Button variant="secondary" icon={UserPlus} onClick={() => setAddOpen(true)}>Add employee</Button>
              <Button icon={Mail} onClick={() => setInviteOpen(true)}>Invite</Button>
            </>
          )
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email..." className="sm:max-w-sm sm:flex-1" />
          <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} placeholder="All roles" options={ROLE_OPTIONS} className="sm:ml-auto sm:w-48" />
        </div>

        {members.loading && !members.data ? (
          <Spinner />
        ) : members.error ? (
          <ErrorState message={members.error} onRetry={members.reload} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={Users} title="No members found" description="Try a different search or role filter." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((m) => (
              <li key={m._id} className="flex items-center gap-4 px-5 py-4">
                <Avatar name={m.user.name} src={m.user.avatar} size="md" className={m.status === 'inactive' ? 'opacity-50 grayscale' : ''} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-sm font-semibold text-navy-900">
                    {m.user.name}
                    {m.user._id === user?._id && <span className="text-xs font-normal text-slate-400">(you)</span>}
                    {m.isOwner && <Crown className="h-3.5 w-3.5 text-amber-500" aria-label="Workspace owner" />}
                  </p>
                  <p className="truncate text-xs text-slate-500">{m.user.email}</p>
                </div>
                <div className="hidden text-right text-xs text-slate-500 md:block">
                  <p>Joined {formatDate(m.joinedAt)}</p>
                  <p>{m.user.lastLoginAt ? `Active ${timeAgo(m.user.lastLoginAt)}` : 'Never logged in'}</p>
                </div>
                <div className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-2">
                  <Badge tone={roleTone[m.role]}>{ROLE_LABELS[m.role]}</Badge>
                  {m.status === 'inactive' && <Badge tone="red">Inactive</Badge>}
                </div>
                <div className="w-8">
                  <Dropdown items={memberActions(m)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {canManageTeam && pending.length > 0 && (
        <div className="card mt-6">
          <h2 className="border-b border-slate-100 px-5 py-4 text-base font-bold text-navy-900">Pending invitations</h2>
          <ul className="divide-y divide-slate-100">
            {pending.map((inv) => (
              <li key={inv._id} className="flex items-center gap-4 px-5 py-3.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <Clock className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy-900">{inv.email}</p>
                  <p className="text-xs text-slate-500">
                    Invited by {inv.invitedBy?.name || 'an admin'} · expires {formatDate(inv.expiresAt)}
                  </p>
                </div>
                <Badge tone={roleTone[inv.role]}>{ROLE_LABELS[inv.role]}</Badge>
                <button
                  onClick={() =>
                    setConfirm({
                      title: 'Revoke invitation',
                      message: `The invitation link for ${inv.email} will stop working.`,
                      label: 'Revoke',
                      variant: 'danger',
                      action: async () => {
                        await teamService.revokeInvitation(inv._id)
                        toast.success('Invitation revoked')
                      },
                    })
                  }
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Revoke invitation for ${inv.email}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <InviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} onInvited={invitations.reload} />
      <AddMemberModal open={addOpen} onClose={() => setAddOpen(false)} onAdded={members.reload} />
      <RoleModal member={roleMember} onClose={() => setRoleMember(null)} onSaved={members.reload} />
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        loading={confirmLoading}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.label}
        variant={confirm?.variant}
      />
    </>
  )
}
