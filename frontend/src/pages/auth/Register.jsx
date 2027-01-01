import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { GraduationCap, Presentation, ArrowRight } from 'lucide-react';
import AuthLayout, { PasswordInput } from './AuthLayout';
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
      if (!form.name.trim()) return toast.error('Enter your full name.');
      await register(form.name.trim(), form.email, form.password, form.role);
      toast.success('Welcome to QuizScan Pro!');
    } catch (err) {
      toast.error(err.code === 'auth/email-already-in-use' ? 'This email already has an account. Sign in or use another email.' : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create an account">
      <form onSubmit={handleSubmit}>
        <fieldset className="form-group">
          <legend>Choose your role</legend>
          <div className="role-selector">
            {['student', 'teacher'].map(role => {
              const isTeacher = role === 'teacher';
              const Icon = isTeacher ? Presentation : GraduationCap;
              return (
                <button type="button" aria-pressed={form.role === role} key={role}
                  className="role-option" onClick={() => setForm({ ...form, role })}>
                  <Icon size={20} /> {isTeacher ? 'Teacher' : 'Student'}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="form-group">
          <label htmlFor="register-name">Full name</label>
          <input id="register-name" maxLength={128} autoComplete="name" className="form-control" type="text" placeholder="Your name"
            value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
        </div>
        <div className="form-group">
          <label htmlFor="register-email">Email address</label>
          <input id="register-email" autoComplete="email" className="form-control" type="email" placeholder="you@example.com"
            value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="register-password">Password</label>
            <PasswordInput id="register-password" autoComplete="new-password" minLength={6}
              placeholder="6+ chars" value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })} required />
          </div>
          <div className="form-group">
            <label htmlFor="register-confirm">Confirm password</label>
            <PasswordInput id="register-confirm" autoComplete="new-password" placeholder="Repeat"
              value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} required />
          </div>
        </div>
        <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
          {loading ? <><span className="spinner" /> Creating account…</> : <>Create account <ArrowRight size={18} /></>}
        </button>
      </form>
      <p className="auth-footer">Already have an account? <Link to="/login">Sign in</Link></p>
    </AuthLayout>
  );
}
