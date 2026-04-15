import { useState, useEffect } from 'react';
import { doc, getDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useParams } from 'react-router-dom';
import Leaderboard from '../../components/Leaderboard';

export default function QuizMonitor() {
  const { quizId } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [quiz, setQuiz] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);

  useEffect(() => {
    getDoc(doc(db, 'quizzes', quizId)).then(snap => {
      if (snap.exists()) setQuiz({ id: snap.id, ...snap.data() });
    });
  }, [quizId]);

  useEffect(() => {
    const q = query(collection(db, 'submissions'), where('quizId', '==', quizId));
    return onSnapshot(q, snap => {
      setSubmissions(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.score - a.score));
    });
  }, [quizId]);

  useEffect(() => {
    if (!socket) return;
    socket.emit('join-teacher-room', { quizId });

    socket.on('leaderboard-update', (lb) => setLeaderboard(lb));
    socket.on('submission-received', ({ name, score }) => {
      // leaderboard auto-updates via socket
    });

    return () => {
      socket.off('leaderboard-update');
      socket.off('submission-received');
    };
  }, [socket, quizId]);

  if (!quiz) return <div className="app-page"><div className="empty-state"><div className="spinner" /></div></div>;

  const totalPossible = (quiz.questions || []).reduce((s, q) => s + (q.points || 10), 0);

  return (
    <div className="app-page">
      <div className="page-header">
        <h1>📊 {quiz.title}</h1>
        <p>Live monitoring · Code: <strong style={{ color: 'var(--accent)', letterSpacing: '0.1em' }}>{quiz.code}</strong> · {submissions.length} submission{submissions.length !== 1 ? 's' : ''}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Live Leaderboard */}
        <div>
          <div className="section-title">Live Leaderboard</div>
          <Leaderboard entries={leaderboard} currentUid={null} />
        </div>

        {/* Submissions */}
        <div>
          <div className="section-title">Submissions ({submissions.length})</div>
          {submissions.length === 0 ? (
            <div className="card">
              <div className="empty-state" style={{ padding: '32px 0' }}>
                <div className="empty-icon">⏳</div>
                <p>Waiting for students to submit…</p>
              </div>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead><tr><th>Student</th><th>Score</th><th>%</th></tr></thead>
                <tbody>
                  {submissions.map(s => (
                    <tr key={s.id}>
                      <td><strong>{s.studentName}</strong></td>
                      <td style={{ color: 'var(--accent)', fontWeight: 700 }}>{s.score} / {s.totalPossible}</td>
                      <td>
                        <span style={{
                          color: s.score / s.totalPossible >= 0.7 ? 'var(--success)' : s.score / s.totalPossible >= 0.4 ? 'var(--warning)' : 'var(--danger)',
                          fontWeight: 700
                        }}>
                          {Math.round((s.score / s.totalPossible) * 100)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginTop: '32px' }}>
        {[
          { icon: '👥', value: leaderboard.length, label: 'Active Participants' },
          { icon: '📝', value: submissions.length, label: 'Submissions' },
          { icon: '⭐', value: submissions.length > 0 ? `${Math.round(submissions.reduce((a, s) => a + s.score, 0) / submissions.length)}` : '—', label: 'Avg Score' },
          { icon: '🏆', value: submissions[0]?.studentName?.split(' ')[0] || '—', label: 'Top Student' },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
