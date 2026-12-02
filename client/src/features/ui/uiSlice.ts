import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { User } from '@/types';

export type Theme = 'light' | 'dark';
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export interface UiState {
  theme: Theme;
  connection: ConnectionStatus;
  /** Users currently viewing the open board. */
  onlineUsers: User[];
}

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem('tb-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: (): UiState => ({ theme: initialTheme(), connection: 'connecting', onlineUsers: [] }),
  reducers: {
    themeToggled(state) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('tb-theme', state.theme);
      } catch {
        /* ignore */
      }
    },
    connectionChanged(state, action: PayloadAction<ConnectionStatus>) {
      state.connection = action.payload;
    },
    presenceUpdated(state, action: PayloadAction<User[]>) {
      state.onlineUsers = action.payload;
    },
  },
});

export const { themeToggled, connectionChanged, presenceUpdated } = uiSlice.actions;
export default uiSlice.reducer;
