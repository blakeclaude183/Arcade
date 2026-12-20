import { Link } from 'react-router-dom'
import GameCard from './GameCard.jsx'

// Horizontal scrolling row of games with a title.
export default function Section({ title, icon, games, more, accent = 'text-neon-blue' }) {
  if (!games.length) return null
  return (
    <section className="mb-10">
      <div className="mb-3 flex items-end justify-between">
        <h2 className="font-display text-lg font-bold tracking-wide text-white sm:text-xl"><span className={accent}>{icon}</span> {title}</h2>
        {more && <Link to={more} className="text-sm text-neon-blue hover:underline">See all →</Link>}
      </div>
      <div className="scrollbar-thin -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-3 sm:gap-4">
        {games.map((g) => <div key={g.id} className="w-[46%] shrink-0 snap-start sm:w-56 lg:w-60"><GameCard game={g} compact /></div>)}
      </div>
    </section>
  )
}
