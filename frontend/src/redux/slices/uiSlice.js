import { createSlice, nanoid } from '@reduxjs/toolkit'

const uiSlice = createSlice({
  name: 'ui',
  initialState: { toasts: [], sidebarOpen: false },
  reducers: {
    addToast: {
      reducer(state, { payload }) {
        state.toasts.push(payload)
      },
      prepare: ({ type = 'success', message }) => ({ payload: { id: nanoid(), type, message } }),
    },
    removeToast(state, { payload }) {
      state.toasts = state.toasts.filter((t) => t.id !== payload)
    },
    setSidebarOpen(state, { payload }) {
      state.sidebarOpen = payload
    },
  },
})

export const { addToast, removeToast, setSidebarOpen } = uiSlice.actions
export default uiSlice.reducer
