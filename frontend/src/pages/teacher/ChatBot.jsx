import { useState, useRef, useEffect } from 'react';
import { ArrowUp, BookOpen, Lightbulb, ListChecks } from 'lucide-react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import './teacher.css';

const ideas = [
  { icon: ListChecks, title: 'Draft questions', prompt: 'Write five multiple-choice questions about the water cycle for a grade 6 class.' },
  { icon: Lightbulb, title: 'Explain a concept', prompt: 'Explain photosynthesis using a simple analogy for a middle school class.' },
  { icon: BookOpen, title: 'Plan a lesson', prompt: 'Plan a 30-minute lesson on fractions with a short practice exercise.' },
];

export default function ChatBot() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatRef = useRef(null);
  const fieldRef = useRef(null);

  useEffect(() => {
    const chat = chatRef.current;
    if (chat) chat.scrollTop = chat.scrollHeight;
  }, [messages, loading]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(m => [...m, { role: 'user', text: userMsg }]);
    setLoading(true);
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const data = await api(user, 'chat', { message: userMsg, timeZone });
      setMessages(m => [...m, { role: 'bot', text: data.reply }]);
    } catch (err) {
      setMessages(m => [...m, { role: 'error', text: err.message }]);
      setInput(value => value || userMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="app-page teacher-narrow">
      <header className="page-header">
        <h1>Teaching assistant</h1>
        <p>Draft quiz questions, explain a topic or plan a lesson.</p>
      </header>
      <div className="teacher-chat">
        <div className="teacher-log" role="log" aria-label="Chat history" ref={chatRef}>
          {!messages.length && (
            <div className="teacher-prompts">
              <h2>Try a starting point</h2>
              {ideas.map(({ title, icon: Icon, prompt }) => (
                <button type="button" key={title} onClick={() => { setInput(prompt); fieldRef.current.focus(); }}>
                  <Icon size={18} aria-hidden="true" />{title}
                </button>
              ))}
            </div>
          )}
          {messages.map((msg, i) => (
            <div className={`teacher-msg teacher-msg-${msg.role}`} key={i}>
              <strong>{msg.role === 'user' ? 'You' : msg.role === 'bot' ? 'Teaching assistant' : 'Couldn’t send message'}</strong>
              <p>{msg.text}</p>
            </div>
          ))}
          {loading && <span role="status">Preparing your answer…</span>}
        </div>
        <form onSubmit={sendMessage}>
          <textarea ref={fieldRef} rows={2} className="form-control" aria-label="Ask the teaching assistant"
            value={input} placeholder="What are you teaching?"
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form.requestSubmit();
              }
            }} />
          <button className="btn btn-primary" type="submit" aria-label="Send message" disabled={loading || !input.trim()}>
            <ArrowUp size={21} aria-hidden="true" />
          </button>
        </form>
      </div>
      <p className="teacher-note">No live search. AI answers can be wrong. Check facts before sharing and leave student details out of messages sent to Groq.</p>
    </main>
  );
}
