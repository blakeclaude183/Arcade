import { useParams, Link } from 'react-router-dom'
import { useState } from 'react'
import { categoryById } from '../games/categories.js'
import { gamesInCategory } from '../games/registry.js'
import { SORTS, sortGames } from '../services/catalog.js'
import GameGrid from '../components/GameGrid.jsx'
import NotFound from './NotFound.jsx'

export default function CategoryPage() {
  const { id } = useParams()
  const [sort, setSort] = useState('popular')
  const c = categoryById[id]
  if (!c) return <NotFound />
  const games = sortGames(gamesInCategory(id), sort)
  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="relative mb-6 overflow-hidden rounded-2xl border border-line bg-panel p-6 sm:p-8" style={{ background: `radial-gradient(circle at 0% 0%, ${c.color}30, transparent 60%), #0f0f1c` }}>
        <Link to="/categories" className="text-xs text-white/50 hover:text-white">← All categories</Link>
        <h1 className="mt-2 font-display text-3xl font-black text-white sm:text-4xl">{c.icon} {c.name} Games</h1>
        <p className="mt-1 text-white/60">{c.blurb} · {games.length} games</p>
      </div>
      <div className="mb-4 flex justify-end">
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" className="h-10 rounded-lg border border-line bg-panel px-3 text-sm">
          {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
      </div>
      <GameGrid games={games} empty="No games in this category yet. More coming soon." />
    </div>
  )
}
