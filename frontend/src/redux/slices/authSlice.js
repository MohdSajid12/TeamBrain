import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { authService } from '../../services/auth.service'
import { getErrorMessage } from '../../services/api'
import { tokenStorage } from '../../utils/storage'

const persistSession = (session, remember) => {
  tokenStorage.set(session.token, remember)
  return session
}

export const login = createAsyncThunk('auth/login', async ({ remember, ...data }, { rejectWithValue }) => {
  try {
    return persistSession(await authService.login({ ...data, remember }), remember)
  } catch (err) {
    return rejectWithValue(getErrorMessage(err))
  }
})

export const signup = createAsyncThunk('auth/signup', async (data, { rejectWithValue }) => {
  try {
    return persistSession(await authService.signup(data), false)
  } catch (err) {
    return rejectWithValue({ message: getErrorMessage(err), errors: err.response?.data?.errors })
  }
})

export const acceptInvitation = createAsyncThunk('auth/acceptInvitation', async ({ token, data }, { rejectWithValue }) => {
  try {
    return persistSession(await authService.acceptInvitation(token, data), false)
  } catch (err) {
    return rejectWithValue(getErrorMessage(err))
  }
})

export const fetchMe = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  if (!tokenStorage.get()) return rejectWithValue(null)
  try {
    return await authService.me()
  } catch (err) {
    tokenStorage.clear()
    return rejectWithValue(getErrorMessage(err))
  }
})

const initialState = {
  user: null,
  workspace: null,
  role: null,
  memberId: null,
  initialized: false,
  loading: false,
  error: null,
}

const setSession = (state, { payload }) => {
  state.user = payload.user
  state.workspace = payload.workspace
  state.role = payload.role
  state.memberId = payload.memberId
  state.loading = false
  state.error = null
  state.initialized = true
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      tokenStorage.clear()
      return { ...initialState, initialized: true }
    },
    setUser(state, { payload }) {
      state.user = payload
    },
    setWorkspace(state, { payload }) {
      state.workspace = payload
    },
    clearError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    for (const thunk of [login, signup, acceptInvitation]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.loading = true
          state.error = null
        })
        .addCase(thunk.fulfilled, setSession)
        .addCase(thunk.rejected, (state, { payload }) => {
          state.loading = false
          state.error = typeof payload === 'string' ? payload : payload?.message
        })
    }
    builder
      .addCase(fetchMe.fulfilled, setSession)
      .addCase(fetchMe.rejected, (state) => ({ ...initialState, initialized: true, error: state.error }))
  },
})

export const { logout, setUser, setWorkspace, clearError } = authSlice.actions
export default authSlice.reducer
