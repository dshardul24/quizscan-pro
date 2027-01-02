import AnswerReview from '../shared/AnswerReview';
import { useState } from 'react';
import { ArrowRight, ChevronDown, ClipboardList, MessageSquare } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSubmissions, percentage, dateLabel } from './useSubmissions';
import './student.css';

export default function MyResults() {
  const { user } = useAuth();
  const { submissions, status } = useSubmissions(user);
  const { state } = useLocation();
  const [expanded, setExpanded] = useState(state?.submissionId ?? null);

  return (
    <main className="app-page">
      <header className="page-header">
        <h1>My results</h1>
        <p>Open a quiz to review your answers and teacher feedback.</p>
      </header>
      {status !== 'ready' ? (
        <p className="empty-state" role="status">
          {status === 'loading' ? 'Loading results…' : 'Could not load results. Please refresh the page.'}
        </p>
      ) : submissions.length === 0 ? (
        <div className="empty-state">
          <ClipboardList className="empty-icon" size={32} aria-hidden="true" />
          <h2>No results yet</h2>
          <p>You’ll see your scores here after submitting your first quiz.</p>
          <Link to="/student/join" className="btn btn-primary">Join a quiz <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      ) : (
        <section className="student-results" aria-label="Quiz results">
          {submissions.map(s => {
            const isExpanded = expanded === s.id;
            const details = [dateLabel(s), s.feedback && 'Feedback received'].filter(Boolean).join(' · ');
            return (
              <article key={s.id} className="student-result">
                <button type="button" className="student-result-toggle" aria-expanded={isExpanded}
                  onClick={() => setExpanded(isExpanded ? null : s.id)}
                >
                  <span className="student-result-title">
                    {s.quizTitle || 'Quiz'}
                    {details && <small>{details}</small>}
                  </span>
                  <span className="student-result-points">
                    {Math.round(percentage(s))}%
                    <small>{s.score}/{s.totalPossible} pts</small>
                  </span>
                  <ChevronDown size={18} aria-hidden="true" />
                </button>
                {isExpanded && (
                  <div className="student-result-feedback">
                    <h3><MessageSquare size={16} aria-hidden="true" /> Teacher feedback</h3>
                    <p>{s.feedback || 'Your teacher hasn’t added feedback yet.'}</p>
                    <AnswerReview submission={s} />
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
