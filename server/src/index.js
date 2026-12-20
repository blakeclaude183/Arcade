import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import { openDb } from './db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 8787;
const DB_PATH = process.env.DB_PATH || path.resolve('data/arcade.db');
const prod = process.env.NODE_ENV === 'production';

// JWT secret: env var in production; in dev, generate one and keep it next to the DB.
let secret = process.env.JWT_SECRET;
if (!secret) {
  if (prod) throw new Error('Set JWT_SECRET (32+ random chars) in production');
  const f = path.join(path.dirname(DB_PATH), '.jwt-secret');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  secret = fs.readFileSync(f, 'utf8').trim();
}

// Optional game catalog (JSON array of { id, category, scoring, maxScore }).
// Generate it from the frontend registry with `npm run export-games` in the site.
let games = null;
if (process.env.GAMES_FILE) {
  games = JSON.parse(fs.readFileSync(process.env.GAMES_FILE, 'utf8'));
  console.log(`Loaded ${games.length} games from ${process.env.GAMES_FILE}`);
}

const app = createApp({ db: openDb(DB_PATH), jwtSecret: secret, games, secureCookies: prod });

// Optional: serve the built site from the same origin (so cookies just work).
if (process.env.STATIC_DIR) {
  const dir = path.resolve(process.env.STATIC_DIR);
  app.use(express.static(dir));
  app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(dir, 'index.html')));
}

app.listen(PORT, () => console.log(`Arcade API on http://localhost:${PORT}`));
