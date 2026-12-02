import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse, User } from '@/types';

const STORAGE_KEY = 'tb-auth';

export interface AuthState {
  token: string | null;
  user: User | null;
}

function loadInitialState(): AuthState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AuthState;
  } catch {
    /* storage unavailable or corrupted */
  }
  return { token: null, user: null };
}

function persist(state: AuthState) {
  try {
    if (state.token) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

const authSlice = createSlice({
  name: 'auth',
  initialState: loadInitialState,
  reducers: {
    credentialsReceived(state, action: PayloadAction<AuthResponse>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      persist(state);
    },
    userRefreshed(state, action: PayloadAction<User>) {
      state.user = action.payload;
      persist(state);
    },
    loggedOut(state) {
      state.token = null;
      state.user = null;
      persist(state);
    },
  },
});

export const { credentialsReceived, userRefreshed, loggedOut } = authSlice.actions;
export default authSlice.reducer;
