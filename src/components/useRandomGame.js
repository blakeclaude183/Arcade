import { useNavigate, useLocation } from 'react-router-dom'
import { GAMES } from '../games/registry.js'

export function useRandomGame() {
  const nav = useNavigate()
  const { pathname } = useLocation()
  return () => {
    const current = pathname.split('/game/')[1]
    const pool = GAMES.filter((g) => g.id !== current)
    nav(`/game/${pool[Math.floor(Math.random() * pool.length)].id}`)
  }
}
