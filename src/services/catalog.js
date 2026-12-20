import { GAMES } from '../games/registry.js'
import { getPlays, getFavorites, getRecent } from './storage.js'

export const popularity = (g) => g.plays + (getPlays()[g.id] || 0) * 50

export const SORTS = {
  popular: { label: 'Most popular', fn: (a, b) => popularity(b) - popularity(a) },
  trending: { label: 'Trending', fn: (a, b) => b.trend - a.trend },
  newest: { label: 'Newest', fn: (a, b) => b.addedAt.localeCompare(a.addedAt) },
  rating: { label: 'Highest rated', fn: (a, b) => b.rating - a.rating },
  az: { label: 'A → Z', fn: (a, b) => a.title.localeCompare(b.title) },
}

export function sortGames(list, sort = 'popular') { return [...list].sort((SORTS[sort] || SORTS.popular).fn) }

export function searchGames(query, list = GAMES) {
  const q = query.trim().toLowerCase()
  if (!q) return list
  return list.filter((g) => (g.title + ' ' + g.description + ' ' + g.categories.join(' ')).toLowerCase().includes(q))
}

// Recommends games from the categories you favorite / play most, excluding ones you've just played.
export function recommend(limit = 8, exclude = []) {
  const weights = {}
  const bump = (id, w) => { const g = GAMES.find((x) => x.id === id); if (g) g.categories.forEach((c, i) => { weights[c] = (weights[c] || 0) + w / (i + 1) }) }
  getFavorites().forEach((id) => bump(id, 3))
  getRecent().forEach((id, i) => bump(id, 2 / (i + 1)))
  const skip = new Set([...exclude, ...getRecent().slice(0, 3)])
  return GAMES.filter((g) => !skip.has(g.id))
    .map((g) => ({ g, s: g.categories.reduce((s, c) => s + (weights[c] || 0), 0) + g.rating * 0.3 + Math.random() * 0.4 }))
    .sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.g)
}

export function similar(game, limit = 6) {
  return GAMES.filter((g) => g.id !== game.id)
    .map((g) => ({ g, s: g.categories.filter((c) => game.categories.includes(c)).length * 10 + g.rating }))
    .sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.g)
}

export const formatPlays = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}K` : String(n))
