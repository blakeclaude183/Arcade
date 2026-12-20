import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_MAP,
  evaluateAchievements,
  publicAchievement,
} from '../../shared/achievements.js';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const USERNAME = /^[A-Za-z0-9_]{3,20}$/;
const COOKIE = 'arcade_session';
const DAY = 86_400_000;
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * @param {object} opts
 * @param {import('better-sqlite3').Database} opts.db
 * @param {string} opts.jwtSecret
 * @param {Array<{id:string,categories?:string[],category?:string,scoring?:{order?:'asc'|'desc'},maxScore?:number}>} [opts.games]
 *        Optional catalog. When given, unknown game ids are rejected and
 *        categories / sort order come from here. When omitted, any slug is accepted.
 * @param {boolean} [opts.secureCookies]
 */
export function createApp({ db, jwtSecret, games = null, secureCookies = false, now = () => Date.now() }) {
  if (!jwtSecret || jwtSecret.length < 16) throw new Error('jwtSecret must be at least 16 chars');
  const catalog = games ? new Map(games.map((g) => [g.id, g])) : null;

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());

  // ---------- helpers ----------
  const gameInfo = (id) => catalog?.get(id) ?? { id };
  const order = (id) => (gameInfo(id).scoring?.order === 'asc' ? 'asc' : 'desc');

  function requireGame(id) {
    if (typeof id !== 'string' || !SLUG.test(id) || id.length > 64) throw new HttpError(400, 'Invalid game id');
    if (catalog && !catalog.has(id)) throw new HttpError(404, 'Unknown game');
    return id;
  }

  function issue(res, user) {
    const token = jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: '30d' });
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: secureCookies,
      maxAge: 30 * DAY,
      path: '/',
    });
  }

  const getUserById = db.prepare('SELECT * FROM users WHERE id = ?');
  const getUserByName = db.prepare('SELECT * FROM users WHERE username = ?');

  function auth(req, _res, next) {
    const token = req.cookies?.[COOKIE];
    if (token) {
      try {
        const { sub } = jwt.verify(token, jwtSecret);
        req.user = getUserById.get(sub) ?? null;
      } catch {
        req.user = null;
      }
    }
    next();
  }
  app.use(auth);

  const requireUser = (req, _res, next) => (req.user ? next() : next(new HttpError(401, 'Log in first')));

  // tiny fixed-window rate limiter (per IP + bucket). Good enough for one process.
  const hits = new Map();
  function limit(bucket, max, windowMs) {
    return (req, _res, next) => {
      const key = `${bucket}:${req.user?.id ?? req.ip}`;
      const t = now();
      const h = hits.get(key);
      if (!h || t - h.start > windowMs) hits.set(key, { start: t, n: 1 });
      else if (++h.n > max) return next(new HttpError(429, 'Slow down'));
      next();
    };
  }

  function publicUser(u) {
    return { id: u.id, username: u.username, displayName: u.display_name, avatar: u.avatar, bio: u.bio, createdAt: u.created_at };
  }

  // ---------- stats + achievements ----------
  function statsFor(userId) {
    const plays = db.prepare('SELECT game_id, count FROM plays WHERE user_id = ?').all(userId);
    const playsByGame = Object.fromEntries(plays.map((p) => [p.game_id, p.count]));
    const categories = new Set(
      plays.flatMap((p) => {
        const g = gameInfo(p.game_id);
        return g.categories ?? (g.category ? [g.category] : []);
      }),
    );
    const scoresSubmitted = db.prepare('SELECT COUNT(*) n FROM scores WHERE user_id = ?').get(userId).n;
    const r = db.prepare("SELECT COUNT(*) n, SUM(review <> '') rv FROM ratings WHERE user_id = ?").get(userId);
    const favoritesCount = db.prepare('SELECT COUNT(*) n FROM favorites WHERE user_id = ?').get(userId).n;
    const bestScores = {};
    for (const g of db.prepare('SELECT DISTINCT game_id FROM scores WHERE user_id = ?').all(userId)) {
      bestScores[g.game_id] = personalBest(userId, g.game_id);
    }
    const topRanks = Object.keys(bestScores).filter((g) => leaderTop(g) === userId).length;
    return {
      totalPlays: plays.reduce((a, p) => a + p.count, 0),
      distinctGames: plays.length,
      categoriesPlayed: [...categories],
      playsByGame,
      scoresSubmitted,
      bestScores,
      ratingsCount: r.n,
      reviewsCount: r.rv ?? 0,
      favoritesCount,
      topRanks,
    };
  }

  function personalBest(userId, gameId) {
    const fn = order(gameId) === 'asc' ? 'MIN' : 'MAX';
    return db.prepare(`SELECT ${fn}(score) s FROM scores WHERE user_id = ? AND game_id = ?`).get(userId, gameId).s;
  }

  function leaderTop(gameId) {
    const dir = order(gameId) === 'asc' ? 'ASC' : 'DESC';
    const row = db
      .prepare(`SELECT user_id FROM scores WHERE game_id = ? ORDER BY score ${dir}, created_at ASC LIMIT 1`)
      .get(gameId);
    return row?.user_id;
  }

  const insertAch = db.prepare('INSERT OR IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) VALUES (?, ?, ?)');
  function unlockNew(userId) {
    const have = db.prepare('SELECT achievement_id FROM user_achievements WHERE user_id = ?').all(userId).map((r) => r.achievement_id);
    const fresh = evaluateAchievements(statsFor(userId), have);
    const t = now();
    for (const id of fresh) insertAch.run(userId, id, t);
    return fresh.map((id) => publicAchievement(ACHIEVEMENT_MAP[id]));
  }

  function recordPlay(userId, gameId) {
    const t = now();
    db.prepare(
      `INSERT INTO game_play_log (game_id, day, count) VALUES (?, ?, 1)
       ON CONFLICT(game_id, day) DO UPDATE SET count = count + 1`,
    ).run(gameId, new Date(t).toISOString().slice(0, 10));
    if (userId) {
      db.prepare(
        `INSERT INTO plays (user_id, game_id, count, last_played_at) VALUES (?, ?, 1, ?)
         ON CONFLICT(user_id, game_id) DO UPDATE SET count = count + 1, last_played_at = excluded.last_played_at`,
      ).run(userId, gameId, t);
    }
  }

  function rankOf(gameId, userId, best) {
    const cmp = order(gameId) === 'asc' ? '<' : '>';
    const fn = order(gameId) === 'asc' ? 'MIN' : 'MAX';
    const better = db
      .prepare(
        `SELECT COUNT(*) n FROM (SELECT user_id, ${fn}(score) b FROM scores WHERE game_id = ? GROUP BY user_id)
         WHERE b ${cmp} ? AND user_id <> ?`,
      )
      .get(gameId, best, userId).n;
    return better + 1;
  }

  // ---------- routes: auth ----------
  const wrap = (fn) => (req, res, next) => {
    try {
      const out = fn(req, res);
      if (out && typeof out.then === 'function') out.catch(next);
    } catch (e) {
      next(e);
    }
  };

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.post(
    '/api/auth/register',
    limit('register', 10, 60 * 60_000),
    wrap(async (req, res) => {
      const { username, password, displayName } = req.body ?? {};
      if (typeof username !== 'string' || !USERNAME.test(username))
        throw new HttpError(400, 'Username must be 3-20 letters, numbers or underscores');
      if (typeof password !== 'string' || password.length < 8 || password.length > 200)
        throw new HttpError(400, 'Password must be at least 8 characters');
      if (getUserByName.get(username)) throw new HttpError(409, 'Username taken');
      const hash = await bcrypt.hash(password, 10);
      const name = cleanText(displayName, 30) || username;
      const info = db
        .prepare('INSERT INTO users (username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?)')
        .run(username, name, hash, now());
      const user = getUserById.get(info.lastInsertRowid);
      issue(res, user);
      res.status(201).json({ user: publicUser(user) });
    }),
  );

  app.post(
    '/api/auth/login',
    limit('login', 20, 15 * 60_000),
    wrap(async (req, res) => {
      const { username, password } = req.body ?? {};
      const user = typeof username === 'string' ? getUserByName.get(username) : null;
      // always run bcrypt so timing doesn't reveal whether the user exists
      const ok = await bcrypt.compare(String(password ?? ''), user?.password_hash ?? DUMMY_HASH);
      if (!user || !ok) throw new HttpError(401, 'Wrong username or password');
      issue(res, user);
      res.json({ user: publicUser(user) });
    }),
  );

  app.post('/api/auth/logout', (_req, res) => {
    res.clearCookie(COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => res.json({ user: req.user ? publicUser(req.user) : null }));

  // ---------- routes: profiles ----------
  app.patch(
    '/api/me',
    requireUser,
    wrap((req, res) => {
      const { displayName, avatar, bio } = req.body ?? {};
      const u = req.user;
      const next = {
        display_name: displayName !== undefined ? cleanText(displayName, 30) || u.username : u.display_name,
        avatar: avatar !== undefined ? cleanText(avatar, 8) || '🕹️' : u.avatar,
        bio: bio !== undefined ? cleanText(bio, 280) : u.bio,
      };
      db.prepare('UPDATE users SET display_name = ?, avatar = ?, bio = ? WHERE id = ?').run(next.display_name, next.avatar, next.bio, u.id);
      res.json({ user: publicUser(getUserById.get(u.id)) });
    }),
  );

  app.get(
    '/api/users/:username',
    wrap((req, res) => {
      const u = getUserByName.get(req.params.username);
      if (!u) throw new HttpError(404, 'No such player');
      const stats = statsFor(u.id);
      const achievements = db
        .prepare('SELECT achievement_id id, unlocked_at unlockedAt FROM user_achievements WHERE user_id = ? ORDER BY unlocked_at DESC')
        .all(u.id)
        .filter((a) => ACHIEVEMENT_MAP[a.id])
        .map((a) => ({ ...publicAchievement(ACHIEVEMENT_MAP[a.id]), unlockedAt: a.unlockedAt }));
      const recent = db
        .prepare('SELECT game_id gameId, count, last_played_at lastPlayedAt FROM plays WHERE user_id = ? ORDER BY last_played_at DESC LIMIT 10')
        .all(u.id);
      const favorites = db.prepare('SELECT game_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC').all(u.id).map((r) => r.game_id);
      res.json({
        user: publicUser(u),
        stats: { ...stats, achievementPoints: achievements.reduce((a, x) => a + x.points, 0) },
        achievements,
        recent,
        favorites,
      });
    }),
  );

  // ---------- routes: plays ----------
  app.post(
    '/api/plays',
    limit('plays', 120, 60_000),
    wrap((req, res) => {
      const gameId = requireGame(req.body?.gameId);
      recordPlay(req.user?.id, gameId);
      res.json({ newAchievements: req.user ? unlockNew(req.user.id) : [] });
    }),
  );

  app.get(
    '/api/me/recent',
    requireUser,
    wrap((req, res) => {
      res.json({
        recent: db
          .prepare('SELECT game_id gameId, count, last_played_at lastPlayedAt FROM plays WHERE user_id = ? ORDER BY last_played_at DESC LIMIT 20')
          .all(req.user.id),
      });
    }),
  );

  // per-game aggregate stats: plays (all time + 7 days), rating avg/count
  app.get(
    '/api/games/stats',
    wrap((_req, res) => {
      const since = new Date(now() - 7 * DAY).toISOString().slice(0, 10);
      const out = {};
      for (const r of db.prepare('SELECT game_id, SUM(count) total, SUM(CASE WHEN day >= ? THEN count ELSE 0 END) week FROM game_play_log GROUP BY game_id').all(since))
        out[r.game_id] = { plays: r.total, playsThisWeek: r.week, rating: null, ratingCount: 0 };
      for (const r of db.prepare('SELECT game_id, AVG(stars) avg, COUNT(*) n FROM ratings GROUP BY game_id').all()) {
        out[r.game_id] ??= { plays: 0, playsThisWeek: 0 };
        out[r.game_id].rating = Math.round(r.avg * 10) / 10;
        out[r.game_id].ratingCount = r.n;
      }
      res.json({ games: out });
    }),
  );

  // ---------- routes: scores + leaderboards ----------
  app.post(
    '/api/scores',
    requireUser,
    limit('scores', 30, 60_000),
    wrap((req, res) => {
      const gameId = requireGame(req.body?.gameId);
      const score = Number(req.body?.score);
      if (!Number.isFinite(score) || score < 0) throw new HttpError(400, 'Score must be a non-negative number');
      const max = gameInfo(gameId).maxScore;
      if (max != null && score > max) throw new HttpError(422, 'Score is above what this game allows');
      const duration = req.body?.durationMs == null ? null : Math.max(0, Math.round(Number(req.body.durationMs)) || 0);
      const prevBest = personalBest(req.user.id, gameId);
      db.prepare('INSERT INTO scores (user_id, game_id, score, duration_ms, created_at) VALUES (?, ?, ?, ?, ?)').run(req.user.id, gameId, score, duration, now());
      const best = personalBest(req.user.id, gameId);
      res.status(201).json({
        personalBest: best,
        isPersonalBest: prevBest == null || best !== prevBest,
        rank: rankOf(gameId, req.user.id, best),
        newAchievements: unlockNew(req.user.id),
      });
    }),
  );

  app.get(
    '/api/leaderboards/:gameId',
    wrap((req, res) => {
      const gameId = requireGame(req.params.gameId);
      const period = ['day', 'week', 'all'].includes(req.query.period) ? req.query.period : 'all';
      const limitN = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
      const since = period === 'day' ? now() - DAY : period === 'week' ? now() - 7 * DAY : 0;
      const asc = order(gameId) === 'asc';
      const rows = db
        .prepare(
          `SELECT u.username, u.display_name displayName, u.avatar, ${asc ? 'MIN' : 'MAX'}(s.score) score, MIN(s.created_at) achievedAt
           FROM scores s JOIN users u ON u.id = s.user_id
           WHERE s.game_id = ? AND s.created_at >= ?
           GROUP BY s.user_id
           ORDER BY score ${asc ? 'ASC' : 'DESC'}, achievedAt ASC
           LIMIT ?`,
        )
        .all(gameId, since, limitN)
        .map((r, i) => ({ rank: i + 1, ...r }));
      let me = null;
      if (req.user) {
        const best = personalBest(req.user.id, gameId);
        if (best != null) me = { score: best, rank: rankOf(gameId, req.user.id, best) };
      }
      res.json({ gameId, period, order: asc ? 'asc' : 'desc', entries: rows, me });
    }),
  );

  // global leaderboard by achievement points
  app.get(
    '/api/leaderboards',
    wrap((req, res) => {
      const limitN = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
      const pts = new Map(ACHIEVEMENTS.map((a) => [a.id, a.points]));
      const totals = new Map();
      for (const r of db.prepare('SELECT user_id, achievement_id FROM user_achievements').all()) {
        totals.set(r.user_id, (totals.get(r.user_id) ?? 0) + (pts.get(r.achievement_id) ?? 0));
      }
      const top = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, limitN);
      res.json({
        entries: top.map(([uid, points], i) => {
          const u = getUserById.get(uid);
          return { rank: i + 1, username: u.username, displayName: u.display_name, avatar: u.avatar, points };
        }),
      });
    }),
  );

  // ---------- routes: ratings + reviews ----------
  app.put(
    '/api/ratings/:gameId',
    requireUser,
    limit('ratings', 30, 60_000),
    wrap((req, res) => {
      const gameId = requireGame(req.params.gameId);
      const stars = Number(req.body?.stars);
      if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new HttpError(400, 'Stars must be 1-5');
      const review = cleanText(req.body?.review, 1000);
      const t = now();
      db.prepare(
        `INSERT INTO ratings (user_id, game_id, stars, review, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, game_id) DO UPDATE SET stars = excluded.stars, review = excluded.review, updated_at = excluded.updated_at`,
      ).run(req.user.id, gameId, stars, review, t, t);
      res.json({ ...ratingSummary(gameId, req.user.id), newAchievements: unlockNew(req.user.id) });
    }),
  );

  app.delete(
    '/api/ratings/:gameId',
    requireUser,
    wrap((req, res) => {
      const gameId = requireGame(req.params.gameId);
      db.prepare('DELETE FROM ratings WHERE user_id = ? AND game_id = ?').run(req.user.id, gameId);
      res.json(ratingSummary(gameId, req.user.id));
    }),
  );

  app.get(
    '/api/ratings/:gameId',
    wrap((req, res) => {
      const gameId = requireGame(req.params.gameId);
      const page = Math.max(0, Number(req.query.page) || 0);
      const reviews = db
        .prepare(
          `SELECT u.username, u.display_name displayName, u.avatar, r.stars, r.review, r.updated_at updatedAt
           FROM ratings r JOIN users u ON u.id = r.user_id
           WHERE r.game_id = ? AND r.review <> ''
           ORDER BY r.updated_at DESC LIMIT 20 OFFSET ?`,
        )
        .all(gameId, page * 20);
      res.json({ ...ratingSummary(gameId, req.user?.id), reviews });
    }),
  );

  function ratingSummary(gameId, userId) {
    const agg = db.prepare('SELECT AVG(stars) avg, COUNT(*) n FROM ratings WHERE game_id = ?').get(gameId);
    const dist = [0, 0, 0, 0, 0];
    for (const r of db.prepare('SELECT stars, COUNT(*) n FROM ratings WHERE game_id = ? GROUP BY stars').all(gameId)) dist[r.stars - 1] = r.n;
    const mine = userId ? db.prepare('SELECT stars, review FROM ratings WHERE user_id = ? AND game_id = ?').get(userId, gameId) : null;
    return { gameId, average: agg.avg == null ? null : Math.round(agg.avg * 10) / 10, count: agg.n, distribution: dist, mine: mine ?? null };
  }

  // ---------- routes: favorites ----------
  app.get('/api/me/favorites', requireUser, (req, res) => {
    res.json({ favorites: db.prepare('SELECT game_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id).map((r) => r.game_id) });
  });
  app.put(
    '/api/me/favorites/:gameId',
    requireUser,
    wrap((req, res) => {
      const gameId = requireGame(req.params.gameId);
      db.prepare('INSERT OR IGNORE INTO favorites (user_id, game_id, created_at) VALUES (?, ?, ?)').run(req.user.id, gameId, now());
      res.json({ ok: true, newAchievements: unlockNew(req.user.id) });
    }),
  );
  app.delete(
    '/api/me/favorites/:gameId',
    requireUser,
    wrap((req, res) => {
      const gameId = requireGame(req.params.gameId);
      db.prepare('DELETE FROM favorites WHERE user_id = ? AND game_id = ?').run(req.user.id, gameId);
      res.json({ ok: true });
    }),
  );

  // ---------- routes: achievements ----------
  app.get('/api/achievements', (req, res) => {
    const mine = req.user
      ? new Map(db.prepare('SELECT achievement_id, unlocked_at FROM user_achievements WHERE user_id = ?').all(req.user.id).map((r) => [r.achievement_id, r.unlocked_at]))
      : new Map();
    res.json({ achievements: ACHIEVEMENTS.map((a) => ({ ...publicAchievement(a), unlockedAt: mine.get(a.id) ?? null })) });
  });

  // ---------- routes: import guest data on first login ----------
  // Imports favorites, play counts and local best scores from localStorage.
  // Best scores are taken on trust (guest data can be edited by the user),
  // so they're capped by maxScore when the catalog has one.
  app.post(
    '/api/me/import',
    requireUser,
    limit('import', 5, 60 * 60_000),
    wrap((req, res) => {
      const { favorites = [], plays = {}, best = {} } = req.body ?? {};
      const t = now();
      const okId = (id) => typeof id === 'string' && SLUG.test(id) && id.length <= 64 && (!catalog || catalog.has(id));
      const tx = db.transaction(() => {
        for (const id of Array.isArray(favorites) ? favorites.slice(0, 500) : []) {
          if (okId(id)) db.prepare('INSERT OR IGNORE INTO favorites (user_id, game_id, created_at) VALUES (?, ?, ?)').run(req.user.id, id, t);
        }
        for (const [id, n] of Object.entries(plays ?? {}).slice(0, 500)) {
          const c = Math.min(10_000, Math.max(0, Math.floor(Number(n)) || 0));
          if (okId(id) && c > 0)
            db.prepare(
              `INSERT INTO plays (user_id, game_id, count, last_played_at) VALUES (?, ?, ?, ?)
               ON CONFLICT(user_id, game_id) DO UPDATE SET count = MAX(count, excluded.count)`,
            ).run(req.user.id, id, c, t);
        }
        for (const [id, s] of Object.entries(best ?? {}).slice(0, 500)) {
          const v = Number(s);
          const max = gameInfo(id).maxScore;
          if (okId(id) && Number.isFinite(v) && v >= 0 && (max == null || v <= max))
            db.prepare('INSERT INTO scores (user_id, game_id, score, duration_ms, created_at) VALUES (?, ?, ?, NULL, ?)').run(req.user.id, id, v, t);
        }
      });
      tx();
      res.json({ ok: true, newAchievements: unlockNew(req.user.id) });
    }),
  );

  // ---------- errors ----------
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status ?? (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Something broke on our end' : err.message });
  });

  return app;
}

function cleanText(v, max) {
  if (typeof v !== 'string') return '';
  // strip control chars, collapse whitespace runs, trim, cap length
  return v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, max);
}
