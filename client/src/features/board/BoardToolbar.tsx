import { ArrowLeft, History, MoreHorizontal, Search, Settings, Trash2, UserPlus, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { AvatarStack } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Dropdown, MenuItem } from '@/components/ui/Dropdown';
import { cn, PRIORITIES, PRIORITY_META } from '@/lib/utils';
import type { Board, Priority, Role } from '@/types';
import { DEFAULT_FILTERS, isFiltering, type TaskFilters } from './filters';

interface Props {
  board: Board;
  role: Role;
  isOwner: boolean;
  taskCount: number;
  filters: TaskFilters;
  onFiltersChange: (f: TaskFilters) => void;
  onOpenMembers: () => void;
  onOpenActivity: () => void;
  onOpenSettings: () => void;
  onDelete: () => void;
}

export function BoardToolbar({
  board,
  role,
  isOwner,
  taskCount,
  filters,
  onFiltersChange,
  onOpenMembers,
  onOpenActivity,
  onOpenSettings,
  onDelete,
}: Props) {
  const online = useAppSelector((s) => s.ui.onlineUsers);
  const onlineIds = new Set(online.map((u) => u.id));
  const set = <K extends keyof TaskFilters>(k: K, v: TaskFilters[K]) => onFiltersChange({ ...filters, [k]: v });

  return (
    <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200" aria-label="Back to boards">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <span className="h-9 w-1.5 rounded-full" style={{ backgroundColor: board.color }} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 dark:text-white">{board.title}</h1>
            <p className="truncate text-sm text-slate-500 dark:text-slate-400">
              {board.description || `${taskCount} task${taskCount === 1 ? '' : 's'}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {online.length > 0 && (
              <div className="hidden items-center gap-2 sm:flex" title={`${online.map((u) => u.name).join(', ')} viewing now`}>
                <AvatarStack users={online} max={5} size="md" onlineIds={onlineIds} />
                <span className="text-xs font-medium text-slate-500">{online.length} online</span>
              </div>
            )}
            <Button variant="secondary" leftIcon={<UserPlus className="h-4 w-4" />} onClick={onOpenMembers}>
              <span className="hidden sm:inline">Share</span>
              <span className="rounded-full bg-slate-100 px-1.5 text-xs dark:bg-slate-800">{board.members.length}</span>
            </Button>
            <Button variant="secondary" size="icon" onClick={onOpenActivity} aria-label="Activity" title="Activity">
              <History className="h-4 w-4" />
            </Button>
            {role === 'admin' && (
              <Dropdown
                trigger={({ toggle }) => (
                  <Button variant="secondary" size="icon" onClick={toggle} aria-label="Board options">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                )}
              >
                {(close) => (
                  <>
                    <MenuItem
                      icon={<Settings />}
                      onClick={() => {
                        close();
                        onOpenSettings();
                      }}
                    >
                      Board settings
                    </MenuItem>
                    {isOwner && (
                      <MenuItem
                        danger
                        icon={<Trash2 />}
                        onClick={() => {
                          close();
                          onDelete();
                        }}
                      >
                        Delete board
                      </MenuItem>
                    )}
                  </>
                )}
              </Dropdown>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search tasks, labels…"
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              aria-label="Search tasks"
            />
          </div>

          <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900" role="group" aria-label="Assignee filter">
            {(
              [
                ['all', 'All'],
                ['me', 'My tasks'],
                ['unassigned', 'Unassigned'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                onClick={() => set('assignee', value)}
                aria-pressed={filters.assignee === value}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-semibold transition',
                  filters.assignee === value
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            className="input h-9 w-auto py-0 text-xs font-semibold"
            value={filters.priority}
            onChange={(e) => set('priority', e.target.value as Priority | 'all')}
            aria-label="Priority filter"
          >
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_META[p].label}
              </option>
            ))}
          </select>

          {isFiltering(filters) && (
            <Button variant="ghost" size="sm" leftIcon={<X className="h-3.5 w-3.5" />} onClick={() => onFiltersChange(DEFAULT_FILTERS)}>
              Clear filters
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
