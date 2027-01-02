import { useState, useEffect, useRef, useCallback } from 'react';
import { doc, collection } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useQuizRoom } from '../../context/useQuizRoom';
import { useParams, useNavigate } from 'react-router-dom';
import Leaderboard from '../../components/Leaderboard';
import { AnswerList } from '../shared/AnswerReview';
import { ArrowLeft, ArrowRight, Check, CircleCheck, Timer, Info, LockKeyhole, Send } from 'lucide-react';
import './student.css';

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
  const times = useRef([]);
  const deadline = useRef(0);
  const [pending, setPending] = useState(false);
  const [savingChoice, setSavingChoice] = useState(null);
  function restore(progress) {
    if (!progress) return;
    times.current = progress.times;
    latest.current = Object.fromEntries(progress.answers.flatMap((a,i) => a == null ? [] : [[i,a]]));
    setAnswers(latest.current);
    setCurrent(progress.current);
  }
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
      restore(data.progress);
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
    } catch (err) {
      busy.current = false;
      setError(err.message);
      setPhase(closed.current || err.status === 409 ? 'closed' : 'retry');
    }
  }, [quiz, quizId, user, attemptId]);

  const save = useCallback(async (move, choice) => {
    if (closed.current || busy.current) return;
    busy.current = true;
    setPending(true);
    setSavingChoice(choice ?? null);
    setError('');
    const finish = move === 1 && current === quiz.questions.length - 1;
    try {
      const progress = await api(user, 'quizzes/' + quizId + '/progress', {
        index: current, choice, move: finish ? 0 : move,
        remaining: Math.max(0, deadline.current - Date.now()),
      });
      restore(progress);
      busy.current = false;
      if (finish) await submit();
    } catch (err) {
      busy.current = false;
      setError(err.message + ' Reload to resume from your last saved answer.');
    } finally { setPending(false); setSavingChoice(null); }
  }, [current, quiz, quizId, user, submit]);

  function handleNextQuestion() { save(1); }

  useEffect(() => {
    if (phase !== 'quiz') return;
    const duration = times.current[current] ?? (quiz.questions[current].timeSeconds || 30) * 1000;
    deadline.current = Date.now() + duration;
    setTimeLeft(Math.ceil(duration / 1000));
    if (!duration) return;
    const timer = setInterval(() => {
      const seconds = Math.ceil((deadline.current - Date.now()) / 1000);
      setTimeLeft(Math.max(0, seconds));
      if (seconds <= 0 && !busy.current) {
        clearInterval(timer);
        save(1);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [phase, current, quiz, save]);

  const heading = useRef(null);
  const nextButton = useRef(null);
  const keyboardChoice = useRef(null);
  useEffect(() => {
    if (!pending && phase === 'quiz' && keyboardChoice.current != null) {
      const button = keyboardChoice.current;
      keyboardChoice.current = null;
      if (!error && quiz.lockAnswers) nextButton.current?.focus();
      else button.focus();
    }
  }, [pending, phase, quiz, error]);
  useEffect(() => {
    if (phase === 'quiz' || phase === 'done') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      heading.current?.focus({ preventScroll: true });
    }
  }, [current, phase]);

  if (['closed', 'unavailable', 'retry'].includes(phase)) {
    return (
      <main className="app-page">
        <div className="empty-state" role="alert">
          <h2>{phase === 'closed' ? 'Quiz closed' : phase === 'retry' ? 'Could not save your answers' : 'Quiz unavailable'}</h2>
          <p>{phase === 'closed' ? 'This quiz is no longer accepting answers.' : error}</p>
          <div className="student-actions">
            {phase === 'retry' && <button className="btn btn-primary" onClick={submit}>Retry submission</button>}
            <button className="btn btn-secondary" onClick={() => navigate('/student')}>Back to dashboard</button>
          </div>
        </div>
      </main>
    );
  }
  if (phase === 'saving' || !quiz) {
    return (
      <main className="app-page">
        <div className="empty-state" role="status">{phase === 'saving' ? 'Saving your answers…' : 'Loading quiz…'}</div>
      </main>
    );
  }

  if (phase === 'done') {
    const { score, totalPossible } = result;
    const pct = Math.round((score / totalPossible) * 100);
    return (
      <main className="app-page student-attempt">
        <div className="page-header with-action">
          <h1 ref={heading} tabIndex={-1}>Quiz complete</h1>
          <button className="btn btn-secondary" onClick={() => navigate('/student')}>Back to dashboard</button>
        </div>
        <div className="student-columns">
          <section className="student-paper">
            <div className="student-summary">
              <h2>{quiz.title}</h2>
              <p>{score}/{totalPossible} points</p>
              <strong>{pct}%</strong>
            </div>
            <h2 className="student-review-title">Answer review</h2>
            <AnswerList submission={result} questions={quiz.questions} />
          </section>
          <Leaderboard entries={leaderboard} currentUid={user.uid} />
        </div>
      </main>
    );
  }

  const q = quiz.questions[current];
  const count = quiz.questions.length;
  const last = current + 1 === count;
  const answered = answers[current] !== undefined;
  const answeredCount = Object.keys(answers).length;
  const skipped = current - Object.keys(answers).filter(i => Number(i) < current).length;
  const StateIcon = !timeLeft ? Timer : quiz.lockAnswers ? LockKeyhole : answered ? CircleCheck : Info;
  return (
    <main className="app-page student-attempt">
      <div className="student-columns">
        <section className="student-paper" aria-label={quiz.title}>
          <header className="student-quiz-meta">
            <p className="student-quiz-title">{quiz.title}</p>
            <div role="timer" aria-label="Time remaining"
              className={timeLeft <= 10 ? 'student-clock urgent' : 'student-clock'}>
              <Timer size={19} aria-hidden="true" />
              {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
            </div>
          </header>
          <div className="student-counter">
            <strong>Question {current + 1} of {count}</strong>
            <span>{answeredCount} answered{skipped > 0 && <em> · {skipped} skipped</em>}</span>
          </div>
          <div className="student-progress" aria-hidden="true">
            {quiz.questions.map((_, i) => (
              <span key={i} className={i === current ? 'here' : answers[i] != null ? 'finished' : i < current ? 'skipped' : ''} />
            ))}
          </div>
          <h1 className="student-prompt" ref={heading} tabIndex={-1} aria-describedby="answer-hint">{q.question}</h1>
          <div className="student-guidance" id="answer-hint">
            <Info size={16} aria-hidden="true" />
            <span>{quiz.lockAnswers ? 'Your first choice is final.' : 'Choose one answer. You can change it.'}
              {count > 1 && (quiz.allowBack ? ' You can go back.' : ' You can’t go back.')}</span>
          </div>
          <div className="student-choices" role="group" aria-label="Answer choices">
            {q.options.map((option, i) => (
              <button key={i} className={(savingChoice ?? answers[current]) === i ? 'option-btn selected' : 'option-btn'}
                aria-pressed={(savingChoice ?? answers[current]) === i} disabled={pending || !timeLeft || (quiz.lockAnswers && answered)}
                onClick={event => {
                  if (Date.now() >= deadline.current) return;
                  if (event.detail === 0) keyboardChoice.current = event.currentTarget;
                  save(0, i);
                }}>
                <span className="student-letter">{LETTERS[i]}</span>
                <span className="student-option-text">{option}</span>
                <span className="student-choice-marker" aria-hidden="true">
                  {(savingChoice ?? answers[current]) === i && <Check size={15} />}
                </span>
              </button>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          <footer className="student-quiz-controls quiz-next">
            <p role="status">
              <StateIcon size={17} aria-hidden="true" />
              {pending ? 'Saving…' : !timeLeft ? 'Time expired' : answered
                ? quiz.lockAnswers ? 'Answer locked' : 'Answer saved'
                : 'No answer yet'}
            </p>
            <div className="student-advance">
              {quiz.allowBack && current > 0 && <button type="button" className="btn btn-secondary"
                disabled={pending} onClick={() => save(-1)}><ArrowLeft size={17} aria-hidden="true" /> Previous</button>}
              <button ref={nextButton} type="button" className={answered ? 'btn btn-primary' : 'btn btn-secondary'}
                disabled={pending} onClick={handleNextQuestion}>
                {last ? <>{answered ? 'Submit quiz' : 'Skip and submit'} <Send size={17} aria-hidden="true" /></>
                  : <>{answered ? 'Next question' : 'Skip question'} <ArrowRight size={18} aria-hidden="true" /></>}
              </button>
            </div>
          </footer>
        </section>
        <Leaderboard entries={leaderboard} currentUid={user.uid} />
      </div>
    </main>
  );
}
