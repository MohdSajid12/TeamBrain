import { useCallback, useMemo, useState } from 'react'
import DocumentViewer from '../components/common/DocumentViewer'
import RenameModal from '../components/documents/RenameModal'
import MoveModal from '../components/documents/MoveModal'
import { ConfirmDialog } from '../components/ui'
import { documentService } from '../services/document.service'
import { getErrorMessage } from '../services/api'
import { saveBlob } from '../utils/download'
import { useToast } from './useToast'

/**
 * Shared document actions (view, download, rename, move, delete) with their modals.
 * onChange(type, payload) lets the page update its list: 'update' | 'delete'.
 */
export function useDocumentActions({ folders = [], onChange } = {}) {
  const toast = useToast()
  const [viewing, setViewing] = useState(null)
  const [renaming, setRenaming] = useState(null)
  const [moving, setMoving] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const download = useCallback(
    async (doc) => {
      try {
        const res = await documentService.fileBlob(doc._id, 'download')
        saveBlob(res.data, doc.name, res.headers['content-disposition'])
      } catch (err) {
        toast.error(getErrorMessage(err, 'Download failed'))
      }
    },
    [toast]
  )

  const handlers = useMemo(
    () => ({
      onView: setViewing,
      onDownload: download,
      onRename: setRenaming,
      onMove: setMoving,
      onDelete: setDeleting,
    }),
    [download]
  )

  const rename = async (name) => {
    try {
      const updated = await documentService.rename(renaming._id, name)
      onChange?.('update', updated)
      toast.success('Document renamed')
    } catch (err) {
      throw new Error(getErrorMessage(err))
    }
  }

  const move = async (folderId) => {
    try {
      const updated = await documentService.move(moving._id, folderId)
      onChange?.('update', updated)
      toast.success(`Moved to ${updated.folderId?.name || 'All Documents'}`)
    } catch (err) {
      throw new Error(getErrorMessage(err))
    }
  }

  const confirmDelete = async () => {
    setDeleteLoading(true)
    try {
      await documentService.remove(deleting._id)
      onChange?.('delete', deleting)
      toast.success('Document deleted')
      setDeleting(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleteLoading(false)
    }
  }

  const modals = (
    <>
      <DocumentViewer document={viewing} onClose={() => setViewing(null)} onDownload={download} />
      <RenameModal
        open={Boolean(renaming)}
        title="Rename document"
        label="Document name"
        initialValue={renaming?.name}
        onClose={() => setRenaming(null)}
        onSubmit={rename}
      />
      <MoveModal
        open={Boolean(moving)}
        folders={folders}
        currentFolderId={moving?.folderId?._id || moving?.folderId || null}
        onClose={() => setMoving(null)}
        onSubmit={move}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteLoading}
        title="Delete document"
        message={
          <>
            <strong className="text-navy-900">{deleting?.name}</strong> will be permanently deleted. This cannot be undone.
          </>
        }
      />
    </>
  )

  return { handlers, modals }
}
