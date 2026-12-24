# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

NeonPlay Arcade: a React 19 + Vite 8 + Tailwind 4 site with original canvas games, plus an optional Express/SQLite accounts API in `server/`. Plain JavaScript (ESM), no TypeScript and no linter.

## Commands

Root and `server/` are separate npm packages with their own lockfiles; install in both.

```bash
npm install && npm run dev      # site only (guest mode)
npm run api                     # accounts API on :8787; run beside `npm run dev`, which proxies /api to it
npm run build                   # static site in dist/
npm run build:single            # one self-contained dist-single/index.html (MemoryRouter)
npm start                       # build, then serve dist/ + API from one Node process
npm run games:export            # regenerate server/games.json from the registry

cd server && npm install && npm test                                  # API tests (node:test, in-memory SQLite)
cd server && node --test --test-name-pattern="ratings" test/*.test.js # a single test
```

Only the API has automated tests. Check frontend and game changes with `npm run build` and in a browser.

Every push to `main` deploys `dist/` to GitHub Pages (`.github/workflows/pages.yml`). That deployment has no API, so it always runs in guest mode.

## Architecture

**Guest mode and account mode.** `src/services/arcade.js` is the single layer for persistence and the API. On `init()` it probes `/api/health`; if that fails, everything runs from localStorage (`arcade.*` keys). Every feature must work without a server. The UI reads favorites, recent, plays and bests synchronously from localStorage even when logged in: writes go to localStorage first and are then sent to the API. On login, guest data is imported once per username, then server favorites overwrite the local list. `src/services/storage.js` only re-exports `arcade.js`.

`arcade.js` has a small event bus (`user`, `achievements`, `storage`, `error`). React subscribes through `useStore(selector)` for local data and `useArcade()` (`src/context/ArcadeContext.jsx`) for session state and the auth modal.

**Game lifecycle.** `GamePage.jsx` lazy-loads the module through the registry entry's `load()`, calls `start(container, api)`, and remounts it for every run. It calls `recordPlay` and `reportScore` directly. `useGameSession` in the context file, and the wiring example in `ACCOUNTS.md`, are an alternative the site does not use.

**Shared code.** `shared/achievements.js` is imported by both browser and server: guests are evaluated locally, accounts on the server. Checks are pure functions of a `stats` object built in two places, `guestStats()` in `arcade.js` and `statsFor()` in `server/src/app.js`, so a new stat has to be added to both. Never rename a shipped achievement id.

`server/src/app.js` exports `createApp({ db, jwtSecret, games, now })`, which holds all routes and is what the tests use; `index.js` only reads env vars and listens. Tables are created with `CREATE TABLE IF NOT EXISTS` in `db.js` and there are no migrations, so changing an existing table needs explicit handling for existing databases. The API reference, env vars and known limitations are in `ACCOUNTS.md`.

**Routing.** The site uses `HashRouter` and Vite `base: './'` so it can be served from any path. Keep asset URLs relative.

## Adding a game

1. Create `src/games/<id>.js` with `export default function start(container, api)` that returns a cleanup function. Use `createGame(container, w, h)` from `engine.js` and return `() => g.destroy()`. Register listeners and timers with `g.on` and `g.timeout` so they are cleaned up.
2. Call `api.onScore(n)` during play and `api.onGameOver(score, { won, message })` exactly once. `score = null` means the run doesn't count (a lost timed puzzle, a two-player match).
3. Add an entry to `src/games/registry.js` (fields are documented at the top of the file; category ids come from `categories.js`). `scoring.order: 'asc'` means lower is better and affects local bests and leaderboards. `rating`, `plays` and `trend` are seed values, not real data.
4. Run `npm run games:export` and commit `server/games.json`. Otherwise the API rejects the new id with "Unknown game".

Games ship no asset files: graphics are drawn on canvas, sounds use `beep()`, and thumbnails are inline SVG in the registry's `art`. For touch, use pointer input or `touchButtons()`, which feeds the same key codes that `g.key()` reads.
