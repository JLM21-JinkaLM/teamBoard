import { isValidObjectId } from 'mongoose';
import { Board, memberUserId, type BoardDoc, type Role } from '../models/Board.js';
import { Column, type ColumnDoc } from '../models/Column.js';
import { Task, type TaskDoc } from '../models/Task.js';
import { forbidden, notFound } from './errors.js';

interface AccessOptions {
  admin?: boolean;
}

export interface BoardAccess {
  board: BoardDoc;
  role: Role;
}

/**
 * Loads a board and checks the user is a member. Non-members get 404 rather than 403
 * so board IDs can't be probed.
 */
export async function loadBoardForUser(boardId: string, userId: string, opts: AccessOptions = {}): Promise<BoardAccess> {
  if (!isValidObjectId(boardId)) throw notFound('Board not found');
  const board = await Board.findById(boardId);
  if (!board) throw notFound('Board not found');

  const member = board.members.find((m) => memberUserId(m) === userId);
  if (!member) throw notFound('Board not found');
  const role = (member.role ?? 'member') as Role;
  if (opts.admin && role !== 'admin') throw forbidden('Only board admins can do that');

  return { board, role };
}

export async function loadColumnForUser(columnId: string, userId: string, opts: AccessOptions = {}) {
  if (!isValidObjectId(columnId)) throw notFound('Column not found');
  const column: ColumnDoc | null = await Column.findById(columnId);
  if (!column) throw notFound('Column not found');
  const access = await loadBoardForUser(String(column.board), userId, opts);
  return { column, ...access };
}

export async function loadTaskForUser(taskId: string, userId: string) {
  if (!isValidObjectId(taskId)) throw notFound('Task not found');
  const task: TaskDoc | null = await Task.findById(taskId);
  if (!task) throw notFound('Task not found');
  const access = await loadBoardForUser(String(task.board), userId);
  return { task, ...access };
}

export function isOwner(board: BoardDoc, userId: string): boolean {
  return String(board.owner) === userId;
}
