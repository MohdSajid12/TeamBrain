import { useMemo, useState } from 'react'
import { Activity as ActivityIcon } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import ActivityItem from '../components/common/ActivityItem'
import { Spinner, ErrorState, EmptyState, Pagination } from '../components/ui'
import { activityService } from '../services/team.service'
import { useFetch } from '../hooks/useFetch'

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'document', label: 'Documents' },
  { value: 'folder', label: 'Folders' },
  { value: 'article', label: 'Knowledge Base' },
  { value: 'member', label: 'Team' },
  { value: 'workspace', label: 'Workspace' },
]

const dayLabel = (date) => {
  const d = new Date(date)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export default function Activity() {
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useFetch(() => activityService.list({ type: type || undefined, page }), [type, page])

  const groups = useMemo(() => {
    const map = new Map()
    for (const a of data?.data || []) {
      const key = dayLabel(a.createdAt)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(a)
    }
    return [...map.entries()]
  }, [data])

  return (
    <>
      <PageHeader title="Activity" description="A timeline of everything happening in your workspace." />

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => {
              setType(f.value)
              setPage(1)
            }}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${type === f.value ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="card">
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : groups.length === 0 ? (
          <EmptyState icon={ActivityIcon} title="No activity yet" description="Actions like uploads, new articles and team changes will show up here." />
        ) : (
          <div className={loading ? 'opacity-60' : ''}>
            {groups.map(([day, items]) => (
              <section key={day} className="border-b border-slate-100 last:border-0">
                <h2 className="sticky top-16 z-10 bg-white/95 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-400 backdrop-blur">{day}</h2>
                <div className="space-y-5 px-5 pb-5">
                  {items.map((a) => (
                    <ActivityItem key={a._id} activity={a} />
                  ))}
                </div>
              </section>
            ))}
            <Pagination pagination={data.pagination} onPageChange={setPage} />
          </div>
        )}
      </div>
    </>
  )
}
