import { useSyncExternalStore } from 'react';
import { Moon, Sun, Monitor, ChevronDown } from 'lucide-react';

const modes = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'system', label: 'System', Icon: Monitor },
];

function subscribe(listener) {
  window.addEventListener('quizscan:display', listener);
  return () => window.removeEventListener('quizscan:display', listener);
}

function choose(detail) {
  window.dispatchEvent(new CustomEvent('quizscan:set-display', { detail }));
}

export default function DisplayMode({ expanded = false }) {
  const mode = useSyncExternalStore(subscribe, () => document.documentElement.dataset.mode || 'system');
  if (expanded) return (
    <div className="display-options" role="group" aria-label="Display mode">
      {modes.map(({ id, label, Icon }) => (
        <button key={id} type="button" onClick={() => choose(id)} aria-pressed={id === mode}>
          <Icon size={18} aria-hidden="true" /> {label}
        </button>
      ))}
    </div>
  );

  const { label, Icon } = modes.find(item => item.id === mode);
  return (
    <label className="display-control" title={'Display mode (' + label + ')'}>
      <Icon size={19} aria-hidden="true" />
      <span aria-hidden="true">{label}</span>
      <ChevronDown size={14} aria-hidden="true" />
      <select aria-label="Display mode" value={mode} onChange={e => choose(e.target.value)}>
        {modes.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
    </label>
  );
}
