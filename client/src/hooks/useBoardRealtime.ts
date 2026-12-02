import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { presenceUpdated } from '@/features/ui/uiSlice';
import { api, upsertById } from '@/services/api';
import { getSocket } from '@/services/socket';
import type { BoardDetail, BoardEvent, User } from '@/types';

/**
 * Joins the board's socket room and applies teammates' changes straight into the
 * RTK Query cache, so the UI updates without refetching.
 */
export function useBoardRealtime(boardId: string | undefined) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const connection = useAppSelector((s) => s.ui.connection);
  const myId = useAppSelector((s) => s.auth.user?.id);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !boardId) return;

    let hasJoined = false;
    const join = () => {
      socket.emit('board:join', boardId, (res: { ok: boolean }) => {
        if (!res?.ok) return;
        // After a reconnect, refetch once to pick up anything missed while offline.
        if (hasJoined) dispatch(api.util.invalidateTags([{ type: 'Board', id: boardId }, { type: 'Activity', id: boardId }]));
        hasJoined = true;
      });
    };

    const patchBoard = (recipe: (draft: BoardDetail) => void) =>
      dispatch(api.util.updateQueryData('getBoard', boardId, recipe));

    const onEvent = (event: BoardEvent) => {
      switch (event.type) {
        case 'task:created':
        case 'task:updated':
          patchBoard((d) => upsertById(d.tasks, event.payload));
          break;
        case 'task:deleted':
          patchBoard((d) => {
            d.tasks = d.tasks.filter((t) => t.id !== event.payload.id);
          });
          break;
        case 'column:created':
        case 'column:updated':
          patchBoard((d) => upsertById(d.columns, event.payload));
          break;
        case 'column:deleted':
          patchBoard((d) => {
            d.columns = d.columns.filter((c) => c.id !== event.payload.id);
            d.tasks = d.tasks.filter((t) => t.column !== event.payload.id);
          });
          break;
        case 'board:updated':
          patchBoard((d) => {
            d.board = { ...d.board, ...event.payload };
            const me = event.payload.members.find((m) => m.user.id === myId);
            if (me) d.role = me.role;
          });
          dispatch(api.util.invalidateTags(['Boards']));
          break;
        case 'member:removed':
          if (event.payload.userId === myId) {
            toast('You were removed from this board', { icon: '👋' });
            dispatch(api.util.invalidateTags(['Boards']));
            navigate('/', { replace: true });
          } else {
            patchBoard((d) => {
              for (const t of d.tasks) t.assignees = t.assignees.filter((a) => a.id !== event.payload.userId);
            });
          }
          break;
        case 'board:deleted':
          toast('This board was deleted by its owner', { icon: '🗑️' });
          dispatch(api.util.invalidateTags(['Boards']));
          navigate('/', { replace: true });
          break;
        case 'activity:created':
          dispatch(
            api.util.updateQueryData('getActivity', boardId, (list) => {
              if (!list.some((a) => a.id === event.payload.id)) list.unshift(event.payload);
              if (list.length > 50) list.length = 50;
            }),
          );
          break;
      }
    };

    const onPresence = ({ boardId: id, users }: { boardId: string; users: User[] }) => {
      if (id === boardId) dispatch(presenceUpdated(users));
    };

    socket.on('board:event', onEvent);
    socket.on('presence', onPresence);
    socket.on('connect', join);
    if (socket.connected) join();

    return () => {
      socket.emit('board:leave', boardId);
      socket.off('board:event', onEvent);
      socket.off('presence', onPresence);
      socket.off('connect', join);
      dispatch(presenceUpdated([]));
    };
    // `connection` re-runs the effect once the socket object exists after sign-in.
  }, [boardId, dispatch, navigate, myId, connection === 'connected']); // eslint-disable-line react-hooks/exhaustive-deps
}
