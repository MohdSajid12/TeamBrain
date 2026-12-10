import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderPlus, Folder, Pencil, Trash2 } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import SearchInput from '../components/common/SearchInput'
import FolderFormModal from '../components/folders/FolderFormModal'
import { Button, Spinner, ErrorState, EmptyState, Dropdown, ConfirmDialog } from '../components/ui'
import { folderService } from '../services/document.service'
import { getErrorMessage } from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { formatBytes, formatDate } from '../utils/format'

export default function Folders() {
  const { canEditContent } = useAuth()
  const toast = useToast()
  const { data: folders, setData, loading, error, reload } = useFetch(() => folderService.list(), [])
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return folders || []
    return (folders || []).filter((f) => f.name.toLowerCase().includes(q) || f.description?.toLowerCase().includes(q))
  }, [folders, search])

  const save = async (values) => {
    if (editing) {
      const updated = await folderService.update(editing._id, values)
      setData((list) => list.map((f) => (f._id === updated._id ? { ...f, ...updated } : f)).sort((a, b) => a.name.localeCompare(b.name)))
      toast.success('Folder updated')
    } else {
      const created = await folderService.create(values)
      setData((list) => [...list, created].sort((a, b) => a.name.localeCompare(b.name)))
      toast.success(`Folder “${created.name}” created`)
    }
  }

  const confirmDelete = async () => {
    setDeleteLoading(true)
    try {
      const res = await folderService.remove(deleting._id)
      setData((list) => list.filter((f) => f._id !== deleting._id))
      toast.success(res.message)
      setDeleting(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleteLoading(false)
    }
  }

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Folders"
        description="Group documents by team, project or topic."
        actions={
          canEditContent && (
            <Button icon={FolderPlus} onClick={openCreate}>
              New folder
            </Button>
          )
        }
      />

      {(folders?.length > 0 || search) && (
        <SearchInput value={search} onChange={setSearch} placeholder="Search folders..." className="mb-5 max-w-sm" />
      )}

      {loading && !folders ? (
        <Spinner />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          {search ? (
            <EmptyState icon={Folder} title="No folders found" description={`Nothing matches “${search}”.`} />
          ) : (
            <EmptyState
              icon={Folder}
              title="No folders yet"
              description={canEditContent ? 'Create folders to keep documents organised by department or project.' : 'Your admins haven’t created any folders yet.'}
              action={canEditContent && <Button icon={FolderPlus} onClick={openCreate}>Create folder</Button>}
            />
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((folder) => (
            <div key={folder._id} className="card group relative p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ backgroundColor: `${folder.color}1A`, color: folder.color }}>
                  <Folder className="h-6 w-6" fill="currentColor" fillOpacity={0.15} />
                </span>
                {canEditContent && (
                  <div className="relative z-10">
                    <Dropdown
                      items={[
                        { label: 'Edit', icon: Pencil, onClick: () => { setEditing(folder); setFormOpen(true) } },
                        { label: 'Delete', icon: Trash2, onClick: () => setDeleting(folder), danger: true },
                      ]}
                    />
                  </div>
                )}
              </div>
              <Link to={`/folders/${folder._id}`} className="mt-4 block after:absolute after:inset-0">
                <h3 className="truncate text-base font-bold text-navy-900 group-hover:text-brand-700">{folder.name}</h3>
                <p className="mt-1 line-clamp-2 min-h-10 text-sm text-slate-500">{folder.description || 'No description'}</p>
              </Link>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">
                  {folder.documentCount} file{folder.documentCount === 1 ? '' : 's'} · {formatBytes(folder.totalSize)}
                </span>
                <span>{formatDate(folder.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <FolderFormModal open={formOpen} folder={editing} onClose={() => setFormOpen(false)} onSubmit={save} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteLoading}
        title="Delete folder"
        message={
          <>
            Delete <strong className="text-navy-900">{deleting?.name}</strong>?{' '}
            {deleting?.documentCount
              ? `Its ${deleting.documentCount} document(s) will not be deleted. They will move to All Documents.`
              : 'This folder is empty.'}
          </>
        }
      />
    </>
  )
}
