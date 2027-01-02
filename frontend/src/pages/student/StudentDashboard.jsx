import DashboardArt from '../../components/DashboardArt';
import { ArrowRight, ChartColumn, ClipboardList, KeyRound, MessageSquare, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSubmissions, percentage, dateLabel } from './useSubmissions';
import './student.css';

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const { submissions, status } = useSubmissions(user);
  const recent = submissions.slice(0, 5);
  const avg = submissions.length ? Math.round(submissions.reduce((sum, item) => sum + percentage(item), 0) / submissions.length) : null;
  const best = submissions.reduce((top, item) => Math.max(top, Math.round(percentage(item))), 0);
  const firstName = profile?.name?.trim().split(' ')[0];

  return (
    <main className="app-page">
      <header className="page-header with-action dashboard-welcome">
        <h1>Welcome back{firstName && ', ' + firstName}</h1>
        <Link className="btn btn-primary" to="/student/join">
          <KeyRound size={18} aria-hidden="true" /> Join quiz
        </Link>
        <DashboardArt />
      </header>

      <dl className="stats-grid">
        {[
          { icon: ClipboardList, value: submissions.length, label: 'Quizzes taken' },
          { icon: ChartColumn, value: avg === null ? '—' : avg + '%', label: 'Average score' },
          { icon: Trophy, value: submissions.length ? best + '%' : '—', label: 'Best score' },
          { icon: MessageSquare, value: submissions.filter(s => s.feedback).length, label: 'Feedback received' },
        ].map(({ icon: Icon, value, label }) => (
          <div key={label} className="stat-card">
            <dt className="stat-icon" aria-hidden="true"><Icon size={18} /></dt>
            <dt className="stat-label">{label}</dt>
            <dd className="stat-value">{status === 'ready' ? value : '—'}</dd>
          </div>
        ))}
      </dl>

      <div className="dashboard-heading">
        <h2 className="section-title">Recent results</h2>
        {recent.length > 0 && (
          <Link className="btn btn-quiet btn-sm" to="/student/results">View all <ArrowRight size={16} aria-hidden="true" /></Link>
        )}
      </div>
      {status !== 'ready' ? (
        <p className="empty-state" role="status">
          {status === 'loading' ? 'Loading results…' : 'Could not load results. Please refresh the page.'}
        </p>
      ) : recent.length === 0 ? (
        <div className="empty-state">
          <ClipboardList className="empty-icon" size={32} aria-hidden="true" />
          <h3>No quizzes yet</h3>
          <p>Use a code from your teacher to join your first quiz.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table dashboard-table" aria-label="Recent results">
            <thead><tr><th>Quiz</th><th>Points</th><th>Score</th><th>Review</th></tr></thead>
            <tbody>
              {recent.map(s => {
                const score = Math.round(percentage(s)) + '%';
                return (
                  <tr key={s.id}>
                    <td><strong>{s.quizTitle || 'Quiz'}</strong><span className="student-date">{dateLabel(s)}</span></td>
                    <td data-label="Points" className="student-score">{s.score}/{s.totalPossible}</td>
                    <td data-label="Score">
                      <div className="student-score-meter student-score">
                        <span aria-hidden="true" style={{ '--score': score }} />{score}
                      </div>
                    </td>
                    <td data-label="Review">
                      <Link to="/student/results" state={{ submissionId: s.id }}
                        className="student-feedback-link" aria-label={'Review answers and feedback for ' + s.quizTitle}>
                        {s.feedback ? 'Answers & feedback' : 'Answers'} <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
