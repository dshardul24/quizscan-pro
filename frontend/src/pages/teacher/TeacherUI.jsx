import { Link } from 'react-router-dom';
import { ChartColumn, CircleStop, ClipboardList, Copy, Plus, Radio } from 'lucide-react';
import toast from 'react-hot-toast';
import './teacher.css';

export function CreateLink() {
  return <Link className="btn btn-primary" to="/teacher/create-quiz">
    <Plus size={18} aria-hidden="true" /> Create quiz
  </Link>;
}

export function TeacherStats({ items }) {
  return (
    <dl className="stats-grid">
      {items.map(({ label, value, icon: Icon }) => (
        <div key={label} className="stat-card">
          <dt className="stat-icon" aria-hidden="true"><Icon size={18} /></dt>
          <dt className="stat-label">{label}</dt>
          <dd className="stat-value">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function QuizCode({ code }) {
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Quiz code copied');
    } catch { toast('Quiz code: ' + code); }
  }
  return (
    <button type="button" className="teacher-code" title="Copy quiz code" aria-label={`Copy quiz code ${code}`} onClick={copyCode}>
      {code}<Copy size={15} aria-hidden="true" />
    </button>
  );
}

export function QuizList({ quizzes, setStatus, pending }) {
  if (!quizzes.length) return (
    <div className="empty-state">
      <ClipboardList className="empty-icon" aria-hidden="true" />
      <h3>No quizzes yet</h3>
      <p>Start with a document or write your own questions.</p>
    </div>
  );

  return (
    <div className="table-wrapper">
      <table className="data-table dashboard-table teacher-list" aria-label={setStatus ? 'My quizzes' : 'Recent quizzes'}>
        <thead><tr><th>Quiz</th><th>Join code</th><th>Questions</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {quizzes.map(q => (
            <tr key={q.id}>
              <td>
                <strong>{q.title}</strong>
                {setStatus && <small>{q.timePerQuestion}s per question</small>}
              </td>
              <td data-label="Join code"><QuizCode code={q.code} /></td>
              <td data-label="Questions">{q.questions?.length || 0}</td>
              <td data-label="Status"><span className={`badge badge-${q.status}`}>{q.status}</span></td>
              <td className="row-actions">
                <div className="quiz-actions teacher-actions">
                  {(!setStatus || q.status === 'active') &&
                    <Link className="btn btn-quiet btn-sm" to={`/teacher/monitor/${q.id}`}><Radio size={16} aria-hidden="true" /> Monitor</Link>}
                  {(!setStatus || q.status === 'closed') &&
                    <Link className="btn btn-quiet btn-sm" to={`/teacher/results/${q.id}`}><ChartColumn size={16} aria-hidden="true" /> Results</Link>}
                  {setStatus && q.status === 'draft' &&
                    <button className="btn btn-secondary btn-sm" disabled={!!pending} onClick={() => setStatus(q.id, 'active')}>Activate</button>}
                  {setStatus && q.status === 'active' &&
                    <button className="btn btn-quiet btn-sm teacher-close" disabled={!!pending} onClick={() => setStatus(q.id, 'closed')}><CircleStop size={16} aria-hidden="true" /> Close quiz</button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LoadState({ failed, label }) {
  return failed ? (
    <div className="empty-state" role="alert">
      <h3>Couldn’t load {label}</h3>
      <p>Check your connection and try again.</p>
      <button className="btn btn-secondary" onClick={() => window.location.reload()}>Try again</button>
    </div>
  ) : <div className="empty-state" role="status">Loading {label}…</div>;
}

export function Score({ submission }) {
  const { score, totalPossible } = submission;
  return (
    <div className="teacher-score">
      <strong>{score} / {totalPossible}</strong>
      <span>{totalPossible > 0 ? Math.round(100 * score / totalPossible) + '%' : '—'}</span>
    </div>
  );
}
