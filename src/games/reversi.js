import { createGame, clear, glow, noGlow, text, beep, COLORS } from './engine.js'

const WEIGHTS = [
  [100, -20, 10, 5, 5, 10, -20, 100], [-20, -50, -2, -2, -2, -2, -50, -20], [10, -2, 1, 1, 1, 1, -2, 10], [5, -2, 1, 0, 0, 1, -2, 5],
  [5, -2, 1, 0, 0, 1, -2, 5], [10, -2, 1, 1, 1, 1, -2, 10], [-20, -50, -2, -2, -2, -2, -50, -20], [100, -20, 10, 5, 5, 10, -20, 100],
]
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

export default function start(container, api) {
  const S = 66, PAD = 16, TOP = 70, N = 8
  const W = PAD * 2 + N * S, H = TOP + N * S + PAD
  const g = createGame(container, W, H)
  const { ctx } = g
  const b = Array.from({ length: N }, () => Array(N).fill(0)) // 1 = you, 2 = cpu
  b[3][3] = 2; b[4][4] = 2; b[3][4] = 1; b[4][3] = 1
  let turn = 1, over = false, msg = 'Your move', flips = [], last = null, thinking = false

  const flipsFor = (bd, r, c, p) => {
    if (bd[r][c]) return []
    const out = []
    for (const [dr, dc] of DIRS) {
      const line = []; let a = r + dr, k = c + dc
      while (a >= 0 && a < N && k >= 0 && k < N && bd[a][k] === 3 - p) { line.push([a, k]); a += dr; k += dc }
      if (line.length && a >= 0 && a < N && k >= 0 && k < N && bd[a][k] === p) out.push(...line)
    }
    return out
  }
  const moves = (bd, p) => { const m = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const f = flipsFor(bd, r, c, p); if (f.length) m.push({ r, c, f }) } return m }
  const count = (p) => b.flat().filter((x) => x === p).length
  function play(r, c, p) {
    const f = flipsFor(b, r, c, p); if (!f.length) return false
    b[r][c] = p; f.forEach(([a, k]) => (b[a][k] = p)); flips = f.map(([a, k]) => ({ r: a, c: k, t: 0 })); last = { r, c }
    beep(p === 1 ? 520 : 380, 0.06, 'triangle', 0.03)
    return true
  }
  function evalBoard(bd) { let s = 0; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) s += bd[r][c] === 2 ? WEIGHTS[r][c] : bd[r][c] === 1 ? -WEIGHTS[r][c] : 0; return s + (moves(bd, 2).length - moves(bd, 1).length) * 3 }
  function cpuPick() {
    const ms = moves(b, 2); let best = null, bs = -Infinity
    for (const m of ms) {
      const bd = b.map((row) => [...row]); bd[m.r][m.c] = 2; m.f.forEach(([a, k]) => (bd[a][k] = 2))
      // one-ply lookahead on player's best reply
      let worst = Infinity
      const replies = moves(bd, 1)
      if (!replies.length) worst = evalBoard(bd) + 30
      for (const rp of replies) { const b2 = bd.map((row) => [...row]); b2[rp.r][rp.c] = 1; rp.f.forEach(([a, k]) => (b2[a][k] = 1)); worst = Math.min(worst, evalBoard(b2)) }
      const s = worst + Math.random() * 2
      if (s > bs) { bs = s; best = m }
    }
    return best
  }
  function advance() {
    const pm = moves(b, 1).length, cm = moves(b, 2).length
    if (!pm && !cm) {
      over = true; const y = count(1), c = count(2)
      msg = y > c ? 'You win!' : y < c ? 'CPU wins' : 'Draw'
      beep(y > c ? 1200 : 200, 0.4, 'triangle')
      g.timeout(() => api.onGameOver(y + (y > c ? 50 : 0), { won: y > c, message: `${y} – ${c}. ${msg}` }), 1400)
      return
    }
    if (turn === 1 && !pm) { turn = 2; msg = 'No moves, you pass' }
    else if (turn === 2 && !cm) { turn = 1; msg = 'CPU passes. Your move'; return }
    if (turn === 2) {
      thinking = true; if (msg !== 'No moves, you pass') msg = 'CPU thinking…'
      g.timeout(() => { const m = cpuPick(); if (m) play(m.r, m.c, 2); thinking = false; turn = 1; msg = 'Your move'; advance() }, 650)
    }
  }
  g.onDown((p) => {
    if (over || turn !== 1 || thinking) return
    const c = Math.floor((p.x - PAD) / S), r = Math.floor((p.y - TOP) / S)
    if (r < 0 || c < 0 || r >= N || c >= N) return
    if (play(r, c, 1)) { turn = 2; api.onScore(count(1)); advance() }
  })

  g.loop((dt) => {
    flips.forEach((f) => (f.t += dt))
    clear(ctx, W, H)
    text(ctx, `You ${count(1)}`, PAD, 36, { size: 22, align: 'left', color: COLORS.blue })
    text(ctx, `CPU ${count(2)}`, W - PAD, 36, { size: 22, align: 'right', color: COLORS.purple })
    text(ctx, msg, W / 2, 36, { size: 16, color: 'rgba(255,255,255,.7)' })
    ctx.fillStyle = '#0b1f18'; ctx.beginPath(); ctx.roundRect(PAD - 4, TOP - 4, N * S + 8, N * S + 8, 10); ctx.fill()
    const legal = turn === 1 && !over && !thinking ? moves(b, 1) : []
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = PAD + c * S, y = TOP + r * S
      ctx.strokeStyle = '#1b3b30'; ctx.strokeRect(x + 0.5, y + 0.5, S, S)
      const v = b[r][c]
      if (v) {
        const f = flips.find((q) => q.r === r && q.c === c), sx = f && f.t < 0.25 ? Math.abs(Math.cos((f.t / 0.25) * Math.PI)) : 1
        const col = v === 1 ? COLORS.blue : COLORS.purple
        glow(ctx, col, last && last.r === r && last.c === c ? 24 : 10); ctx.fillStyle = col
        ctx.beginPath(); ctx.ellipse(x + S / 2, y + S / 2, (S / 2 - 7) * Math.max(0.1, sx), S / 2 - 7, 0, 0, 7); ctx.fill(); noGlow(ctx)
      } else if (legal.some((m) => m.r === r && m.c === c)) {
        ctx.fillStyle = 'rgba(34,211,238,.25)'; ctx.beginPath(); ctx.arc(x + S / 2, y + S / 2, 8, 0, 7); ctx.fill()
      }
    }
  })
  return () => g.destroy()
}
