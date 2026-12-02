import { History, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Misc';
import { timeAgo } from '@/lib/utils';
import { useGetActivityQuery } from '@/services/api';

export function ActivityPanel({ boardId, open, onClose }: { boardId: string; open: boolean; onClose: () => void }) {
  const { data, isLoading } = useGetActivityQuery(boardId, { skip: !open });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 animate-fade-in bg-slate-950/30" onClick={onClose} aria-hidden="true" />
      <aside
        className="absolute inset-y-0 right-0 flex w-full max-w-sm animate-slide-in flex-col bg-white shadow-2xl dark:bg-slate-900"
        role="dialog"
        aria-label="Board activity"
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <History className="h-4 w-4 text-brand-600" /> Activity
          </h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close activity">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-4">
          {isLoading ? (
            <div className="space-y-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : data && data.length > 0 ? (
            <ol className="relative space-y-5 border-l border-slate-200 pl-6 dark:border-slate-800">
              {data.map((a) => (
                <li key={a.id} className="relative">
                  <span className="absolute -left-[38px] top-0">
                    <Avatar user={a.actor} size="sm" />
                  </span>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-white">{a.actor.name}</span> {a.message}
                  </p>
                  <time className="text-xs text-slate-400" dateTime={a.createdAt} title={new Date(a.createdAt).toLocaleString()}>
                    {timeAgo(a.createdAt)}
                  </time>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-12 text-center text-sm text-slate-500">No activity yet.</p>
          )}
        </div>
      </aside>
    </div>,
    document.body,
  );
}
