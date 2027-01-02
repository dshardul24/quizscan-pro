import { useState } from 'react';
import { ChevronDown, CircleCheck, CircleMinus, CircleX, ListChecks } from 'lucide-react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import './answer-review.css';

function Response({ title, options, choice }) {
  return <div>
    <dt>{title}</dt>
    <dd>{choice == null ? 'No answer' : <><b>{'ABCD'[choice]}</b>{options[choice]}</>}</dd>
  </div>;
}

export function AnswerList({ submission, questions, teacher = false }) {
  return <div className="answer-list">
    {questions.map((q, i) => {
      const selected = submission.answers?.[i];
      const correct = submission.correctAnswers?.[i] ?? q.correctAnswer;
      const verdict = selected == null ? 'Skipped' : selected === correct ? 'Correct' : 'Incorrect';
      const Icon = { Skipped: CircleMinus, Correct: CircleCheck, Incorrect: CircleX }[verdict];
      return <section key={i} className="review-question">
        <div className="review-meta">
          Question {i + 1}
          <span data-verdict={verdict}><Icon size={16} aria-hidden="true" /> {verdict}</span>
        </div>
        <h3>{q.question}</h3>
        <dl>
          <Response title={teacher ? 'Student answer' : 'Your answer'} options={q.options} choice={selected} />
          <Response title="Teacher answer" options={q.options} choice={correct} />
        </dl>
      </section>;
    })}
  </div>;
}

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
  return <details className="answer-review" onToggle={load}>
    <summary>
      <ListChecks size={20} aria-hidden="true" /> Review answers
      <ChevronDown size={17} aria-hidden="true" />
    </summary>
    {items ? <AnswerList questions={items} submission={submission} teacher={!!questions} /> :
      <p role="status">{failed ? 'Close and reopen to retry.' : 'Loading questions…'}</p>}
  </details>;
}
