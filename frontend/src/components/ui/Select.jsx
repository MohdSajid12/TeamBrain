import { useId } from 'react'
import { ChevronDown } from 'lucide-react'

export default function Select({ label, error, options = [], placeholder, className = '', id, ...props }) {
  const autoId = useId()
  const selectId = id || autoId
  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="label">
          {label}
        </label>
      )}
      <div className="relative">
        <select id={selectId} className={`input appearance-none pr-9 ${error ? 'border-red-400' : ''}`} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}
