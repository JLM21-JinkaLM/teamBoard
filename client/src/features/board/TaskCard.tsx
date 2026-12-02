import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AlignLeft, Calendar } from 'lucide-react';
import { memo } from 'react';
import { AvatarStack } from '@/components/ui/Avatar';
import { PriorityBadge } from '@/components/ui/Misc';
import { cn, dueState, formatDue, labelStyle } from '@/lib/utils';
import type { Task } from '@/types';

const DUE_STYLES = {
  overdue: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
  today: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  soon: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  later: 'text-slate-500 dark:text-slate-400',
} as const;

interface TaskCardViewProps {
  task: Task;
  overlay?: boolean;
  dragging?: boolean;
  onOpen?: () => void;
}

/** Pure presentational card, also used for the floating drag overlay. */
export const TaskCardView = memo(function TaskCardView({ task, overlay, dragging, onOpen }: TaskCardViewProps) {
  const due = dueState(task.dueDate);
  return (
    <div
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen?.();
      }}
      className={cn(
        'group cursor-grab rounded-xl border border-slate-200 bg-white p-3 shadow-card transition active:cursor-grabbing dark:border-slate-700/80 dark:bg-slate-800',
        'hover:border-slate-300 hover:shadow-md dark:hover:border-slate-600',
        dragging && 'opacity-40',
        overlay && 'rotate-[2deg] scale-[1.02] cursor-grabbing shadow-lift ring-2 ring-brand-500/40',
      )}
    >
      {task.labels.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {task.labels.map((l) => (
            <span key={l} className={cn('rounded px-1.5 py-0.5 text-[10px] font-semibold', labelStyle(l))}>
              {l}
            </span>
          ))}
        </div>
      )}
      <p className="text-sm font-medium leading-snug text-slate-800 dark:text-slate-100">{task.title}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <PriorityBadge priority={task.priority} />
          {task.dueDate && due && (
            <span
              className={cn('inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium', DUE_STYLES[due])}
              title={due === 'overdue' ? 'Overdue' : 'Due date'}
            >
              <Calendar className="h-3 w-3" />
              {formatDue(task.dueDate)}
            </span>
          )}
          {task.description && <AlignLeft className="h-3.5 w-3.5 text-slate-400" aria-label="Has description" />}
        </div>
        {task.assignees.length > 0 && <AvatarStack users={task.assignees} max={3} size="xs" />}
      </div>
    </div>
  );
});

export function SortableTaskCard({ task, onOpen }: { task: Task; onOpen: (id: string) => void }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', columnId: task.column },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-label={`Task: ${task.title}`}
    >
      <TaskCardView task={task} dragging={isDragging} onOpen={() => onOpen(task.id)} />
    </div>
  );
}
