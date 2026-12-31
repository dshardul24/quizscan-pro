import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import Brand from './Brand';
import { LogOut, Menu, X } from 'lucide-react';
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
    { to: '/teacher/create-quiz', label: 'Create quiz' },
    { to: '/teacher/quizzes', label: 'My quizzes' },
    { to: '/teacher/chat', label: 'AI chat' },
  ];

  const studentLinks = [
    { to: '/student', label: 'Dashboard' },
    { to: '/student/join', label: 'Join quiz' },
    { to: '/student/results', label: 'My results' },
  ];

  const links = isTeacher ? teacherLinks : studentLinks;

  return (
    <nav className="navbar" aria-label="Main" onKeyDown={e => {
      if (menuOpen && e.key === 'Escape') {
        setMenuOpen(false);
        toggle.current.focus();
      }
    }}>
      <div className="navbar-inner">
        <NavLink to={isTeacher ? '/teacher' : '/student'} className="navbar-brand" aria-label="QuizScan Pro home">
          <Brand />
        </NavLink>

        <button ref={toggle} className="nav-toggle btn btn-secondary" aria-label="Menu"
          aria-expanded={menuOpen} aria-controls="main-links" onClick={() => setMenuOpen(open => !open)}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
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
          <button className="btn btn-secondary" onClick={handleLogout}><LogOut size={17}/> Sign out</button>
        </div>

        <div className="navbar-right">
          <NotificationBell />

          <NavLink to="/profile" className="nav-avatar" title="Profile & Settings" aria-label="Profile and settings">
            {profile?.name?.charAt(0).toUpperCase() || '?'}
          </NavLink>

          <button className="btn btn-quiet btn-sm" onClick={handleLogout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </div>
    </nav>
  );
}
