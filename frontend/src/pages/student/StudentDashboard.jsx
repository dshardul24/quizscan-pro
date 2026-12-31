import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState([]);
  const [recentSubs, setRecentSubs] = useState([]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'submissions'), where('studentUid', '==', user.uid));
    return onSnapshot(q, snap => {
      const subs = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.submittedAt?.seconds || 0) - (a.submittedAt?.seconds || 0));
      setSubmissions(subs);
      setRecentSubs(subs.slice(0, 5));
    });
  }, [user]);

  const avgScore = submissions.length > 0
    ? Math.round(submissions.reduce((a, s) => a + (s.totalPossible > 0 ? (s.score / s.totalPossible) * 100 : 0), 0) / submissions.length)
    : 0;

  const bestScore = submissions.length > 0
    ? Math.max(...submissions.map(s => s.totalPossible > 0 ? Math.round((s.score / s.totalPossible) * 100) : 0))
    : 0;

  return (
    <div className="app-page">
      <div className="page-header">
        <h1>Hey, {profile?.name?.split(' ')[0]} 👋</h1>
        <p>Ready to take a quiz? Join with a quiz code or check your results.</p>
      </div>

      <div className="stats-grid">
        {[
          { icon: '📝', value: submissions.length, label: 'Quizzes Taken' },
          { icon: '📊', value: `${avgScore}%`, label: 'Avg Score' },
          { icon: '🏆', value: `${bestScore}%`, label: 'Best Score' },
          { icon: '💬', value: submissions.filter(s => s.feedback).length, label: 'Feedback Received' },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="dashboard-actions">
        <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => navigate('/student/join')}>
          🔑 Join Quiz with Code
        </button>
        <button className="btn btn-secondary btn-lg" style={{ flex: 1 }} onClick={() => navigate('/student/results')}>
          📋 My Results
        </button>
      </div>

      <div className="section-title">Recent Activity</div>
      {recentSubs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎯</div>
          <h3>No quizzes taken yet</h3>
          <p>Join your first quiz using the code from your teacher!</p>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => navigate('/student/join')}>
            Join a Quiz
          </button>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table dashboard-table">
            <thead><tr><th>Quiz</th><th>Score</th><th>%</th><th>Feedback</th></tr></thead>
            <tbody>
              {recentSubs.map(s => (
                <tr key={s.id}>
                  <td><strong>{s.quizTitle || 'Quiz'}</strong></td>
                  <td data-label="Score" style={{ color: 'var(--accent)', fontWeight: 700 }}>{s.score}/{s.totalPossible}</td>
                  <td data-label="Percent">
                    <span style={{
                      fontWeight: 700,
                      color: s.score/s.totalPossible >= 0.7 ? 'var(--success)' : s.score/s.totalPossible >= 0.4 ? 'var(--warning)' : 'var(--danger)'
                    }}>
                      {Math.round((s.score/s.totalPossible)*100)}%
                    </span>
                  </td>
                  <td data-label="Feedback">
                    {s.feedback
                      ? <span className="badge badge-active">Received</span>
                      : <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Pending</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
