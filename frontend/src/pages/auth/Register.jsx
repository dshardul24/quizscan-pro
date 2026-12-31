import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: 'student' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return toast.error('Passwords do not match.');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters.');
    setLoading(true);
    try {
      await register(form.name, form.email, form.password, form.role);
      toast.success('Account created! Welcome to QuizScan Pro 🎉');
    } catch (err) {
      toast.error(err.message.includes('email-already-in-use') ? 'Email already in use.' : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="logo-icon">🎓</div>
          <h2>Create Account</h2>
          <p>Join QuizScan Pro today</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label id="role-label">Choose your role</label>
            <div className="role-selector" role="group" aria-labelledby="role-label">
              {['teacher', 'student'].map(r => (
                <button type="button" aria-pressed={form.role === r}
                  key={r}
                  className={`role-option ${form.role === r ? 'selected' : ''}`}
                  onClick={() => setForm({ ...form, role: r })}
                >
                  <div className="role-icon">{r === 'teacher' ? '👨‍🏫' : '🎒'}</div>
                  <div className="role-label">{r.charAt(0).toUpperCase() + r.slice(1)}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="register-name">Full Name</label>
            <input id="register-name" autoComplete="name" className="form-control" type="text" placeholder="Your name" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} required />
          </div>

          <div className="form-group">
            <label htmlFor="register-email">Email Address</label>
            <input id="register-email" autoComplete="email" className="form-control" type="email" placeholder="you@example.com" value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })} required />
          </div>

          <div className="form-row">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="register-password">Password</label>
              <input id="register-password" autoComplete="new-password" className="form-control" type="password" placeholder="••••••••" value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })} required />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="register-confirm">Confirm</label>
              <input id="register-confirm" autoComplete="new-password" className="form-control" type="password" placeholder="••••••••" value={form.confirm}
                onChange={e => setForm({ ...form, confirm: e.target.value })} required />
            </div>
          </div>
          <div style={{ marginBottom: '20px' }} />

          <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" /> Creating account...</> : 'Create Account'}
          </button>
        </form>

        <div className="divider">or</div>

        <p style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
