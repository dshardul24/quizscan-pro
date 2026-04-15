import { useState, useEffect } from 'react';
import { doc, getDoc, collection, query, where, onSnapshot, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function StudentResults() {
  const { quizId } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [quiz, setQuiz] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [feedbacks, setFeedbacks] = useState({});
  const [editing, setEditing] = useState(null); // submissionId being edited
  const [fbText, setFbText] = useState('');

  useEffect(() => {
    getDoc(doc(db, 'quizzes', quizId)).then(s => s.exists() && setQuiz({ id: s.id, ...s.data() }));
  }, [quizId]);

  useEffect(() => {
    const q = query(collection(db, 'submissions'), where('quizId', '==', quizId));
    return onSnapshot(q, snap => {
      const subs = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.score - a.score);
      setSubmissions(subs);
      const fb = {};
      subs.forEach(s => { if (s.feedback) fb[s.id] = s.feedback; });
      setFeedbacks(fb);
    });
  }, [quizId]);

  const submitFeedback = async (sub) => {
    if (!fbText.trim()) return;
    await updateDoc(doc(db, 'submissions', sub.id), {
      feedback: fbText,
      feedbackAt: serverTimestamp(),
    });

    // Notify student via Firestore notification
    await addDoc(collection(db, 'notifications'), {
      userId: sub.studentUid,
      message: `💬 Your teacher left feedback on "${quiz?.title}"`,
      type: 'feedback',
      read: false,
      createdAt: serverTimestamp(),
    });

    // Notify via Socket
    if (socket) socket.emit('send-feedback', { studentUid: sub.studentUid, quizId, quizTitle: quiz?.title });

    toast.success('Feedback sent!');
    setEditing(null);
    setFbText('');
  };

  if (!quiz) return <div className="app-page"><div className="empty-state"><div className="spinner" /></div></div>;

  return (
    <div className="app-page">
      <div className="page-header">
        <h1>📋 {quiz.title} — Results</h1>
        <p>{submissions.length} student{submissions.length !== 1 ? 's' : ''} submitted</p>
      </div>

      {submissions.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No submissions yet</h3>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {submissions.map((sub, idx) => (
            <div key={sub.id} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: '700', fontSize: '1rem', flexShrink: 0,
                }}>
                  {idx < 3 ? ['🥇','🥈','🥉'][idx] : `#${idx+1}`}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '700', fontSize: '1rem' }}>{sub.studentName}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Submitted {sub.submittedAt?.toDate ? sub.submittedAt.toDate().toLocaleString() : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--accent)' }}>
                    {sub.score}<span style={{ fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 400 }}>/{sub.totalPossible}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: '600',
                    color: sub.score / sub.totalPossible >= 0.7 ? 'var(--success)' : sub.score / sub.totalPossible >= 0.4 ? 'var(--warning)' : 'var(--danger)'
                  }}>
                    {Math.round((sub.score / sub.totalPossible) * 100)}%
                  </div>
                </div>
              </div>

              {/* Feedback Section */}
              {editing === sub.id ? (
                <div style={{ marginTop: '8px' }}>
                  <textarea className="form-control" rows={3} placeholder="Write feedback for this student…"
                    value={fbText} onChange={e => setFbText(e.target.value)} style={{ marginBottom: '10px', resize: 'vertical' }} />
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="btn btn-primary btn-sm" onClick={() => submitFeedback(sub)}>Send Feedback</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => { setEditing(null); setFbText(''); }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: '8px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  {sub.feedback && (
                    <div style={{ flex: 1, background: 'rgba(139,92,246,0.08)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', fontSize: '0.875rem', border: '1px solid rgba(139,92,246,0.2)' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Teacher Feedback</span>
                      {sub.feedback}
                    </div>
                  )}
                  <button className="btn btn-secondary btn-sm" onClick={() => { setEditing(sub.id); setFbText(sub.feedback || ''); }}>
                    {sub.feedback ? '✏️ Edit Feedback' : '💬 Add Feedback'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
