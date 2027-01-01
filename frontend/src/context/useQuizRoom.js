import { useState, useEffect } from 'react';
import { useSocket } from './SocketContext';
import { api } from '../api';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

export function useQuizRoom(quizId, onClosed) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [entries, setEntries] = useState([]);
  useEffect(() => {
    setEntries([]);
    if (!quizId || !user) return;
    if (import.meta.env.PROD) {
      let stopped = false, timer, warned = false;
      async function refresh() {
        try {
          const data = await api(user, 'quizzes/' + quizId + '/board');
          if (stopped) return;
          setEntries(data.entries || []);
          warned = false;
          if (data.closed && onClosed) { onClosed(); return; }
        } catch {
          if (!stopped && !warned) toast.error('Leaderboard unavailable. Retrying...');
          warned = true;
        }
        if (!stopped) timer = setTimeout(refresh, warned ? 30000 : 10000);
      }
      refresh();
      return () => { stopped = true; clearTimeout(timer); };
    }
    if (!socket) return;
    const join = () => socket.emit('join-quiz-room', { quizId });
    const update = event => {
      if (event.quizId === quizId) setEntries(event.entries);
    };
    const closed = event => {
      if (event.quizId === quizId) onClosed?.();
    };
    const failed = () => toast.error('Live leaderboard unavailable. Reconnect to try again.');
    socket.on('connect', join);
    socket.on('leaderboard-update', update);
    socket.on('quiz-closed', closed);
    socket.on('room-error', failed);
    if (socket.connected) join();
    return () => {
      if (socket.connected) socket.emit('leave-quiz-room');
      socket.off('connect', join);
      socket.off('leaderboard-update', update);
      socket.off('quiz-closed', closed);
      socket.off('room-error', failed);
    };
  }, [user, socket, quizId, onClosed]);
  return entries;
}
