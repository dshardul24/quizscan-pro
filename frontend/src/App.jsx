import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';

// Teacher pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import CreateQuiz from './pages/teacher/CreateQuiz';
import MyQuizzes from './pages/teacher/MyQuizzes';
import QuizMonitor from './pages/teacher/QuizMonitor';
import StudentResults from './pages/teacher/StudentResults';
import ChatBot from './pages/teacher/ChatBot';

// Student pages
import StudentDashboard from './pages/student/StudentDashboard';
import JoinQuiz from './pages/student/JoinQuiz';
import TakeQuiz from './pages/student/TakeQuiz';
import MyResults from './pages/student/MyResults';

// Shared pages
import Profile from './pages/shared/Profile';

import Navbar from './components/Navbar';

const ProtectedRoute = ({ children, role }) => {
  const { user, profile } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role && profile?.role !== role) {
    return <Navigate to={profile?.role === 'teacher' ? '/teacher' : '/student'} replace />;
  }
  return children;
};

const AppRoutes = () => {
  const { user, profile } = useAuth();

  return (
    <>
      {user && <Navbar />}
      <Routes>
        {/* Public */}
        <Route path="/login" element={!user ? <Login /> : <Navigate to={profile?.role === 'teacher' ? '/teacher' : '/student'} />} />
        <Route path="/register" element={!user ? <Register /> : <Navigate to={profile?.role === 'teacher' ? '/teacher' : '/student'} />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Teacher */}
        <Route path="/teacher" element={<ProtectedRoute role="teacher"><TeacherDashboard /></ProtectedRoute>} />
        <Route path="/teacher/create-quiz" element={<ProtectedRoute role="teacher"><CreateQuiz /></ProtectedRoute>} />
        <Route path="/teacher/quizzes" element={<ProtectedRoute role="teacher"><MyQuizzes /></ProtectedRoute>} />
        <Route path="/teacher/monitor/:quizId" element={<ProtectedRoute role="teacher"><QuizMonitor /></ProtectedRoute>} />
        <Route path="/teacher/results/:quizId" element={<ProtectedRoute role="teacher"><StudentResults /></ProtectedRoute>} />
        <Route path="/teacher/chat" element={<ProtectedRoute role="teacher"><ChatBot /></ProtectedRoute>} />

        {/* Student */}
        <Route path="/student" element={<ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>} />
        <Route path="/student/join" element={<ProtectedRoute role="student"><JoinQuiz /></ProtectedRoute>} />
        <Route path="/student/quiz/:quizId" element={<ProtectedRoute role="student"><TakeQuiz /></ProtectedRoute>} />
        <Route path="/student/results" element={<ProtectedRoute role="student"><MyResults /></ProtectedRoute>} />

        {/* Shared */}
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

        {/* Default */}
        <Route path="*" element={<Navigate to={user ? (profile?.role === 'teacher' ? '/teacher' : '/student') : '/login'} />} />
      </Routes>
    </>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)',
                borderRadius: '12px',
              },
            }}
          />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
