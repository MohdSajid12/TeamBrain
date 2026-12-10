import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Folder, BookOpen, Loader2 } from 'lucide-react'
import FileIcon from '../components/common/FileIcon'
import { Badge } from '../components/ui'
import { searchService } from '../services/team.service'
import { useDebounce } from '../hooks/useDebounce'

export default function GlobalSearch() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const debounced = useDebounce(q.trim(), 300)
  const ref = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (debounced.length < 2) {
      setResults(null)
      return
    }
    let cancelled = false
    setLoading(true)
    searchService
      .search(debounced)
      .then((data) => !cancelled && setResults(data))
      .catch(() => !cancelled && setResults({ documents: [], folders: [], articles: [] }))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [debounced])

  useEffect(() => {
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const go = (path) => {
    setOpen(false)
    setQ('')
    navigate(path)
  }

  const total = results ? results.documents.length + results.folders.length + results.articles.length : 0

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        placeholder="Search documents, folders, articles..."
        className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
        maxLength={100}
      />
      {open && q.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-12 z-40 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-100 bg-white p-2 shadow-xl">
          {loading && !results ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Searching...
            </div>
          ) : total === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No results for “{q.trim()}”</p>
          ) : (
            <>
              {results.documents.length > 0 && (
                <Section title="Documents">
                  {results.documents.map((d) => (
                    <Row key={d._id} onClick={() => go(`/documents?q=${encodeURIComponent(d.name)}`)}>
                      <FileIcon type={d.fileType} size="sm" />
                      <span className="truncate">{d.name}</span>
                    </Row>
                  ))}
                </Section>
              )}
              {results.folders.length > 0 && (
                <Section title="Folders">
                  {results.folders.map((f) => (
                    <Row key={f._id} onClick={() => go(`/folders/${f._id}`)}>
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50">
                        <Folder className="h-4 w-4" style={{ color: f.color }} />
                      </span>
                      <span className="truncate">{f.name}</span>
                    </Row>
                  ))}
                </Section>
              )}
              {results.articles.length > 0 && (
                <Section title="Knowledge articles">
                  {results.articles.map((a) => (
                    <Row key={a._id} onClick={() => go(`/knowledge-base/${a._id}`)}>
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                        <BookOpen className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{a.title}</span>
                      {a.status === 'draft' && <Badge tone="amber">Draft</Badge>}
                    </Row>
                  ))}
                </Section>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

const Section = ({ title, children }) => (
  <div className="py-1">
    <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">{title}</p>
    {children}
  </div>
)

const Row = ({ children, onClick }) => (
  <button onClick={onClick} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-navy-900 hover:bg-lavender">
    {children}
  </button>
)
