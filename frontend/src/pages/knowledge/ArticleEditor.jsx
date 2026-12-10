import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, X } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { Button, Input, Textarea, Spinner, ErrorState } from '../../components/ui'
import { articleService } from '../../services/article.service'
import { getErrorMessage, getFieldErrors } from '../../services/api'
import { useFetch } from '../../hooks/useFetch'
import { useToast } from '../../hooks/useToast'

const EMPTY = { title: '', category: '', description: '', content: '', tags: [] }

export default function ArticleEditor() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [tagInput, setTagInput] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(null)

  const existing = useFetch(() => (isEdit ? articleService.get(id) : Promise.resolve(null)), [id])
  const { data: categories } = useFetch(() => articleService.categories(), [])

  useEffect(() => {
    if (existing.data) {
      const { title, category, description, content, tags } = existing.data
      setForm({ title, category, description: description || '', content, tags: tags || [] })
    }
  }, [existing.data])

  if (isEdit && existing.loading && !existing.data) return <Spinner />
  if (isEdit && existing.error) return <div className="card"><ErrorState message={existing.error} onRetry={existing.reload} /></div>

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const addTag = (raw) => {
    const tags = raw
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
    if (!tags.length) return
    setForm((f) => ({ ...f, tags: [...new Set([...f.tags, ...tags])].slice(0, 15) }))
    setTagInput('')
  }

  const validate = () => {
    const next = {}
    if (!form.title.trim()) next.title = 'Title is required'
    if (!form.category.trim()) next.category = 'Category is required'
    if (!form.content.trim()) next.content = 'Content is required'
    setErrors(next)
    return !Object.keys(next).length
  }

  // status: 'draft' | 'published' | undefined (keep current status when editing)
  const save = async (status) => {
    if (!validate()) return
    const pendingTags = tagInput.trim() ? [...new Set([...form.tags, ...tagInput.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)])] : form.tags
    const payload = { ...form, tags: pendingTags, title: form.title.trim(), category: form.category.trim() }
    if (status) payload.status = status
    setSaving(status || 'save')
    try {
      const article = isEdit ? await articleService.update(id, payload) : await articleService.create(payload)
      toast.success(isEdit ? 'Article saved' : article.status === 'published' ? 'Article published' : 'Draft saved')
      navigate(`/knowledge-base/${article._id}`)
    } catch (err) {
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(null)
    }
  }

  const published = existing.data?.status === 'published'

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={isEdit ? 'Edit article' : 'New article'}
        description={isEdit ? `Currently ${published ? 'published' : 'a draft'}` : 'Write once, and your whole team can find it.'}
      >
        <Link to={isEdit ? `/knowledge-base/${id}` : '/knowledge-base'} className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
      </PageHeader>

      <form
        className="card space-y-5 p-5 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault()
          save(isEdit ? undefined : 'draft')
        }}
      >
        <Input label="Title" value={form.title} onChange={set('title')} error={errors.title} maxLength={200} placeholder="e.g. How to request time off" autoFocus={!isEdit} />
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Input label="Category" value={form.category} onChange={set('category')} error={errors.category} maxLength={60} placeholder="e.g. HR, Engineering" list="article-categories" />
            <datalist id="article-categories">
              {(categories || []).map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="tag-input">Tags</label>
            <div className="input flex min-h-[42px] flex-wrap items-center gap-1.5 !py-1.5">
              {form.tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                  {t}
                  <button type="button" onClick={() => setForm({ ...form, tags: form.tags.filter((x) => x !== t) })} aria-label={`Remove ${t}`}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                id="tag-input"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault()
                    addTag(tagInput)
                  } else if (e.key === 'Backspace' && !tagInput && form.tags.length) {
                    setForm({ ...form, tags: form.tags.slice(0, -1) })
                  }
                }}
                onBlur={() => addTag(tagInput)}
                placeholder={form.tags.length ? '' : 'Type and press Enter'}
                className="min-w-24 flex-1 bg-transparent text-sm outline-none"
                maxLength={30}
              />
            </div>
            {errors.tags && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.tags}</p>}
          </div>
        </div>
        <Textarea label="Short description" rows={2} value={form.description} onChange={set('description')} error={errors.description} maxLength={500} hint="Shown on the article card. Up to 500 characters." />
        <Textarea label="Content" rows={16} value={form.content} onChange={set('content')} error={errors.content} placeholder="Write the article here. Line breaks are preserved." className="[&_textarea]:font-[inherit] [&_textarea]:leading-7" />

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <Button to={isEdit ? `/knowledge-base/${id}` : '/knowledge-base'} variant="ghost">
            Cancel
          </Button>
          {isEdit ? (
            <>
              <Button variant="secondary" onClick={() => save(published ? 'draft' : 'published')} loading={saving === (published ? 'draft' : 'published')} disabled={Boolean(saving)}>
                {published ? 'Save & unpublish' : 'Save & publish'}
              </Button>
              <Button type="submit" loading={saving === 'save'} disabled={Boolean(saving)}>
                Save changes
              </Button>
            </>
          ) : (
            <>
              <Button type="submit" variant="secondary" loading={saving === 'draft'} disabled={Boolean(saving)}>
                Save as draft
              </Button>
              <Button onClick={() => save('published')} loading={saving === 'published'} disabled={Boolean(saving)}>
                Publish
              </Button>
            </>
          )}
        </div>
      </form>
    </div>
  )
}
