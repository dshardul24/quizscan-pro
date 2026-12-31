import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import AuthLayout from './AuthLayout';
import toast from 'react-hot-toast';

export default function ForgotPassword() {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch (err) {
      toast.error(err.message.includes('user-not-found') ? 'No account with that email.' : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={sent ? 'Check your email' : 'Reset password'}
      intro={!sent && 'Enter your email address to receive a password reset link.'}>
      {sent ? (
        <p className="auth-intro" role="status">
          If an account exists for <strong>{email}</strong>, you’ll receive a link to reset your password.
        </p>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="reset-email">Email address</label>
            <input id="reset-email" autoComplete="email" className="form-control" type="email"
              placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" /> Sending…</> : <>Send reset link <ArrowRight size={18} /></>}
          </button>
        </form>
      )}
      <p className="auth-footer"><Link to="/login"><ArrowLeft size={16} /> Back to sign in</Link></p>
    </AuthLayout>
  );
}
