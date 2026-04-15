import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';

export default function MyResults() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState([]);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'submissions'), where('studentUid', '==', user.uid));
    return onSnapshot(q, snap => {
      setSubmissions(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.submittedAt?.seconds || 0) - (a.submittedAt?.seconds || 0)));
    });
  }, [user]);

  return (
    <div className="app-page">
      <div className="page-header">
        <h1>My Results</h1>
        <p>All your quiz submissions and teacher feedback.</p>
      </div>

      {submissions.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No results yet</h3>
          <p>You haven't taken any quizzes yet. Join one to get started!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {submissions.map(s => {
            const pct = s.totalPossible > 0 ? Math.round((s.score / s.totalPossible) * 100) : 0;
            const isExpanded = expanded === s.id;
            return (
              <div key={s.id} className="card">
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '16px', cursor: 'pointer' }}
                  onClick={() => setExpanded(isExpanded ? null : s.id)}
                >
                  <div style={{
                    width: '48px', height: '48px', borderRadius: '14px', flexShrink: 0,
                    background: pct >= 70 ? 'rgba(16,185,129,0.15)' : pct >= 40 ? 'rgba(245,158,11,0.15)' : 'rgba(244,63,94,0.15)',
                    border: `1px solid ${pct >= 70 ? 'rgba(16,185,129,0.3)' : pct >= 40 ? 'rgba(245,158,11,0.3)' : 'rgba(244,63,94,0.3)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1.4rem', fontWeight: '800',
                    color: pct >= 70 ? 'var(--success)' : pct >= 40 ? 'var(--warning)' : 'var(--danger)',
                  }}>
                    {pct >= 70 ? '🏆' : pct >= 40 ? '👍' : '💪'}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '700', fontSize: '1rem' }}>{s.quizTitle || 'Quiz'}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {s.submittedAt?.toDate ? s.submittedAt.toDate().toLocaleString() : ''}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--accent)' }}>
                      {s.score}<span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 400 }}>/{s.totalPossible}</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', fontWeight: '700',
                      color: pct >= 70 ? 'var(--success)' : pct >= 40 ? 'var(--warning)' : 'var(--danger)' }}>
                      {pct}%
                    </div>
                  </div>

                  <div style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>{isExpanded ? '▲' : '▼'}</div>
                </div>

                {isExpanded && (
                  <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
                    {/* Feedback */}
                    {s.feedback ? (
                      <div style={{ marginBottom: '20px', background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>Teacher Feedback</div>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{s.feedback}</p>
                      </div>
                    ) : (
                      <div style={{ marginBottom: '16px', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        ⏳ Feedback pending from teacher…
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
