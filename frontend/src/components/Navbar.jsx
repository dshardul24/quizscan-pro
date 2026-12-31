import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const isTeacher = profile?.role === 'teacher';
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef(null);
  const toggle = useRef(null);
  const location = useLocation();

  useEffect(() => { setMenuOpen(false); }, [location]);
  useEffect(() => {
    if (!menuOpen) return;
    const dismiss = e => {
      if (!menu.current?.contains(e.target) && !toggle.current?.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out.');
    navigate('/login');
  };

  const teacherLinks = [
    { to: '/teacher', label: 'Dashboard' },
    { to: '/teacher/create-quiz', label: '+ Create Quiz' },
    { to: '/teacher/quizzes', label: 'My Quizzes' },
    { to: '/teacher/chat', label: '🤖 AI Chat' },
  ];

  const studentLinks = [
    { to: '/student', label: 'Dashboard' },
    { to: '/student/join', label: 'Join Quiz' },
    { to: '/student/results', label: 'My Results' },
  ];

  const links = isTeacher ? teacherLinks : studentLinks;

  return (
    <nav className="navbar" aria-label="Main" onKeyDown={e => {
      if (menuOpen && e.key === 'Escape') {
        setMenuOpen(false);
        toggle.current.focus();
      }
    }}>
      <NavLink to={isTeacher ? '/teacher' : '/student'} className="navbar-brand" aria-label="QuizScan Pro home">
        <div className="brand-icon">🎓</div>
        <span>QuizScan Pro</span>
      </NavLink>

      <button ref={toggle} className="nav-toggle btn btn-secondary" aria-label="Menu"
        aria-expanded={menuOpen} aria-controls="main-links" onClick={() => setMenuOpen(open => !open)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d={menuOpen ? 'M5 5L19 19M5 19L19 5' : 'M3 5H21M3 12H21M3 19H21'} />
        </svg>
      </button>
      <div ref={menu} id="main-links" className={menuOpen ? 'navbar-links open' : 'navbar-links'}>
        {links.map(l => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === '/teacher' || l.to === '/student'}
            className={({ isActive }) => isActive ? 'active' : ''}
          >
            {l.label}
          </NavLink>
        ))}
        <button className="btn btn-secondary" onClick={handleLogout}>Sign Out</button>
      </div>

      <div className="navbar-right">
        <NotificationBell />

        <NavLink to="/profile" className="nav-avatar" title="Profile & Settings" aria-label="Profile and settings">
          {profile?.name?.charAt(0).toUpperCase() || '?'}
        </NavLink>

        <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
          Sign Out
        </button>
      </div>
    </nav>
  );
}
