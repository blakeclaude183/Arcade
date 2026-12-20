import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { gameById } from '../games/registry.js'
import { categoryById } from '../games/categories.js'
import { getBest, recordPlay, reportScore } from '../services/arcade.js'
import { useArcade } from '../context/ArcadeContext.jsx'
import LeaderboardPanel from '../components/LeaderboardPanel.jsx'
import RatingPanel from '../components/RatingPanel.jsx'
import { useStore } from '../services/useStore.js'
import { similar, formatPlays, popularity } from '../services/catalog.js'
import Stars from '../components/Stars.jsx'
import FavButton from '../components/FavButton.jsx'
import GameCard from '../components/GameCard.jsx'
import Thumb from '../components/Thumb.jsx'
import NotFound from './NotFound.jsx'

const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'])

function Player({ game, onResult }) {
  const { online, user, openAuth } = useArcade()
  const runRef = useRef(0)
  const startedAt = useRef(0)
  const stageRef = useRef(null)
  const mountRef = useRef(null)
  const [phase, setPhase] = useState('idle') // idle | loading | playing | over | error
  const [result, setResult] = useState(null)
  const [run, setRun] = useState(0)
  const [isFull, setFull] = useState(false)
  const [muted, setMuted] = useState(() => localStorage.getItem('arcade.muted') === '1')
  const [live, setLive] = useState(null)

  // Mount / unmount the game module for each run.
  useEffect(() => {
    if (phase !== 'loading') return
    let cleanup = null
    let cancelled = false
    game.load().then((mod) => {
      if (cancelled) return
      mountRef.current.innerHTML = ''
      const api = {
        onScore: (s) => setLive(s),
        onGameOver: (score, meta = {}) => {
          // score === null means the run doesn't count (e.g. lost a timed puzzle, 2-player match).
          if (score != null) window.dispatchEvent(new CustomEvent('arcade:gameover', { detail: { gameId: game.id, score, meta } }))
          setResult({ score, isBest: false, pending: score != null, ...meta })
          setPhase('over')
          if (score == null) return
          const thisRun = runRef.current
          // saves the local best, and posts to the leaderboard when logged in
          reportScore(game.id, score, { durationMs: Date.now() - startedAt.current }).then((r) => {
            if (runRef.current !== thisRun) return // player already restarted
            const isBest = r.isPersonalBest && (game.scoring.order === 'asc' || score > 0)
            setResult((cur) => cur && { ...cur, isBest, rank: r.rank, submitted: r.submitted, pending: false })
            onResult?.()
          })
        },
      }
      cleanup = mod.default(mountRef.current, api)
      startedAt.current = Date.now()
      recordPlay(game.id) // recent, play counts, server stats, achievements
      window.dispatchEvent(new CustomEvent('arcade:gamestart', { detail: { gameId: game.id } }))
      setPhase('playing')
    }).catch((err) => { console.error(err); if (!cancelled) setPhase('error') })
    return () => { cancelled = true; if (typeof cleanup === 'function') cleanup() }
    // phase flips loading -> playing inside; keep game alive until run changes or unmount
  }, [run]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== 'playing') return
    const block = (e) => { if (SCROLL_KEYS.has(e.code) && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) e.preventDefault() }
    window.addEventListener('keydown', block, { passive: false })
    return () => window.removeEventListener('keydown', block)
  }, [phase])

  useEffect(() => {
    const f = () => setFull(document.fullscreenElement === stageRef.current)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])

  const start = () => { runRef.current += 1; setResult(null); setLive(null); setPhase('loading'); setRun((r) => r + 1) }
  const toggleFull = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await stageRef.current.requestFullscreen()
    } catch { /* fullscreen not allowed (e.g. iOS Safari): ignore */ }
  }
  const toggleMute = () => { const m = !muted; setMuted(m); localStorage.setItem('arcade.muted', m ? '1' : '0') }

  return (
    <div>
      <div ref={stageRef} className={`game-stage relative grid place-items-center overflow-hidden rounded-2xl border border-line bg-black ${isFull ? 'h-screen' : 'min-h-[300px]'}`}>
        <div ref={mountRef} className={`flex w-full items-center justify-center ${isFull ? 'h-full [&>canvas]:h-full [&>canvas]:w-full' : '[&>canvas]:max-h-[75vh] [&>canvas]:w-full'}`} />
        {phase === 'idle' && (
          <button onClick={start} className="absolute inset-0 grid place-items-center">
            <Thumb game={game} className="absolute inset-0 opacity-60" />
            <span className="relative flex flex-col items-center gap-3">
              <span className="grid h-20 w-20 place-items-center rounded-full bg-neon-green text-3xl text-black shadow-[0_0_40px_#39ff14] transition hover:scale-110">▶</span>
              <span className="font-display text-xl font-bold text-white">Play {game.title}</span>
            </span>
          </button>
        )}
        {phase === 'loading' && <div className="absolute inset-0 grid place-items-center text-white/60">Loading…</div>}
        {phase === 'error' && (
          <div className="absolute inset-0 grid place-items-center bg-black/80 p-6 text-center">
            <div><p className="mb-3 text-white/70">This game failed to load.</p><button onClick={start} className="rounded-lg bg-neon-purple px-4 py-2 font-bold">Retry</button></div>
          </div>
        )}
        {phase === 'over' && result && (
          <div className="absolute inset-0 grid place-items-center bg-black/75 backdrop-blur-sm animate-fadeup">
            <div className="text-center">
              <p className="font-display text-3xl font-black text-white">{result.won ? 'You win!' : 'Game over'}</p>
              {result.message && <p className="mt-2 max-w-sm px-4 text-white/70">{result.message}</p>}
              {result.score != null && <><p className="mt-2 text-white/60">{game.scoring.label}</p>
              <p className="font-display text-5xl font-black neon-text">{result.score}</p></>}
              {result.isBest && <p className="mt-2 font-bold text-neon-green">🏆 New personal best!</p>}
              {result.submitted && result.rank && <p className="mt-1 text-sm text-neon-blue">You're #{result.rank} on the leaderboard</p>}
              {result.score != null && !user && online && (
                <p className="mt-2 text-sm text-white/55"><button onClick={() => openAuth('register')} className="text-neon-blue hover:underline">Sign up</button> to put this on the leaderboard.</p>
              )}
              <div className="mt-6 flex justify-center gap-3">
                <button onClick={start} autoFocus className="rounded-xl bg-neon-green px-6 py-3 font-bold text-black shadow-[0_0_20px_rgba(57,255,20,.5)] hover:scale-105">↻ Play again</button>
                <Link to="/games" className="rounded-xl border border-white/20 px-5 py-3 font-semibold text-white/80 hover:border-neon-blue">More games</Link>
              </div>
            </div>
          </div>
        )}
        {isFull && <button onClick={toggleFull} className="absolute right-3 top-3 rounded-lg bg-black/60 px-3 py-1.5 text-sm">Exit fullscreen</button>}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={start} className="rounded-lg border border-line bg-panel px-3 py-2 text-sm hover:border-neon-blue">{phase === 'idle' ? '▶ Start' : '↻ Restart'}</button>
        <button onClick={toggleFull} className="rounded-lg border border-line bg-panel px-3 py-2 text-sm hover:border-neon-blue">⛶ Fullscreen</button>
        <button onClick={toggleMute} className="rounded-lg border border-line bg-panel px-3 py-2 text-sm hover:border-neon-blue">{muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
        {live != null && phase === 'playing' && <span className="ml-auto font-display text-sm text-white/60">{game.scoring.label}: <b className="text-neon-green">{live}</b></span>}
      </div>
    </div>
  )
}

export default function GamePage() {
  const { id } = useParams()
  const game = gameById[id]
  const best = useStore(useCallback(() => getBest()[id], [id]))
  const [boardKey, setBoardKey] = useState(0)
  if (!game) return <NotFound />
  const cats = game.categories.map((c) => categoryById[c])

  return (
    <div className="mx-auto max-w-[1400px]">
      <nav className="mb-3 text-xs text-white/45"><Link to="/" className="hover:text-white">Home</Link> / <Link to={`/category/${cats[0].id}`} className="hover:text-white">{cats[0].name}</Link> / <span className="text-white/70">{game.title}</span></nav>
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <Player key={game.id} game={game} onResult={() => setBoardKey((k) => k + 1)} />
          <div className="mt-6 flex flex-wrap items-start gap-4">
            <div className="flex-1">
              <h1 className="font-display text-2xl font-black text-white sm:text-3xl">{game.title}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-white/55">
                <Stars value={game.rating} className="text-sm" />
                <span>{formatPlays(popularity(game))} plays</span>
                {cats.map((c) => <Link key={c.id} to={`/category/${c.id}`} className="rounded-full border px-2.5 py-0.5 text-xs" style={{ borderColor: c.color + '66', color: c.color }}>{c.icon} {c.name}</Link>)}
              </div>
            </div>
            <FavButton id={game.id} big />
          </div>
          <p className="mt-4 max-w-3xl text-white/70">{game.description}</p>
          <div className="mt-6 max-w-3xl"><RatingPanel gameId={game.id} /></div>
        </div>
        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-line bg-panel p-5">
            <h2 className="mb-3 font-display font-bold text-neon-blue">How to play</h2>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-white/70">{game.instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>
            <h3 className="mb-1 mt-4 text-xs font-bold uppercase tracking-widest text-white/40">Controls</h3>
            <p className="text-sm text-white/70">{game.controls}</p>
          </div>
          <div className="rounded-2xl border border-line bg-panel p-5">
            <h2 className="mb-1 font-display font-bold text-neon-green">Your best</h2>
            <p className="font-display text-3xl font-black">{best ?? '—'}</p>
            <p className="text-xs text-white/40">{game.scoring.label}{game.scoring.order === 'asc' ? ' (lower is better)' : ''}</p>
          </div>
          <LeaderboardPanel gameId={game.id} label={game.scoring.label} refreshKey={boardKey} />
        </aside>
      </div>
      <h2 className="mb-4 mt-10 font-display text-xl font-bold">You might also like</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">{similar(game).map((g) => <GameCard key={g.id} game={g} compact />)}</div>
    </div>
  )
}
