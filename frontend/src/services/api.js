import axios from 'axios'
import { tokenStorage } from '../utils/storage'

export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  timeout: 60000,
})

api.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let onUnauthorized = null
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isAuthCall = /^\/auth\/(login|signup|forgot-password|reset-password|invitations)/.test(url)
    if (status === 401 && !isAuthCall && onUnauthorized) onUnauthorized()
    return Promise.reject(error)
  }
)

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data instanceof Blob) return fallback
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please try again.'
  if (error?.message === 'Network Error') return 'Cannot reach the server. Check that the API is running.'
  // The Vite dev proxy answers with an empty 5xx when the backend is down
  if (error?.response?.status >= 500 && !error.response.data?.success) {
    return 'Cannot reach the server. Check that the backend is running.'
  }
  return fallback
}

export const getFieldErrors = (error) =>
  Object.fromEntries((error?.response?.data?.errors || []).map((e) => [e.field, e.message]))

// Logos and avatars are served from the API origin
export const assetUrl = (path) => (path ? (path.startsWith('http') ? path : `${API_ORIGIN}${path}`) : '')

export default api
