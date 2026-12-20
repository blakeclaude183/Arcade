# Arcade accounts, leaderboards, ratings & achievements (v0.1)

Backend + React pieces for the arcade site. Works in two modes:

* **Guest mode (no server):** favorites, recently played, play counts, personal bests and
  achievements live in localStorage. The site still works as a static file.
* **Account mode (server reachable at `/api`):** optional sign-up/login, public profiles,
  global + per-game leaderboards (today / week / all time), 1–5 star ratings with reviews,
  server-side achievements. Guest data is merged into the account on first login.

## Layout (already integrated into this repo)

```
shared/achievements.js     achievement definitions, used by BOTH server and browser
server/                    Node 20+ / Express 5 / SQLite (better-sqlite3) API
  src/app.js               all routes      src/db.js  schema      src/index.js  entry
  scripts/export-games.mjs writes server/games.json from src/games/registry.js
  test/api.test.js         `npm test`
src/ (integrated)
  services/arcade.js       replaces services/storage.js (same function names + localStorage keys)
  context/ArcadeContext.jsx  <ArcadeProvider>, useArcade(), useGameSession(), useLocalArcadeData()
  components/              UserMenu, AuthModal, LeaderboardPanel, RatingPanel, GameOverBanner,
                           AchievementToasts, AchievementGrid, useAsync
  pages/                   ProfilePage (/u/:username), LeaderboardsPage (/leaderboards),
                           AchievementsPage (/achievements)
```

`arcade.js` imports `../games/registry.js` (any array export) and `../../shared/achievements.js`.

## Wiring it into the site

```jsx
// main.jsx
<HashRouter><ArcadeProvider><App /></ArcadeProvider></HashRouter>

// Navbar
<UserMenu />

// Routes
<Route path="/leaderboards" element={<LeaderboardsPage games={games} />} />
<Route path="/achievements" element={<AchievementsPage />} />
<Route path="/u/:username" element={<ProfilePage games={games} />} />

// GamePage.jsx
const session = useGameSession(game.id);   // records the play on mount
useEffect(() => mod.start(el.current, { onGameOver: session.onGameOver, onScore: session.onScore }), [...]);
{session.result && <GameOverBanner {...session.result} label={game.scoring?.label} onPlayAgain={restartGame} />}
<LeaderboardPanel gameId={game.id} label={game.scoring?.label} refreshKey={session.result?.score} />
<RatingPanel gameId={game.id} />
```

When the player restarts inside the page, call `session.restart()` so the play is counted.

## Running

```bash
cd server && npm install
npm run dev                     # API on http://localhost:8787, DB at server/data/arcade.db
# in the site: add to vite.config.js -> server: { proxy: { '/api': 'http://localhost:8787' } }
npm test                        # API tests
```

Env vars: `PORT`, `DB_PATH`, `JWT_SECRET` (required when `NODE_ENV=production`),
`GAMES_FILE` (catalog from `export-games.mjs`; validates ids, gives categories + asc/desc sort,
optional `maxScore` cap per game), `STATIC_DIR` (serve the built site from the same origin, so
cookies need no CORS setup). `VITE_API_URL` on the frontend if the API is on another origin
(then you'd also need CORS + `SameSite=None` cookies; not set up yet, same-origin is simpler).

## API

| Method | Path | Auth | |
|---|---|---|---|
| POST | /api/auth/register `{username,password,displayName?}` | | sets httpOnly cookie |
| POST | /api/auth/login, /api/auth/logout; GET /api/auth/me | | |
| GET | /api/users/:username | | profile, stats, achievements, recent, favorites |
| PATCH | /api/me `{displayName,avatar,bio}` | ✓ | |
| POST | /api/plays `{gameId}` | optional | counts toward most played/trending |
| GET | /api/games/stats | | per game: plays, playsThisWeek, rating, ratingCount |
| POST | /api/scores `{gameId,score,durationMs?}` | ✓ | returns rank, personalBest, newAchievements |
| GET | /api/leaderboards/:gameId?period=day\|week\|all&limit= | | |
| GET | /api/leaderboards | | top players by achievement points |
| GET/PUT/DELETE | /api/ratings/:gameId `{stars,review}` | PUT/DELETE ✓ | |
| GET | /api/me/favorites; PUT/DELETE /api/me/favorites/:gameId | ✓ | |
| GET | /api/achievements | | all, with unlockedAt for you |
| POST | /api/me/import `{favorites,plays,best}` | ✓ | guest → account merge |

## Adding achievements

Append to `shared/achievements.js`. Each is `{ id, title, description, icon, points, check(stats) }`.
Never rename an `id` once shipped.

## Honest limitations (v0.1)

* **Scores can be faked.** Any browser game that reports its own score can be cheated by
  someone with devtools. There's rate limiting, `maxScore` caps and validation, not real
  anti-cheat. Fine for a hobby arcade; don't put prizes on it.
* Guest bests imported on first login are trusted too.
* Rate limiter is in-memory (single server process).
* No password reset or email (no email collected). No moderation tools for reviews yet.
* SQLite needs a persistent disk. Free tiers without one (e.g. Render free) wipe it.
