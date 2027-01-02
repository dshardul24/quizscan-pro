import QuizSettings, { useDefaults } from './QuizSettings';
import { useState, useRef, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleCheck, Clock, FileText, Info, ListChecks, GripVertical, PenLine, Plus, Trash2, Upload } from 'lucide-react';
import './teacher.css';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { api } from '../../api';
import toast from 'react-hot-toast';

const genCode = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), n => (n % 36).toString(36)).join('').toUpperCase();
const LETTERS = ['A', 'B', 'C', 'D'];

const emptyQuestion = (timeSeconds) => ({
  id: Math.random().toString(36).slice(2),
  question: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  timeSeconds,
});

export default function CreateQuiz() {
  const { user, profile } = useAuth();
  const [delivery, setDelivery] = useDefaults(user);
  const navigate = useNavigate();

  const [manual, setManual] = useState(false);
  const fileInput = useRef(null);
  const heading = useRef(null);
  // Step tracking
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (step !== 1) heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);

  // Step 1 state
  const [title, setTitle] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [timePerQuestion, setTimePerQuestion] = useState(30);
  const [file, setFile] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [sampled, setSampled] = useState(false);

  // Step 2 state
  const [questions, setQuestions] = useState([]);

  // Step 3 state
  const [publishing, setPublishing] = useState(false);

  // ── Step 1: Scan document ──────────────────────────────
  const handleScan = async (e) => {
    e.preventDefault();
    setScanError('');
    if (!file) return setScanError('Choose a PDF, JPEG, PNG or WebP file.');
    if (!title.trim()) return toast.error('Please enter a quiz title.');

    const formats = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
    const extension = file.name.split('.').pop().toLowerCase();
    const type = !file.type || file.type === 'application/octet-stream' ? formats[extension] : file.type;
    if (!Object.values(formats).includes(type)) return setScanError('Choose a PDF, JPEG, PNG or WebP file. Export Word documents as a PDF first.');
    const limit = type === 'application/pdf' ? 4 : 3;
    if (!file.size) return setScanError('The file is empty. Choose a different file.');
    if (file.size > limit * 1024 * 1024) return setScanError('This file exceeds ' + limit + ' MB. Split the document or choose a smaller file.');
    setScanning(true);
    const fd = new FormData();
    fd.append('document', file.type === type ? file : file.slice(0, file.size, type), file.name);
    fd.append('questionCount', questionCount);

    try {
      const data = await api(user, 'scan', fd);
      setSampled(Boolean(data.sampled));
      const formatted = data.questions.map((q, i) => ({
        id: `${Date.now()}-${i}`,
        question: q.question,
        options: q.options,
        correctAnswer: q.suggestedAnswer ?? 0,
        timeSeconds: timePerQuestion,
      }));
      setQuestions(formatted);
      setStep(2);
      toast.success(`${formatted.length} questions generated`);
    } catch (err) {
      setScanError(err.name === 'TimeoutError' ? 'Generation timed out. Try fewer questions or a shorter document.' : err.message);
    } finally {
      setScanning(false);
    }
  };

  const editManually = event => {
    event.preventDefault();
    if (!title.trim()) return toast.error('Please enter a quiz title.');
    setQuestions(items => items.length
      ? items.map(item => ({ ...item, timeSeconds: timePerQuestion }))
      : [emptyQuestion(timePerQuestion)]);
    setStep(2);
  };

  // ── Step 2: Edit questions ─────────────────────────────
  const updateQuestion = (id, field, value) =>
    setQuestions(qs => qs.map(q => q.id === id ? { ...q, [field]: value } : q));

  const updateOption = (id, idx, value) =>
    setQuestions(qs => qs.map(q => q.id === id ? { ...q, options: q.options.map((o, i) => i === idx ? value : o) } : q));

  const deleteQuestion = (id) => setQuestions(qs => qs.filter(q => q.id !== id));

  const addQuestion = () => {
    const item = emptyQuestion(timePerQuestion);
    setQuestions(qs => [...qs, item]);
    requestAnimationFrame(() => document.getElementById('question-' + item.id)?.focus());
  };

  function reviewQuestions() {
    if (!questions.length) return toast.error('Add a question first.');
    const missing = questions.findIndex(q => !q.question.trim() || q.options.some(o => !o.trim()));
    if (missing !== -1) {
      toast.error('Complete question ' + (missing + 1) + ' and its four options.');
      document.getElementById('question-' + questions[missing].id)?.focus();
      return;
    }
    setStep(3);
  }

  const onDragEnd = ({ destination, source }) => {
    if (!destination) return;
    const reordered = Array.from(questions);
    const [moved] = reordered.splice(source.index, 1);
    reordered.splice(destination.index, 0, moved);
    setQuestions(reordered);
  };

  // ── Step 3: Publish ────────────────────────────────────
  const handlePublish = async () => {
    const invalid = questions.some(q => !q.question.trim() || q.options.some(o => !o.trim()));
    if (invalid) return toast.error('Please fill in all question texts and options.');
    if (questions.length === 0) return toast.error('Add at least one question.');

    if (!delivery) return toast.error('Load quiz settings before publishing.');
    setPublishing(true);
    const code = genCode();
    try {
      await addDoc(collection(db, 'quizzes'), {
        title,
        code,
        teacherUid: user.uid,
        teacherName: profile.name,
        questions: questions.map(({ id, ...rest }, i) => i === 0 ? { ...rest, delivery } : rest),
        status: 'active',
        timePerQuestion,
        createdAt: serverTimestamp(),
      });

      toast.success('Quiz published');
      navigate(`/teacher/quizzes`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPublishing(false);
    }
  };

  const totalTime = questions.reduce((sum, q) => sum + q.timeSeconds, 0);
  return (
    <main className="app-page teacher-narrow">
      <header className="page-header">
        <h1 ref={heading} tabIndex={-1}>Create quiz</h1>
      </header>
      <ol className="teacher-steps" aria-label="Quiz setup">
        {['Setup', 'Questions', 'Publish'].map((label, i) => (
          <li key={label} aria-current={step === i + 1 ? 'step' : undefined} className={i < step ? 'reached' : ''}>
            <span>{step > i + 1 ? <Check size={15} aria-label="Complete" /> : i + 1}</span>{label}
          </li>
        ))}
      </ol>
      <QuizSettings value={delivery} onChange={setDelivery} />

      {step === 1 && (
        <form className="card teacher-setup" onSubmit={manual ? editManually : handleScan}>
          <fieldset disabled={scanning}>
            <div className="teacher-basics">
              <div className="form-group">
                <label htmlFor="quiz-title">Quiz title</label>
                <input id="quiz-title" className="form-control" maxLength={200} placeholder="e.g. Photosynthesis"
                  value={title} onChange={e => setTitle(e.target.value)} required />
              </div>
              <div className="form-group">
                <label htmlFor="question-duration">Seconds per question</label>
                <input id="question-duration" className="form-control" type="number" list="teacher-times" min={5} max={600}
                  value={timePerQuestion || ''} onChange={e => setTimePerQuestion(Number(e.target.value))} required />
                <datalist id="teacher-times">
                  {[15, 30, 45, 60, 90, 120].map(t => <option key={t} value={t} />)}
                </datalist>
              </div>
            </div>
            <div className="teacher-source" role="group" aria-label="Question source">
              <button type="button" aria-pressed={!manual} onClick={() => setManual(false)}>
                <FileText size={17} aria-hidden="true" /> From a file
              </button>
              <button type="button" aria-pressed={manual} onClick={() => setManual(true)}>
                <PenLine size={17} aria-hidden="true" /> {questions.length ? 'Keep questions' : 'Write manually'}
              </button>
            </div>
            {manual ? (
              <p className="teacher-help"><Info aria-hidden="true" size={17} />{questions.length ? 'Continue editing your existing questions.' : 'Write a question, add four choices and mark the correct answer.'}</p>
            ) : (
              <>
                <button id="upload-document" type="button" className="teacher-upload" onClick={() => fileInput.current.click()}>
                  <Upload size={24} aria-hidden="true" />
                  <strong>{file ? file.name : 'Choose a document or image'}</strong>
                  <span>{file ? 'Choose another file' : 'Text PDF up to 4 MB or JPEG, PNG or WebP up to 3 MB'}</span>
                </button>
                <input id="doc-input" ref={fileInput} hidden type="file" accept=".pdf,image/png,image/jpeg,image/webp"
                  onChange={e => { setScanError(''); setFile(e.target.files[0]); }} />
                <div className="teacher-count">
                  <label htmlFor="question-count">Questions to generate</label>
                  <output htmlFor="question-count">{questionCount}</output>
                  <input id="question-count" type="range" min={5} max={50} value={questionCount}
                    onChange={e => setQuestionCount(Number(e.target.value))} />
                </div>
                <p className="teacher-help"><Info aria-hidden="true" size={17} />{questions.length ? 'Generating again replaces your current questions. ' : ''}Long PDFs use excerpts from across the document. Groq processes the material. Leave out student details.</p>
                {scanError && <p role="alert" className="teacher-scan-error">{scanError}</p>}
              </>
            )}
            <div className="teacher-setup-action">
              <button className="btn btn-primary" type="submit" disabled={scanning}>
                {scanning ? <><span className="spinner" /> Generating questions…</>
                  : <>{manual ? 'Continue' : 'Generate questions'} <ArrowRight size={17} aria-hidden="true" /></>}
              </button>
            </div>
          </fieldset>
        </form>
      )}

      {step === 2 && (
        <>
          <div className="teacher-editor-head">
            <h2 className="section-title">{title}</h2>
            {sampled && <p role="status">Generated from excerpts across the PDF. For detailed coverage of one topic, upload that chapter separately.</p>}
            <p className="teacher-help"><Info size={17} aria-hidden="true" /> Select the correct letter for each question. Drag the handle to reorder.</p>
          </div>
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="questions">
              {provided => (
                <div ref={provided.innerRef} {...provided.droppableProps}>
                  {questions.map((q, idx) => (
                    <Draggable key={q.id} draggableId={q.id} index={idx}>
                      {provided => (
                        <section ref={provided.innerRef} {...provided.draggableProps} className="card teacher-question">
                          <div className="teacher-question-heading">
                            <span {...provided.dragHandleProps} aria-label={`Move question ${idx + 1}`}><GripVertical size={19} /></span>
                            <label htmlFor={'question-' + q.id}>Question {String(idx + 1).padStart(2, '0')}</label>
                            <span><Clock size={15} aria-hidden="true" /> {q.timeSeconds}s</span>
                            <button type="button" aria-label={`Delete question ${idx + 1}`} onClick={() => deleteQuestion(q.id)}>
                              <Trash2 size={17} aria-hidden="true" />
                            </button>
                          </div>
                          <textarea id={'question-' + q.id} className="form-control" placeholder="Write your question"
                            value={q.question} onChange={e => updateQuestion(q.id, 'question', e.target.value)} rows={2} />
                          <fieldset className="teacher-options">
                            <legend>Answer choices</legend>
                            {q.options.map((opt, i) => (
                              <div key={i} className={q.correctAnswer === i ? 'chosen' : ''}>
                                <button type="button" aria-pressed={q.correctAnswer === i}
                                  onClick={() => updateQuestion(q.id, 'correctAnswer', i)}
                                  aria-label={`Mark ${LETTERS[i]} correct for question ${idx + 1}`}>{LETTERS[i]}</button>
                                <textarea rows={1} aria-label={`Question ${idx + 1} option ${LETTERS[i]}`}
                                  placeholder={`Option ${LETTERS[i]}`} value={opt} onChange={e => updateOption(q.id, i, e.target.value)} />
                                {q.correctAnswer === i && <span className="teacher-correct"><CircleCheck size={18} aria-label="Correct" /><span>Correct</span></span>}
                              </div>
                            ))}
                          </fieldset>
                        </section>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
          <div className="teacher-actions teacher-step-actions">
            <button className="btn btn-quiet" onClick={() => { setManual(questions.length > 0); setStep(1); }}>
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </button>
            <button className="btn btn-secondary" onClick={addQuestion}><Plus size={16} aria-hidden="true" /> Add question</button>
            <button className="btn btn-primary" onClick={reviewQuestions}>Review quiz <ArrowRight size={16} aria-hidden="true" /></button>
          </div>
        </>
      )}

      {step === 3 && (
        <section className="card teacher-review">
          <h2 className="section-title">{title}</h2>
          <dl>
            <div><dt>Questions</dt><dd>{questions.length}</dd></div>
            <div><dt>Time per question</dt><dd>{timePerQuestion} sec</dd></div>
            <div><dt>Total time</dt><dd>{Math.floor(totalTime / 60) || ''}{totalTime >= 60 && ' min '}{totalTime % 60 ? totalTime % 60 + ' sec' : ''}</dd></div>
          </dl>
          <div className="teacher-preview">
            <h3><ListChecks size={20} aria-hidden="true" /> Answer key</h3>
            {questions.map((question, number) => (
              <details key={question.id}>
                <summary>
                  <span>{String(number + 1).padStart(2, '0')}</span>
                  <strong>{question.question}</strong>
                  <span className="teacher-correct"><CircleCheck size={17} aria-label="Correct answer" />{LETTERS[question.correctAnswer]}</span>
                  <ChevronDown size={18} aria-hidden="true" />
                </summary>
                <ol type="A">
                  {question.options.map((answer, i) => (
                    <li key={i} className={i === question.correctAnswer ? 'chosen' : ''}>
                      {answer}
                      {i === question.correctAnswer && <CircleCheck size={17} aria-label="Correct" />}
                    </li>
                  ))}
                </ol>
              </details>
            ))}
          </div>
          <p className="teacher-help"><Info size={17} aria-hidden="true" /> Publishing opens the quiz immediately. Share the six-character code from My quizzes with your students.</p>
          <div className="teacher-actions teacher-step-actions">
            <button className="btn btn-secondary" disabled={publishing} onClick={() => setStep(2)}>
              <ArrowLeft size={16} aria-hidden="true" /> Edit questions
            </button>
            <button className="btn btn-primary" onClick={handlePublish} disabled={publishing}>
              {publishing ? <><span className="spinner" /> Publishing…</> : 'Publish quiz'}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
