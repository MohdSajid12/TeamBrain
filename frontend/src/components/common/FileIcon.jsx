import { FileText, FileType2, File } from 'lucide-react'

const types = {
  pdf: { icon: FileText, className: 'bg-red-50 text-red-600', label: 'PDF' },
  docx: { icon: FileType2, className: 'bg-sky-50 text-sky-600', label: 'DOCX' },
  txt: { icon: File, className: 'bg-slate-100 text-slate-600', label: 'TXT' },
}

export default function FileIcon({ type, size = 'md' }) {
  const t = types[type] || types.txt
  const Icon = t.icon
  const dims = size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-10 w-10 rounded-xl'
  const iconDims = size === 'lg' ? 'h-7 w-7' : 'h-5 w-5'
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${dims} ${t.className}`}>
      <Icon className={iconDims} />
    </span>
  )
}

export const fileTypeLabel = (type) => types[type]?.label || String(type).toUpperCase()
