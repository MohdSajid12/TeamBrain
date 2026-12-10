import { Link } from 'react-router-dom'

export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#6938EF" />
      <path
        d="M11 10.5a4 4 0 0 1 5-1.2 4 4 0 0 1 5 1.2 3.6 3.6 0 0 1 1.8 5.3A3.6 3.6 0 0 1 21 21.4a4 4 0 0 1-5 1.3 4 4 0 0 1-5-1.3 3.6 3.6 0 0 1-1.8-5.6A3.6 3.6 0 0 1 11 10.5Z"
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M16 9.3v13.4" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export default function Logo({ to = '/', light = false, className = '' }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}>
        Team<span className="text-brand-500">Brain</span>
      </span>
    </Link>
  )
}
