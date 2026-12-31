import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { CreateLink, LoadState, QuizList } from './TeacherUI';
import { useSocket } from '../../context/SocketContext';
import toast from 'react-hot-toast';

export default function MyQuizzes() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [quizzes, setQuizzes] = useState(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'quizzes'), where('teacherUid', '==', user.uid));
    return onSnapshot(q, snap => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setQuizzes(items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
    }, () => setFailed(true));
  }, [user]);

  const setStatus = async (quizId, status) => {
    if (status === 'closed' && !window.confirm('Close this quiz? Students still answering will no longer be able to submit.')) return;
    setPending(true);
    try {
      await updateDoc(doc(db, 'quizzes', quizId), { status });
      if (status === 'active') socket?.emit('new-quiz-published', { quizId });
      toast.success(status === 'active' ? 'Quiz activated!' : 'Quiz closed!');
    } catch {
      toast.error('Could not update the quiz. Please retry.');
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="app-page">
      <header className="page-header with-action">
        <h1>My quizzes</h1>
        <CreateLink />
      </header>
      {!quizzes || failed ? <LoadState label="your quizzes" failed={failed} /> :
        <QuizList quizzes={quizzes} setStatus={setStatus} pending={pending} />}
    </main>
  );
}
