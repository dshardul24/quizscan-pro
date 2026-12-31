import { useState, useRef, useEffect } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function ChatBot() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    { role: 'bot', text: '👋 Hi! I\'m your Groq AI assistant. Send me a message to test if the API is working.' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(m => [...m, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const data = await api(user, 'chat', { message: userMsg });
      setMessages(m => [...m, { role: 'bot', text: data.reply }]);
    } catch (err) {
      setMessages(m => [...m, { role: 'error', text: `❌ Error: ${err.message}` }]);
      toast.error(`Groq API error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-page">
      <div className="page-header">
        <h1>🤖 Groq AI Chat</h1>
        <p>Test the Groq API connection by sending text messages</p>
      </div>

      <div className="chat-layout">
        {/* Messages */}
        <div className="card" style={{
          flex: 1, overflowY: 'auto', padding: '20px',
          display: 'flex', flexDirection: 'column', gap: '14px',
          marginBottom: '16px',
        }}>
          {messages.map((msg, i) => (
            <div key={i} style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
            }}>
              <div style={{
                maxWidth: '80%',
                padding: '12px 16px',
                borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, var(--accent-fill), var(--accent-2))'
                  : msg.role === 'error'
                    ? 'rgba(244,63,94,0.15)'
                    : 'rgba(255,255,255,0.06)',
                border: msg.role === 'error'
                  ? '1px solid rgba(244,63,94,0.3)'
                  : msg.role === 'bot'
                    ? '1px solid var(--border)'
                    : 'none',
                color: msg.role === 'user' ? '#fff' : msg.role === 'error' ? 'var(--danger)' : 'var(--text-primary)',
                fontSize: '0.9rem',
                lineHeight: '1.6',
                wordBreak: 'break-word',
                whiteSpace: 'pre-wrap',
              }}>
                {msg.role === 'bot' && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Groq</span>}
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div style={{ display: 'flex', gap: '4px', padding: '12px 16px' }}>
              <span className="spinner" style={{ width: '16px', height: '16px' }} />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Thinking…</span>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input */}
        <form onSubmit={sendMessage} style={{ display: 'flex', gap: '10px' }}>
          <input
            className="form-control"
            aria-label="Message"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Type a message to test Groq…"
            autoFocus
            disabled={loading}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" type="submit" disabled={loading || !input.trim()}>
            {loading ? <span className="spinner" /> : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}
