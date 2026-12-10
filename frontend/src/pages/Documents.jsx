import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { UploadCloud, FileText, FolderInput, X } from 'lucide-react'
import PageHeader from '../components/common/PageHeader'
import SearchInput from '../components/common/SearchInput'
import DocumentTable from '../components/documents/DocumentTable'
import UploadModal from '../components/documents/UploadModal'
import MoveModal from '../components/documents/MoveModal'
import { Button, Select, Spinner, ErrorState, EmptyState, Pagination } from '../components/ui'
import { documentService, folderService } from '../services/document.service'
import { getErrorMessage } from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { useDebounce } from '../hooks/useDebounce'
import { useToast } from '../hooks/useToast'
import { useDocumentActions } from '../hooks/useDocumentActions'
import { FILE_TYPES } from '../utils/constants'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'size', label: 'Largest first' },
]

export default function Documents() {
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  const [search, setSearch] = useState(params.get('q') || '')
  const debounced = useDebounce(search.trim())
  const type = params.get('type') || ''
  const folderId = params.get('folder') || ''
  const sort = params.get('sort') || 'newest'
  const page = Number(params.get('page')) || 1
  const [uploadOpen, setUploadOpen] = useState(false)
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false)
  const [selected, setSelected] = useState(new Set())

  const updateParams = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }

  // Keep the search box and the ?q= param in sync. Values we pushed ourselves are
  // ignored on the way back so they never overwrite what the user is typing.
  const query = params.get('q') || ''
  const pushedQuery = useRef(null)
  useEffect(() => {
    if (query !== debounced) {
      pushedQuery.current = debounced
      updateParams({ q: debounced })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])
  useEffect(() => {
    if (query === pushedQuery.current) return
    setSearch(query)
  }, [query])

  const { data, setData, loading, error, reload } = useFetch(
    () => documentService.list({ q: query || undefined, type: type || undefined, folderId: folderId || undefined, sort, page, limit: 15 }),
    [query, type, folderId, sort, page]
  )
  const { data: folders } = useFetch(() => folderService.list(), [])

  useEffect(() => setSelected(new Set()), [query, type, folderId, sort, page])

  const { handlers, modals } = useDocumentActions({
    folders: folders || [],
    onChange: (kind, payload) => {
      if (kind === 'delete') {
        setSelected((s) => {
          const next = new Set(s)
          next.delete(payload._id)
          return next
        })
        return reload()
      }
      // A moved document may no longer match the folder filter
      if (folderId && String(payload.folderId?._id || '') !== (folderId === 'root' ? '' : folderId)) return reload()
      setData((d) => ({ ...d, data: d.data.map((doc) => (doc._id === payload._id ? payload : doc)) }))
    },
  })

  const documents = data?.data || []
  const hasFilters = Boolean(query || type || folderId)
  const folderOptions = useMemo(
    () => [{ value: 'root', label: 'Not in a folder' }, ...(folders || []).map((f) => ({ value: f._id, label: f.name }))],
    [folders]
  )

  const toggleSelect = (id) =>
    setSelected((s) => {
      const next = new Set(s)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  const toggleAll = () =>
    setSelected((s) => (documents.every((d) => s.has(d._id)) ? new Set() : new Set(documents.map((d) => d._id))))

  const bulkMove = async (target) => {
    try {
      const { moved } = await documentService.bulkMove([...selected], target)
      const skipped = selected.size - moved
      toast.success(`${moved} document(s) moved${skipped > 0 ? `. ${skipped} skipped (you can only move your own uploads)` : ''}`)
      setSelected(new Set())
      reload()
    } catch (err) {
      throw new Error(getErrorMessage(err))
    }
  }

  return (
    <>
      <PageHeader
        title="Documents"
        description="Upload, preview and organise your team’s files."
        actions={
          <Button icon={UploadCloud} onClick={() => setUploadOpen(true)}>
            Upload documents
          </Button>
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search documents by name..." className="lg:max-w-sm lg:flex-1" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:ml-auto lg:flex">
            <Select value={type} onChange={(e) => updateParams({ type: e.target.value })} placeholder="All file types" options={FILE_TYPES} className="lg:w-40" />
            <Select value={folderId} onChange={(e) => updateParams({ folder: e.target.value })} placeholder="All folders" options={folderOptions} className="lg:w-48" />
            <Select value={sort} onChange={(e) => updateParams({ sort: e.target.value === 'newest' ? '' : e.target.value })} options={SORT_OPTIONS} className="lg:w-40" />
          </div>
        </div>

        {selected.size > 0 && (
          <div className="flex items-center gap-3 border-b border-brand-100 bg-brand-50 px-5 py-2.5 text-sm">
            <span className="font-semibold text-brand-800">{selected.size} selected</span>
            <Button size="sm" variant="secondary" icon={FolderInput} onClick={() => setBulkMoveOpen(true)}>
              Move to folder
            </Button>
            <button onClick={() => setSelected(new Set())} className="ml-auto inline-flex items-center gap-1 text-slate-500 hover:text-slate-700">
              <X className="h-4 w-4" /> Clear
            </button>
          </div>
        )}

        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : documents.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={FileText}
              title="No matching documents"
              description="Try a different search term or clear the filters."
              action={
                <Button variant="secondary" onClick={() => { setSearch(''); setParams({}, { replace: true }) }}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={FileText}
              title="No documents yet"
              description="Upload PDF, DOCX or TXT files to build your company library."
              action={<Button icon={UploadCloud} onClick={() => setUploadOpen(true)}>Upload documents</Button>}
            />
          )
        ) : (
          <div className={loading ? 'opacity-60 transition' : 'transition'}>
            <DocumentTable documents={documents} handlers={handlers} selected={selected} onToggleSelect={toggleSelect} onToggleAll={toggleAll} />
            <Pagination pagination={data.pagination} onPageChange={(p) => updateParams({ page: String(p) })} />
          </div>
        )}
      </div>

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={reload}
        folders={folders || []}
        defaultFolderId={folderId && folderId !== 'root' ? folderId : ''}
      />
      <MoveModal open={bulkMoveOpen} onClose={() => setBulkMoveOpen(false)} onSubmit={bulkMove} folders={folders || []} count={selected.size} />
      {modals}
    </>
  )
}
