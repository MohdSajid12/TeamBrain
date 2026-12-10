import { useState } from 'react'
import { assetUrl } from '../../services/api'
import { initials } from '../../utils/format'

const sizes = { xs: 'h-6 w-6 text-[10px]', sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg', xl: 'h-20 w-20 text-2xl' }

const palette = ['bg-brand-100 text-brand-700', 'bg-sky-100 text-sky-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700', 'bg-pink-100 text-pink-700']

export default function Avatar({ name = '', src, size = 'md', className = '', square = false }) {
  const [failed, setFailed] = useState(false)
  const color = palette[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % palette.length]
  const shape = square ? 'rounded-xl' : 'rounded-full'

  if (src && !failed) {
    return <img src={assetUrl(src)} alt={name} onError={() => setFailed(true)} className={`${sizes[size]} ${shape} shrink-0 object-cover ${className}`} />
  }
  return (
    <span className={`${sizes[size]} ${shape} ${color} inline-flex shrink-0 items-center justify-center font-bold ${className}`} aria-label={name}>
      {initials(name)}
    </span>
  )
}
