import { useState, useEffect } from 'react';
import { useSocket } from './SocketContext';
import toast from 'react-hot-toast';

export function useQuizRoom(quizId, onClosed) {
  const { socket } = useSocket();
  const [entries, setEntries] = useState([]);
  useEffect(() => {
    setEntries([]);
    if (!socket || !quizId) return;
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
  }, [socket, quizId, onClosed]);
  return entries;
}
