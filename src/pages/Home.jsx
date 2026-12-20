import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GAMES, gameById, dailyGame, gamesInCategory } from '../games/registry.js'
import { CATEGORIES, categoryById } from '../games/categories.js'
import { getRecent } from '../services/storage.js'
import { useStore } from '../services/useStore.js'
import { sortGames, recommend, formatPlays, popularity } from '../services/catalog.js'
import Section from '../components/Section.jsx'
import Thumb from '../components/Thumb.jsx'
import Stars from '../components/Stars.jsx'
import { useRandomGame } from '../components/useRandomGame.js'

function Hero() {
  const featured = useMemo(() => GAMES.filter((g) => g.featured), [])
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % featured.length), 6000); return () => clearInterval(t) }, [featured.length])
  const g = featured[i]
  const cat = categoryById[g.categories[0]]
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-panel">
      <div key={g.id} className="grid animate-fadeup md:grid-cols-[1.1fr_1fr]">
        <div className="relative z-10 flex flex-col justify-center gap-4 p-6 sm:p-10">
          <span className="w-fit rounded-full border border-neon-purple/50 bg-neon-purple/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-neon-purple">🔥 Popular now</span>
          <h1 className="font-display text-3xl font-black leading-tight text-white sm:text-5xl">{g.title}</h1>
          <p className="max-w-md text-sm text-white/65 sm:text-base">{g.description}</p>
          <div className="flex items-center gap-4 text-sm text-white/50">
            <Stars value={g.rating} /> <span>{formatPlays(popularity(g))} plays</span>
            <span style={{ color: cat.color }}>{cat.icon} {cat.name}</span>
          </div>
          <div className="flex gap-3">
            <Link to={`/game/${g.id}`} className="rounded-xl bg-neon-green px-6 py-3 font-bold text-black shadow-[0_0_24px_rgba(57,255,20,.5)] transition hover:scale-105">▶ Play now</Link>
            <Link to="/games" className="rounded-xl border border-line px-5 py-3 font-semibold text-white/80 transition hover:border-neon-blue hover:text-white">Browse all</Link>
          </div>
        </div>
        <Thumb game={g} className="aspect-[16/10] md:aspect-auto md:min-h-[320px]" />
      </div>
      <div className="absolute bottom-4 left-6 z-20 flex gap-2 sm:left-10">
        {featured.map((f, n) => (
          <button key={f.id} onClick={() => setI(n)} aria-label={`Show ${f.title}`}
            className={`h-1.5 rounded-full transition-all ${n === i ? 'w-8 bg-neon-blue' : 'w-3 bg-white/25 hover:bg-white/50'}`} />
        ))}
      </div>
    </div>
  )
}

function Daily() {
  const g = dailyGame()
  return (
    <Link to={`/game/${g.id}`} className="group flex items-center gap-4 rounded-2xl border border-neon-green/40 bg-gradient-to-r from-neon-green/10 to-transparent p-4 transition hover:glow-green">
      <Thumb game={g} className="h-20 w-32 shrink-0 rounded-lg" />
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-widest text-neon-green">⭐ Game of the day</p>
        <p className="truncate font-display text-lg font-bold text-white">{g.title}</p>
        <p className="line-clamp-1 text-xs text-white/55">{g.description}</p>
      </div>
      <span className="ml-auto hidden rounded-lg bg-neon-green px-4 py-2 text-sm font-bold text-black sm:block">Play</span>
    </Link>
  )
}

export default function Home() {
  const nav = useNavigate()
  const random = useRandomGame()
  const [q, setQ] = useState('')
  const recentIds = useStore(getRecent)
  const recent = recentIds.map((id) => gameById[id]).filter(Boolean)
  const recs = useMemo(() => recommend(10), [recentIds.join()]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mx-auto max-w-[1500px]">
      <Hero />
      <div className="my-6 grid gap-3 lg:grid-cols-[1fr_auto]">
        <Daily />
        <div className="flex gap-3">
          <form onSubmit={(e) => { e.preventDefault(); nav(`/games?q=${encodeURIComponent(q)}`) }} className="flex-1 lg:w-80">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${GAMES.length} games…`} aria-label="Search games"
              className="h-full min-h-14 w-full rounded-2xl border border-line bg-panel px-5 text-base outline-none focus:border-neon-blue focus:shadow-[0_0_18px_rgba(34,211,238,.3)]" />
          </form>
          <button onClick={random} className="min-h-14 rounded-2xl border border-neon-purple/60 bg-neon-purple/15 px-5 font-bold text-white transition hover:bg-neon-purple hover:shadow-[0_0_24px_rgba(168,85,247,.6)]">🎲<span className="ml-2 hidden sm:inline">Random game</span></button>
        </div>
      </div>

      <Section title="Recently Played" icon="⏱" games={recent} accent="text-neon-green" />
      <Section title="Featured Games" icon="★" games={GAMES.filter((g) => g.featured)} more="/games" accent="text-yellow-300" />
      <Section title="Trending" icon="📈" games={sortGames(GAMES, 'trending').slice(0, 10)} more="/trending" accent="text-neon-pink" />
      <Section title="Recently Added" icon="✨" games={sortGames(GAMES, 'newest').slice(0, 10)} more="/games?sort=newest" />
      <Section title="Most Played" icon="🏆" games={sortGames(GAMES, 'popular').slice(0, 10)} more="/games?sort=popular" accent="text-orange-400" />
      <Section title={recent.length ? 'Recommended for You' : 'Recommended'} icon="🎯" games={recs} accent="text-neon-purple" />

      <section className="mb-10">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-display text-lg font-bold text-white sm:text-xl"><span className="text-neon-blue">▦</span> Categories</h2>
          <Link to="/categories" className="text-sm text-neon-blue hover:underline">All categories →</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((c) => (
            <Link key={c.id} to={`/category/${c.id}`}
              className="group relative overflow-hidden rounded-xl border border-line bg-panel p-4 transition hover:-translate-y-0.5"
              style={{ '--c': c.color }}>
              <div className="absolute inset-0 opacity-0 transition group-hover:opacity-100" style={{ background: `radial-gradient(circle at 20% 0%, ${c.color}33, transparent 70%)` }} />
              <span className="relative text-2xl">{c.icon}</span>
              <p className="relative mt-2 font-semibold text-white">{c.name}</p>
              <p className="relative text-xs text-white/45">{gamesInCategory(c.id).length} games</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
