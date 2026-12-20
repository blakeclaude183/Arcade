import { useCallback } from 'react'
import { isFavorite, toggleFavorite } from '../services/storage.js'
import { useStore } from '../services/useStore.js'

export default function FavButton({ id, className = '', big = false }) {
  const fav = useStore(useCallback(() => isFavorite(id), [id]))
  return (
    <button type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFavorite(id) }}
      aria-pressed={fav} aria-label={fav ? 'Remove from favorites' : 'Add to favorites'}
      className={`grid place-items-center rounded-full border transition active:scale-90 ${big ? 'h-11 w-11 text-xl' : 'h-8 w-8 text-base'} ${fav ? 'border-pink-400/60 bg-pink-500/20 text-pink-300' : 'border-white/10 bg-black/50 text-white/70 hover:text-pink-300 hover:border-pink-400/50'} ${className}`}>
      {fav ? '♥' : '♡'}
    </button>
  )
}
