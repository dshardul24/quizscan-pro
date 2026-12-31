import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function TeacherDashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, submissions: 0, avgScore: 0 });

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'quizzes'), where('teacherUid', '==', user.uid));
    let listeners = [];
    const stop = onSnapshot(q, snap => {
      listeners.forEach(unsubscribe => unsubscribe());
      const qs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setQuizzes(qs);
      const scores = new Map();
      function refresh() {
        const values = [...scores.values()].flat();
        setStats({
          total: qs.length, active: qs.filter(q => q.status === 'active').length,
          submissions: values.length,
          avgScore: values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0,
        });
      }
      refresh();
      listeners = qs.map(quiz => onSnapshot(
        query(collection(db, 'submissions'), where('quizId', '==', quiz.id)),
        result => {
          scores.set(quiz.id, result.docs.map(d => {
            const { score, totalPossible } = d.data();
            return totalPossible > 0 ? (score / totalPossible) * 100 : 0;
          }));
          refresh();
        }
      ));
    });
    return () => { stop(); listeners.forEach(unsubscribe => unsubscribe()); };
  }, [user]);

  const recentQuizzes = [...quizzes].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, 5);

  return (
    <div className="app-page">
      <div className="page-header">
        <h1>Welcome back, {profile?.name?.split(' ')[0]} 👋</h1>
        <p>Here's an overview of your quizzes and student performance.</p>
      </div>

      <div className="stats-grid">
        {[
          { icon: '📋', value: stats.total, label: 'Total Quizzes' },
          { icon: '🟢', value: stats.active, label: 'Active Now' },
          { icon: '📝', value: stats.submissions, label: 'Submissions' },
          { icon: '📊', value: `${stats.avgScore}%`, label: 'Avg Score' },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="dashboard-heading">
        <div className="section-title" style={{ margin: 0 }}>Recent Quizzes</div>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/teacher/create-quiz')}>+ Create Quiz</button>
      </div>

      {recentQuizzes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🗂️</div>
          <h3>No quizzes yet</h3>
          <p>Create your first quiz using AI document scanning!</p>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => navigate('/teacher/create-quiz')}>
            Create My First Quiz
          </button>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table dashboard-table">
            <thead><tr><th>Title</th><th>Code</th><th>Questions</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {recentQuizzes.map(q => (
                <tr key={q.id}>
                  <td><strong>{q.title}</strong></td>
                  <td data-label="Code"><span style={{ fontFamily: 'monospace', color: 'var(--accent)', fontWeight: 700 }}>{q.code}</span></td>
                  <td data-label="Questions">{q.questions?.length || 0}</td>
                  <td data-label="Status"><span className={`badge badge-${q.status}`}>{q.status}</span></td>
                  <td className="row-actions">
                    <div className="quiz-actions">
                      <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/teacher/monitor/${q.id}`)}>Monitor</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/teacher/results/${q.id}`)}>Results</button>
                    </div>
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
