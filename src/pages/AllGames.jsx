import { useSearchParams } from 'react-router-dom'
import { GAMES } from '../games/registry.js'
import { CATEGORIES } from '../games/categories.js'
import { SORTS, sortGames, searchGames } from '../services/catalog.js'
import GameGrid from '../components/GameGrid.jsx'

export default function AllGames() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const sort = params.get('sort') || 'popular'
  const cat = params.get('cat') || ''
  const set = (k, v) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); setParams(p, { replace: true }) }
  let list = searchGames(q, GAMES)
  if (cat) list = list.filter((g) => g.categories.includes(cat))
  list = sortGames(list, sort)

  return (
    <div className="mx-auto max-w-[1500px]">
      <h1 className="mb-1 font-display text-2xl font-black sm:text-3xl">All Games</h1>
      <p className="mb-5 text-sm text-white/50">{list.length} of {GAMES.length} games</p>
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-line bg-panel p-3 sm:flex-row">
        <input value={q} onChange={(e) => set('q', e.target.value)} placeholder="Search by name, genre…" aria-label="Search"
          className="h-10 flex-1 rounded-lg border border-line bg-ink px-3 text-sm outline-none focus:border-neon-blue" autoFocus={!!q} />
        <select value={cat} onChange={(e) => set('cat', e.target.value)} aria-label="Category" className="h-10 rounded-lg border border-line bg-ink px-3 text-sm">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
        <select value={sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort" className="h-10 rounded-lg border border-line bg-ink px-3 text-sm">
          {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
      </div>
      <GameGrid games={list} empty={`No games match “${q}”. Try another search.`} />
    </div>
  )
}
