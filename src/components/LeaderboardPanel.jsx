import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getLeaderboard } from '../services/arcade.js';
import { useArcade } from '../context/ArcadeContext.jsx';
import useAsync from './useAsync.js';

const PERIODS = [['day', 'Today'], ['week', 'This week'], ['all', 'All time']];
const medal = ['🥇', '🥈', '🥉'];

/** Leaderboard for one game. `refreshKey` lets the game page reload it after a run. */
export default function LeaderboardPanel({ gameId, label = 'Score', format = (n) => n.toLocaleString(), refreshKey = 0, limit = 10 }) {
  const { ready, online, user, openAuth } = useArcade();
  const [period, setPeriod] = useState('all');
  const { data, error, loading, reload } = useAsync(() => (online ? getLeaderboard(gameId, { period, limit }) : null), [gameId, period, online, user?.id, refreshKey]);

  return (
    <section className="rounded-2xl border border-line bg-panel p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-bold text-white">🏆 Leaderboard</h3>
        <div className="flex rounded-lg bg-panel2 p-0.5 text-xs">
          {PERIODS.map(([k, name]) => (
            <button key={k} onClick={() => setPeriod(k)} className={`rounded-md px-2 py-1 transition ${period === k ? 'bg-neon-purple text-white' : 'text-white/55 hover:text-white/85'}`}>
              {name}
            </button>
          ))}
        </div>
      </div>

      {ready && !online ? (
        <p className="text-sm text-white/55">Leaderboards need the server, which isn't reachable. Your best scores are still saved on this device.</p>
      ) : loading || !data ? (
        <ul className="space-y-2">{Array.from({ length: 5 }, (_, i) => <li key={i} className="h-7 animate-pulse rounded bg-panel2" />)}</ul>
      ) : error ? (
        <p className="text-sm text-rose-400">Couldn't load the leaderboard. <button className="underline" onClick={reload}>Retry</button></p>
      ) : !data.entries.length ? (
        <p className="text-sm text-white/55">No scores yet{period !== 'all' ? ' in this period' : ''}. Be the first.</p>
      ) : (
        <ol className="space-y-1">
          {data.entries.map((e) => (
            <li key={e.username} className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm ${e.username === user?.username ? 'bg-cyan-500/10 ring-1 ring-cyan-400/40' : 'odd:bg-panel2'}`}>
              <span className="w-7 text-center font-mono text-white/55">{medal[e.rank - 1] ?? e.rank}</span>
              <span aria-hidden>{e.avatar}</span>
              <Link to={`/u/${e.username}`} className="flex-1 truncate text-white/85 hover:text-neon-blue">{e.displayName}</Link>
              <span className="font-mono font-semibold text-neon-green">{format(e.score)}</span>
            </li>
          ))}
        </ol>
      )}

      {online && (
        <p className="mt-3 text-xs text-white/55">
          {user ? (data?.me ? <>Your best: <b className="text-white/85">{format(data.me.score)}</b> ({label}), rank #{data.me.rank}</> : 'Finish a run to get on the board.')
            : <><button className="text-neon-blue hover:underline" onClick={() => openAuth('register')}>Sign up</button> to post your scores here.</>}
        </p>
      )}
    </section>
  );
}
