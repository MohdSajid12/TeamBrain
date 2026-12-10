import { configureStore } from '@reduxjs/toolkit'
import authReducer, { logout } from './slices/authSlice'
import uiReducer from './slices/uiSlice'
import { setUnauthorizedHandler } from '../services/api'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
  },
})

// Any 401 from the API ends the session
setUnauthorizedHandler(() => {
  if (store.getState().auth.user) store.dispatch(logout())
})
