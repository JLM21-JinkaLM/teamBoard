import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { MoreHorizontal, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dropdown, MenuItem } from '@/components/ui/Dropdown';
import { cn, errorMessage } from '@/lib/utils';
import { useCreateTaskMutation, useDeleteColumnMutation, useUpdateColumnMutation } from '@/services/api';
import type { Column, Task } from '@/types';
import { SortableTaskCard } from './TaskCard';

const COLUMN_ACCENTS = ['bg-slate-400', 'bg-sky-500', 'bg-amber-500', 'bg-emerald-500', 'bg-violet-500', 'bg-pink-500'];

interface Props {
  column: Column;
  index: number;
  tasks: Task[];
  totalCount: number;
  isAdmin: boolean;
  onOpenTask: (id: string) => void;
}

function AddTaskForm({ boardId, columnId, onDone }: { boardId: string; columnId: string; onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [createTask, { isLoading }] = useCreateTaskMutation();
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => ref.current?.focus(), []);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const value = title.trim();
    if (!value) return;
    try {
      await createTask({ boardId, columnId, title: value }).unwrap();
      setTitle('');
      ref.current?.focus();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submit();
    }
    if (e.key === 'Escape') onDone();
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-brand-300 bg-white p-2 shadow-sm dark:border-brand-500/50 dark:bg-slate-800">
      <textarea
        ref={ref}
        rows={2}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="What needs to be done?"
        maxLength={200}
        className="w-full resize-none bg-transparent px-1 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
        aria-label="Task title"
      />
      <div className="mt-1 flex items-center gap-1.5">
        <Button type="submit" size="sm" loading={isLoading} disabled={!title.trim()}>
          Add task
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone} aria-label="Cancel">
          <X className="h-4 w-4" />
        </Button>
        <span className="ml-auto text-[10px] text-slate-400">Enter to add · Esc to close</span>
      </div>
    </form>
  );
}

export function BoardColumn({ column, index, tasks, totalCount, isAdmin, onOpenTask }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: `column:${column.id}`, data: { type: 'column', columnId: column.id } });
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(column.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [updateColumn] = useUpdateColumnMutation();
  const [deleteColumn, { isLoading: deleting }] = useDeleteColumnMutation();

  useEffect(() => setTitle(column.title), [column.title]);

  const saveTitle = () => {
    setRenaming(false);
    const value = title.trim();
    if (!value || value === column.title) {
      setTitle(column.title);
      return;
    }
    void updateColumn({ id: column.id, boardId: column.board, title: value });
  };

  const accent = COLUMN_ACCENTS[index % COLUMN_ACCENTS.length];
  const filtered = tasks.length !== totalCount;

  return (
    <section
      className="flex max-h-full w-[300px] shrink-0 flex-col rounded-2xl bg-slate-100/80 dark:bg-slate-900/70"
      aria-label={`${column.title} column`}
    >
      <header className="flex items-center gap-2 px-3 pb-2 pt-3">
        <span className={cn('h-2 w-2 rounded-full', accent)} />
        {renaming ? (
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveTitle();
              if (e.key === 'Escape') {
                setTitle(column.title);
                setRenaming(false);
              }
            }}
            maxLength={60}
            className="input h-7 flex-1 px-2 py-0 text-sm font-semibold"
            aria-label="Column name"
          />
        ) : (
          <h3
            className="flex-1 cursor-text truncate text-sm font-semibold text-slate-700 dark:text-slate-200"
            onDoubleClick={() => setRenaming(true)}
            title="Double-click to rename"
          >
            {column.title}
          </h3>
        )}
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-400">
          {filtered ? `${tasks.length}/${totalCount}` : totalCount}
        </span>
        <Dropdown
          trigger={({ toggle }) => (
            <button
              onClick={toggle}
              className="rounded-md p-1 text-slate-400 transition hover:bg-white hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label={`${column.title} options`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          )}
        >
          {(close) => (
            <>
              <MenuItem
                icon={<Plus />}
                onClick={() => {
                  close();
                  setAdding(true);
                }}
              >
                Add task
              </MenuItem>
              <MenuItem
                icon={<Pencil />}
                onClick={() => {
                  close();
                  setRenaming(true);
                }}
              >
                Rename column
              </MenuItem>
              {isAdmin && (
                <MenuItem
                  danger
                  icon={<Trash2 />}
                  onClick={() => {
                    close();
                    setConfirmDelete(true);
                  }}
                >
                  Delete column
                </MenuItem>
              )}
            </>
          )}
        </Dropdown>
      </header>

      <div
        ref={setNodeRef}
        className={cn(
          'scrollbar-thin mx-1.5 flex min-h-[80px] flex-1 flex-col gap-2 overflow-y-auto rounded-xl p-1.5 transition-colors',
          isOver && 'bg-brand-50 ring-2 ring-inset ring-brand-300 dark:bg-brand-500/10 dark:ring-brand-500/40',
        )}
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} onOpen={onOpenTask} />
          ))}
        </SortableContext>
        {tasks.length === 0 && !adding && (
          <div className="flex flex-1 items-center justify-center rounded-xl border-2 border-dashed border-slate-200 py-6 text-xs text-slate-400 dark:border-slate-800">
            {filtered ? 'No matching tasks' : 'Drop tasks here'}
          </div>
        )}
      </div>

      <div className="p-2">
        {adding ? (
          <AddTaskForm boardId={column.board} columnId={column.id} onDone={() => setAdding(false)} />
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-500 transition hover:bg-white hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Plus className="h-4 w-4" /> Add a task
          </button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete "${column.title}"?`}
        message={
          totalCount > 0
            ? `This column and its ${totalCount} task(s) will be deleted for everyone. This can't be undone.`
            : "This column will be deleted for everyone. This can't be undone."
        }
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteColumn({ id: column.id, boardId: column.board });
          setConfirmDelete(false);
        }}
      />
    </section>
  );
}

export function AddColumn({ boardId, onCreate }: { boardId: string; onCreate: (title: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onCreate(title.trim());
      setTitle('');
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex h-12 w-[300px] shrink-0 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-500 transition hover:border-brand-400 hover:text-brand-600 dark:border-slate-700 dark:hover:border-brand-500 dark:hover:text-brand-400"
        data-board={boardId}
      >
        <Plus className="h-4 w-4" /> Add column
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="w-[300px] shrink-0 rounded-2xl bg-slate-100/80 p-3 dark:bg-slate-900/70">
      <input
        autoFocus
        className="input"
        placeholder="Column name"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        maxLength={60}
        aria-label="New column name"
      />
      <div className="mt-2 flex gap-1.5">
        <Button type="submit" size="sm" loading={saving} disabled={!title.trim()}>
          Add column
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
