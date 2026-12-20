// Achievement definitions, shared by the server (authoritative for accounts)
// and the browser (guest mode). Pure functions of a `stats` object:
// {
//   totalPlays, distinctGames, categoriesPlayed: string[],
//   scoresSubmitted, bestScores: { [gameId]: number },
//   ratingsCount, reviewsCount, favoritesCount,
//   topRanks: number   // how many games the user is currently #1 on (accounts only)
//   playsByGame: { [gameId]: number }
// }
// To add one: append an object. Keep ids stable forever (they are stored).

export const ACHIEVEMENTS = [
  { id: 'first-play', title: 'Insert Coin', description: 'Play your first game.', icon: '🪙', points: 5,
    check: (s) => s.totalPlays >= 1 },
  { id: 'plays-25', title: 'Regular', description: 'Play 25 games.', icon: '🎮', points: 10,
    check: (s) => s.totalPlays >= 25 },
  { id: 'plays-100', title: 'No Life', description: 'Play 100 games.', icon: '🔥', points: 25,
    check: (s) => s.totalPlays >= 100 },
  { id: 'plays-500', title: 'Arcade Legend', description: 'Play 500 games.', icon: '👑', points: 50,
    check: (s) => s.totalPlays >= 500 },
  { id: 'explorer-5', title: 'Explorer', description: 'Try 5 different games.', icon: '🧭', points: 10,
    check: (s) => s.distinctGames >= 5 },
  { id: 'explorer-15', title: 'Globetrotter', description: 'Try 15 different games.', icon: '🗺️', points: 25,
    check: (s) => s.distinctGames >= 15 },
  { id: 'categories-5', title: 'Genre Hopper', description: 'Play games from 5 categories.', icon: '🎲', points: 15,
    check: (s) => (s.categoriesPlayed || []).length >= 5 },
  { id: 'categories-10', title: 'Jack of All Trades', description: 'Play games from 10 categories.', icon: '🃏', points: 30,
    check: (s) => (s.categoriesPlayed || []).length >= 10 },
  { id: 'devoted-20', title: 'Devoted', description: 'Play the same game 20 times.', icon: '💜', points: 15,
    check: (s) => Object.values(s.playsByGame || {}).some((n) => n >= 20) },
  { id: 'first-score', title: 'On the Board', description: 'Submit your first score.', icon: '📈', points: 5,
    check: (s) => s.scoresSubmitted >= 1 },
  { id: 'scores-50', title: 'Grinder', description: 'Finish 50 scored runs.', icon: '⚙️', points: 20,
    check: (s) => s.scoresSubmitted >= 50 },
  { id: 'critic', title: 'Critic', description: 'Rate a game.', icon: '⭐', points: 5,
    check: (s) => s.ratingsCount >= 1 },
  { id: 'reviewer-5', title: 'Pundit', description: 'Write 5 reviews.', icon: '📝', points: 15,
    check: (s) => s.reviewsCount >= 5 },
  { id: 'collector', title: 'Collector', description: 'Favorite 5 games.', icon: '❤️', points: 10,
    check: (s) => s.favoritesCount >= 5 },
  { id: 'champion', title: 'Champion', description: 'Hold the #1 spot on any leaderboard.', icon: '🏆', points: 40,
    accountOnly: true, check: (s) => (s.topRanks || 0) >= 1 },
  { id: 'champion-5', title: 'Dynasty', description: 'Hold #1 on 5 leaderboards at once.', icon: '💎', points: 100,
    accountOnly: true, check: (s) => (s.topRanks || 0) >= 5 },
];

export const ACHIEVEMENT_MAP = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

/** Returns ids of achievements satisfied by `stats` that are not in `unlocked`. */
export function evaluateAchievements(stats, unlocked = [], { guest = false } = {}) {
  const have = new Set(unlocked);
  return ACHIEVEMENTS.filter((a) => !have.has(a.id) && !(guest && a.accountOnly) && safe(a, stats)).map((a) => a.id);
}

function safe(a, stats) {
  try { return Boolean(a.check(stats)); } catch { return false; }
}

/** Public shape (no functions) for sending over the wire. */
export function publicAchievement(a) {
  const { check, ...rest } = a;
  return rest;
}
