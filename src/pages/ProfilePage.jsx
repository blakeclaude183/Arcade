import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import * as arcade from '../services/arcade.js';
import { useArcade } from '../context/ArcadeContext.jsx';
import AchievementGrid from '../components/AchievementGrid.jsx';
import useAsync from '../components/useAsync.js';

const AVATARS = ['🕹️', '👾', '🎮', '🚀', '🐉', '🦊', '🤖', '👻', '🐸', '⚡', '🔥', '💀'];

/** Route: /u/:username. `games` = the registry array, used for titles. */
export default function ProfilePage({ games = [] }) {
  const { username } = useParams();
  const { ready, user, online } = useArcade();
  const { data, error, loading, reload } = useAsync(() => (online ? arcade.getProfile(username) : null), [username, online, user?.displayName, user?.avatar, user?.bio]);
  const [editing, setEditing] = useState(false);
  const title = (id) => games.find((g) => g.id === id)?.title ?? id;
  const isMe = user?.username?.toLowerCase() === username?.toLowerCase();

  if (ready && !online) return <Empty>Profiles need the server, which isn't reachable right now.</Empty>;
  if (loading || !data) return <div className="mx-auto max-w-5xl p-6"><div className="h-48 animate-pulse rounded-2xl bg-panel" /></div>;
  if (error?.status === 404) return <Empty>No player called “{username}”.</Empty>;
  if (error) return <Empty>Couldn't load this profile. <button className="underline" onClick={reload}>Retry</button></Empty>;

  const { user: p, stats, achievements, recent, favorites } = data;
  const bests = Object.entries(stats.bestScores);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-gradient-to-br from-slate-900 via-slate-900 to-purple-950/40 p-6">
        <span className="text-6xl">{p.avatar}</span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-3xl font-display font-black text-white">{p.displayName}</h1>
          <p className="text-sm text-white/55">@{p.username} · joined {new Date(p.createdAt).toLocaleDateString()}</p>
          {p.bio && <p className="mt-2 text-white/70">{p.bio}</p>}
        </div>
        {isMe && <button onClick={() => setEditing((e) => !e)} className="rounded-lg border border-line px-3 py-1.5 text-sm text-white/85 hover:border-neon-blue">{editing ? 'Cancel' : 'Edit profile'}</button>}
      </header>

      {isMe && editing && <EditProfile me={p} onDone={() => { setEditing(false); reload(); }} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Games played" value={stats.totalPlays} />
        <Stat label="Different games" value={stats.distinctGames} />
        <Stat label="Achievement pts" value={stats.achievementPoints} accent />
        <Stat label="#1 spots" value={stats.topRanks} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Recently played">
          {recent.length ? recent.map((r) => (
            <Row key={r.gameId} to={`/game/${r.gameId}`} left={title(r.gameId)} right={`${r.count}×`} />
          )) : <Muted>Nothing yet.</Muted>}
        </Card>
        <Card title="Best scores">
          {bests.length ? bests.map(([id, s]) => <Row key={id} to={`/game/${id}`} left={title(id)} right={Number(s).toLocaleString()} />) : <Muted>No scores yet.</Muted>}
        </Card>
      </div>

      {favorites.length > 0 && (
        <Card title="Favorites">
          <div className="flex flex-wrap gap-2">
            {favorites.map((id) => <Link key={id} to={`/game/${id}`} className="rounded-full border border-line px-3 py-1 text-sm text-white/85 hover:border-pink-400">❤️ {title(id)}</Link>)}
          </div>
        </Card>
      )}

      <section>
        <h2 className="mb-3 text-xl font-bold text-white">Achievements ({achievements.length})</h2>
        {achievements.length ? <AchievementGrid achievements={achievements} /> : <Muted>None unlocked yet.</Muted>}
      </section>
    </div>
  );
}

function EditProfile({ me, onDone }) {
  const [f, setF] = useState({ displayName: me.displayName, bio: me.bio, avatar: me.avatar });
  const [err, setErr] = useState('');
  async function save(e) {
    e.preventDefault();
    try {
      await arcade.updateProfile(f);
      onDone();
    } catch (x) {
      setErr(x.message);
    }
  }
  return (
    <form onSubmit={save} className="space-y-3 rounded-2xl border border-line bg-panel p-4">
      <div className="flex flex-wrap gap-1">
        {AVATARS.map((a) => (
          <button type="button" key={a} onClick={() => setF({ ...f, avatar: a })} className={`rounded-lg p-1.5 text-2xl ${f.avatar === a ? 'bg-neon-purple/40 ring-2 ring-purple-400' : 'hover:bg-panel2'}`}>{a}</button>
        ))}
      </div>
      <input value={f.displayName} maxLength={30} onChange={(e) => setF({ ...f, displayName: e.target.value })} className="w-full rounded-lg border border-line bg-ink px-3 py-2 text-white" placeholder="Display name" />
      <textarea value={f.bio} maxLength={280} rows={2} onChange={(e) => setF({ ...f, bio: e.target.value })} className="w-full rounded-lg border border-line bg-ink px-3 py-2 text-white" placeholder="Bio" />
      {err && <p className="text-sm text-rose-400">{err}</p>}
      <button className="rounded-lg bg-neon-purple px-4 py-1.5 font-semibold text-white hover:brightness-110">Save</button>
    </form>
  );
}

const Stat = ({ label, value, accent }) => (
  <div className="rounded-xl border border-line bg-panel p-4 text-center">
    <div className={`text-2xl font-black ${accent ? 'text-neon-purple' : 'text-white'}`}>{Number(value ?? 0).toLocaleString()}</div>
    <div className="text-xs text-white/55">{label}</div>
  </div>
);
const Card = ({ title, children }) => (
  <section className="rounded-2xl border border-line bg-panel p-4">
    <h2 className="mb-2 font-bold text-white">{title}</h2>
    <div className="space-y-1">{children}</div>
  </section>
);
const Row = ({ to, left, right }) => (
  <Link to={to} className="flex justify-between rounded-lg px-2 py-1 text-sm text-white/70 hover:bg-panel2 hover:text-neon-blue">
    <span className="truncate">{left}</span><span className="font-mono text-neon-green">{right}</span>
  </Link>
);
const Muted = ({ children }) => <p className="text-sm text-white/40">{children}</p>;
const Empty = ({ children }) => <div className="mx-auto max-w-xl p-10 text-center text-white/55">{children}</div>;
