import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const isTeacher = profile?.role === 'teacher';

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
    <nav className="navbar">
      <NavLink to={isTeacher ? '/teacher' : '/student'} className="navbar-brand">
        <div className="brand-icon">🎓</div>
        <span>QuizScan Pro</span>
      </NavLink>

      <div className="navbar-links">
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
      </div>

      <div className="navbar-right">
        <NotificationBell />

        <NavLink to="/profile" className="nav-avatar" title="Profile & Settings">
          {profile?.name?.charAt(0).toUpperCase() || '?'}
        </NavLink>

        <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
          Sign Out
        </button>
      </div>
    </nav>
  );
}
