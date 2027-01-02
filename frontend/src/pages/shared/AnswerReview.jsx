import { useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function AnswerReview({ submission, questions }) {
  const { user } = useAuth();
  const [items, setItems] = useState(questions);
  const [failed, setFailed] = useState(false);
  async function load(event) {
    if (!event.currentTarget.open || items) return;
    setFailed(false);
    try {
      const data = await api(user, 'quizzes/' + submission.id + '/review');
      setItems(data.questions);
    } catch { setFailed(true); }
  }
  return <details onToggle={load} style={{ marginBlock: 16, overflowWrap: 'anywhere' }}>
    <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Review answers</summary>
    {!items && <p role="status">{failed ? 'Close and reopen to retry.' : 'Loading questions...'}</p>}
    {items?.map((q, i) => {
      const selected = submission.answers?.[i];
      const correct = submission.correctAnswers?.[i] ?? q.correctAnswer;
      const label = index => index == null ? 'Unanswered' : 'ABCD'[index] + '. ' + q.options[index];
      return <section key={i} style={{ paddingBlock: 14, borderBottom: '1px solid #8494ae55' }}>
        <strong>{i + 1}. {q.question}</strong>
        <p>{questions ? 'Student answer' : 'Your answer'}: {label(selected)}</p>
        <p>Teacher answer: {label(correct)}</p>
        <strong>{selected == null ? 'Skipped' : selected === correct ? 'Correct' : 'Incorrect'}</strong>
      </section>;
    })}
  </details>;
}
