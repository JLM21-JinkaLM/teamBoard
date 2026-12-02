import type { Priority, Task } from '@/types';

export interface TaskFilters {
  search: string;
  priority: Priority | 'all';
  assignee: 'all' | 'me' | 'unassigned';
}

export const DEFAULT_FILTERS: TaskFilters = { search: '', priority: 'all', assignee: 'all' };

export function isFiltering(f: TaskFilters): boolean {
  return f.search.trim() !== '' || f.priority !== 'all' || f.assignee !== 'all';
}

export function matchesFilters(task: Task, f: TaskFilters, myId?: string): boolean {
  if (f.priority !== 'all' && task.priority !== f.priority) return false;
  if (f.assignee === 'me' && !task.assignees.some((a) => a.id === myId)) return false;
  if (f.assignee === 'unassigned' && task.assignees.length > 0) return false;
  const q = f.search.trim().toLowerCase();
  if (q) {
    const haystack = `${task.title} ${task.description} ${task.labels.join(' ')}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}
