import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { Modal, Button, Spinner, ErrorState } from '../ui'
import { documentService } from '../../services/document.service'
import { getErrorMessage } from '../../services/api'
import { formatBytes, formatDate } from '../../utils/format'
import { fileTypeLabel } from './FileIcon'

/** Previews a document: PDFs in an iframe, TXT as text, DOCX converted to HTML on the server. */
export default function DocumentViewer({ document: doc, onClose, onDownload }) {
  const [state, setState] = useState({ loading: true })

  useEffect(() => {
    if (!doc) return
    let objectUrl
    let cancelled = false
    setState({ loading: true })

    const load = async () => {
      try {
        if (doc.fileType === 'pdf') {
          const res = await documentService.fileBlob(doc._id, 'view')
          objectUrl = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
          if (!cancelled) setState({ kind: 'pdf', url: objectUrl })
        } else {
          const data = await documentService.preview(doc._id)
          if (!cancelled) setState(data)
        }
      } catch (err) {
        if (!cancelled) setState({ error: getErrorMessage(err, 'Could not load this document') })
      }
    }
    load()
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [doc])

  return (
    <Modal
      open={Boolean(doc)}
      onClose={onClose}
      size="full"
      title={doc?.name}
      description={doc && `${fileTypeLabel(doc.fileType)} · ${formatBytes(doc.size)} · Uploaded ${formatDate(doc.createdAt)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button icon={Download} onClick={() => onDownload(doc)}>
            Download
          </Button>
        </>
      }
    >
      <div className="min-h-[60vh]">
        {state.loading && <Spinner label="Loading preview..." />}
        {state.error && <ErrorState message={state.error} />}
        {state.kind === 'pdf' && <iframe title={doc?.name} src={state.url} className="h-[70vh] w-full rounded-xl border border-slate-200" />}
        {state.kind === 'text' && (
          <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-5 font-mono text-sm leading-relaxed text-slate-800">
            {state.text || '(This file is empty)'}
          </pre>
        )}
        {state.kind === 'html' && (
          <div
            className="doc-preview max-h-[70vh] overflow-auto rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-800 sm:p-10"
            // HTML comes from mammoth's DOCX conversion on our own server, which emits only basic formatting tags.
            dangerouslySetInnerHTML={{ __html: state.html || '<p>(This document is empty)</p>' }}
          />
        )}
      </div>
    </Modal>
  )
}
