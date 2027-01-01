import { createContext, useContext, useEffect, useState, useRef } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp, collection, addDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [reload, setReload] = useState(0);
  const creating = useRef(false);
  useEffect(() => {
    let active = true;
    let sequence = 0;
    const unsub = onAuthStateChanged(auth, async firebaseUser => {
      const current = ++sequence;
      setLoading(true);
      setUser(firebaseUser);
      setProfile(null);
      if (firebaseUser && creating.current) return;
      try {
        if (firebaseUser) {
          const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
          const data = snap.data();
          const pending = data?.role === 'teacher' &&
            (await getDoc(doc(db, 'teacherApprovals', firebaseUser.uid))).data()?.approved !== true;
          if (active && current === sequence && data) setProfile({ ...data, pending });
        }
      } catch {
        // Missing and unavailable profiles share the recovery view.
      } finally {
        if (active && current === sequence) setLoading(false);
      }
    });
    return () => { active = false; unsub(); };
  }, [reload]);

  const logActivity = async (uid, event) => {
    try {
      await addDoc(collection(db, 'users', uid, 'activity'), {
        event,
        timestamp: serverTimestamp(),
      });
    } catch (_) {}
  };

  const register = async (name, email, password, role) => {
    creating.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      const userData = { name, email: cred.user.email, role, createdAt: serverTimestamp() };
      await setDoc(doc(db, 'users', cred.user.uid), userData);
      setProfile({ ...userData, pending: role === 'teacher' });
      await logActivity(cred.user.uid, 'account_created');
      return cred.user;
    } finally {
      creating.current = false;
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await logActivity(cred.user.uid, 'login');
    return cred.user;
  };

  const logout = async () => {
    if (user) await logActivity(user.uid, 'logout');
    await signOut(auth);
  };

  const forgotPassword = async (email) => {
    await sendPasswordResetEmail(auth, email);
  };

  const changePassword = async (currentPassword, newPassword) => {
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
    await logActivity(user.uid, 'password_changed');
  };

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, register, login, logout, forgotPassword, changePassword }}
    >
      {loading ? <div className="empty-state" role="status">Loading account…</div> :
        user && (profile?.pending || !['teacher', 'student'].includes(profile?.role)) ?
          <div className="empty-state" role="alert">
            <h2>{profile?.pending ? 'Teacher approval pending' : 'Could not load your profile'}</h2>
            <p>{profile?.pending ? 'Ask your administrator to verify your account, then retry.' : 'Check your connection or contact your teacher.'}</p>
            <button className="btn btn-primary" onClick={() => setReload(n => n + 1)}>Retry</button>
            <button className="btn btn-secondary" onClick={() => signOut(auth)}>Sign out</button>
          </div> : children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
