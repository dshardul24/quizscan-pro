import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';

export function useSubmissions(user) {
  const [submissions, setSubmissions] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'submissions'), where('studentUid', '==', user.uid));
    return onSnapshot(q, snap => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setSubmissions(list.sort((a, b) => (b.submittedAt?.seconds || 0) - (a.submittedAt?.seconds || 0)));
      setStatus('ready');
    }, () => setStatus('error'));
  }, [user]);

  return { submissions, status };
}

export function percentage(submission) {
  return submission.totalPossible > 0 ? submission.score / submission.totalPossible * 100 : 0;
}

export function dateLabel(submission) {
  return submission.submittedAt?.toDate?.().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
