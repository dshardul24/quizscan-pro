export default function Leaderboard({ entries = [], currentUid }) {
  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div className="leaderboard">
      <div className="leaderboard-header">
        🏆 <span>Live Leaderboard</span>
        <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 400 }}>
          {entries.length} participant{entries.length !== 1 ? 's' : ''}
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="notif-empty">Waiting for participants…</div>
      ) : (
        entries.map((entry, i) => (
          <div
            key={entry.uid}
            className={`lb-row ${i === 0 ? 'top-1' : i === 1 ? 'top-2' : i === 2 ? 'top-3' : ''}`}
            style={entry.uid === currentUid ? { outline: '1px solid rgba(139,92,246,0.4)' } : {}}
          >
            <div className="lb-rank">{i < 3 ? medals[i] : `#${i + 1}`}</div>
            <div className="lb-name">
              {entry.name}
              {entry.uid === currentUid && (
                <span style={{ fontSize: '0.7rem', color: 'var(--accent)', marginLeft: '6px' }}>(you)</span>
              )}
            </div>
            <div className="lb-score">
              <span>{entry.score}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>pts</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
