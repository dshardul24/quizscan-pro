import { useState } from 'react';
import { ArrowRight, Ticket, Info } from 'lucide-react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './student.css';

export default function JoinQuiz() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleJoin = async (e) => {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length !== 6) return setError('Enter all six characters of the code.');
    setError('');
    setLoading(true);
    try {
      const quiz = await api(user, 'quizzes/join', { code: trimmed });
      navigate(`/student/quiz/${quiz.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="app-page">
      <form onSubmit={handleJoin} className="student-join student-paper">
        <div className="page-header">
          <span className="student-ticket"><Ticket size={26} aria-hidden="true" /></span>
          <h1>Join a quiz</h1>
          <p id="join-help">Enter the six-character code from your teacher.</p>
        </div>
        <div className="form-group">
          <label htmlFor="quiz-code">Quiz code</label>
          <input
            id="quiz-code"
            className="form-control"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="A1B2C3"
            value={code}
            onChange={e => {
              setCode(e.target.value.toUpperCase().replace(/\s/g, '').slice(0, 6));
              setError('');
            }}
            aria-invalid={!!error}
            aria-describedby={error ? 'join-error join-help' : 'join-help'}
            readOnly={loading}
            autoFocus
            required
          />
          {error && <p id="join-error" className="student-join-error" role="alert">{error}</p>}
        </div>
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Finding quiz…' : <>Join quiz <ArrowRight size={18} aria-hidden="true" /></>}
        </button>
        <p className="student-join-note"><Info size={16} aria-hidden="true" /> The timer starts when you join.</p>
      </form>
    </main>
  );
}
