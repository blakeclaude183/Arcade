import { getAchievements } from '../services/arcade.js';
import { useArcade } from '../context/ArcadeContext.jsx';
import AchievementGrid from '../components/AchievementGrid.jsx';
import useAsync from '../components/useAsync.js';

export default function AchievementsPage() {
  const { ready, user, openAuth } = useArcade();
  const { data, error, loading, reload } = useAsync(() => (ready ? getAchievements() : null), [ready, user?.id]);
  const unlocked = data?.filter((a) => a.unlockedAt) ?? [];
  const points = unlocked.reduce((s, a) => s + a.points, 0);

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-display font-black text-white">Achievements</h1>
          {data && <p className="text-white/55">{unlocked.length} of {data.length} unlocked · <span className="text-neon-purple">{points} pts</span></p>}
        </div>
        {!user && <button onClick={() => openAuth('register')} className="rounded-lg border border-neon-blue/60 px-3 py-1.5 text-sm text-neon-blue hover:bg-cyan-400/10">Sign up to keep them forever</button>}
      </header>
      {loading || !data ? <div className="h-64 animate-pulse rounded-xl bg-panel" />
        : error ? <p className="text-rose-400">Couldn't load achievements. <button className="underline" onClick={reload}>Retry</button></p>
        : data && <AchievementGrid achievements={data} />}
    </div>
  );
}
