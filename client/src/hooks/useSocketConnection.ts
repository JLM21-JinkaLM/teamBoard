import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { loggedOut } from '@/features/auth/authSlice';
import { connectionChanged } from '@/features/ui/uiSlice';
import { connectSocket, disconnectSocket } from '@/services/socket';

/** Keeps one authenticated socket open while the user is signed in. */
export function useSocketConnection() {
  const token = useAppSelector((s) => s.auth.token);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!token) {
      disconnectSocket();
      return;
    }
    const socket = connectSocket(token);
    dispatch(connectionChanged(socket.connected ? 'connected' : 'connecting'));

    const onConnect = () => dispatch(connectionChanged('connected'));
    const onDisconnect = () => dispatch(connectionChanged('disconnected'));
    const onError = (err: Error) => {
      dispatch(connectionChanged('disconnected'));
      if (err.message === 'Unauthorized') {
        toast.error('Your session has expired. Please sign in again.');
        dispatch(loggedOut());
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onError);
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onError);
    };
  }, [token, dispatch]);
}
