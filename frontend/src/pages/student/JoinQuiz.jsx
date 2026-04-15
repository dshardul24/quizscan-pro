import { useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function JoinQuiz() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleJoin = async (e) => {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length !== 6) return toast.error('Quiz code must be 6 characters.');
    setLoading(true);
    try {
      const q = query(collection(db, 'quizzes'), where('code', '==', trimmed));
      const snap = await getDocs(q);
      if (snap.empty) return toast.error('No quiz found with that code.');
      const quiz = { id: snap.docs[0].id, ...snap.docs[0].data() };
      if (quiz.status === 'closed') return toast.error('This quiz has already closed.');
      if (quiz.status === 'draft') return toast.error('This quiz is not active yet. Check back soon!');
      navigate(`/student/quiz/${quiz.id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
      <div style={{ maxWidth: '440px', width: '100%' }}>
        <div className="auth-logo" style={{ marginBottom: '32px' }}>
          <div className="logo-icon">🔑</div>
          <h2 style={{ fontSize: '1.8rem' }}>Join a Quiz</h2>
          <p>Enter the 6-character code from your teacher</p>
        </div>

        <form onSubmit={handleJoin} className="card">
          <div className="form-group" style={{ marginBottom: '24px' }}>
            <label>Quiz Code</label>
            <input
              className="form-control"
              type="text"
              placeholder="e.g. A1B2C3"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              maxLength={6}
              style={{
                fontSize: '2rem', fontWeight: '800', textAlign: 'center',
                letterSpacing: '0.3em', textTransform: 'uppercase',
                padding: '20px',
              }}
              autoFocus
              required
            />
          </div>
          <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" /> Looking up quiz…</> : 'Join Quiz →'}
          </button>
        </form>
      </div>
    </div>
  );
}
