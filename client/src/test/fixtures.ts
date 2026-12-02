import type { Task, User } from '@/types';

export const alice: User = { id: 'u1', name: 'Alice Kumar', email: 'alice@example.com', avatarColor: '#6366f1' };
export const bob: User = { id: 'u2', name: 'Bob', email: 'bob@example.com', avatarColor: '#10b981' };

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    board: 'b1',
    column: 'c1',
    title: 'Write tests',
    description: '',
    priority: 'medium',
    labels: [],
    assignees: [],
    dueDate: null,
    position: 1000,
    createdBy: alice.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}
