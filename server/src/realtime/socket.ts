import type { Server as HttpServer } from 'node:http';
import { isValidObjectId } from 'mongoose';
import { Server, type Socket } from 'socket.io';
import { env } from '../config/env.js';
import { Board } from '../models/Board.js';
import { User } from '../models/User.js';
import type { AuthUser } from '../types/express.js';
import { verifyToken } from '../utils/tokens.js';
import { boardRoom } from './events.js';

type Ack = (res: { ok: boolean; error?: string }) => void;

/** boardId -> socketId -> user. A user with two tabs open appears once in the presence list. */
const presence = new Map<string, Map<string, AuthUser>>();

function presenceList(boardId: string): AuthUser[] {
  const sockets = presence.get(boardId);
  if (!sockets) return [];
  const unique = new Map<string, AuthUser>();
  for (const user of sockets.values()) unique.set(user.id, user);
  return [...unique.values()];
}

function leaveBoard(io: Server, socket: Socket, boardId: string): void {
  socket.leave(boardRoom(boardId));
  const sockets = presence.get(boardId);
  if (!sockets) return;
  sockets.delete(socket.id);
  if (sockets.size === 0) presence.delete(boardId);
  io.to(boardRoom(boardId)).emit('presence', { boardId, users: presenceList(boardId) });
}

export function initSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: env.clientOrigins, credentials: true },
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  // Authenticate every connection with the same JWT the REST API uses.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) throw new Error('Missing token');
      const { sub } = verifyToken(token);
      const user = await User.findById(sub);
      if (!user) throw new Error('User not found');
      socket.data.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarColor: user.avatarColor ?? '#6366f1',
      } satisfies AuthUser;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as AuthUser;

    socket.on('board:join', async (boardId: unknown, ack?: Ack) => {
      try {
        if (typeof boardId !== 'string' || !isValidObjectId(boardId)) throw new Error('Invalid board');
        const isMember = await Board.exists({ _id: boardId, 'members.user': user.id });
        if (!isMember) throw new Error('Board not found');

        // A socket views one board at a time.
        for (const room of socket.rooms) {
          if (room.startsWith('board:') && room !== boardRoom(boardId)) leaveBoard(io, socket, room.slice(6));
        }

        await socket.join(boardRoom(boardId));
        if (!presence.has(boardId)) presence.set(boardId, new Map());
        presence.get(boardId)!.set(socket.id, user);
        io.to(boardRoom(boardId)).emit('presence', { boardId, users: presenceList(boardId) });
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: (err as Error).message });
      }
    });

    socket.on('board:leave', (boardId: unknown) => {
      if (typeof boardId === 'string') leaveBoard(io, socket, boardId);
    });

    socket.on('disconnecting', () => {
      for (const room of socket.rooms) {
        if (room.startsWith('board:')) leaveBoard(io, socket, room.slice(6));
      }
    });
  });

  return io;
}
