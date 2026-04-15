import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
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
    const unsub = onSnapshot(q, async (snap) => {
      const qs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setQuizzes(qs);

      let totalSubs = 0;
      let totalScore = 0;
      for (const quiz of qs) {
        const subSnap = await getDocs(query(collection(db, 'submissions'), where('quizId', '==', quiz.id)));
        totalSubs += subSnap.size;
        subSnap.forEach(s => {
          const d = s.data();
          if (d.totalPossible > 0) totalScore += (d.score / d.totalPossible) * 100;
        });
      }
      setStats({
        total: qs.length,
        active: qs.filter(q => q.status === 'active').length,
        submissions: totalSubs,
        avgScore: totalSubs > 0 ? Math.round(totalScore / totalSubs) : 0,
      });
    });
    return unsub;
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

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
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
          <table className="data-table">
            <thead><tr><th>Title</th><th>Code</th><th>Questions</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {recentQuizzes.map(q => (
                <tr key={q.id}>
                  <td><strong>{q.title}</strong></td>
                  <td><span style={{ fontFamily: 'monospace', color: 'var(--accent)', fontWeight: 700 }}>{q.code}</span></td>
                  <td>{q.questions?.length || 0}</td>
                  <td><span className={`badge badge-${q.status}`}>{q.status}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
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
