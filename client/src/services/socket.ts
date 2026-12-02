import { io, type Socket } from 'socket.io-client';
import { API_URL } from '@/lib/config';

let socket: Socket | null = null;
let currentToken: string | null = null;

/** One shared connection per signed-in session. */
export function connectSocket(token: string): Socket {
  if (socket && currentToken === token) return socket;
  socket?.disconnect();
  currentToken = token;
  socket = io(API_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionDelayMax: 10_000,
  });
  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function getSocketId(): string | undefined {
  return socket?.connected ? socket.id : undefined;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
  currentToken = null;
}
