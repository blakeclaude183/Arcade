export const CATEGORIES = [
  { id: 'action', name: 'Action', icon: '⚡', color: '#f43f5e', blurb: 'Fast reflexes, nonstop chaos.' },
  { id: 'adventure', name: 'Adventure', icon: '🗺️', color: '#fb923c', blurb: 'Explore, loot, survive.' },
  { id: 'racing', name: 'Racing', icon: '🏁', color: '#facc15', blurb: 'Pedal to the metal.' },
  { id: 'shooting', name: 'Shooting', icon: '🎯', color: '#ef4444', blurb: 'Aim, fire, repeat.' },
  { id: 'puzzle', name: 'Puzzle', icon: '🧩', color: '#22d3ee', blurb: 'Bend your brain into shape.' },
  { id: 'strategy', name: 'Strategy', icon: '♟️', color: '#818cf8', blurb: 'Outthink the opponent.' },
  { id: 'sports', name: 'Sports', icon: '🏀', color: '#f97316', blurb: 'Score big, no gym required.' },
  { id: 'multiplayer', name: 'Multiplayer', icon: '👥', color: '#ec4899', blurb: 'Play with a friend on one device.' },
  { id: 'arcade', name: 'Arcade', icon: '🕹️', color: '#a855f7', blurb: 'Coin-op energy, zero coins.' },
  { id: 'simulation', name: 'Simulation', icon: '🚀', color: '#14b8a6', blurb: 'Physics and systems to master.' },
  { id: 'platformer', name: 'Platformer', icon: '🦘', color: '#84cc16', blurb: 'Jump, flip, don\'t fall.' },
  { id: 'horror', name: 'Horror', icon: '👻', color: '#64748b', blurb: 'Lights off. Headphones on.' },
  { id: 'brain', name: 'Brain', icon: '🧠', color: '#e879f9', blurb: 'Train memory and speed.' },
  { id: 'casual', name: 'Casual', icon: '🎈', color: '#39ff14', blurb: 'Quick fun, one-hand play.' },
  { id: 'classic', name: 'Classic', icon: '👾', color: '#38bdf8', blurb: 'Timeless mechanics, neon makeover.' },
]

export const categoryById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))
