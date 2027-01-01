import { useEffect, useState } from 'react';
import { doc, getDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';

export default function useQuizSubmissions(quizId) {
  const [quiz, setQuiz] = useState(null);
  const [submissions, setSubmissions] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setQuiz(null);
    setSubmissions(null);
    setFailed(false);
    getDoc(doc(db, 'quizzes', quizId)).then(snap => {
      if (!active) return;
      if (!snap.exists()) setFailed(true);
      else setQuiz({ id: snap.id, ...snap.data() });
    }).catch(() => { if (active) setFailed(true); });

    const q = query(collection(db, 'submissions'), where('quizId', '==', quizId));
    const stop = onSnapshot(q, snap => {
      const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setSubmissions(rows.sort((a, b) => b.score - a.score));
    }, () => setFailed(true));
    return () => { active = false; stop(); };
  }, [quizId]);

  return { quiz, submissions, failed };
}
