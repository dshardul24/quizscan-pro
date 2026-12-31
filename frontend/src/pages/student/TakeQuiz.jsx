import { useState, useEffect, useRef, useCallback } from 'react';
import { doc, collection } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useQuizRoom } from '../../context/useQuizRoom';
import { useParams, useNavigate } from 'react-router-dom';
import Leaderboard from '../../components/Leaderboard';
import toast from 'react-hot-toast';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function TakeQuiz() {
  const { quizId } = useParams();
  return <Attempt key={quizId} quizId={quizId} />;
}

function Attempt({ quizId }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const latest = useRef({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [phase, setPhase] = useState('loading');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [attemptId] = useState(() => doc(collection(db, 'submissions')).id);
  const busy = useRef(false);
  const closed = useRef(false);
  const onClosed = useCallback(() => {
    closed.current = true;
    setPhase(p => ['saving', 'done'].includes(p) ? p : 'closed');
  }, []);
  const leaderboard = useQuizRoom(quiz && phase !== 'closed' ? quizId : null, onClosed);

  useEffect(() => {
    let live = true;
    api(user, 'quizzes/' + quizId).then(data => {
      if (!live) return;
      setQuiz(data);
      setPhase('quiz');
    }).catch(err => { if (live) { setError(err.message); setPhase('unavailable'); } });
    return () => { live = false; };
  }, [user, quizId]);

  const submit = useCallback(async () => {
    if (busy.current || closed.current) return;
    busy.current = true;
    setPhase('saving');
    try {
      const saved = await api(user, 'quizzes/' + quizId + '/submit', {
        attemptId, answers: quiz.questions.map((_, i) => latest.current[i] ?? null),
      });
      setResult(saved);
      setPhase('done');
      toast.success('Quiz submitted!');
    } catch (err) {
      busy.current = false;
      setError(err.message);
      setPhase(closed.current || err.status === 409 ? 'closed' : 'retry');
    }
  }, [quiz, quizId, user, attemptId]);

  const handleNextQuestion = useCallback(() => {
    if (closed.current || busy.current) return;
    if (current + 1 === quiz.questions.length) return submit();
    setCurrent(current + 1);
  }, [current, quiz, submit]);

  useEffect(() => {
    if (phase !== 'quiz') return;
    const duration = quiz.questions[current].timeSeconds || 30;
    const deadline = Date.now() + duration * 1000;
    setTimeLeft(duration);
    const timer = setInterval(() => {
      const seconds = Math.ceil((deadline - Date.now()) / 1000);
      if (seconds <= 0) {
        clearInterval(timer);
        handleNextQuestion();
      } else setTimeLeft(seconds);
    }, 250);
    return () => clearInterval(timer);
  }, [phase, current, quiz, handleNextQuestion]);

  function handleAnswer(index) {
    if (latest.current[current] !== undefined || busy.current || closed.current) return;
    latest.current = { ...latest.current, [current]: index };
    setAnswers(latest.current);
  }

  if (['closed', 'unavailable', 'retry'].includes(phase)) {
    return <div className="app-page"><div className="empty-state" role="alert">
      <h2>{phase === 'closed' ? 'Quiz closed' : phase === 'retry' ? 'Could not save your answers' : 'Quiz unavailable'}</h2>
      <p>{phase === 'closed' ? 'This quiz is no longer accepting answers.' : error}</p>
      {phase === 'retry' && <button className="btn btn-primary" onClick={submit}>Retry submission</button>}
      <button className="btn btn-secondary" onClick={() => navigate('/student')}>Back to Dashboard</button>
    </div></div>;
  }
  if (phase === 'saving' || !quiz) {
    return <div className="app-page"><div className="empty-state" role="status">{phase === 'saving' ? 'Saving answers…' : 'Loading quiz…'}</div></div>;
  }

  if (phase === 'done') {
    const { score, totalPossible } = result;
    const pct = Math.round((score / totalPossible) * 100);

    return (
      <div className="app-page">
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <div className="card quiz-summary">
            <div style={{ fontSize: '4rem', marginBottom: '16px' }}>
              {pct >= 80 ? '🏆' : pct >= 60 ? '🎉' : pct >= 40 ? '👍' : '💪'}
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '8px' }}>Quiz Complete!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>{quiz.title}</p>
            <div style={{ fontSize: '4rem', fontWeight: '900', color: 'var(--accent)', marginBottom: '8px' }}>
              {score}<span style={{ fontSize: '2rem', color: 'var(--text-muted)', fontWeight: 400 }}>/{totalPossible}</span>
            </div>
            <div style={{ fontSize: '1.3rem', fontWeight: '700',
              color: pct >= 70 ? 'var(--success)' : pct >= 40 ? 'var(--warning)' : 'var(--danger)',
              marginBottom: '24px' }}>
              {pct}%
            </div>

            {/* Answer Review */}
            <div style={{ textAlign: 'left', marginBottom: '24px' }}>
              <div className="section-title">Answer Review</div>
              {quiz.questions.map((q, i) => {
                const selected = result.answers[i];
                const correct = result.correctAnswers[i];
                const isRight = selected === correct;
                return (
                  <div key={i} style={{ marginBottom: '12px', padding: '14px', borderRadius: 'var(--radius-md)',
                    background: isRight ? 'rgba(16,185,129,0.06)' : 'rgba(244,63,94,0.06)',
                    border: `1px solid ${isRight ? 'rgba(16,185,129,0.2)' : 'rgba(244,63,94,0.2)'}` }}>
                    <p style={{ fontWeight: 600, marginBottom: '6px', fontSize: '0.9rem' }}>{i+1}. {q.question}</p>
                    <p style={{ fontSize: '0.85rem', color: isRight ? 'var(--success)' : 'var(--danger)' }}>
                      {isRight ? '✅' : '❌'} Your answer: {selected != null ? q.options[selected] : 'Not answered'}
                    </p>
                    {!isRight && (
                      <p style={{ fontSize: '0.85rem', color: 'var(--success)' }}>
                        ✅ Correct: {q.options[correct]}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <button className="btn btn-primary btn-lg" onClick={() => navigate('/student')}>Back to Dashboard</button>
          </div>

          {/* Live Leaderboard */}
          <Leaderboard entries={leaderboard} currentUid={user.uid} />
        </div>
      </div>
    );
  }

  // Active quiz
  const q = quiz.questions[current];
  const totalTime = q.timeSeconds || 30;
  const pctTime = (timeLeft / totalTime) * 100;

  return (
    <div className="app-page">
      <div className="quiz-layout">
        <div>
          {/* Header */}
          <div className="quiz-heading">
            <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              {quiz.title}
            </div>
            <div className={`quiz-timer ${timeLeft <= 10 ? 'danger' : timeLeft <= 20 ? 'warning' : ''}`}>
              ⏱ {timeLeft}s
            </div>
          </div>

          {/* Progress bar */}
          <div className="progress-bar-wrapper">
            <div className="progress-bar-fill" style={{ width: `${pctTime}%`,
              background: timeLeft <= 10 ? 'var(--danger)' : 'linear-gradient(90deg, var(--accent), var(--accent-2))' }} />
          </div>

          {/* Question counter */}
          <div className="question-steps">
            {quiz.questions.map((_, i) => (
              <div key={i} style={{
                width: '28px', height: '28px', borderRadius: '50%', fontSize: '0.75rem', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: i < current ? (answers[i] !== undefined ? 'var(--success)' : 'rgba(255,255,255,0.1)') : i === current ? 'var(--accent-fill)' : 'rgba(255,255,255,0.05)',
                color: i === current ? '#fff' : i < current && answers[i] !== undefined ? 'var(--bg-base)' : 'var(--text-secondary)',
                border: i === current ? '2px solid var(--accent)' : '1px solid var(--border)',
              }}>
                {i + 1}
              </div>
            ))}
          </div>

          {/* Question Card */}
          <div className="question-card">
            <div className="q-number">Question {current + 1} of {quiz.questions.length}</div>
            <div className="q-text">{q.question}</div>
            <div className="options-grid">
              {q.options.map((opt, i) => (
                <button
                  key={i}
                  className={`option-btn ${answers[current] === i ? 'selected' : ''}`}
                  onClick={() => handleAnswer(i)}
                  disabled={answers[current] !== undefined}
                >
                  <div className="option-label">{LETTERS[i]}</div>
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="quiz-next">
            <button className="btn btn-primary btn-lg" onClick={handleNextQuestion}>
              {current < quiz.questions.length - 1 ? 'Next →' : 'Submit Quiz ✓'}
            </button>
          </div>
        </div>

        {/* Sidebar Leaderboard */}
        <Leaderboard entries={leaderboard} currentUid={user.uid} />
      </div>
    </div>
  );
}
