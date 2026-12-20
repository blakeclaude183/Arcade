import Thumb from '../components/Thumb.jsx'
import { GAMES } from '../games/registry.js'
import { getBest } from '../services/storage.js'
import { useStore } from '../services/useStore.js'
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getGlobalLeaderboard } from '../services/arcade.js';
import { useArcade } from '../context/ArcadeContext.jsx';
import LeaderboardPanel from '../components/LeaderboardPanel.jsx';
import useAsync from '../components/useAsync.js';

/** Route: /leaderboards. Global per-game boards + top players; falls back to local bests offline. */
export default function Leaderboards({ games = GAMES }) {
  const { ready, online } = useArcade();
  const scored = games.filter((g) => g.scoring);
  const [gameId, setGameId] = useState(scored[0]?.id);
  const game = scored.find((g) => g.id === gameId);
  const global = useAsync(() => (online ? getGlobalLeaderboard({ limit: 20 }) : null), [online]);
  if (ready && !online) return <LocalBests />;

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <h1 className="mb-6 text-3xl font-display font-black text-white">Leaderboards</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <label className="mb-3 block">
            <span className="mr-2 text-sm text-white/55">Game</span>
            <select value={gameId ?? ''} onChange={(e) => setGameId(e.target.value)} className="rounded-lg border border-line bg-panel px-3 py-1.5 text-white">
              {scored.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
            {game && <Link to={`/game/${game.id}`} className="ml-3 text-sm text-neon-blue hover:underline">Play it →</Link>}
          </label>
          {game && <LeaderboardPanel gameId={game.id} label={game.scoring.label} limit={50} />}
        </div>
        <section className="rounded-2xl border border-line bg-panel p-4">
          <h2 className="mb-3 font-bold text-white">👑 Top players (achievement points)</h2>
          {global.loading || !global.data ? <div className="h-40 animate-pulse rounded bg-panel2" />
            : global.error ? <p className="text-sm text-rose-400">Couldn't load.</p>
            : global.data && (global.data.entries.length ? (
              <ol className="space-y-1">
                {global.data.entries.map((e) => (
                  <li key={e.username} className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm odd:bg-panel2">
                    <span className="w-6 text-center font-mono text-white/55">{e.rank}</span>
                    <span>{e.avatar}</span>
                    <Link to={`/u/${e.username}`} className="flex-1 truncate text-white/85 hover:text-neon-blue">{e.displayName}</Link>
                    <span className="font-mono text-neon-purple">{e.points}</span>
                  </li>
                ))}
              </ol>
            ) : <p className="text-sm text-white/55">Nobody yet.</p>)}
        </section>
      </div>
    </div>
  );
}


// Personal bests on this device, shown when the leaderboard server isn't reachable.
function LocalBests() {
  const best = useStore(getBest)
  const played = GAMES.filter((g) => best[g.id] != null)
  const unplayed = GAMES.filter((g) => best[g.id] == null)
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 font-display text-2xl font-black sm:text-3xl">🏆 Leaderboards</h1>
      <p className="mb-6 text-sm text-white/50">The leaderboard server isn't reachable, so here are your personal bests on this device.</p>
      <div className="overflow-hidden rounded-xl border border-line">
        {played.length === 0 && <p className="p-8 text-center text-white/50">No scores yet. Go set some records.</p>}
        {played.map((g) => (
          <Link key={g.id} to={`/game/${g.id}`} className="flex items-center gap-4 border-b border-line bg-panel p-3 last:border-0 hover:bg-panel2">
            <Thumb game={g} className="h-12 w-20 shrink-0 rounded-md" />
            <span className="flex-1 font-semibold">{g.title}</span>
            <span className="text-xs text-white/40">{g.scoring.label}</span>
            <span className="w-24 text-right font-display text-lg font-bold text-neon-green">{best[g.id]}</span>
          </Link>
        ))}
      </div>
      {unplayed.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-display text-lg font-bold text-white/80">No score yet</h2>
          <div className="flex flex-wrap gap-2">
            {unplayed.map((g) => <Link key={g.id} to={`/game/${g.id}`} className="rounded-full border border-line px-3 py-1.5 text-sm text-white/60 hover:border-neon-blue hover:text-white">{g.title}</Link>)}
          </div>
        </>
      )}
    </div>
  )
}