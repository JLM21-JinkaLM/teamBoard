import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import authReducer, { loggedOut } from '@/features/auth/authSlice';
import uiReducer from '@/features/ui/uiSlice';
import { api } from '@/services/api';

const rootReducer = combineReducers({
  auth: authReducer,
  ui: uiReducer,
  [api.reducerPath]: api.reducer,
});

export function makeStore(preloadedState?: Partial<ReturnType<typeof rootReducer>>) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().concat(api.middleware),
  });
  setupListeners(store.dispatch);
  return store;
}

export const store = makeStore();

// Clear every cached query when the user signs out so the next user never sees stale data.
store.subscribe(
  (() => {
    let previousToken = store.getState().auth.token;
    return () => {
      const token = store.getState().auth.token;
      if (previousToken && !token) store.dispatch(api.util.resetApiState());
      previousToken = token;
    };
  })(),
);

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = AppStore['dispatch'];
export { loggedOut };
