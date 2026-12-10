import { useId } from 'react'

export default function Textarea({ label, error, hint, className = '', id, rows = 4, ...props }) {
  const autoId = useId()
  const fieldId = id || autoId
  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className="label">
          {label}
        </label>
      )}
      <textarea id={fieldId} rows={rows} className={`input resize-y ${error ? 'border-red-400' : ''}`} {...props} />
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  )
}
