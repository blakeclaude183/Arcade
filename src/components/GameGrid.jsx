import GameCard from './GameCard.jsx'

export default function GameGrid({ games, empty = 'No games found.' }) {
  if (!games.length) return <p className="rounded-xl border border-dashed border-line p-10 text-center text-white/50">{empty}</p>
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {games.map((g) => <GameCard key={g.id} game={g} />)}
    </div>
  )
}
