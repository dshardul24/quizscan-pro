import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';
import toast from 'react-hot-toast';

export default function MyQuizzes() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'quizzes'), where('teacherUid', '==', user.uid));
    return onSnapshot(q, snap => setQuizzes(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))));
  }, [user]);

  const setStatus = async (quizId, status, quiz) => {
    await updateDoc(doc(db, 'quizzes', quizId), { status });
    if (socket) {
      if (status === 'active') socket.emit('activate-quiz', { quizId });
      if (status === 'closed') socket.emit('close-quiz', { quizId });
    }
    toast.success(`Quiz ${status === 'active' ? 'activated' : status === 'closed' ? 'closed' : 'set to draft'}!`);
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success('Quiz code copied!');
  };

  return (
    <div className="app-page">
      <div className="page-header">
        <h1>My Quizzes</h1>
        <p>Manage, activate, and monitor all your quizzes.</p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
        <button className="btn btn-primary" onClick={() => navigate('/teacher/create-quiz')}>+ Create New Quiz</button>
      </div>

      {quizzes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📂</div>
          <h3>No quizzes yet</h3>
          <p>Start by creating a quiz with AI document scanning.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {quizzes.map(q => (
            <div key={q.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '4px' }}>{q.title}</div>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className={`badge badge-${q.status}`}>{q.status}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {q.questions?.length || 0} questions
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {q.timePerQuestion}s per question
                  </span>
                </div>
              </div>

              <div className="quiz-code-display" style={{ padding: '10px 16px', minWidth: '140px' }}>
                <div className="code-label">Quiz Code</div>
                <div className="code-value" style={{ fontSize: '1.6rem' }}>{q.code}</div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => copyCode(q.code)}>📋 Copy Code</button>
                {q.status === 'draft' && (
                  <button className="btn btn-success btn-sm" onClick={() => setStatus(q.id, 'active', q)}>▶ Activate</button>
                )}
                {q.status === 'active' && (
                  <>
                    <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/teacher/monitor/${q.id}`)}>📊 Monitor</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setStatus(q.id, 'closed', q)}>⏹ Close</button>
                  </>
                )}
                {q.status === 'closed' && (
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/teacher/results/${q.id}`)}>📝 Results</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
