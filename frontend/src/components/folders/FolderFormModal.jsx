import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { Modal, Button, Input, Textarea } from '../ui'
import { FOLDER_COLORS } from '../../utils/constants'
import { getErrorMessage, getFieldErrors } from '../../services/api'

export default function FolderFormModal({ open, folder, onClose, onSubmit }) {
  const [form, setForm] = useState({ name: '', description: '', color: FOLDER_COLORS[0] })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setForm({
        name: folder?.name || '',
        description: folder?.description || '',
        color: folder?.color || FOLDER_COLORS[0],
      })
      setErrors({})
    }
  }, [open, folder])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setErrors({ name: 'Folder name is required' })
    setSaving(true)
    try {
      await onSubmit({ ...form, name: form.name.trim() })
      onClose()
    } catch (err) {
      const fields = getFieldErrors(err)
      setErrors(Object.keys(fields).length ? fields : { name: getErrorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={saving ? undefined : onClose} title={folder ? 'Edit folder' : 'Create folder'} size="sm">
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Folder name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          error={errors.name}
          maxLength={100}
          placeholder="e.g. HR Policies"
          autoFocus
        />
        <Textarea
          label="Description (optional)"
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          error={errors.description}
          maxLength={500}
        />
        <div>
          <span className="label">Color</span>
          <div className="flex flex-wrap gap-2">
            {FOLDER_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm({ ...form, color: c })}
                className="flex h-8 w-8 items-center justify-center rounded-full ring-offset-2 transition hover:scale-110"
                style={{ backgroundColor: c, boxShadow: form.color === c ? `0 0 0 2px white, 0 0 0 4px ${c}` : undefined }}
                aria-label={`Color ${c}`}
              >
                {form.color === c && <Check className="h-4 w-4 text-white" />}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {folder ? 'Save changes' : 'Create folder'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
