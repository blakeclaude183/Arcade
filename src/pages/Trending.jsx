import { Link } from 'react-router-dom'
import { GAMES } from '../games/registry.js'
import { sortGames, formatPlays, popularity } from '../services/catalog.js'
import { categoryById } from '../games/categories.js'
import Thumb from '../components/Thumb.jsx'
import Stars from '../components/Stars.jsx'
import FavButton from '../components/FavButton.jsx'

export default function Trending() {
  const list = sortGames(GAMES, 'trending')
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 font-display text-2xl font-black sm:text-3xl">📈 Trending</h1>
      <p className="mb-6 text-sm text-white/50">The hottest games on NeonPlay right now.</p>
      <ol className="flex flex-col gap-3">
        {list.map((g, i) => (
          <li key={g.id}>
            <Link to={`/game/${g.id}`} className="group flex items-center gap-4 rounded-xl border border-line bg-panel p-3 transition hover:border-neon-pink/60">
              <span className={`w-8 text-center font-display text-2xl font-black ${i < 3 ? 'neon-text' : 'text-white/30'}`}>{i + 1}</span>
              <Thumb game={g} className="h-16 w-24 shrink-0 rounded-lg sm:w-28" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-white group-hover:text-neon-blue">{g.title}</p>
                <p className="line-clamp-1 text-xs text-white/50">{g.description}</p>
                <div className="mt-1 flex gap-3 text-xs text-white/45"><Stars value={g.rating} /><span>{formatPlays(popularity(g))} plays</span><span className="hidden sm:inline">{categoryById[g.categories[0]].name}</span></div>
              </div>
              <div className="hidden w-24 sm:block"><div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full neon-gradient" style={{ width: g.trend + '%' }} /></div></div>
              <FavButton id={g.id} />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
