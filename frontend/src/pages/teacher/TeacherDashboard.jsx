import DashboardArt from '../../components/DashboardArt';
import QuizSettings, { useDefaults } from './QuizSettings';
import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import { ArrowRight, ChartColumn, ClipboardCheck, Files, Radio } from 'lucide-react';
import { CreateLink, LoadState, QuizList, TeacherStats } from './TeacherUI';

export default function TeacherDashboard() {
  const { user, profile } = useAuth();
  const [delivery, setDelivery] = useDefaults(user);
  const firstName = profile?.name?.trim().split(' ')[0];
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [quizzes, setQuizzes] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, submissions: 0, avgScore: 0 });

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'quizzes'), where('teacherUid', '==', user.uid));
    let listeners = [];
    const stop = onSnapshot(q, snap => {
      listeners.forEach(unsubscribe => unsubscribe());
      const qs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setQuizzes(qs);
      setLoading(false);
      const scores = new Map();
      function refresh() {
        const values = [...scores.values()].flat();
        setStats({
          total: qs.length, active: qs.filter(q => q.status === 'active').length,
          submissions: values.length,
          avgScore: values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0,
        });
      }
      refresh();
      listeners = qs.map(quiz => onSnapshot(
        query(collection(db, 'submissions'), where('quizId', '==', quiz.id)),
        result => {
          scores.set(quiz.id, result.docs.map(d => {
            const { score, totalPossible } = d.data();
            return totalPossible > 0 ? (score / totalPossible) * 100 : 0;
          }));
          refresh();
        }, () => setFailed(true)
      ));
    }, () => setFailed(true));
    return () => { stop(); listeners.forEach(unsubscribe => unsubscribe()); };
  }, [user]);

  const recentQuizzes = [...quizzes].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, 5);

  return (
    <main className="app-page">
      <header className="page-header with-action dashboard-welcome">
        <h1>Welcome back{firstName && ', ' + firstName}</h1>
        <CreateLink />
        <DashboardArt />
      </header>
      <QuizSettings user={user} value={delivery} onChange={setDelivery} />
      {failed || loading ? <LoadState failed={failed} label="your dashboard" /> : (
        <>
          <TeacherStats items={[
            { icon: Files, value: stats.total, label: 'Total quizzes' },
            { icon: Radio, value: stats.active, label: 'Active now' },
            { icon: ClipboardCheck, value: stats.submissions, label: 'Submissions' },
            { icon: ChartColumn, value: stats.submissions ? stats.avgScore + '%' : '—', label: 'Average score' },
          ]} />
          <div className="dashboard-heading">
            <h2 className="section-title">Recent quizzes</h2>
            {quizzes.length > 0 && <Link className="btn btn-quiet btn-sm" to="/teacher/quizzes">
              View all <ArrowRight size={16} aria-hidden="true" />
            </Link>}
          </div>
          <QuizList quizzes={recentQuizzes} />
        </>
      )}
    </main>
  );
}
