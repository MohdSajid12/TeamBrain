import { useEffect, useState } from 'react'
import { Folder, Files, Check } from 'lucide-react'
import { Modal, Button } from '../ui'

export default function MoveModal({ open, onClose, onSubmit, folders = [], currentFolderId = null, count = 1 }) {
  const [target, setTarget] = useState(currentFolderId || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setTarget(currentFolderId || '')
      setError('')
    }
  }, [open, currentFolderId])

  const submit = async () => {
    setSaving(true)
    try {
      await onSubmit(target || null)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const options = [{ _id: '', name: 'All Documents', root: true }, ...folders]

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={count > 1 ? `Move ${count} documents` : 'Move document'}
      description="Choose a destination folder"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            Move here
          </Button>
        </>
      }
    >
      <div className="max-h-80 space-y-1 overflow-y-auto">
        {options.map((f) => {
          const selected = target === f._id
          const Icon = f.root ? Files : Folder
          return (
            <button
              key={f._id || 'root'}
              type="button"
              onClick={() => setTarget(f._id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${selected ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200' : 'hover:bg-slate-50'}`}
            >
              <Icon className="h-4 w-4 shrink-0" style={!f.root ? { color: f.color } : undefined} />
              <span className="flex-1 truncate font-medium">{f.name}</span>
              {selected && <Check className="h-4 w-4" />}
            </button>
          )
        })}
      </div>
      {error && <p className="mt-3 text-xs font-medium text-red-600">{error}</p>}
    </Modal>
  )
}
