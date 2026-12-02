import { CheckSquare, Clock, Crown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AvatarStack } from '@/components/ui/Avatar';
import { timeAgo } from '@/lib/utils';
import type { Board } from '@/types';

export function BoardCard({ board, currentUserId }: { board: Board; currentUserId?: string }) {
  const isOwner = board.owner === currentUserId;
  return (
    <Link
      to={`/boards/${board.id}`}
      className="card group relative flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-lift focus-visible:-translate-y-0.5"
    >
      <div className="relative h-20" style={{ background: `linear-gradient(135deg, ${board.color}, ${board.color}99)` }}>
        <div className="bg-grid absolute inset-0 opacity-60" />
        {isOwner && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/20 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
            <Crown className="h-3 w-3" /> Owner
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="truncate text-base font-semibold text-slate-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
          {board.title}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500 dark:text-slate-400">
          {board.description || 'No description'}
        </p>
        <div className="mt-4 flex items-center justify-between">
          <AvatarStack users={board.members.map((m) => m.user)} max={4} size="sm" />
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1" title="Tasks">
              <CheckSquare className="h-3.5 w-3.5" />
              {board.taskCount ?? 0}
            </span>
            <span className="inline-flex items-center gap-1" title="Last activity">
              <Clock className="h-3.5 w-3.5" />
              {timeAgo(board.updatedAt)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
