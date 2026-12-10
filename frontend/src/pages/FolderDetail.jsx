import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Folder, UploadCloud, Pencil, Trash2, FileText } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import SearchInput from '../components/common/SearchInput'
import DocumentTable from '../components/documents/DocumentTable'
import UploadModal from '../components/documents/UploadModal'
import FolderFormModal from '../components/folders/FolderFormModal'
import { Button, Spinner, ErrorState, EmptyState, Pagination, ConfirmDialog } from '../components/ui'
import { documentService, folderService } from '../services/document.service'
import { getErrorMessage } from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useDebounce } from '../hooks/useDebounce'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { useDocumentActions } from '../hooks/useDocumentActions'
import { formatBytes } from '../utils/format'

export default function FolderDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { canEditContent } = useAuth()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const q = useDebounce(search.trim())
  const [uploadOpen, setUploadOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const folderQuery = useFetch(() => folderService.get(id), [id])
  const docsQuery = useFetch(() => documentService.list({ folderId: id, q: q || undefined, page, limit: 15 }), [id, q, page])
  const { data: folders } = useFetch(() => folderService.list(), [])

  const refresh = () => {
    docsQuery.reload()
    folderQuery.reload()
  }

  const { handlers, modals } = useDocumentActions({ folders: folders || [], onChange: refresh })

  if (folderQuery.loading && !folderQuery.data) return <Spinner />
  if (folderQuery.error) {
    return (
      <div className="card">
        <ErrorState message={folderQuery.error} />
        <div className="pb-8 text-center">
          <Link to="/folders" className="text-sm font-semibold text-brand-600">Back to folders</Link>
        </div>
      </div>
    )
  }

  const folder = folderQuery.data
  const documents = docsQuery.data?.data || []

  const deleteFolder = async () => {
    setDeleteLoading(true)
    try {
      const res = await folderService.remove(folder._id)
      toast.success(res.message)
      navigate('/folders', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
      setDeleteLoading(false)
    }
  }

  return (
    <>
      <PageHeader
        title={folder.name}
        description={`${folder.documentCount} document${folder.documentCount === 1 ? '' : 's'} · ${formatBytes(folder.totalSize)}${folder.description ? ` · ${folder.description}` : ''}`}
        actions={
          <>
            {canEditContent && (
              <>
                <Button variant="secondary" icon={Pencil} onClick={() => setEditOpen(true)}>
                  Edit
                </Button>
                <Button variant="secondary" icon={Trash2} onClick={() => setDeleteOpen(true)} className="!text-red-600">
                  Delete
                </Button>
              </>
            )}
            <Button icon={UploadCloud} onClick={() => setUploadOpen(true)}>
              Upload here
            </Button>
          </>
        }
      >
        <Link to="/folders" className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Folders
          <span className="text-slate-300">/</span>
          <Folder className="h-4 w-4" style={{ color: folder.color }} />
        </Link>
      </PageHeader>

      <div className="card">
        <div className="border-b border-slate-100 p-4">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search in this folder..." className="max-w-sm" />
        </div>
        {docsQuery.loading && !docsQuery.data ? (
          <Spinner />
        ) : docsQuery.error ? (
          <ErrorState message={docsQuery.error} onRetry={docsQuery.reload} />
        ) : documents.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={q ? 'No matching documents' : 'This folder is empty'}
            description={q ? 'Try a different search.' : 'Upload files here, or move existing documents into this folder from the Documents page.'}
            action={!q && <Button icon={UploadCloud} onClick={() => setUploadOpen(true)}>Upload documents</Button>}
          />
        ) : (
          <>
            <DocumentTable documents={documents} handlers={handlers} showFolder={false} />
            <Pagination pagination={docsQuery.data.pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={refresh} folders={folders || []} defaultFolderId={id} />
      <FolderFormModal
        open={editOpen}
        folder={folder}
        onClose={() => setEditOpen(false)}
        onSubmit={async (values) => {
          await folderService.update(folder._id, values)
          toast.success('Folder updated')
          folderQuery.reload()
        }}
      />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={deleteFolder}
        loading={deleteLoading}
        title="Delete folder"
        message={`Delete “${folder.name}”? Documents inside will not be deleted; they move to All Documents.`}
      />
      {modals}
    </>
  )
}
