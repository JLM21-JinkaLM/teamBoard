import { alice, bob, makeTask } from '@/test/fixtures';
import { computeDrop } from './dnd';
import { matchesFilters, DEFAULT_FILTERS } from './filters';

describe('computeDrop', () => {
  const a = makeTask({ id: 'a', column: 'todo', position: 1000 });
  const b = makeTask({ id: 'b', column: 'todo', position: 2000 });
  const c = makeTask({ id: 'c', column: 'todo', position: 3000 });
  const x = makeTask({ id: 'x', column: 'done', position: 1000 });
  const byColumn = { todo: [a, b, c], done: [x] };

  it('moves a task down within its column (lands after the target)', () => {
    expect(computeDrop(a, { type: 'task', taskId: 'b' }, byColumn)).toEqual({ columnId: 'todo', position: 2500 });
  });

  it('moves a task up within its column (lands before the target)', () => {
    expect(computeDrop(c, { type: 'task', taskId: 'a' }, byColumn)).toEqual({ columnId: 'todo', position: 0 });
  });

  it('moves a task onto a task in another column', () => {
    expect(computeDrop(b, { type: 'task', taskId: 'x' }, byColumn)).toEqual({ columnId: 'done', position: 0 });
  });

  it('drops at the bottom of a column', () => {
    expect(computeDrop(a, { type: 'column', columnId: 'done' }, byColumn)).toEqual({ columnId: 'done', position: 2000 });
  });

  it('returns null when nothing changes', () => {
    expect(computeDrop(a, { type: 'task', taskId: 'a' }, byColumn)).toBeNull();
    expect(computeDrop(c, { type: 'column', columnId: 'todo' }, byColumn)).toBeNull();
  });
});

describe('matchesFilters', () => {
  const task = makeTask({ title: 'Fix login bug', labels: ['auth'], priority: 'high', assignees: [alice] });

  it('matches everything with default filters', () => {
    expect(matchesFilters(task, DEFAULT_FILTERS)).toBe(true);
  });

  it('searches title and labels', () => {
    expect(matchesFilters(task, { ...DEFAULT_FILTERS, search: 'LOGIN' })).toBe(true);
    expect(matchesFilters(task, { ...DEFAULT_FILTERS, search: 'auth' })).toBe(true);
    expect(matchesFilters(task, { ...DEFAULT_FILTERS, search: 'payments' })).toBe(false);
  });

  it('filters by priority and assignee', () => {
    expect(matchesFilters(task, { ...DEFAULT_FILTERS, priority: 'low' })).toBe(false);
    expect(matchesFilters(task, { ...DEFAULT_FILTERS, assignee: 'me' }, alice.id)).toBe(true);
    expect(matchesFilters(task, { ...DEFAULT_FILTERS, assignee: 'me' }, bob.id)).toBe(false);
    expect(matchesFilters(task, { ...DEFAULT_FILTERS, assignee: 'unassigned' })).toBe(false);
  });
});
