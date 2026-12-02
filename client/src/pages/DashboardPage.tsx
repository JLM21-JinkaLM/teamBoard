import { CheckSquare, LayoutGrid, Plus, RefreshCw, Search, Users } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/Misc';
import { BoardCard } from '@/features/boards/BoardCard';
import { BoardFormModal, type BoardFormValues } from '@/features/boards/BoardFormModal';
import { errorMessage, greeting } from '@/lib/utils';
import { useCreateBoardMutation, useGetBoardsQuery } from '@/services/api';

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: number | string }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const user = useAppSelector((s) => s.auth.user);
  const { data: boards, isLoading, isError, error, refetch, isFetching } = useGetBoardsQuery();
  const [createBoard] = useCreateBoardMutation();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!boards) return [];
    if (!q) return boards;
    return boards.filter((b) => b.title.toLowerCase().includes(q) || b.description.toLowerCase().includes(q));
  }, [boards, query]);

  const stats = useMemo(() => {
    const list = boards ?? [];
    const people = new Set(list.flatMap((b) => b.members.map((m) => m.user.id)));
    return {
      boards: list.length,
      tasks: list.reduce((n, b) => n + (b.taskCount ?? 0), 0),
      people: people.size,
    };
  }, [boards]);

  const handleCreate = async (values: BoardFormValues) => {
    try {
      const board = await createBoard(values).unwrap();
      toast.success('Board created');
      navigate(`/boards/${board.id}`);
    } catch (err) {
      toast.error(errorMessage(err));
      throw err;
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-600 dark:text-brand-400">{greeting()},</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {user?.name ?? 'there'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Here is everything your teams are working on.</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>
          New board
        </Button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {isLoading ? (
          [0, 1, 2].map((i) => <Skeleton key={i} className="h-[74px]" />)
        ) : (
          <>
            <Stat icon={<LayoutGrid className="h-5 w-5" />} label="Boards" value={stats.boards} />
            <Stat icon={<CheckSquare className="h-5 w-5" />} label="Total tasks" value={stats.tasks} />
            <Stat icon={<Users className="h-5 w-5" />} label="Collaborators" value={stats.people} />
          </>
        )}
      </div>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Your boards</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input w-full pl-9 sm:w-64"
              placeholder="Search boards"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search boards"
            />
          </div>
          <Button variant="secondary" size="icon" onClick={() => refetch()} aria-label="Refresh boards" title="Refresh">
            <RefreshCw className={isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
          </Button>
        </div>
      </div>

      <div className="mt-5">
        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-52" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            icon={<RefreshCw className="h-6 w-6" />}
            title="Could not load your boards"
            description={errorMessage(error)}
            action={<Button onClick={() => refetch()}>Try again</Button>}
          />
        ) : boards && boards.length === 0 ? (
          <EmptyState
            icon={<LayoutGrid className="h-6 w-6" />}
            title="Create your first board"
            description="Boards hold your team's tasks. Invite teammates and watch updates appear live."
            action={
              <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>
                New board
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No boards match “{query}”.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((b) => (
              <BoardCard key={b.id} board={b} currentUserId={user?.id} />
            ))}
            <button
              onClick={() => setCreating(true)}
              className="flex min-h-[13rem] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-500 transition hover:border-brand-400 hover:bg-brand-50/50 hover:text-brand-600 dark:border-slate-700 dark:hover:border-brand-500 dark:hover:bg-brand-500/5 dark:hover:text-brand-400"
            >
              <Plus className="h-6 w-6" />
              New board
            </button>
          </div>
        )}
      </div>

      <BoardFormModal open={creating} onClose={() => setCreating(false)} onSubmit={handleCreate} />
    </div>
  );
}
