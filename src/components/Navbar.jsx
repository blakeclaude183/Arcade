import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useRandomGame } from './useRandomGame.js'
import UserMenu from './UserMenu.jsx'

const LINKS = [
  ['/', 'Home'], ['/games', 'All Games'], ['/categories', 'Categories'],
  ['/trending', 'Trending'], ['/favorites', 'Favorites'], ['/leaderboards', 'Leaderboards'], ['/achievements', 'Achievements'],
]

export default function Navbar({ onMenu }) {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const random = useRandomGame()
  const submit = (e) => { e.preventDefault(); nav(`/games?q=${encodeURIComponent(q)}`) }
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-3 sm:px-5">
        <button onClick={onMenu} className="grid h-10 w-10 place-items-center rounded-lg border border-line text-xl lg:hidden" aria-label="Open categories">☰</button>
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg neon-gradient font-display text-lg font-black text-black shadow-[0_0_18px_rgba(168,85,247,.6)]">N</span>
          <span className="hidden font-display text-lg font-black tracking-wider sm:block"><span className="neon-text">NEONPLAY</span></span>
        </Link>
        <nav className="ml-4 hidden items-center gap-1 xl:flex">
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-neon-purple/20 text-white shadow-[inset_0_-2px_0_#a855f7]' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        <form onSubmit={submit} className="ml-auto flex min-w-0 flex-1 justify-end xl:max-w-xs">
          <label className="relative w-full max-w-xs">
            <span className="sr-only">Search games</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search games…"
              className="h-10 w-full rounded-lg border border-line bg-panel pl-9 pr-3 text-sm outline-none transition placeholder:text-white/35 focus:border-neon-blue focus:shadow-[0_0_14px_rgba(34,211,238,.3)]" />
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40">⌕</span>
          </label>
        </form>
        <button onClick={random} title="Play a random game"
          className="hidden h-10 shrink-0 items-center gap-2 rounded-lg border border-neon-green/50 bg-neon-green/10 px-3 text-sm font-bold text-neon-green transition hover:bg-neon-green hover:text-black sm:flex">
          🎲 <span className="hidden md:inline">Random</span>
        </button>
        <UserMenu />
      </div>
      <nav className="scrollbar-thin flex gap-1 overflow-x-auto border-t border-line px-2 py-1.5 xl:hidden">
        {LINKS.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'}
            className={({ isActive }) => `shrink-0 rounded-md px-3 py-1.5 text-xs font-medium ${isActive ? 'bg-neon-purple/25 text-white' : 'text-white/60'}`}>
            {label}
          </NavLink>
        ))}
        <button onClick={random} className="shrink-0 rounded-md px-3 py-1.5 text-xs font-bold text-neon-green sm:hidden">🎲 Random</button>
      </nav>
    </header>
  )
}
