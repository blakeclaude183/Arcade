import { useEffect, useState } from 'react';
import { getRatings, rateGame, deleteRating } from '../services/arcade.js';
import { useArcade } from '../context/ArcadeContext.jsx';
import useAsync from './useAsync.js';

function Stars({ value, onChange, size = 'text-2xl' }) {
  const [hover, setHover] = useState(0);
  if (!onChange)
    return (
      <span role="img" aria-label={`${value} out of 5 stars`} className={`flex ${size}`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} aria-hidden className={value >= n ? 'text-amber-400' : 'text-white/20'}>★</span>
        ))}
      </span>
    );
  return (
    <div className={`flex ${size}`} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
          className={`transition cursor-pointer hover:scale-110 ${(hover || value) >= n ? 'text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]' : 'text-white/20'}`}
        >★</button>
      ))}
    </div>
  );
}

/** Ratings summary, your rating/review form, and recent reviews for one game. */
export default function RatingPanel({ gameId }) {
  const { online, user, openAuth } = useArcade();
  const { data, error, loading, reload } = useAsync(() => (online ? getRatings(gameId) : null), [gameId, online, user?.id]);
  const [stars, setStars] = useState(0);
  const [review, setReview] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setStars(data?.mine?.stars ?? 0);
    setReview(data?.mine?.review ?? '');
  }, [data?.mine?.stars, data?.mine?.review]);

  async function save(e) {
    e.preventDefault();
    if (!stars) return setMsg('Pick a star rating first.');
    setBusy(true);
    setMsg('');
    try {
      await rateGame(gameId, stars, review);
      setMsg('Saved. Thanks!');
      reload();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteRating(gameId);
      reload();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!online) return null;

  return (
    <section className="rounded-2xl border border-line bg-panel p-4">
      <h3 className="mb-3 font-bold text-white">⭐ Ratings & reviews</h3>
      {loading || !data ? (
        <div className="h-24 animate-pulse rounded bg-panel2" />
      ) : error ? (
        <p className="text-sm text-rose-400">Couldn't load reviews. <button className="underline" onClick={reload}>Retry</button></p>
      ) : (
        <>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className="text-4xl font-display font-black text-white">{data.average ?? '–'}</div>
              <Stars value={Math.round(data.average ?? 0)} size="text-base" />
              <div className="text-xs text-white/55">{data.count} rating{data.count === 1 ? '' : 's'}</div>
            </div>
            <div className="flex-1 space-y-1">
              {[5, 4, 3, 2, 1].map((n) => {
                const c = data.distribution[n - 1];
                return (
                  <div key={n} className="flex items-center gap-2 text-xs text-white/55">
                    <span className="w-3">{n}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded bg-panel2">
                      <div className="h-full bg-gradient-to-r from-amber-400 to-lime-400" style={{ width: `${data.count ? (c / data.count) * 100 : 0}%` }} />
                    </div>
                    <span className="w-6 text-right">{c}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {user ? (
            <form onSubmit={save} className="mt-4 space-y-2 border-t border-line pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-white/70">{data.mine ? 'Your rating' : 'Rate this game'}</span>
                <Stars value={stars} onChange={setStars} />
              </div>
              <textarea value={review} onChange={(e) => setReview(e.target.value)} maxLength={1000} rows={3} placeholder="Say something about it (optional)"
                className="w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm text-white placeholder:text-white/35 outline-none focus:border-purple-400" />
              <div className="flex items-center gap-3">
                <button disabled={busy} className="rounded-lg bg-neon-purple px-4 py-1.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60">{data.mine ? 'Update' : 'Post'}</button>
                {data.mine && <button type="button" disabled={busy} onClick={remove} className="text-sm text-white/55 hover:text-rose-300">Delete</button>}
                {msg && <span className="text-sm text-white/55">{msg}</span>}
              </div>
            </form>
          ) : (
            <p className="mt-4 border-t border-line pt-4 text-sm text-white/55">
              <button className="text-neon-blue hover:underline" onClick={() => openAuth('login')}>Log in</button> to rate and review.
            </p>
          )}

          {data.reviews.length > 0 && (
            <ul className="mt-4 space-y-3">
              {data.reviews.map((r) => (
                <li key={r.username} className="rounded-lg bg-panel2 p-3">
                  <div className="flex items-center gap-2 text-sm">
                    <span>{r.avatar}</span>
                    <span className="font-medium text-white/85">{r.displayName}</span>
                    <Stars value={r.stars} size="text-xs" />
                    <span className="ml-auto text-xs text-white/40">{new Date(r.updatedAt).toLocaleDateString()}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-sm text-white/70">{r.review}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
