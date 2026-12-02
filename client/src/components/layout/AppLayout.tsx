import { LayoutGrid, LogOut } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { loggedOut } from '@/features/auth/authSlice';
import { useSocketConnection } from '@/hooks/useSocketConnection';
import { cn } from '@/lib/utils';
import { Avatar } from '../ui/Avatar';
import { Dropdown, MenuItem } from '../ui/Dropdown';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

function ConnectionIndicator() {
  const status = useAppSelector((s) => s.ui.connection);
  const meta = {
    connected: { label: 'Live', dot: 'bg-emerald-500', ping: true },
    connecting: { label: 'Connecting', dot: 'bg-amber-400', ping: false },
    disconnected: { label: 'Offline', dot: 'bg-rose-500', ping: false },
  }[status];
  return (
    <span
      className="hidden items-center gap-2 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300 sm:inline-flex"
      title={status === 'connected' ? 'Real-time updates are on' : 'Changes from teammates may be delayed'}
    >
      <span className="relative flex h-2 w-2">
        {meta.ping && <span className={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', meta.dot)} />}
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', meta.dot)} />
      </span>
      {meta.label}
    </span>
  );
}

export function AppLayout() {
  useSocketConnection();
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const logout = () => {
    dispatch(loggedOut());
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-lg dark:border-slate-800/80 dark:bg-slate-950/80">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4 sm:px-6">
          <Link to="/" aria-label="TeamBoard home">
            <Logo />
          </Link>
          <nav className="ml-4 hidden md:block">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                )
              }
            >
              <LayoutGrid className="h-4 w-4" /> Boards
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <ConnectionIndicator />
            <ThemeToggle />
            {user && (
              <Dropdown
                trigger={({ toggle, open }) => (
                  <button
                    onClick={toggle}
                    aria-expanded={open}
                    aria-haspopup="menu"
                    className="flex items-center gap-2 rounded-full p-0.5 pr-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Avatar user={user} size="md" />
                    <span className="hidden text-sm font-medium text-slate-700 dark:text-slate-200 sm:block">
                      {user.name.split(' ')[0]}
                    </span>
                  </button>
                )}
              >
                {(close) => (
                  <>
                    <div className="border-b border-slate-100 px-2.5 pb-2.5 pt-1.5 dark:border-slate-800">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{user.name}</p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                    </div>
                    <div className="pt-1.5">
                      <MenuItem
                        icon={<LogOut />}
                        onClick={() => {
                          close();
                          logout();
                        }}
                      >
                        Sign out
                      </MenuItem>
                    </div>
                  </>
                )}
              </Dropdown>
            )}
          </div>
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  );
}
