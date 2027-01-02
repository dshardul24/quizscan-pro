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
  return <details className="delivery-panel" open={!user}>
    <summary>{user ? 'Default quiz settings' : 'Quiz settings'}
      {value && <small>{value.lockAnswers ? 'First choice final' : 'Answers editable'} / {value.allowBack ? 'Backtracking allowed' : 'Forward only'}</small>}
    </summary>
    {!value ? <p>{value === null ? 'Loading settings...' : 'Could not load defaults. Refresh to retry.'}</p> :
      <>
        {[['lockAnswers', 'Lock the first answer', 'When off, students can change their selection while time remains.'],
          ['allowBack', 'Allow previous questions', 'Students can return with the time left on each question. Locked answers stay locked.']]
          .map(([key, label, help]) => <label key={key}>
            <input type="checkbox" disabled={saving} checked={value[key]} onChange={e => {
              setMessage('');
              onChange({ ...value, [key]: e.target.checked });
            }} />
            <span>{label}<small>{help}</small></span>
          </label>)}
        {user ? <button type="button" disabled={saving} className="btn btn-secondary" onClick={save}>Save defaults</button>
          : <small>Changes apply only to this quiz.</small>}
        <span role="status"> {message}</span>
      </>}
  </details>;
}
