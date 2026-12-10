import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MoreVertical } from 'lucide-react'

const MENU_WIDTH = 192

/**
 * Small action menu rendered in a portal so it is never clipped by
 * scrollable tables. items: [{ label, icon, onClick, danger, hidden }]
 */
export default function Dropdown({ items, trigger, label = 'Actions' }) {
  const [pos, setPos] = useState(null)
  const buttonRef = useRef(null)
  const menuRef = useRef(null)
  const visible = items.filter((i) => !i.hidden)
  const open = Boolean(pos)

  const toggle = (e) => {
    e.stopPropagation()
    if (open) return setPos(null)
    const rect = buttonRef.current.getBoundingClientRect()
    const estimatedHeight = visible.length * 38 + 8
    const top = rect.bottom + estimatedHeight + 8 > window.innerHeight ? rect.top - estimatedHeight - 4 : rect.bottom + 4
    const left = Math.max(8, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8))
    setPos({ top, left })
  }

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (!menuRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) setPos(null)
    }
    const dismiss = () => setPos(null)
    const esc = (e) => e.key === 'Escape' && setPos(null)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    window.addEventListener('scroll', dismiss, true)
    window.addEventListener('resize', dismiss)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
      window.removeEventListener('scroll', dismiss, true)
      window.removeEventListener('resize', dismiss)
    }
  }, [open])

  if (!visible.length) return null

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {trigger || <MoreVertical className="h-4 w-4" />}
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: pos.top, left: pos.left, width: MENU_WIDTH }}
            className="fixed z-[70] overflow-hidden rounded-xl border border-slate-100 bg-white py-1 shadow-lg"
          >
            {visible.map(({ label: text, icon: Icon, onClick, danger }) => (
              <button
                key={text}
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation()
                  setPos(null)
                  onClick()
                }}
                className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm ${danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                {Icon && <Icon className="h-4 w-4" />}
                {text}
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  )
}
