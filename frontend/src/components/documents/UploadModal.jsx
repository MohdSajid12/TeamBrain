import { useEffect, useRef, useState } from 'react'
import { UploadCloud, X } from 'lucide-react'
import { Modal, Button, Select } from '../ui'
import FileIcon from '../common/FileIcon'
import { documentService } from '../../services/document.service'
import { getErrorMessage } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import { formatBytes } from '../../utils/format'
import { ACCEPTED_FILES, MAX_FILE_SIZE_MB } from '../../utils/constants'

const ALLOWED = ['pdf', 'docx', 'txt']
const MAX_FILES = 10
const ext = (name) => name.split('.').pop().toLowerCase()

export default function UploadModal({ open, onClose, onUploaded, folders = [], defaultFolderId = '' }) {
  const [files, setFiles] = useState([])
  const [folderId, setFolderId] = useState(defaultFolderId)
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef(null)
  const toast = useToast()

  useEffect(() => {
    if (open) setFolderId(defaultFolderId)
  }, [open, defaultFolderId])

  const reset = () => {
    setFiles([])
    setProgress(0)
    setError('')
    setFolderId(defaultFolderId)
  }

  const close = () => {
    if (uploading) return
    reset()
    onClose()
  }

  const addFiles = (list) => {
    setError('')
    const incoming = Array.from(list)
    const rejected = []
    const accepted = incoming.filter((f) => {
      if (!ALLOWED.includes(ext(f.name))) return rejected.push(`${f.name} (unsupported type)`) && false
      if (f.size > MAX_FILE_SIZE_MB * 1024 * 1024) return rejected.push(`${f.name} (over ${MAX_FILE_SIZE_MB} MB)`) && false
      return true
    })
    setFiles((prev) => {
      const merged = [...prev, ...accepted.filter((a) => !prev.some((p) => p.name === a.name && p.size === a.size))]
      if (merged.length > MAX_FILES) rejected.push(`only ${MAX_FILES} files per upload`)
      return merged.slice(0, MAX_FILES)
    })
    if (rejected.length) setError(`Skipped: ${rejected.join(', ')}`)
  }

  const upload = async () => {
    setUploading(true)
    setError('')
    try {
      const docs = await documentService.upload(files, folderId, setProgress)
      toast.success(`${docs.length} document${docs.length > 1 ? 's' : ''} uploaded`)
      onUploaded?.(docs)
      reset()
      onClose()
    } catch (err) {
      setError(getErrorMessage(err, 'Upload failed'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Upload documents"
      description={`PDF, DOCX or TXT · up to ${MAX_FILE_SIZE_MB} MB each · ${MAX_FILES} files at a time`}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={uploading}>
            Cancel
          </Button>
          <Button onClick={upload} loading={uploading} disabled={!files.length}>
            {uploading ? `Uploading ${progress}%` : `Upload${files.length ? ` ${files.length}` : ''}`}
          </Button>
        </>
      }
    >
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          addFiles(e.dataTransfer.files)
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${dragging ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-300 hover:bg-lavender'}`}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-navy-900">
          Drop files here or <span className="text-brand-600">browse</span>
        </p>
        <p className="mt-1 text-xs text-slate-500">PDF, DOCX, TXT</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_FILES}
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}

      {files.length > 0 && (
        <ul className="mt-4 space-y-2">
          {files.map((f) => (
            <li key={f.name + f.size} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5">
              <FileIcon type={ext(f.name)} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-navy-900">{f.name}</p>
                <p className="text-xs text-slate-500">{formatBytes(f.size)}</p>
              </div>
              {!uploading && (
                <button
                  onClick={() => setFiles((prev) => prev.filter((p) => p !== f))}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label={`Remove ${f.name}`}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {uploading && (
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      <Select
        className="mt-5"
        label="Save to folder"
        value={folderId}
        onChange={(e) => setFolderId(e.target.value)}
        placeholder="All Documents (no folder)"
        options={folders.map((f) => ({ value: f._id, label: f.name }))}
        disabled={uploading}
      />
    </Modal>
  )
}
