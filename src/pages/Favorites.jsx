import { Link } from 'react-router-dom'
import { gameById } from '../games/registry.js'
import { getFavorites, getRecent } from '../services/storage.js'
import { useStore } from '../services/useStore.js'
import GameGrid from '../components/GameGrid.jsx'

export default function Favorites() {
  const favs = useStore(getFavorites).map((id) => gameById[id]).filter(Boolean)
  const recent = useStore(getRecent).map((id) => gameById[id]).filter(Boolean)
  return (
    <div className="mx-auto max-w-[1500px]">
      <h1 className="mb-1 font-display text-2xl font-black sm:text-3xl">♥ Favorites</h1>
      <p className="mb-6 text-sm text-white/50">Saved on this device. Tap the heart on any game to add it.</p>
      {favs.length ? <GameGrid games={favs} /> : (
        <div className="rounded-2xl border border-dashed border-line p-12 text-center">
          <p className="mb-2 text-4xl">💔</p><p className="mb-4 text-white/60">No favorites yet.</p>
          <Link to="/games" className="rounded-lg bg-neon-purple px-5 py-2.5 font-bold">Find some games</Link>
        </div>
      )}
      {recent.length > 0 && (<><h2 className="mb-4 mt-12 font-display text-xl font-bold">⏱ Recently played</h2><GameGrid games={recent.slice(0, 10)} /></>)}
    </div>
  )
}
