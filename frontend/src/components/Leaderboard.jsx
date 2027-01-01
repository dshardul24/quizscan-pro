import { Trophy, Users } from 'lucide-react';
import './Leaderboard.css';

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase();
}

export default function Leaderboard({ entries = [], currentUid }) {
  return (
    <aside className="live-board" aria-label="Live leaderboard">
      <header>
        <Trophy size={19} aria-hidden="true" />
        <h2>Leaderboard</h2>
        <span className="live-board-status">Live</span>
      </header>
      {entries.length === 0 ? (
        <p className="live-board-empty">Waiting for students to join…</p>
      ) : (
        <ol>
          {entries.map(({ uid, name, score }, i) => {
            const own = uid === currentUid;
            return (
              <li key={uid} className={own ? 'is-me' : ''}>
                <span className="live-board-rank">{i + 1}</span>
                <span aria-hidden="true" className="live-board-avatar">{initials(name || 'Student')}</span>
                <span className="live-board-name">{name || 'Student'}{own && <small> (you)</small>}</span>
                <span className="live-board-score">{score} <small>pts</small></span>
              </li>
            );
          })}
        </ol>
      )}
      <footer>
        <Users size={15} aria-hidden="true" />
        {entries.length} participant{entries.length === 1 ? '' : 's'}
      </footer>
    </aside>
  );
}
