import { Link, useParams } from 'react-router-dom';
import { ClipboardCheck, Users, Trophy, ChartColumn, ArrowRight } from 'lucide-react';
import { useQuizRoom } from '../../context/useQuizRoom';
import Leaderboard from '../../components/Leaderboard';
import { TeacherStats, QuizCode, LoadState, Score } from './TeacherUI';
import useQuizSubmissions from './useQuizSubmissions';

export default function QuizMonitor() {
  const { quizId } = useParams();
  const leaderboard = useQuizRoom(quizId);
  const { quiz, submissions, failed } = useQuizSubmissions(quizId);

  if (!quiz || !submissions || failed) return (
    <main className="app-page"><LoadState label="the quiz monitor" failed={failed} /></main>
  );

  const average = submissions.length
    ? Math.round(submissions.reduce((sum, s) => sum + s.score, 0) / submissions.length) + ' pts'
    : '—';

  return (
    <main className="app-page">
      <header className="page-header with-action">
        <div>
          <span className="teacher-kicker">Quiz monitor</span>
          <h1>{quiz.title}</h1>
        </div>
        <div className="teacher-code-block">Join code <QuizCode code={quiz.code} /></div>
      </header>

      <TeacherStats items={[
        { icon: Users, value: leaderboard.length, label: 'Active students' },
        { icon: ClipboardCheck, value: submissions.length, label: 'Submissions' },
        { icon: ChartColumn, value: average, label: 'Average score' },
        { icon: Trophy, value: submissions[0]?.studentName?.split(' ')[0] || '—', label: 'Top student' },
      ]} />

      <div className="teacher-monitor">
        <section>
          <div className="dashboard-heading">
            <h2 className="section-title">Submissions</h2>
            <Link className="btn btn-quiet btn-sm" to={`/teacher/results/${quizId}`}>
              Results <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {submissions.length === 0 ? (
            <div className="empty-state">
              <h3>Waiting for submissions</h3>
              <p>Scores appear here as students finish.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead><tr><th>Student</th><th>Score</th></tr></thead>
                <tbody>
                  {submissions.map(s => (
                    <tr key={s.id}>
                      <td><strong>{s.studentName}</strong></td>
                      <td><Score submission={s} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <Leaderboard entries={leaderboard} currentUid={null} />
      </div>
    </main>
  );
}
