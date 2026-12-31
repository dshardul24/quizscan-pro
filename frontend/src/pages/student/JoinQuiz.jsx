import { useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function JoinQuiz() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleJoin = async (e) => {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length !== 6) return toast.error('Quiz code must be 6 characters.');
    setLoading(true);
    try {
      const quiz = await api(user, 'quizzes/join/' + encodeURIComponent(trimmed));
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
            <label htmlFor="quiz-code">Quiz Code</label>
            <input
              id="quiz-code"
              className="form-control"
              type="text"
              placeholder="A1B2C3"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              maxLength={6}
              style={{
                fontSize: 'clamp(1.25rem, 7vw, 2rem)', fontWeight: '800', textAlign: 'center',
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
