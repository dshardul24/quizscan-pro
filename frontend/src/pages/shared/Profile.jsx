import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { PasswordInput } from '../auth/AuthLayout';
import { UserRound, History, ShieldCheck, SunMoon, Info } from 'lucide-react';
import DisplayMode from '../../components/DisplayMode';
import toast from 'react-hot-toast';

const eventLabel = {
  login: 'Signed in',
  logout: 'Signed out',
  account_created: 'Account created',
  password_changed: 'Password changed',
  password_reset_request: 'Password reset requested',
};

export default function Profile() {
  const { user, profile, changePassword } = useAuth();
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users', user.uid, 'activity'), orderBy('timestamp', 'desc'));
    return onSnapshot(q, snap => {
      setActivity(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, [user]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPw !== pwForm.confirm) return toast.error('Passwords do not match.');
    if (pwForm.newPw.length < 6) return toast.error('Password must be at least 6 characters.');
    setPwLoading(true);
    try {
      await changePassword(pwForm.current, pwForm.newPw);
      toast.success('Password changed successfully!');
      setPwForm({ current: '', newPw: '', confirm: '' });
    } catch (err) {
      toast.error(err.message.includes('wrong-password') || err.message.includes('invalid-credential')
        ? 'Current password is incorrect.'
        : err.message);
    } finally {
      setPwLoading(false);
    }
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleString();
  };

  return (
    <main className="app-page account-page">
      <header className="page-header"><h1>Account settings</h1></header>
      <div className="split-layout">
        <div className="profile-info">
          <section className="card">
            <h2 className="section-title"><UserRound size={21} aria-hidden="true" /> Your profile</h2>
            <div className="profile-identity">
              <span className="profile-avatar" aria-hidden="true">{profile?.name?.charAt(0).toUpperCase()}</span>
              <div>
                <strong>{profile?.name}</strong>
                <p>{user?.email}</p>
                <span className={`badge badge-${profile?.role}`}>{profile?.role}</span>
              </div>
            </div>
          </section>
          <section className="card">
            <h2 className="section-title"><SunMoon size={21} aria-hidden="true" /> Display mode</h2>
            <DisplayMode expanded />
            <p className="display-info"><Info size={16} aria-hidden="true" />System follows your device. Your preference is saved in this browser.</p>
          </section>
          <section className="card">
            <h2 className="section-title"><History size={21} aria-hidden="true" /> Account activity</h2>
            {activity.length === 0 ? <p>No activity yet.</p> : (
              <ul>
                {activity.map(a => (
                  <li key={a.id} className="activity-item">
                    <span className="activity-dot" aria-hidden="true" />
                    <div>
                      <div>{eventLabel[a.event] || a.event}</div>
                      <div className="act-time">{formatTime(a.timestamp)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="card">
          <h2 className="section-title"><ShieldCheck size={21} aria-hidden="true" /> Change password</h2>
          <form onSubmit={handleChangePassword}>
            <div className="form-group">
              <label htmlFor="current-password">Current password</label>
              <PasswordInput id="current-password" autoComplete="current-password"
                value={pwForm.current} onChange={e => setPwForm({ ...pwForm, current: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="new-password">New password</label>
              <PasswordInput id="new-password" autoComplete="new-password" placeholder="At least 6 characters" minLength={6}
                value={pwForm.newPw} onChange={e => setPwForm({ ...pwForm, newPw: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="confirm-password">Confirm new password</label>
              <PasswordInput id="confirm-password" autoComplete="new-password"
                value={pwForm.confirm} onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })} required />
            </div>
            <button className="btn btn-primary btn-full" type="submit" disabled={pwLoading}>
              {pwLoading ? <><span className="spinner" /> Updating…</> : 'Update password'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
