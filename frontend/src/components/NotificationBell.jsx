import { useState, useEffect, useRef } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Bell } from 'lucide-react';
import toast from 'react-hot-toast';

const timeAgo = (ts) => {
  if (!ts) return '';
  const date = ts.toDate ? ts.toDate() : new Date(ts);
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return 'just now';
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
};

export default function NotificationBell() {
  const { user, profile } = useAuth();
  const { socket } = useSocket();
  const [notifs, setNotifs] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Firestore real-time notifications
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    let initialized = false;
    const unsub = onSnapshot(q, snap => {
      if (initialized) {
        for (const change of snap.docChanges()) {
          const data = change.doc.data();
          if (change.type === 'added' && !data.read) toast(data.message);
        }
      }
      initialized = true;
      setNotifs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, [user]);

  // Socket.io global notifications
  useEffect(() => {
    if (!socket || !profile) return;

    if (profile.role === 'student') {
      socket.on('new-quiz-notification', ({ quizTitle, teacherName }) => {
        toast(`New quiz “${quizTitle}” by ${teacherName}`, { icon: <Bell size={18} /> });
      });
    }
    return () => {
      socket.off('new-quiz-notification');
    };
  }, [socket, profile, user]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unread = notifs.filter(n => !n.read).length;

  const markAllRead = async () => {
    const unreadNotifs = notifs.filter(n => !n.read);
    if (!unreadNotifs.length) return;
    const batch = writeBatch(db);
    unreadNotifs.forEach(n => batch.update(doc(db, 'notifications', n.id), { read: true }));
    try { await batch.commit(); } catch { toast.error('Could not mark notifications as read.'); }
  };

  return (
    <div className="notif-bell-wrapper" ref={ref} onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button className="notif-bell-btn" aria-label={`Notifications, ${unread} unread`} aria-expanded={open}
        onClick={() => { setOpen(o => !o); if (!open) markAllRead(); }}>
        <Bell size={21} aria-hidden="true" />
        {unread > 0 && <span className="notif-count">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-header">
            <span>Notifications</span>
            {unread > 0 && <span style={{ color: 'var(--accent)' }}>{unread} new</span>}
          </div>
          <div className="notif-list" tabIndex={0} role="region" aria-label="Recent notifications">
            {notifs.length === 0 ? (
              <div className="notif-empty">No notifications yet</div>
            ) : (
              notifs.map(n => (
                <div key={n.id} className={`notif-item ${!n.read ? 'unread' : ''}`}>
                  <div className="notif-msg">{n.message}</div>
                  <div className="notif-time">{timeAgo(n.createdAt)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
