import { ChevronDown, Info, LockKeyhole, Save, Settings2, Undo2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api';

export function useDefaults(user) {
  const [value, setValue] = useState(null);
  useEffect(() => {
    let live = true;
    api(user, 'quizzes/defaults/mine').then(data => {
      if (live) setValue(data);
    }).catch(() => { if (live) setValue(false); });
    return () => { live = false; };
  }, [user]);
  return [value, setValue];
}

export default function QuizSettings({ user, value, onChange }) {
  const [message, setMessage] = useState('');
  const saving = message === 'Saving...';
  async function save() {
    setMessage('Saving...');
    try {
      await api(user, 'quizzes/defaults/mine', value);
      setMessage('Defaults saved for future quizzes.');
    } catch { setMessage('Save failed. Please retry.'); }
  }
  return (
    <details className="delivery-panel">
      <summary>
        <Settings2 aria-hidden="true" size={20} />
        <span>{user ? 'Default quiz settings' : 'Quiz settings'}</span>
        <small>{value
          ? <>{value.lockAnswers ? 'First answer locked' : 'Answers editable'} · {value.allowBack ? 'Backtracking allowed' : 'Forward only'}</>
          : value === null ? 'Loading settings…' : 'Could not load defaults. Refresh to retry.'}</small>
        <ChevronDown aria-hidden="true" size={18} />
      </summary>
      {value &&
        <>
          <div className="delivery-options">
            {[
              ['lockAnswers', LockKeyhole, 'Lock the first answer', 'When off, students can change their choice while time remains.'],
              ['allowBack', Undo2, 'Allow previous questions', 'Students can return with any time left. Locked choices stay locked.'],
            ].map(([key, Icon, label, help]) => (
              <label key={key}>
                <Icon aria-hidden="true" size={17} />
                <span>{label}</span>
                <input type="checkbox" role="switch" aria-label={label} aria-describedby={key + '-help'}
                  disabled={saving} checked={value[key]} onChange={e => {
                    setMessage('');
                    onChange({ ...value, [key]: e.target.checked });
                  }} />
                <small id={key + '-help'}>{help}</small>
              </label>
            ))}
          </div>
          <div className="delivery-footer">
            <small><Info aria-hidden="true" size={16} />
              {user ? 'Applies to new quizzes only.' : 'Changes apply only to this quiz.'}
            </small>
            {user && <>
              <span role="status">{message}</span>
              <button type="button" disabled={saving} className="btn btn-primary btn-sm" onClick={save}>
                <Save size={16} aria-hidden="true" /> Save defaults
              </button>
            </>}
          </div>
        </>}
    </details>
  );
}
