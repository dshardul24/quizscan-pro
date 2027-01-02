import AnswerReview from '../shared/AnswerReview';
import { useState } from 'react';
import { doc, collection, writeBatch, serverTimestamp } from 'firebase/firestore';
import { useParams } from 'react-router-dom';
import { MessageSquare, Pencil, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { db } from '../../firebase/config';
import { LoadState, Score } from './TeacherUI';
import useQuizSubmissions from './useQuizSubmissions';

export default function StudentResults() {
  const { quizId } = useParams();
  const { quiz, submissions, failed } = useQuizSubmissions(quizId);
  const [editing, setEditing] = useState(null);
  const [fbText, setFbText] = useState('');
  const [saving, setSaving] = useState(false);

  const submitFeedback = async (event, sub) => {
    event.preventDefault();
    if (!fbText.trim() || saving) return;
    setSaving(true);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'submissions', sub.id), {
        feedback: fbText,
        feedbackAt: serverTimestamp(),
      });
      batch.set(doc(collection(db, 'notifications')), {
        submissionId: sub.id,
        userId: sub.studentUid,
        quizId,
        message: `Your teacher left feedback on "${quiz.title}"`,
        type: 'feedback',
        read: false,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      toast.success('Feedback sent');
      setEditing(null);
      setFbText('');
    } catch {
      toast.error('Could not send feedback. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  if (!quiz || !submissions || failed) return (
    <main className="app-page"><LoadState label="quiz results" failed={failed} /></main>
  );

  return (
    <main className="app-page teacher-narrow">
      <header className="page-header">
        <span className="teacher-kicker">Student results</span>
        <h1>{quiz.title}</h1>
        <p>{submissions.length} {submissions.length === 1 ? 'submission' : 'submissions'}</p>
      </header>
      {!submissions.length ? (
        <div className="empty-state"><h3>No submissions yet</h3></div>
      ) : (
        <ol className="teacher-results">
          {submissions.map((sub, index) => (
            <li key={sub.id}>
              <div className="teacher-result-heading">
                <span className="teacher-rank">{index + 1}</span>
                <div>
                  <h2>{sub.studentName}</h2>
                  {sub.submittedAt?.toDate && <small>{sub.submittedAt.toDate().toLocaleString()}</small>}
                </div>
                <Score submission={sub} />
              </div>
              <AnswerReview submission={sub} questions={quiz.questions} />
                {editing === sub.id ? (
                <form onSubmit={event => submitFeedback(event, sub)}>
                  <textarea className="form-control" rows={3} aria-label={`Feedback for ${sub.studentName}`}
                    placeholder="Write feedback for this student" maxLength={4000} value={fbText}
                    onChange={e => setFbText(e.target.value)} autoFocus required disabled={saving} />
                  <div className="teacher-actions">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={saving || !fbText.trim()}>
                      <Send size={16} aria-hidden="true" /> {saving ? 'Sending…' : 'Send feedback'}
                    </button>
                    <button type="button" className="btn btn-quiet btn-sm" disabled={saving} onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="teacher-feedback">
                  {sub.feedback && <p>{sub.feedback}</p>}
                  <button className="btn btn-quiet btn-sm" disabled={saving}
                    onClick={() => { setEditing(sub.id); setFbText(sub.feedback || ''); }}>
                    {sub.feedback
                      ? <><Pencil size={15} aria-hidden="true" /> Edit feedback</>
                      : <><MessageSquare size={15} aria-hidden="true" /> Add feedback</>}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
