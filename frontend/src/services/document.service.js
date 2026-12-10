import api from './api'

export const documentService = {
  list: (params) => api.get('/documents', { params }).then((r) => r.data),
  get: (id) => api.get(`/documents/${id}`).then((r) => r.data.data),
  upload: (files, folderId, onProgress) => {
    const fd = new FormData()
    if (folderId) fd.append('folderId', folderId)
    files.forEach((f) => fd.append('files', f))
    return api
      .post('/documents', fd, {
        timeout: 0,
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
      })
      .then((r) => r.data.data)
  },
  rename: (id, name) => api.patch(`/documents/${id}`, { name }).then((r) => r.data.data),
  move: (id, folderId) => api.patch(`/documents/${id}/move`, { folderId: folderId || null }).then((r) => r.data.data),
  bulkMove: (documentIds, folderId) =>
    api.patch('/documents/move', { documentIds, folderId: folderId || null }).then((r) => r.data.data),
  remove: (id) => api.delete(`/documents/${id}`).then((r) => r.data),
  fileBlob: (id, mode = 'view') => api.get(`/documents/${id}/${mode}`, { responseType: 'blob', timeout: 0 }),
  preview: (id) => api.get(`/documents/${id}/preview`).then((r) => r.data.data),
}

export const folderService = {
  list: (params) => api.get('/folders', { params }).then((r) => r.data.data),
  get: (id) => api.get(`/folders/${id}`).then((r) => r.data.data),
  create: (data) => api.post('/folders', data).then((r) => r.data.data),
  update: (id, data) => api.patch(`/folders/${id}`, data).then((r) => r.data.data),
  remove: (id) => api.delete(`/folders/${id}`).then((r) => r.data),
}
