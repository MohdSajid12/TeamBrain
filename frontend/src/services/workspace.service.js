import api from './api'

const form = (field, file) => {
  const fd = new FormData()
  fd.append(field, file)
  return fd
}

export const workspaceService = {
  get: () => api.get('/workspace').then((r) => r.data.data),
  update: (data) => api.patch('/workspace', data).then((r) => r.data.data),
  uploadLogo: (file) => api.put('/workspace/logo', form('logo', file)).then((r) => r.data.data),
  removeLogo: () => api.delete('/workspace/logo').then((r) => r.data.data),
}

export const profileService = {
  update: (data) => api.patch('/profile', data).then((r) => r.data.data),
  uploadAvatar: (file) => api.put('/profile/avatar', form('avatar', file)).then((r) => r.data.data),
  removeAvatar: () => api.delete('/profile/avatar').then((r) => r.data.data),
  changePassword: (data) => api.put('/profile/password', data).then((r) => r.data),
}
