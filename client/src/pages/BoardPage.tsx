import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { SearchX } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, Skeleton } from '@/components/ui/Misc';
import { ActivityPanel } from '@/features/board/ActivityPanel';
import { AddColumn, BoardColumn } from '@/features/board/BoardColumn';
import { BoardToolbar } from '@/features/board/BoardToolbar';
import { computeDrop } from '@/features/board/dnd';
import { DEFAULT_FILTERS, matchesFilters, type TaskFilters } from '@/features/board/filters';
import { MembersModal } from '@/features/board/MembersModal';
import { TaskCardView } from '@/features/board/TaskCard';
import { TaskModal } from '@/features/board/TaskModal';
import { BoardFormModal } from '@/features/boards/BoardFormModal';
import { useBoardRealtime } from '@/hooks/useBoardRealtime';
import { errorMessage } from '@/lib/utils';
import {
  useCreateColumnMutation,
  useDeleteBoardMutation,
  useGetBoardQuery,
  useUpdateBoardMutation,
  useUpdateTaskMutation,
} from '@/services/api';
import type { Task } from '@/types';

function BoardSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-slate-200 px-6 py-5 dark:border-slate-800">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="mt-2 h-4 w-40" />
      </div>
      <div className="flex gap-4 p-6">
        {[5, 3, 4, 2].map((n, i) => (
          <div key={i} className="w-[300px] space-y-2 rounded-2xl bg-slate-100 p-3 dark:bg-slate-900">
            <Skeleton className="h-5 w-24" />
            {Array.from({ length: n }).map((_, j) => (
              <Skeleton key={j} className="h-20" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BoardPage() {
  const { boardId = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const me = useAppSelector((s) => s.auth.user);

  const { data, isLoading, isError, error } = useGetBoardQuery(boardId, { skip: !boardId });
  const [updateTask] = useUpdateTaskMutation();
  const [createColumn] = useCreateColumnMutation();
  const [updateBoard] = useUpdateBoardMutation();
  const [deleteBoard, { isLoading: deletingBoard }] = useDeleteBoardMutation();
  useBoardRealtime(boardId);

  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [membersOpen, setMembersOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const openTaskId = searchParams.get('task');
  const openTask = useCallback(
    (id: string) =>
      setSearchParams((p) => {
        p.set('task', id);
        return p;
      }),
    [setSearchParams],
  );
  const closeTask = () =>
    setSearchParams((p) => {
      p.delete('task');
      return p;
    });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const { allByColumn, visibleByColumn } = useMemo(() => {
    const all: Record<string, Task[]> = {};
    const visible: Record<string, Task[]> = {};
    for (const c of data?.columns ?? []) {
      all[c.id] = [];
      visible[c.id] = [];
    }
    for (const t of data?.tasks ?? []) {
      all[t.column]?.push(t);
      if (matchesFilters(t, filters, me?.id)) visible[t.column]?.push(t);
    }
    return { allByColumn: all, visibleByColumn: visible };
  }, [data?.columns, data?.tasks, filters, me?.id]);

  if (isLoading) return <BoardSkeleton />;

  if (isError || !data) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-20">
        <EmptyState
          icon={<SearchX className="h-6 w-6" />}
          title="Board not available"
          description={errorMessage(error, 'It may have been deleted, or you no longer have access.')}
          action={
            <Link to="/">
              <Button>Back to boards</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { board, columns, tasks, role } = data;
  const isOwner = board.owner === me?.id;

  const onDragStart = (e: DragStartEvent) => {
    setActiveTask(tasks.find((t) => t.id === e.active.id) ?? null);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveTask(null);
    if (!over) return;
    const task = tasks.find((t) => t.id === active.id);
    if (!task) return;

    const overData = over.data.current as { type?: string; columnId?: string } | undefined;
    const target =
      overData?.type === 'column'
        ? computeDrop(task, { type: 'column', columnId: overData.columnId! }, visibleByColumn)
        : computeDrop(task, { type: 'task', taskId: String(over.id) }, visibleByColumn);
    if (!target) return;

    const patch = target.columnId === task.column ? { position: target.position } : { columnId: target.columnId, position: target.position };
    void updateTask({ id: task.id, boardId: board.id, patch });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <BoardToolbar
        board={board}
        role={role}
        isOwner={isOwner}
        taskCount={tasks.length}
        filters={filters}
        onFiltersChange={setFilters}
        onOpenMembers={() => setMembersOpen(true)}
        onOpenActivity={() => setActivityOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onDelete={() => setConfirmDelete(true)}
      />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveTask(null)}
      >
        <div className="scrollbar-thin flex-1 overflow-x-auto">
          <div className="mx-auto flex h-[calc(100vh-14rem)] min-h-[420px] max-w-[1600px] items-start gap-4 px-4 py-5 sm:px-6">
            {columns.map((column, index) => (
              <BoardColumn
                key={column.id}
                column={column}
                index={index}
                tasks={visibleByColumn[column.id] ?? []}
                totalCount={allByColumn[column.id]?.length ?? 0}
                isAdmin={role === 'admin'}
                onOpenTask={openTask}
              />
            ))}
            <AddColumn
              boardId={board.id}
              onCreate={async (title) => {
                try {
                  await createColumn({ boardId: board.id, title }).unwrap();
                } catch (err) {
                  toast.error(errorMessage(err));
                  throw err;
                }
              }}
            />
          </div>
        </div>
        <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>
          {activeTask ? <TaskCardView task={activeTask} overlay /> : null}
        </DragOverlay>
      </DndContext>

      {openTaskId && <TaskModal task={tasks.find((t) => t.id === openTaskId)} detail={data} onClose={closeTask} />}

      <MembersModal open={membersOpen} onClose={() => setMembersOpen(false)} board={board} myRole={role} />
      <ActivityPanel boardId={board.id} open={activityOpen} onClose={() => setActivityOpen(false)} />
      <BoardFormModal
        open={settingsOpen}
        mode="edit"
        initial={{ title: board.title, description: board.description, color: board.color }}
        onClose={() => setSettingsOpen(false)}
        onSubmit={async (values) => {
          await updateBoard({ id: board.id, ...values }).unwrap();
          toast.success('Board updated');
        }}
      />
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete "${board.title}"?`}
        message="All columns, tasks and activity will be permanently deleted for every member."
        confirmLabel="Delete board"
        loading={deletingBoard}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          try {
            await deleteBoard(board.id).unwrap();
            toast.success('Board deleted');
            navigate('/', { replace: true });
          } catch (err) {
            toast.error(errorMessage(err));
            setConfirmDelete(false);
          }
        }}
      />
    </div>
  );
}
