import api from './api'

export const articleService = {
  list: (params) => api.get('/articles', { params }).then((r) => r.data),
  categories: () => api.get('/articles/categories').then((r) => r.data.data),
  get: (id) => api.get(`/articles/${id}`).then((r) => r.data.data),
  create: (data) => api.post('/articles', data).then((r) => r.data.data),
  update: (id, data) => api.patch(`/articles/${id}`, data).then((r) => r.data.data),
  setPublished: (id, published) => api.patch(`/articles/${id}/publish`, { published }).then((r) => r.data.data),
  remove: (id) => api.delete(`/articles/${id}`).then((r) => r.data),
}
