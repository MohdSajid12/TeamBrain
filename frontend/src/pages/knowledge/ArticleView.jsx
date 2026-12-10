import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Trash2, Eye, EyeOff, Tag, Clock, User } from 'lucide-react'
import { Button, Spinner, ErrorState, Badge, ConfirmDialog } from '../../components/ui'
import { articleService } from '../../services/article.service'
import { getErrorMessage } from '../../services/api'
import { useFetch } from '../../hooks/useFetch'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { formatDateTime } from '../../utils/format'

export default function ArticleView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { canEditContent } = useAuth()
  const { data: article, setData, loading, error, reload } = useFetch(() => articleService.get(id), [id])
  const [toggling, setToggling] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (loading && !article) return <Spinner />
  if (error) {
    return (
      <div className="card">
        <ErrorState message={error} onRetry={reload} />
        <div className="pb-8 text-center">
          <Link to="/knowledge-base" className="text-sm font-semibold text-brand-600">Back to Knowledge Base</Link>
        </div>
      </div>
    )
  }

  const published = article.status === 'published'

  const togglePublish = async () => {
    setToggling(true)
    try {
      setData(await articleService.setPublished(article._id, !published))
      toast.success(published ? 'Article unpublished' : 'Article published')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setToggling(false)
    }
  }

  const remove = async () => {
    setDeleting(true)
    try {
      await articleService.remove(article._id)
      toast.success('Article deleted')
      navigate('/knowledge-base', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
      setDeleting(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link to="/knowledge-base" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Knowledge Base
        </Link>
        {canEditContent && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={published ? EyeOff : Eye} onClick={togglePublish} loading={toggling}>
              {published ? 'Unpublish' : 'Publish'}
            </Button>
            <Button to={`/knowledge-base/${article._id}/edit`} variant="secondary" icon={Pencil}>
              Edit
            </Button>
            <Button variant="secondary" icon={Trash2} className="!text-red-600" onClick={() => setDeleteOpen(true)}>
              Delete
            </Button>
          </div>
        )}
      </div>

      <article className="card overflow-hidden">
        <header className="border-b border-slate-100 bg-gradient-to-br from-brand-50 to-white p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{article.category}</Badge>
            <Badge tone={published ? 'green' : 'amber'}>{published ? 'Published' : 'Draft'}</Badge>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-4xl">{article.title}</h1>
          {article.description && <p className="mt-3 text-base text-slate-600">{article.description}</p>}
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-4 w-4" />
              {article.createdBy?.name || article.authorName || 'Former member'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              Updated {formatDateTime(article.updatedAt)}
              {article.updatedBy?.name && ` by ${article.updatedBy.name}`}
            </span>
          </div>
        </header>
        <div className="whitespace-pre-wrap break-words p-6 text-[15px] leading-7 text-slate-800 sm:p-10">{article.content}</div>
        {article.tags?.length > 0 && (
          <footer className="flex flex-wrap gap-2 border-t border-slate-100 px-6 py-5 sm:px-10">
            {article.tags.map((t) => (
              <span key={t} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                <Tag className="h-3 w-3" />
                {t}
              </span>
            ))}
          </footer>
        )}
      </article>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={remove}
        loading={deleting}
        title="Delete article"
        message={`“${article.title}” will be permanently deleted.`}
      />
    </div>
  )
}
