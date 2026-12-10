import { Link } from 'react-router-dom'
import { Eye, Download, Pencil, FolderInput, Trash2, Folder } from 'lucide-react'
import FileIcon, { fileTypeLabel } from '../common/FileIcon'
import { Dropdown, Avatar } from '../ui'
import { formatBytes, formatDate } from '../../utils/format'
import { useAuth } from '../../hooks/useAuth'

/**
 * Document list: a table on desktop, cards on small screens.
 * handlers: { onView, onDownload, onRename, onMove, onDelete }
 */
export default function DocumentTable({ documents, handlers, selected, onToggleSelect, onToggleAll, showFolder = true }) {
  const { canModifyDocument } = useAuth()
  const selectable = Boolean(onToggleSelect)
  const allSelected = selectable && documents.length > 0 && documents.every((d) => selected.has(d._id))

  const actions = (doc) => [
    { label: 'View', icon: Eye, onClick: () => handlers.onView(doc) },
    { label: 'Download', icon: Download, onClick: () => handlers.onDownload(doc) },
    { label: 'Rename', icon: Pencil, onClick: () => handlers.onRename(doc), hidden: !canModifyDocument(doc) },
    { label: 'Move to folder', icon: FolderInput, onClick: () => handlers.onMove(doc), hidden: !canModifyDocument(doc) },
    { label: 'Delete', icon: Trash2, onClick: () => handlers.onDelete(doc), danger: true, hidden: !canModifyDocument(doc) },
  ]

  const uploader = (doc) => doc.uploadedBy?.name || doc.uploaderName || 'Former member'

  return (
    <>
      {/* Desktop */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {selectable && (
                <th className="w-10 py-3 pl-5">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={onToggleAll}
                    className="h-4 w-4 rounded accent-brand-600"
                    aria-label="Select all"
                  />
                </th>
              )}
              <th className={`py-3 ${selectable ? 'pl-2' : 'pl-5'}`}>Document name</th>
              <th className="py-3">Type</th>
              <th className="py-3">Size</th>
              <th className="py-3">Uploaded by</th>
              <th className="py-3">Upload date</th>
              <th className="py-3 pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {documents.map((doc) => (
              <tr key={doc._id} className={`group transition hover:bg-lavender ${selected?.has(doc._id) ? 'bg-brand-50/50' : ''}`}>
                {selectable && (
                  <td className="py-3 pl-5">
                    <input
                      type="checkbox"
                      checked={selected.has(doc._id)}
                      onChange={() => onToggleSelect(doc._id)}
                      className="h-4 w-4 rounded accent-brand-600"
                      aria-label={`Select ${doc.name}`}
                    />
                  </td>
                )}
                <td className={`py-3 ${selectable ? 'pl-2' : 'pl-5'}`}>
                  <button onClick={() => handlers.onView(doc)} className="flex max-w-xs items-center gap-3 text-left lg:max-w-md">
                    <FileIcon type={doc.fileType} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-navy-900 group-hover:text-brand-700">{doc.name}</span>
                      {showFolder && doc.folderId && (
                        <Link
                          to={`/folders/${doc.folderId._id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand-600"
                        >
                          <Folder className="h-3 w-3" style={{ color: doc.folderId.color }} />
                          {doc.folderId.name}
                        </Link>
                      )}
                    </span>
                  </button>
                </td>
                <td className="py-3">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{fileTypeLabel(doc.fileType)}</span>
                </td>
                <td className="py-3 text-slate-600">{formatBytes(doc.size)}</td>
                <td className="py-3">
                  <span className="flex items-center gap-2 text-slate-600">
                    <Avatar name={uploader(doc)} src={doc.uploadedBy?.avatar} size="xs" />
                    <span className="truncate">{uploader(doc)}</span>
                  </span>
                </td>
                <td className="py-3 text-slate-600">{formatDate(doc.createdAt)}</td>
                <td className="py-3 pr-5">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => handlers.onDownload(doc)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Download">
                      <Download className="h-4 w-4" />
                    </button>
                    <Dropdown items={actions(doc)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {documents.map((doc) => (
          <li key={doc._id} className="flex items-center gap-3 px-4 py-3">
            {selectable && (
              <input
                type="checkbox"
                checked={selected.has(doc._id)}
                onChange={() => onToggleSelect(doc._id)}
                className="h-4 w-4 rounded accent-brand-600"
                aria-label={`Select ${doc.name}`}
              />
            )}
            <button onClick={() => handlers.onView(doc)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <FileIcon type={doc.fileType} size="sm" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-navy-900">{doc.name}</span>
                <span className="block truncate text-xs text-slate-500">
                  {fileTypeLabel(doc.fileType)} · {formatBytes(doc.size)} · {uploader(doc)} · {formatDate(doc.createdAt)}
                </span>
              </span>
            </button>
            <Dropdown items={actions(doc)} />
          </li>
        ))}
      </ul>
    </>
  )
}
