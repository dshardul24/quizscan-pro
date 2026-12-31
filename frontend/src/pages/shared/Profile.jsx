import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const eventLabel = {
  login: '🔑 Signed in',
  logout: '🚪 Signed out',
  account_created: '🎉 Account created',
  password_changed: '🔒 Password changed',
  password_reset_request: '📧 Password reset requested',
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
    <div className="app-page">
      <div className="page-header">
        <h1>Profile & Settings</h1>
        <p>Manage your account and view activity</p>
      </div>

      <div className="split-layout">
        {/* Account Info */}
        <div className="card">
          <div className="section-title">Account Info</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%', flexShrink: 0,
              background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.8rem', fontWeight: '700', color: '#fff',
            }}>
              {profile?.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: '700', fontSize: '1.1rem' }}>{profile?.name}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{user?.email}</div>
              <span className={`badge badge-${profile?.role}`} style={{ marginTop: '6px' }}>
                {profile?.role === 'teacher' ? '👨‍🏫 Teacher' : '🎒 Student'}
              </span>
            </div>
          </div>
        </div>

        {/* Change Password */}
        <div className="card">
          <div className="section-title">Change Password</div>
          <form onSubmit={handleChangePassword}>
            <div className="form-group">
              <label htmlFor="current-password">Current Password</label>
              <input id="current-password" autoComplete="current-password" className="form-control" type="password" placeholder="••••••••"
                value={pwForm.current} onChange={e => setPwForm({ ...pwForm, current: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="new-password">New Password</label>
              <input id="new-password" autoComplete="new-password" className="form-control" type="password" placeholder="••••••••"
                value={pwForm.newPw} onChange={e => setPwForm({ ...pwForm, newPw: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="confirm-password">Confirm New Password</label>
              <input id="confirm-password" autoComplete="new-password" className="form-control" type="password" placeholder="••••••••"
                value={pwForm.confirm} onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })} required />
            </div>
            <button className="btn btn-primary btn-full" type="submit" disabled={pwLoading}>
              {pwLoading ? <><span className="spinner" /> Updating...</> : '🔒 Update Password'}
            </button>
          </form>
        </div>
      </div>

      {/* Activity Log */}
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="section-title">Account Activity</div>
        {activity.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>No activity yet.</p>
          </div>
        ) : (
          activity.map(a => (
            <div key={a.id} className="activity-item">
              <div className="activity-dot" />
              <div className="activity-content">
                <div className="act-event">{eventLabel[a.event] || a.event}</div>
                <div className="act-time">{formatTime(a.timestamp)}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
