import { Link } from 'react-router-dom'
import Thumb from './Thumb.jsx'
import Stars from './Stars.jsx'
import FavButton from './FavButton.jsx'
import { categoryById } from '../games/categories.js'

export default function GameCard({ game, compact = false }) {
  const cat = categoryById[game.categories[0]]
  return (
    <Link to={`/game/${game.id}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-panel transition duration-200 hover:-translate-y-1 hover:border-neon-blue/60 hover:shadow-[0_0_24px_rgba(34,211,238,.25)] animate-fadeup">
      <div className="relative">
        <Thumb game={game} className="aspect-[16/10] w-full transition duration-300 group-hover:scale-105" />
        <div className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
          <span className="rounded-full bg-neon-green px-4 py-1.5 text-sm font-bold text-black shadow-[0_0_18px_#39ff14]">▶ Play</span>
        </div>
        <FavButton id={game.id} className="absolute right-2 top-2" />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight text-white group-hover:text-neon-blue">{game.title}</h3>
          <Stars value={game.rating} />
        </div>
        {!compact && <p className="line-clamp-2 text-xs text-white/55">{game.description}</p>}
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: cat.color }}>{cat.icon} {cat.name}</span>
          <span className="rounded-md bg-neon-green/10 px-2 py-0.5 text-[11px] font-bold text-neon-green sm:hidden">Play</span>
        </div>
      </div>
    </Link>
  )
}
