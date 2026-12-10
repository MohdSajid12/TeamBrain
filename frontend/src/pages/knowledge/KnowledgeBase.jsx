import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, PenSquare, Tag, Clock } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import SearchInput from '../../components/common/SearchInput'
import { Button, Select, Spinner, ErrorState, EmptyState, Pagination, Badge, Avatar } from '../../components/ui'
import { articleService } from '../../services/article.service'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { useAuth } from '../../hooks/useAuth'
import { formatDate } from '../../utils/format'

export default function KnowledgeBase() {
  const { canEditContent } = useAuth()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const q = useDebounce(search.trim())

  const { data, loading, error, reload } = useFetch(
    () => articleService.list({ q: q || undefined, category: category || undefined, status: status || undefined, page }),
    [q, category, status, page]
  )
  const { data: categories } = useFetch(() => articleService.categories(), [])

  const articles = data?.data || []
  const hasFilters = Boolean(q || category || status)
  const resetPage = (fn) => (e) => {
    fn(e.target ? e.target.value : e)
    setPage(1)
  }

  return (
    <>
      <PageHeader
        title="Knowledge Base"
        description="Guides, policies and how-tos for your whole team."
        actions={
          canEditContent && (
            <Button to="/knowledge-base/new" icon={PenSquare}>
              New article
            </Button>
          )
        }
      />

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
        <SearchInput value={search} onChange={resetPage(setSearch)} placeholder="Search titles, content and tags..." className="md:max-w-sm md:flex-1" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:ml-auto md:flex">
          <Select
            value={category}
            onChange={resetPage(setCategory)}
            placeholder="All categories"
            options={(categories || []).map((c) => ({ value: c, label: c }))}
            className="md:w-48"
          />
          {canEditContent && (
            <Select
              value={status}
              onChange={resetPage(setStatus)}
              placeholder="All statuses"
              options={[
                { value: 'published', label: 'Published' },
                { value: 'draft', label: 'Drafts' },
              ]}
              className="md:w-40"
            />
          )}
        </div>
      </div>

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : articles.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={BookOpen}
            title={hasFilters ? 'No matching articles' : 'No articles yet'}
            description={
              hasFilters
                ? 'Try another search or category.'
                : canEditContent
                  ? 'Write your first article: an onboarding guide, a policy, or a how-to.'
                  : 'Nothing has been published yet. Check back soon.'
            }
            action={
              !hasFilters && canEditContent && (
                <Button to="/knowledge-base/new" icon={PenSquare}>
                  Write an article
                </Button>
              )
            }
          />
        </div>
      ) : (
        <>
          <div className={`grid gap-4 md:grid-cols-2 xl:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
            {articles.map((a) => (
              <Link key={a._id} to={`/knowledge-base/${a._id}`} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="brand">{a.category}</Badge>
                  {a.status === 'draft' && <Badge tone="amber">Draft</Badge>}
                </div>
                <h3 className="mt-3 line-clamp-2 text-lg font-bold leading-snug text-navy-900 group-hover:text-brand-700">{a.title}</h3>
                <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-500">{a.description || 'No description'}</p>
                {a.tags?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {a.tags.slice(0, 4).map((t) => (
                      <span key={t} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        <Tag className="h-3 w-3" />
                        {t}
                      </span>
                    ))}
                    {a.tags.length > 4 && <span className="text-xs text-slate-400">+{a.tags.length - 4}</span>}
                  </div>
                )}
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="flex min-w-0 items-center gap-2">
                    <Avatar name={a.createdBy?.name || a.authorName} src={a.createdBy?.avatar} size="xs" />
                    <span className="truncate">{a.createdBy?.name || a.authorName || 'Former member'}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDate(a.updatedAt)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
          {data.pagination.pages > 1 && (
            <div className="card mt-4">
              <Pagination pagination={data.pagination} onPageChange={setPage} />
            </div>
          )}
        </>
      )}
    </>
  )
}
