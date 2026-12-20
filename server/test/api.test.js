import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';

let server, base;
const games = [
  { id: 'snake', categories: ['arcade', 'classic'], scoring: { order: 'desc' }, maxScore: 100000 },
  { id: 'speed-maze', category: 'puzzle', scoring: { order: 'asc' } },
  { id: 'tank-duel', category: 'shooting' },
];

before(async () => {
  const app = createApp({ db: openDb(':memory:'), jwtSecret: 'test-secret-test-secret', games });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

function client() {
  let cookie = '';
  return async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: res.status, body: await res.json() };
  };
}

test('register, login, me, logout', async () => {
  const c = client();
  let r = await c('POST', '/api/auth/register', { username: 'ab', password: 'short' });
  assert.equal(r.status, 400);
  r = await c('POST', '/api/auth/register', { username: 'blaster', password: 'hunter22hunter', displayName: 'Blaster' });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.displayName, 'Blaster');
  assert.equal(r.body.user.password_hash, undefined);
  r = await c('GET', '/api/auth/me');
  assert.equal(r.body.user.username, 'blaster');
  r = await c('POST', '/api/auth/register', { username: 'BLASTER', password: 'hunter22hunter' });
  assert.equal(r.status, 409, 'usernames are case-insensitive');
  await c('POST', '/api/auth/logout');
  r = await c('GET', '/api/auth/me');
  assert.equal(r.body.user, null);
  r = await c('POST', '/api/auth/login', { username: 'blaster', password: 'wrongwrong' });
  assert.equal(r.status, 401);
  r = await c('POST', '/api/auth/login', { username: 'nobody', password: 'wrongwrong' });
  assert.equal(r.status, 401);
  r = await c('POST', '/api/auth/login', { username: 'Blaster', password: 'hunter22hunter' });
  assert.equal(r.status, 200);
});

test('scores, leaderboards, ranks, asc games, achievements', async () => {
  const a = client(), b = client(), anon = client();
  await a('POST', '/api/auth/register', { username: 'alice', password: 'password123' });
  await b('POST', '/api/auth/register', { username: 'bob', password: 'password123' });

  let r = await anon('POST', '/api/scores', { gameId: 'snake', score: 10 });
  assert.equal(r.status, 401);
  r = await a('POST', '/api/scores', { gameId: 'nope', score: 10 });
  assert.equal(r.status, 404);
  r = await a('POST', '/api/scores', { gameId: 'snake', score: 999999 });
  assert.equal(r.status, 422, 'maxScore enforced');
  r = await a('POST', '/api/scores', { gameId: 'snake', score: -1 });
  assert.equal(r.status, 400);

  r = await a('POST', '/api/plays', { gameId: 'snake' });
  assert.ok(r.body.newAchievements.some((x) => x.id === 'first-play'));
  r = await a('POST', '/api/scores', { gameId: 'snake', score: 120 });
  assert.equal(r.status, 201);
  assert.equal(r.body.rank, 1);
  assert.equal(r.body.isPersonalBest, true);
  const ids = r.body.newAchievements.map((x) => x.id);
  assert.ok(ids.includes('first-score') && ids.includes('champion'));

  r = await b('POST', '/api/scores', { gameId: 'snake', score: 300 });
  assert.equal(r.body.rank, 1);
  r = await a('POST', '/api/scores', { gameId: 'snake', score: 50 });
  assert.equal(r.body.isPersonalBest, false);
  assert.equal(r.body.personalBest, 120);
  assert.equal(r.body.rank, 2);

  r = await a('GET', '/api/leaderboards/snake');
  assert.deepEqual(r.body.entries.map((e) => [e.username, e.score]), [['bob', 300], ['alice', 120]]);
  assert.deepEqual(r.body.me, { score: 120, rank: 2 });

  // lower is better
  await a('POST', '/api/scores', { gameId: 'speed-maze', score: 40 });
  await b('POST', '/api/scores', { gameId: 'speed-maze', score: 25 });
  r = await anon('GET', '/api/leaderboards/speed-maze?period=week');
  assert.equal(r.body.order, 'asc');
  assert.deepEqual(r.body.entries.map((e) => e.username), ['bob', 'alice']);

  r = await anon('GET', '/api/leaderboards');
  assert.ok(r.body.entries.length >= 2);
  assert.ok(r.body.entries[0].points > 0);
});

test('ratings, reviews, favorites, profile, import', async () => {
  const c = client(), anon = client();
  await c('POST', '/api/auth/register', { username: 'carol', password: 'password123' });
  let r = await c('PUT', '/api/ratings/snake', { stars: 6 });
  assert.equal(r.status, 400);
  r = await c('PUT', '/api/ratings/snake', { stars: 4, review: '  Pretty <b>sick</b>  ' });
  assert.equal(r.body.average, 4);
  assert.equal(r.body.mine.stars, 4);
  assert.ok(r.body.newAchievements.some((x) => x.id === 'critic'));
  r = await c('PUT', '/api/ratings/snake', { stars: 5, review: 'Changed my mind' });
  assert.equal(r.body.count, 1, 'one rating per user, updates in place');
  r = await anon('GET', '/api/ratings/snake');
  assert.equal(r.body.average, 5);
  assert.equal(r.body.reviews[0].review, 'Changed my mind');
  assert.deepEqual(r.body.distribution, [0, 0, 0, 0, 1]);

  r = await c('PUT', '/api/me/favorites/tank-duel');
  r = await c('GET', '/api/me/favorites');
  assert.deepEqual(r.body.favorites, ['tank-duel']);
  await c('DELETE', '/api/me/favorites/tank-duel');
  r = await c('GET', '/api/me/favorites');
  assert.deepEqual(r.body.favorites, []);

  r = await c('POST', '/api/me/import', {
    favorites: ['snake', 'tank-duel', 'bogus', '../etc'],
    plays: { snake: 3, 'speed-maze': 2, 'tank-duel': 1 },
    best: { snake: 77, 'tank-duel': 'NaN' },
  });
  assert.equal(r.status, 200);
  r = await c('PATCH', '/api/me', { displayName: 'Carol the Great', bio: 'hi', avatar: '👾' });
  assert.equal(r.body.user.displayName, 'Carol the Great');
  r = await anon('GET', '/api/users/carol');
  assert.equal(r.body.stats.totalPlays, 6);
  assert.equal(r.body.stats.distinctGames, 3);
  assert.deepEqual(r.body.stats.categoriesPlayed.sort(), ['arcade', 'classic', 'puzzle', 'shooting']);
  assert.equal(r.body.stats.bestScores.snake, 77);
  assert.equal(r.body.favorites.length, 2);
  assert.ok(r.body.stats.achievementPoints > 0);

  r = await anon('GET', '/api/games/stats');
  assert.equal(r.body.games.snake.rating, 5);

  r = await anon('GET', '/api/achievements');
  assert.ok(r.body.achievements.every((a) => a.unlockedAt === null && !('check' in a)));
  r = await anon('GET', '/api/users/ghost');
  assert.equal(r.status, 404);
  r = await anon('GET', '/api/nope');
  assert.equal(r.status, 404);
});

test('rejects malformed json without crashing', async () => {
  const res = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad' });
  assert.equal(res.status, 400);
});
