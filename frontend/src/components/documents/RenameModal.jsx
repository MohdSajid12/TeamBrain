import { useEffect, useState } from 'react'
import { Modal, Button, Input } from '../ui'

export default function RenameModal({ open, title = 'Rename', label = 'Name', initialValue = '', onClose, onSubmit, maxLength = 200 }) {
  const [value, setValue] = useState(initialValue)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setValue(initialValue)
      setError('')
    }
  }, [open, initialValue])

  const submit = async (e) => {
    e.preventDefault()
    if (!value.trim()) return setError(`${label} is required`)
    setSaving(true)
    try {
      await onSubmit(value.trim())
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={saving ? undefined : onClose} title={title} size="sm">
      <form onSubmit={submit} className="space-y-5">
        <Input label={label} value={value} onChange={(e) => setValue(e.target.value)} error={error} maxLength={maxLength} autoFocus />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  )
}
