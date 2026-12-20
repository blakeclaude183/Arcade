// Arcade services: favorites, recently played, play counts, best scores,
// accounts, leaderboards, ratings and achievements.
//
// Drop-in replacement for src/services/storage.js: the sync storage functions
// (getFavorites, toggleFavorite, isFavorite, getRecent, addRecent, getPlays,
// getBest, setBest) keep their names and localStorage keys, so existing
// components keep working. Everything else is async and talks to the API
// when one is reachable, falling back to guest mode (localStorage only).
//
// API base: VITE_API_URL (e.g. "https://api.example.com"), default same origin.

import * as registryModule from '../games/registry.js';
import { ACHIEVEMENTS, ACHIEVEMENT_MAP, evaluateAchievements, publicAchievement } from '../../shared/achievements.js';

// works whether the registry is exported as `games`, `registry` or default
const registry = Object.values(registryModule).find(Array.isArray) ?? [];

const API = (import.meta.env?.VITE_API_URL ?? '').replace(/\/$/, '');
const K = {
  favorites: 'arcade.favorites',
  recent: 'arcade.recent',
  plays: 'arcade.plays',
  best: 'arcade.best',
  achievements: 'arcade.achievements', // { [id]: unlockedAt } guest-only
  scoresSubmitted: 'arcade.scoresSubmitted',
  imported: 'arcade.importedFor', // username whose guest data was already merged
};
const MAX_RECENT = 20;

// ---------------------------------------------------------------- utils
const gameById = new Map(registry.map((g) => [g.id, g]));
// registry entries have `categories` (array, first = primary); older shape had `category`
const gameCategories = (g) => (g ? g.categories ?? (g.category ? [g.category] : []) : []);
const scoreOrder = (id) => (gameById.get(id)?.scoring?.order === 'asc' ? 'asc' : 'desc');

function read(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked (private mode) - not fatal */
  }
  emit('storage', { key });
}

// tiny event bus: 'user', 'achievements', 'storage', 'error'
const listeners = new Map();
/** storage.js compatibility: fires whenever local arcade data changes. */
export const subscribe = (fn) => on('storage', fn);

export function on(event, fn) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(fn);
  if (event === 'achievements' && pendingAchievements.length) {
    const queued = pendingAchievements;
    pendingAchievements = [];
    queueMicrotask(() => fn(queued));
  }
  return () => listeners.get(event).delete(fn);
}
function emit(event, payload) {
  for (const fn of listeners.get(event) ?? []) {
    try {
      fn(payload);
    } catch (e) {
      console.error(e);
    }
  }
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function api(method, path, body) {
  let res;
  try {
    res = await fetch(API + path, {
      method,
      credentials: 'include',
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection.");
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON (e.g. static host returning index.html) */
  }
  if (!res.ok || data === null) throw new ApiError(res.status, data?.error ?? 'Server error');
  if (data.newAchievements?.length) announceAccount(data.newAchievements);
  return data;
}

// ---------------------------------------------------------------- session state
let state = { ready: false, online: false, user: null };
export const getState = () => state;
function setState(patch) {
  state = { ...state, ...patch };
  emit('user', state);
}

let initPromise = null;
/** Detects the backend and loads the logged-in user. Safe to call many times. */
export function init() {
  initPromise ??= (async () => {
    try {
      const health = await fetch(API + '/api/health', { credentials: 'include' });
      const ok = health.ok && (await health.json().catch(() => null))?.ok;
      if (!ok) throw new Error('no backend');
      const { user } = await api('GET', '/api/auth/me');
      setState({ ready: true, online: true, user });
      if (user) await syncAfterLogin(user);
    } catch {
      setState({ ready: true, online: false, user: null });
    }
    return state;
  })();
  return initPromise;
}

// ---------------------------------------------------------------- sync storage API (storage.js compatible)
export const getFavorites = () => read(K.favorites, []);
export const isFavorite = (id) => getFavorites().includes(id);
export function toggleFavorite(id) {
  const favs = getFavorites();
  const nowFav = !favs.includes(id);
  write(K.favorites, nowFav ? [id, ...favs] : favs.filter((f) => f !== id));
  if (state.user) {
    api(nowFav ? 'PUT' : 'DELETE', `/api/me/favorites/${encodeURIComponent(id)}`).catch(reportError);
  } else {
    checkGuestAchievements();
  }
  return nowFav;
}

export const getRecent = () => read(K.recent, []);
/** Adds to recently played and bumps the local play count (storage.js behaviour). */
export function addRecent(id) {
  write(K.recent, [id, ...getRecent().filter((r) => r !== id)].slice(0, MAX_RECENT));
  const plays = getPlays();
  write(K.plays, { ...plays, [id]: (plays[id] ?? 0) + 1 });
}

export const getPlays = () => read(K.plays, {});
export const getBest = (id) => (id === undefined ? read(K.best, {}) : read(K.best, {})[id]);
// order: 'desc' = higher is better, 'asc' = lower is better (defaults to the registry's).
export function setBest(id, score, order = scoreOrder(id)) {
  if (order === 'desc' && score <= 0) return false;
  const best = read(K.best, {});
  const cur = best[id];
  if (!(cur == null || (order === 'asc' ? score < cur : score > cur))) return false;
  write(K.best, { ...best, [id]: score });
  return true;
}

// ---------------------------------------------------------------- game lifecycle
/**
 * Call when a game starts. Updates recent + play counts locally, and tells the
 * server (counts toward "most played"/"trending" even for guests).
 */
export function recordPlay(gameId) {
  addRecent(gameId);
  if (state.online) api('POST', '/api/plays', { gameId }).catch(() => {});
  if (!state.user) checkGuestAchievements();
}

/**
 * Call when a run ends. Always updates the local best. When logged in, also
 * submits to the leaderboard.
 * @returns {Promise<{ isPersonalBest: boolean, personalBest: number, rank: number|null, submitted: boolean }>}
 */
export async function reportScore(gameId, score, meta = {}) {
  if (!Number.isFinite(score) || score < 0) return { isPersonalBest: false, personalBest: getBest(gameId) ?? null, rank: null, submitted: false };
  const localPB = setBest(gameId, score);
  write(K.scoresSubmitted, read(K.scoresSubmitted, 0) + 1);
  // a zero on a higher-is-better game isn't worth a leaderboard row
  const worthless = scoreOrder(gameId) === 'desc' && score <= 0;
  if (!state.user || worthless) {
    checkGuestAchievements();
    return { isPersonalBest: localPB, personalBest: getBest(gameId), rank: null, submitted: false };
  }
  try {
    const r = await api('POST', '/api/scores', { gameId, score, durationMs: meta.durationMs });
    return { isPersonalBest: r.isPersonalBest, personalBest: r.personalBest, rank: r.rank, submitted: true };
  } catch (e) {
    reportError(e);
    return { isPersonalBest: localPB, personalBest: getBest(gameId), rank: null, submitted: false };
  }
}

// ---------------------------------------------------------------- accounts
export async function register({ username, password, displayName }) {
  const { user } = await api('POST', '/api/auth/register', { username, password, displayName });
  setState({ user });
  await syncAfterLogin(user);
  return user;
}
export async function login({ username, password }) {
  const { user } = await api('POST', '/api/auth/login', { username, password });
  setState({ user });
  await syncAfterLogin(user);
  return user;
}
export async function logout() {
  await api('POST', '/api/auth/logout').catch(() => {});
  setState({ user: null });
}
export async function updateProfile(patch) {
  const { user } = await api('PATCH', '/api/me', patch);
  setState({ user });
  return user;
}
export const getProfile = (username) => api('GET', `/api/users/${encodeURIComponent(username)}`);

// On login: push guest data up once, then pull server favorites down so the
// local cache (which the UI reads synchronously) matches the account.
async function syncAfterLogin(user) {
  try {
    if (read(K.imported, null) !== user.username) {
      await api('POST', '/api/me/import', { favorites: getFavorites(), plays: getPlays(), best: read(K.best, {}) });
      write(K.imported, user.username);
    }
    const { favorites } = await api('GET', '/api/me/favorites');
    write(K.favorites, favorites);
  } catch (e) {
    reportError(e);
  }
}

// ---------------------------------------------------------------- leaderboards
export const getLeaderboard = (gameId, { period = 'all', limit = 25 } = {}) =>
  api('GET', `/api/leaderboards/${encodeURIComponent(gameId)}?period=${period}&limit=${limit}`);
export const getGlobalLeaderboard = ({ limit = 25 } = {}) => api('GET', `/api/leaderboards?limit=${limit}`);
/** { [gameId]: { plays, playsThisWeek, rating, ratingCount } } or {} when offline */
export async function getGameStats() {
  if (!state.online) return {};
  try {
    return (await api('GET', '/api/games/stats')).games;
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------- ratings + reviews
export const getRatings = (gameId, { page = 0 } = {}) => api('GET', `/api/ratings/${encodeURIComponent(gameId)}?page=${page}`);
export function rateGame(gameId, stars, review = '') {
  if (!state.user) return Promise.reject(new ApiError(401, 'Log in to rate games'));
  return api('PUT', `/api/ratings/${encodeURIComponent(gameId)}`, { stars, review });
}
export const deleteRating = (gameId) => api('DELETE', `/api/ratings/${encodeURIComponent(gameId)}`);

// ---------------------------------------------------------------- achievements
/** All achievements with unlockedAt (null if locked) for the current player. */
export async function getAchievements() {
  if (state.user) return (await api('GET', '/api/achievements')).achievements;
  const mine = read(K.achievements, {});
  return ACHIEVEMENTS.map((a) => ({ ...publicAchievement(a), unlockedAt: mine[a.id] ?? null }));
}

function guestStats() {
  const plays = getPlays();
  const ids = Object.keys(plays);
  const categories = new Set(ids.flatMap((id) => gameCategories(gameById.get(id))));
  return {
    totalPlays: Object.values(plays).reduce((a, n) => a + n, 0),
    distinctGames: ids.length,
    categoriesPlayed: [...categories],
    playsByGame: plays,
    scoresSubmitted: read(K.scoresSubmitted, 0),
    bestScores: read(K.best, {}),
    ratingsCount: 0,
    reviewsCount: 0,
    favoritesCount: getFavorites().length,
    topRanks: 0,
  };
}

function checkGuestAchievements() {
  const mine = read(K.achievements, {});
  const fresh = evaluateAchievements(guestStats(), Object.keys(mine), { guest: true });
  if (!fresh.length) return;
  const t = Date.now();
  for (const id of fresh) mine[id] = t;
  write(K.achievements, mine);
  announce(fresh.map((id) => publicAchievement(ACHIEVEMENT_MAP[id])));
}

// Achievements unlocked before the toast component subscribes (e.g. the play
// recorded on first render) are queued and delivered on subscribe.
let pendingAchievements = [];
function announce(list) {
  if (listeners.get('achievements')?.size) emit('achievements', list);
  else pendingAchievements.push(...list);
}
// Server unlocks after signing in often repeat ones already celebrated as a
// guest on this device. Only toast the genuinely new ones.
function announceAccount(list) {
  const seen = read(K.achievements, {});
  const fresh = list.filter((a) => !seen[a.id]);
  if (!fresh.length) return;
  const t = Date.now();
  for (const a of fresh) seen[a.id] = t;
  write(K.achievements, seen);
  announce(fresh);
}

function reportError(e) {
  emit('error', e);
}
