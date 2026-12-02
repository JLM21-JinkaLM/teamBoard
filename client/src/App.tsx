import { lazy, Suspense, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { Route, Routes } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { AppLayout } from '@/components/layout/AppLayout';
import { GuestRoute, ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { userRefreshed } from '@/features/auth/authSlice';
import { useMeQuery } from '@/services/api';

// Route-level code splitting keeps the first load small.
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const BoardPage = lazy(() => import('@/pages/BoardPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

/** Re-validates the saved session on start-up and keeps the theme class in sync. */
function AppEffects() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((s) => s.auth.token);
  const theme = useAppSelector((s) => s.ui.theme);
  const { data: me } = useMeQuery(undefined, { skip: !token });

  useEffect(() => {
    if (me) dispatch(userRefreshed(me));
  }, [me, dispatch]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return null;
}

export default function App() {
  const theme = useAppSelector((s) => s.ui.theme);
  return (
    <>
      <AppEffects />
      <Suspense fallback={<FullPageSpinner />}>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="/boards/:boardId" element={<BoardPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3500,
          style: {
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: 500,
            background: theme === 'dark' ? '#1e293b' : '#ffffff',
            color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
            boxShadow: '0 12px 24px -8px rgb(15 23 42 / 0.25)',
          },
        }}
      />
    </>
  );
}
