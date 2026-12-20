# NeonPlay Arcade

React 19 + Vite 8 + Tailwind 4 + react-router 7. 23 original canvas games, no assets.

```
npm install
npm run dev            # local dev server
npm run build          # static build in dist/ (HashRouter, deploy anywhere)
npm run build:single   # one self-contained dist-single/index.html (MemoryRouter, used for the hosted preview)
```

## Live site
Every push to `main` deploys to GitHub Pages via `.github/workflows/pages.yml`: https://blakeclaude183.github.io/Arcade/
(One-time setup: repo Settings → Pages → Source: GitHub Actions.) The static site runs accounts in guest mode; shared accounts need the server hosted.

## Adding a game
1. Create `src/games/<id>.js` exporting `default function start(container, api)` that returns a cleanup function.
   Use `createGame(container, width, height)` from `engine.js` for a scaled canvas, input, loop, particles and sounds.
   Call `api.onScore(n)` while playing and `api.onGameOver(score, { won, message })` once at the end
   (`score = null` means the run doesn't count).
2. Add one entry to `src/games/registry.js` (id, title, categories, description, instructions, controls, art, load...).
That's it: the game shows up in search, categories, trending, recommendations and gets its own page.

## Accounts, leaderboards, ratings, achievements
Optional. Without the API the site runs in guest mode (everything saved in localStorage), so static and single-file builds just work.
```
npm run api            # terminal 1: accounts API on :8787 (Node 20+, SQLite in server/data/)
npm run dev            # terminal 2: Vite proxies /api to it
npm start              # production-style: build, then serve dist/ + API from one Node process
npm run games:export   # after adding games: refresh server/games.json (validates ids, categories, asc/desc)
```
Details, API list and limitations: `ACCOUNTS.md`. Persistence lives in `src/services/arcade.js`
(`storage.js` re-exports it). Achievements are defined in `shared/achievements.js`.
GamePage still fires `arcade:gamestart` / `arcade:gameover` window events.
