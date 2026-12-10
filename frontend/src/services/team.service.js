import api from './api'

export const teamService = {
  list: (params) => api.get('/members', { params }).then((r) => r.data.data),
  add: (data) => api.post('/members', data).then((r) => r.data.data),
  invitations: () => api.get('/members/invitations').then((r) => r.data.data),
  invite: (data) => api.post('/members/invitations', data).then((r) => r.data.data),
  revokeInvitation: (id) => api.delete(`/members/invitations/${id}`).then((r) => r.data),
  updateRole: (id, role) => api.patch(`/members/${id}/role`, { role }).then((r) => r.data.data),
  updateStatus: (id, status) => api.patch(`/members/${id}/status`, { status }).then((r) => r.data.data),
  remove: (id) => api.delete(`/members/${id}`).then((r) => r.data),
}

export const activityService = {
  list: (params) => api.get('/activities', { params }).then((r) => r.data),
}

export const dashboardService = {
  get: () => api.get('/dashboard').then((r) => r.data.data),
}

export const searchService = {
  search: (q, limit = 5) => api.get('/search', { params: { q, limit } }).then((r) => r.data.data),
}
