import type { Request } from 'express';
import type { Server } from 'socket.io';
import { Activity } from '../models/Activity.js';
import { Board } from '../models/Board.js';
import { USER_PUBLIC_FIELDS } from '../models/User.js';

export type BoardEventType =
  | 'board:updated'
  | 'board:deleted'
  | 'member:removed'
  | 'column:created'
  | 'column:updated'
  | 'column:deleted'
  | 'task:created'
  | 'task:updated'
  | 'task:deleted'
  | 'activity:created';

export const boardRoom = (boardId: string) => `board:${boardId}`;

/**
 * Broadcasts a change to everyone viewing the board. The client that made the change
 * sends its socket id in `x-socket-id`; it is skipped because it already applied the
 * change optimistically.
 */
export function emitToBoard(req: Request, boardId: string, type: BoardEventType, payload: unknown): void {
  const io = req.app.get('io') as Server | undefined;
  if (!io) return;
  const socketId = req.header('x-socket-id');
  const room = io.to(boardRoom(boardId));
  const target = socketId ? room.except(socketId) : room;
  target.emit('board:event', { type, payload, actorId: req.user?.id ?? null });
}

/** Records an activity entry, bumps the board's updatedAt and pushes the entry to every viewer. */
export async function logActivity(req: Request, boardId: string, action: string, message: string): Promise<void> {
  if (!req.user) return;
  const entry = await Activity.create({ board: boardId, actor: req.user.id, action, message });
  await Board.updateOne({ _id: boardId }, { $currentDate: { updatedAt: true } });
  await entry.populate('actor', USER_PUBLIC_FIELDS);

  const io = req.app.get('io') as Server | undefined;
  io?.to(boardRoom(boardId)).emit('board:event', {
    type: 'activity:created',
    payload: entry.toJSON(),
    actorId: req.user.id,
  });
}
