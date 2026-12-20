import { Link } from 'react-router-dom'
import { CATEGORIES } from '../games/categories.js'
import { gamesInCategory } from '../games/registry.js'
import Thumb from '../components/Thumb.jsx'

export default function Categories() {
  return (
    <div className="mx-auto max-w-[1500px]">
      <h1 className="mb-6 font-display text-2xl font-black sm:text-3xl">Categories</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CATEGORIES.map((c) => {
          const games = gamesInCategory(c.id)
          return (
            <Link key={c.id} to={`/category/${c.id}`} className="group overflow-hidden rounded-2xl border border-line bg-panel transition hover:-translate-y-1" style={{ boxShadow: 'none' }}
              onMouseEnter={(e) => (e.currentTarget.style.boxShadow = `0 0 24px ${c.color}55`)} onMouseLeave={(e) => (e.currentTarget.style.boxShadow = 'none')}>
              <div className="flex h-24">{games.slice(0, 3).map((g) => <Thumb key={g.id} game={g} className="flex-1" />)}</div>
              <div className="flex items-center gap-3 p-4">
                <span className="grid h-11 w-11 place-items-center rounded-xl text-2xl" style={{ background: c.color + '22' }}>{c.icon}</span>
                <div className="flex-1"><p className="font-display font-bold text-white">{c.name}</p><p className="text-xs text-white/50">{c.blurb}</p></div>
                <span className="text-sm text-white/40">{games.length}</span>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
