import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import toast from 'react-hot-toast';

const genCode = () => Math.random().toString(36).substring(2, 8).toUpperCase();
const LETTERS = ['A', 'B', 'C', 'D'];

const emptyQuestion = () => ({
  id: Date.now().toString(),
  question: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  timeSeconds: 30,
});

export default function CreateQuiz() {
  const { user, profile } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  // Step tracking
  const [step, setStep] = useState(1);

  // Step 1 state
  const [title, setTitle] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [timePerQuestion, setTimePerQuestion] = useState(30);
  const [file, setFile] = useState(null);
  const [scanning, setScanning] = useState(false);

  // Step 2 state
  const [questions, setQuestions] = useState([]);

  // Step 3 state
  const [publishing, setPublishing] = useState(false);

  // ── Step 1: Scan document ──────────────────────────────
  const handleScan = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a document.');
    if (!title.trim()) return toast.error('Please enter a quiz title.');

    setScanning(true);
    const fd = new FormData();
    fd.append('document', file);
    fd.append('questionCount', questionCount);

    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/scan`, { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Scan failed');

      const formatted = data.questions.map((q, i) => ({
        id: `${Date.now()}-${i}`,
        question: q.question,
        options: q.options,
        correctAnswer: q.suggestedAnswer ?? 0,
        timeSeconds: timePerQuestion,
      }));
      setQuestions(formatted);
      setStep(2);
      toast.success(`✅ ${formatted.length} questions generated!`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setScanning(false);
    }
  };

  // ── Step 2: Edit questions ─────────────────────────────
  const updateQuestion = (id, field, value) =>
    setQuestions(qs => qs.map(q => q.id === id ? { ...q, [field]: value } : q));

  const updateOption = (id, idx, value) =>
    setQuestions(qs => qs.map(q => q.id === id ? { ...q, options: q.options.map((o, i) => i === idx ? value : o) } : q));

  const deleteQuestion = (id) => setQuestions(qs => qs.filter(q => q.id !== id));

  const addQuestion = () => setQuestions(qs => [...qs, emptyQuestion()]);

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

    setPublishing(true);
    const code = genCode();
    try {
      const docRef = await addDoc(collection(db, 'quizzes'), {
        title,
        code,
        teacherUid: user.uid,
        teacherName: profile.name,
        questions: questions.map(({ id, ...rest }) => rest),
        status: 'draft',
        timePerQuestion,
        createdAt: serverTimestamp(),
      });

      // Notify all students via socket
      if (socket) {
        socket.emit('new-quiz-published', { quizTitle: title, quizCode: code, teacherName: profile.name });
      }

      toast.success('Quiz published! 🎉');
      navigate(`/teacher/quizzes`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPublishing(false);
    }
  };

  // ── Render Steps ───────────────────────────────────────
  return (
    <div className="app-page">
      <div className="page-header">
        <h1>Create Quiz</h1>
        <p>Step {step} of 3 — {step === 1 ? 'Configure & Upload' : step === 2 ? 'Review Questions' : 'Publish'}</p>
      </div>

      {/* Step Indicator */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '32px' }}>
        {[1, 2, 3].map(s => (
          <div key={s} style={{
            flex: 1, height: '4px', borderRadius: '2px',
            background: s <= step ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
            transition: 'background 0.3s ease',
          }} />
        ))}
      </div>

      {/* ── STEP 1 ── */}
      {step === 1 && (
        <form onSubmit={handleScan}>
          <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
            <div className="form-group">
              <label>Quiz Title</label>
              <input className="form-control" type="text" placeholder="e.g. Chapter 3 — Photosynthesis"
                value={title} onChange={e => setTitle(e.target.value)} required />
            </div>

            <div className="form-group">
              <label>Number of Questions: <strong style={{ color: 'var(--accent)' }}>{questionCount}</strong></label>
              <input type="range" min={5} max={50} value={questionCount}
                onChange={e => setQuestionCount(Number(e.target.value))} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                <span>5</span><span>50</span>
              </div>
            </div>

            <div className="form-group">
              <label>Time per Question (seconds)</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[15, 30, 45, 60, 90, 120].map(t => (
                  <button key={t} type="button"
                    className={`btn btn-sm ${timePerQuestion === t ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setTimePerQuestion(t)}
                  >{t}s</button>
                ))}
              </div>
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>Custom:</span>
                <input className="form-control" type="number" min={5} max={600} value={timePerQuestion}
                  onChange={e => setTimePerQuestion(Number(e.target.value))}
                  style={{ width: '100px' }} />
                <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>seconds</span>
              </div>
            </div>

            <div className="form-group">
              <label>Upload Document (PDF or Image)</label>
              <div style={{
                border: '2px dashed var(--border)', borderRadius: 'var(--radius-md)',
                padding: '32px', textAlign: 'center', cursor: 'pointer',
                background: file ? 'rgba(139,92,246,0.06)' : 'rgba(255,255,255,0.02)',
              }}
                onClick={() => document.getElementById('doc-input').click()}
              >
                <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>
                  {file ? '📄' : '☁️'}
                </div>
                <div style={{ fontSize: '0.9rem', color: file ? 'var(--accent)' : 'var(--text-secondary)' }}>
                  {file ? file.name : 'Click to upload PDF or image (max 20MB)'}
                </div>
                <input id="doc-input" type="file" accept=".pdf,image/*" style={{ display: 'none' }}
                  onChange={e => setFile(e.target.files[0])} />
              </div>
            </div>

            <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={scanning}>
              {scanning
                ? <><span className="spinner" /> Scanning with Gemini AI…</>
                : '🤖 Scan & Generate Questions →'}
            </button>
          </div>
        </form>
      )}

      {/* ── STEP 2 ── */}
      {step === 2 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <p style={{ color: 'var(--text-secondary)' }}>{questions.length} questions · Click an option to mark it correct</p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-secondary btn-sm" onClick={addQuestion}>+ Add Question</button>
              <button className="btn btn-primary" onClick={() => setStep(3)}>Review & Publish →</button>
            </div>
          </div>

          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="questions">
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps}>
                  {questions.map((q, idx) => (
                    <Draggable key={q.id} draggableId={q.id} index={idx}>
                      {(provided) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          className="question-card"
                          style={{ ...provided.draggableProps.style, marginBottom: '16px' }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                            <span {...provided.dragHandleProps} style={{ cursor: 'grab', color: 'var(--text-muted)', fontSize: '1.2rem' }}>⠿</span>
                            <div className="q-number">Question {idx + 1}</div>
                            <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>⏱ {q.timeSeconds}s</span>
                              <button className="btn btn-danger btn-sm" onClick={() => deleteQuestion(q.id)}>🗑️</button>
                            </div>
                          </div>

                          <textarea
                            className="form-control"
                            placeholder="Question text…"
                            value={q.question}
                            onChange={e => updateQuestion(q.id, 'question', e.target.value)}
                            rows={2}
                            style={{ marginBottom: '16px', resize: 'vertical' }}
                          />

                          <div className="options-grid">
                            {q.options.map((opt, i) => (
                              <div key={i}
                                className={`option-btn ${q.correctAnswer === i ? 'correct' : ''}`}
                                onClick={() => updateQuestion(q.id, 'correctAnswer', i)}
                                style={{ cursor: 'pointer', flexDirection: 'column', alignItems: 'flex-start', gap: '6px' }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%' }}>
                                  <div className="option-label" style={{ background: q.correctAnswer === i ? 'var(--success)' : undefined }}>
                                    {LETTERS[i]}
                                  </div>
                                  <span style={{ fontSize: '0.75rem', color: q.correctAnswer === i ? 'var(--success)' : 'var(--text-muted)' }}>
                                    {q.correctAnswer === i ? '✅ Correct' : 'Click to mark correct'}
                                  </span>
                                </div>
                                <input
                                  className="form-control"
                                  placeholder={`Option ${LETTERS[i]}`}
                                  value={opt}
                                  onChange={e => { e.stopPropagation(); updateOption(q.id, i, e.target.value); }}
                                  onClick={e => e.stopPropagation()}
                                  style={{ background: 'transparent', border: 'none', padding: '0', marginTop: '4px', fontSize: '0.9rem' }}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>

          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <button className="btn btn-secondary" onClick={() => setStep(1)}>← Back</button>
            <button className="btn btn-secondary" onClick={addQuestion}>+ Add Question</button>
            <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setStep(3)}>Review & Publish →</button>
          </div>
        </div>
      )}

      {/* ── STEP 3 ── */}
      {step === 3 && (
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <div className="card" style={{ marginBottom: '24px' }}>
            <div className="section-title">Quiz Summary</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
              {[
                { label: 'Title',           value: title },
                { label: 'Questions',        value: questions.length },
                { label: 'Time / Question',  value: `${timePerQuestion}s` },
                { label: 'Total Duration',   value: `~${Math.ceil(questions.length * timePerQuestion / 60)} min` },
              ].map(item => (
                <div key={item.label} className="card" style={{ padding: '14px' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</div>
                  <div style={{ fontWeight: '700', fontSize: '1rem', marginTop: '4px' }}>{item.value}</div>
                </div>
              ))}
            </div>

            <div style={{ background: 'rgba(139,92,246,0.06)', borderRadius: 'var(--radius-md)', padding: '16px', marginBottom: '20px' }}>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                📋 A unique <strong>6-character quiz code</strong> will be generated upon publishing. Share it with students to let them join.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn btn-secondary" onClick={() => setStep(2)}>← Edit Questions</button>
              <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={handlePublish} disabled={publishing}>
                {publishing ? <><span className="spinner" /> Publishing…</> : '🚀 Publish Quiz'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
