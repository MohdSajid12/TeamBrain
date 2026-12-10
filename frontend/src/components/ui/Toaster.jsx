import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { removeToast } from '../../redux/slices/uiSlice'

const styles = {
  success: { icon: CheckCircle2, color: 'text-emerald-500' },
  error: { icon: XCircle, color: 'text-red-500' },
  info: { icon: Info, color: 'text-brand-500' },
}

function Toast({ toast }) {
  const dispatch = useDispatch()
  const { icon: Icon, color } = styles[toast.type] || styles.info
  useEffect(() => {
    const t = setTimeout(() => dispatch(removeToast(toast.id)), toast.type === 'error' ? 6000 : 3500)
    return () => clearTimeout(t)
  }, [dispatch, toast])

  return (
    <div className="animate-toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl bg-white p-4 shadow-lg ring-1 ring-slate-200">
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} />
      <p className="flex-1 text-sm font-medium text-navy-900">{toast.message}</p>
      <button onClick={() => dispatch(removeToast(toast.id))} className="text-slate-400 hover:text-slate-600" aria-label="Dismiss">
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

export default function Toaster() {
  const toasts = useSelector((s) => s.ui.toasts)
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} />
      ))}
    </div>
  )
}
