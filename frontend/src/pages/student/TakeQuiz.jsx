import { useState, useEffect, useRef, useCallback } from 'react';
import { doc, getDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useParams, useNavigate } from 'react-router-dom';
import Leaderboard from '../../components/Leaderboard';
import toast from 'react-hot-toast';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function TakeQuiz() {
  const { quizId } = useParams();
  const { user, profile } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(null);
  const [phase, setPhase] = useState('loading'); // loading | quiz | done
  const [leaderboard, setLeaderboard] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    getDoc(doc(db, 'quizzes', quizId)).then(snap => {
      if (snap.exists()) {
        const data = { id: snap.id, ...snap.data() };
        setQuiz(data);
        setTimeLeft(data.questions[0]?.timeSeconds || 30);
        setPhase('quiz');
      } else {
        toast.error('Quiz not found.');
        navigate('/student');
      }
    });
  }, [quizId]);

  // Join socket room
  useEffect(() => {
    if (!socket || !user || !quiz) return;
    socket.emit('join-quiz-room', { quizId, uid: user.uid, name: profile.name });
    socket.on('leaderboard-update', lb => setLeaderboard(lb));
    socket.on('quiz-closed', () => { toast('Quiz has been closed by teacher.', { icon: 'ℹ️' }); });
    return () => { socket.off('leaderboard-update'); socket.off('quiz-closed'); };
  }, [socket, user, quiz]);

  // Per-question countdown
  useEffect(() => {
    if (phase !== 'quiz' || !quiz) return;
    clearInterval(timerRef.current);
    const q = quiz.questions[current];
    setTimeLeft(q.timeSeconds || 30);

    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          handleNextQuestion();
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [current, phase, quiz]);

  const handleAnswer = (idx) => {
    if (answers[current] !== undefined) return;
    setAnswers(a => ({ ...a, [current]: idx }));
  };

  const handleNextQuestion = useCallback(() => {
    clearInterval(timerRef.current);
    if (!quiz) return;
    if (current < quiz.questions.length - 1) {
      setCurrent(c => c + 1);
    } else {
      handleSubmit();
    }
  }, [current, quiz, answers]);

  const handleSubmit = async () => {
    if (submitted) return;
    setSubmitted(true);
    clearInterval(timerRef.current);

    const questions = quiz.questions;
    let score = 0;
    const totalPossible = questions.reduce((s, q) => s + (q.points || 10), 0);

    questions.forEach((q, i) => {
      if (answers[i] === q.correctAnswer) score += (q.points || 10);
    });

    const submissionData = {
      quizId,
      quizTitle: quiz.title,
      studentUid: user.uid,
      studentName: profile.name,
      answers: Object.values(answers),
      score,
      totalPossible,
      submittedAt: serverTimestamp(),
      feedback: null,
    };

    await addDoc(collection(db, 'submissions'), submissionData);

    // Emit score to Socket.io room
    if (socket) {
      socket.emit('submit-score', { quizId, uid: user.uid, name: profile.name, score });
    }

    setPhase('done');
    toast.success(`Quiz submitted! You scored ${score}/${totalPossible} 🎉`);
  };

  if (phase === 'loading' || !quiz) {
    return <div className="app-page"><div className="empty-state"><div className="spinner" style={{ width: 40, height: 40 }} /></div></div>;
  }

  if (phase === 'done') {
    const totalPossible = quiz.questions.reduce((s, q) => s + (q.points || 10), 0);
    let score = 0;
    quiz.questions.forEach((q, i) => { if (answers[i] === q.correctAnswer) score += (q.points || 10); });
    const pct = Math.round((score / totalPossible) * 100);

    return (
      <div className="app-page">
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <div className="card" style={{ textAlign: 'center', marginBottom: '24px', padding: '40px' }}>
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
                const selected = answers[i];
                const correct = q.correctAnswer;
                const isRight = selected === correct;
                return (
                  <div key={i} style={{ marginBottom: '12px', padding: '14px', borderRadius: 'var(--radius-md)',
                    background: isRight ? 'rgba(16,185,129,0.06)' : 'rgba(244,63,94,0.06)',
                    border: `1px solid ${isRight ? 'rgba(16,185,129,0.2)' : 'rgba(244,63,94,0.2)'}` }}>
                    <p style={{ fontWeight: 600, marginBottom: '6px', fontSize: '0.9rem' }}>{i+1}. {q.question}</p>
                    <p style={{ fontSize: '0.85rem', color: isRight ? 'var(--success)' : 'var(--danger)' }}>
                      {isRight ? '✅' : '❌'} Your answer: {selected !== undefined ? q.options[selected] : 'Not answered'}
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
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '24px', maxWidth: '1100px', margin: '0 auto' }}>
        <div>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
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
          <div style={{ display: 'flex', gap: '6px', marginBottom: '24px', flexWrap: 'wrap' }}>
            {quiz.questions.map((_, i) => (
              <div key={i} style={{
                width: '28px', height: '28px', borderRadius: '50%', fontSize: '0.75rem', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: i < current ? (answers[i] !== undefined ? 'var(--success)' : 'rgba(255,255,255,0.1)') : i === current ? 'var(--accent)' : 'rgba(255,255,255,0.05)',
                color: i === current ? '#fff' : 'var(--text-secondary)',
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

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
            <button className="btn btn-primary btn-lg" onClick={handleNextQuestion}>
              {current < quiz.questions.length - 1 ? 'Next →' : 'Submit Quiz ✓'}
            </button>
          </div>
        </div>

        {/* Sidebar Leaderboard */}
        <div>
          <div className="section-title" style={{ marginBottom: '12px' }}>Live Leaderboard</div>
          <Leaderboard entries={leaderboard} currentUid={user.uid} />
        </div>
      </div>
    </div>
  );
}
