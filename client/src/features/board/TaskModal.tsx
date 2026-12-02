import { Calendar, Check, Flag, Layers, Tag, Trash2, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { cn, labelStyle, PRIORITIES, PRIORITY_META, timeAgo, toDateInput } from '@/lib/utils';
import { useDeleteTaskMutation, useUpdateTaskMutation } from '@/services/api';
import type { BoardDetail, Priority, Task, TaskPatch } from '@/types';

interface Props {
  task: Task | undefined;
  detail: BoardDetail;
  onClose: () => void;
}

interface Draft {
  title: string;
  description: string;
  column: string;
  priority: Priority;
  dueDate: string;
  labels: string[];
  assignees: string[];
}

const toDraft = (t: Task): Draft => ({
  title: t.title,
  description: t.description,
  column: t.column,
  priority: t.priority,
  dueDate: toDateInput(t.dueDate),
  labels: [...t.labels],
  assignees: t.assignees.map((a) => a.id),
});

function SidebarLabel({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
      <span className="[&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>
      {children}
    </p>
  );
}

export function TaskModal({ task, detail, onClose }: Props) {
  const [draft, setDraft] = useState<Draft | null>(task ? toDraft(task) : null);
  const [labelInput, setLabelInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [updateTask, { isLoading: saving }] = useUpdateTaskMutation();
  const [deleteTask, { isLoading: deleting }] = useDeleteTaskMutation();

  // Reset the form when another task opens, or when a teammate edits this one while it is clean.
  const taskVersion = task ? `${task.id}:${task.updatedAt}` : '';
  useEffect(() => {
    if (task) setDraft(toDraft(task));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskVersion]);

  const patch = useMemo<TaskPatch>(() => {
    if (!task || !draft) return {};
    const p: TaskPatch = {};
    if (draft.title.trim() !== task.title) p.title = draft.title.trim();
    if (draft.description !== task.description) p.description = draft.description;
    if (draft.column !== task.column) p.columnId = draft.column;
    if (draft.priority !== task.priority) p.priority = draft.priority;
    if (draft.dueDate !== toDateInput(task.dueDate)) p.dueDate = draft.dueDate ? new Date(`${draft.dueDate}T12:00:00`).toISOString() : null;
    if (draft.labels.join('|') !== task.labels.join('|')) p.labels = draft.labels;
    const current = task.assignees.map((a) => a.id).sort().join('|');
    if ([...draft.assignees].sort().join('|') !== current) p.assignees = draft.assignees;
    return p;
  }, [task, draft]);

  const dirty = Object.keys(patch).length > 0;

  if (!task || !draft) return null;

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  const addLabel = () => {
    const value = labelInput.trim().slice(0, 24);
    if (value && !draft.labels.includes(value) && draft.labels.length < 10) set('labels', [...draft.labels, value]);
    setLabelInput('');
  };

  const onLabelKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addLabel();
    } else if (e.key === 'Backspace' && !labelInput && draft.labels.length) {
      set('labels', draft.labels.slice(0, -1));
    }
  };

  const toggleAssignee = (id: string) =>
    set('assignees', draft.assignees.includes(id) ? draft.assignees.filter((a) => a !== id) : [...draft.assignees, id]);

  const save = async () => {
    if (!draft.title.trim()) {
      toast.error('Title cannot be empty');
      return;
    }
    if (!dirty) return onClose();
    const finalPatch = { ...patch };
    // Moving to another column through the form puts the task at the bottom of that column.
    if (finalPatch.columnId) {
      const last = detail.tasks.filter((t) => t.column === finalPatch.columnId).at(-1);
      finalPatch.position = (last?.position ?? 0) + 1000;
    }
    try {
      await updateTask({ id: task.id, boardId: task.board, patch: finalPatch }).unwrap();
      toast.success('Task saved');
      onClose();
    } catch {
      /* the mutation already shows a toast and rolls back */
    }
  };

  const creator = detail.board.members.find((m) => m.user.id === task.createdBy)?.user;
  const columnName = detail.columns.find((c) => c.id === task.column)?.title;

  return (
    <>
      <Modal open onClose={onClose} size="xl" title={<span className="text-sm font-medium text-slate-500">Task · {columnName}</span>}>
        <div className="grid gap-6 md:grid-cols-[1fr_220px]">
          <div className="space-y-4">
            <textarea
              value={draft.title}
              onChange={(e) => set('title', e.target.value.replace(/\n/g, ''))}
              rows={2}
              maxLength={200}
              className="w-full resize-none rounded-lg bg-transparent px-2 py-1 text-xl font-semibold text-slate-900 transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-white dark:hover:bg-slate-800/60 dark:focus:bg-slate-800/60"
              aria-label="Task title"
            />
            <div>
              <label htmlFor="task-desc" className="label">
                Description
              </label>
              <textarea
                id="task-desc"
                value={draft.description}
                onChange={(e) => set('description', e.target.value)}
                rows={8}
                maxLength={5000}
                placeholder="Add more detail, acceptance criteria, links…"
                className="input resize-y"
              />
            </div>
            <p className="text-xs text-slate-400">
              Created {timeAgo(task.createdAt)}
              {creator ? ` by ${creator.name}` : ''} · Updated {timeAgo(task.updatedAt)}
            </p>
          </div>

          <aside className="space-y-5">
            <div>
              <SidebarLabel icon={<Layers />}>Status</SidebarLabel>
              <select className="input" value={draft.column} onChange={(e) => set('column', e.target.value)} aria-label="Column">
                {detail.columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <SidebarLabel icon={<Flag />}>Priority</SidebarLabel>
              <div className="grid grid-cols-2 gap-1.5">
                {PRIORITIES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => set('priority', p)}
                    aria-pressed={draft.priority === p}
                    className={cn(
                      'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold ring-1 ring-inset transition',
                      draft.priority === p
                        ? PRIORITY_META[p].className
                        : 'text-slate-500 ring-slate-200 hover:bg-slate-50 dark:text-slate-400 dark:ring-slate-700 dark:hover:bg-slate-800',
                    )}
                  >
                    <span className={cn('h-1.5 w-1.5 rounded-full', PRIORITY_META[p].dot)} />
                    {PRIORITY_META[p].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <SidebarLabel icon={<Calendar />}>Due date</SidebarLabel>
              <div className="flex gap-1.5">
                <input type="date" className="input" value={draft.dueDate} onChange={(e) => set('dueDate', e.target.value)} aria-label="Due date" />
                {draft.dueDate && (
                  <Button variant="ghost" size="icon" onClick={() => set('dueDate', '')} aria-label="Clear due date">
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            <div>
              <SidebarLabel icon={<Users />}>Assignees</SidebarLabel>
              <ul className="space-y-1">
                {detail.board.members.map(({ user }) => {
                  const selected = draft.assignees.includes(user.id);
                  return (
                    <li key={user.id}>
                      <button
                        type="button"
                        onClick={() => toggleAssignee(user.id)}
                        aria-pressed={selected}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition',
                          selected ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300' : 'hover:bg-slate-50 dark:hover:bg-slate-800',
                        )}
                      >
                        <Avatar user={user} size="sm" />
                        <span className="flex-1 truncate">{user.name}</span>
                        {selected && <Check className="h-4 w-4" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <SidebarLabel icon={<Tag />}>Labels</SidebarLabel>
              <div className="flex min-h-[38px] flex-wrap items-center gap-1 rounded-lg px-2 py-1.5 ring-1 ring-inset ring-slate-300 focus-within:ring-2 focus-within:ring-brand-500 dark:ring-slate-700">
                {draft.labels.map((l) => (
                  <span key={l} className={cn('inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold', labelStyle(l))}>
                    {l}
                    <button type="button" onClick={() => set('labels', draft.labels.filter((x) => x !== l))} aria-label={`Remove ${l}`}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <input
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  onKeyDown={onLabelKey}
                  onBlur={addLabel}
                  placeholder={draft.labels.length ? '' : 'Type and press Enter'}
                  className="min-w-[80px] flex-1 bg-transparent text-sm focus:outline-none"
                  aria-label="Add label"
                />
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <Button variant="ghost" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-500/10" leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirmDelete(true)}>
            Delete
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              {dirty ? 'Discard' : 'Close'}
            </Button>
            <Button onClick={save} loading={saving} disabled={!dirty}>
              Save changes
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this task?"
        message={`"${task.title}" will be removed for everyone on the board.`}
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteTask({ id: task.id, boardId: task.board });
          setConfirmDelete(false);
          toast.success('Task deleted');
          onClose();
        }}
      />
    </>
  );
}
