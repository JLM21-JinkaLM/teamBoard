import { positionBetween } from '@/lib/utils';
import type { Task } from '@/types';

export interface DropTarget {
  columnId: string;
  position: number;
}

/**
 * Works out where a dragged task lands.
 * - Dropped on a task: take that task's slot (after it when moving down in the same column).
 * - Dropped on a column's empty area: go to the bottom of that column.
 * Returns null when nothing would change.
 */
export function computeDrop(
  activeTask: Task,
  over: { type: 'task'; taskId: string } | { type: 'column'; columnId: string },
  tasksByColumn: Record<string, Task[]>,
): DropTarget | null {
  let columnId: string;
  let insertIndex: number;

  if (over.type === 'column') {
    columnId = over.columnId;
    const list = (tasksByColumn[columnId] ?? []).filter((t) => t.id !== activeTask.id);
    insertIndex = list.length;
    return finish(activeTask, columnId, list, insertIndex);
  }

  if (over.taskId === activeTask.id) return null;
  const overTask = Object.values(tasksByColumn)
    .flat()
    .find((t) => t.id === over.taskId);
  if (!overTask) return null;

  columnId = overTask.column;
  const full = tasksByColumn[columnId] ?? [];
  const list = full.filter((t) => t.id !== activeTask.id);
  const overIndex = list.findIndex((t) => t.id === overTask.id);

  const sameColumn = activeTask.column === columnId;
  const movingDown = sameColumn && full.findIndex((t) => t.id === activeTask.id) < full.findIndex((t) => t.id === overTask.id);
  insertIndex = movingDown ? overIndex + 1 : overIndex;

  return finish(activeTask, columnId, list, insertIndex);
}

function finish(activeTask: Task, columnId: string, list: Task[], insertIndex: number): DropTarget | null {
  const before = list[insertIndex - 1]?.position;
  const after = list[insertIndex]?.position;
  const position = positionBetween(before, after);

  // No-op: same column and already sits between the same neighbours.
  if (activeTask.column === columnId) {
    const fitsAlready = (before === undefined || before < activeTask.position) && (after === undefined || activeTask.position < after);
    if (fitsAlready) return null;
  }
  return { columnId, position };
}
