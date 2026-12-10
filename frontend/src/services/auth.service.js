import api from './api'

export const authService = {
  signup: (data) => api.post('/auth/signup', data).then((r) => r.data.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data.data),
  me: () => api.get('/auth/me').then((r) => r.data.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (token, data) => api.post(`/auth/reset-password/${token}`, data).then((r) => r.data),
  getInvitation: (token) => api.get(`/auth/invitations/${token}`).then((r) => r.data.data),
  acceptInvitation: (token, data) => api.post(`/auth/invitations/${token}/accept`, data).then((r) => r.data.data),
}
