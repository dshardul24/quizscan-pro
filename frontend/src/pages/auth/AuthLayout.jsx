import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import DisplayMode from '../../components/DisplayMode';
import Brand from '../../components/Brand';
import study from '../../assets/study.jpg';

export function PasswordInput({ className = 'form-control', ...props }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="password-input">
      <input {...props} className={className} type={visible ? 'text' : 'password'} />
      <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
        aria-controls={props.id} onClick={() => setVisible(open => !open)}>
        <Icon size={19} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function AuthLayout({ title, intro, children }) {
  return (
    <main className="auth-layout">
      <div className="auth-sheet">
        <div className="auth-content">
          <div className="auth-card">
            <div className="auth-masthead"><Brand /><DisplayMode /></div>
            <h1>{title}</h1>
            {intro && <p className="auth-intro">{intro}</p>}
            {children}
          </div>
        </div>
        <div className="auth-art">
          <img src={study} alt="" width="1122" height="1402" />
        </div>
      </div>
    </main>
  );
}
