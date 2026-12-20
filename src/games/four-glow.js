import { createGame, clear, glow, noGlow, text, beep, COLORS } from './engine.js'

export default function start(container, api) {
  const COLS = 7, ROWS = 6, S = 84, PAD = 20, TOP = 110
  const W = PAD * 2 + COLS * S, H = TOP + ROWS * S + PAD
  const g = createGame(container, W, H)
  const { ctx } = g
  const b = Array.from({ length: ROWS }, () => Array(COLS).fill(0))
  let mode = null, turn = 1, hover = 3, over = false, drop = null, winLine = null, busy = false, t = 0
  const P = { 1: COLORS.pink, 2: COLORS.blue }

  const rowFor = (bd, c) => { for (let r = ROWS - 1; r >= 0; r--) if (!bd[r][c]) return r; return -1 }
  function winner(bd) {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const p = bd[r][c]; if (!p) continue
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const line = [[r, c]]
        for (let k = 1; k < 4; k++) { const a = r + dr * k, d = c + dc * k; if (a < 0 || a >= ROWS || d < 0 || d >= COLS || bd[a][d] !== p) break; line.push([a, d]) }
        if (line.length === 4) return { p, line }
      }
    }
    return null
  }
  function scoreWindow(w, p) { const me = w.filter((x) => x === p).length, op = w.filter((x) => x === 3 - p).length, e = 4 - me - op; if (me === 4) return 1000; if (me === 3 && e === 1) return 6; if (me === 2 && e === 2) return 2; if (op === 3 && e === 1) return -8; return 0 }
  function heuristic(bd, p) {
    let s = 0
    for (let r = 0; r < ROWS; r++) if (bd[r][3] === p) s += 3
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const w = []; for (let k = 0; k < 4; k++) { const a = r + dr * k, d = c + dc * k; if (a < 0 || a >= ROWS || d < 0 || d >= COLS) break; w.push(bd[a][d]) }
      if (w.length === 4) s += scoreWindow(w, p)
    }
    return s
  }
  function minimax(bd, depth, a, beta, maxing) {
    const w = winner(bd)
    if (w) return w.p === 2 ? 100000 + depth : -100000 - depth
    const valid = [3, 2, 4, 1, 5, 0, 6].filter((c) => rowFor(bd, c) >= 0)
    if (!valid.length) return 0
    if (depth === 0) return heuristic(bd, 2)
    let best = maxing ? -Infinity : Infinity
    for (const c of valid) {
      const r = rowFor(bd, c); bd[r][c] = maxing ? 2 : 1
      const v = minimax(bd, depth - 1, a, beta, !maxing); bd[r][c] = 0
      if (maxing) { best = Math.max(best, v); a = Math.max(a, v) } else { best = Math.min(best, v); beta = Math.min(beta, v) }
      if (a >= beta) break
    }
    return best
  }
  function cpuMove() {
    let best = 3, bv = -Infinity
    for (const c of [3, 2, 4, 1, 5, 0, 6]) {
      const r = rowFor(b, c); if (r < 0) continue
      b[r][c] = 2; const v = minimax(b, 4, -Infinity, Infinity, false) + Math.random(); b[r][c] = 0
      if (v > bv) { bv = v; best = c }
    }
    return best
  }
  function place(c) {
    if (over || busy || !mode) return
    const r = rowFor(b, c); if (r < 0) return
    busy = true; drop = { c, r, y: TOP - S, p: turn }
    beep(turn === 1 ? 500 : 400, 0.05, 'triangle', 0.03)
  }
  function landed() {
    const { r, c, p } = drop; b[r][c] = p; drop = null; busy = false
    const w = winner(b)
    const empties = b.flat().filter((x) => !x).length
    if (w || !empties) {
      over = true; winLine = w ? w.line : null
      beep(w ? 1100 : 300, 0.4, 'triangle')
      if (mode === 'cpu') {
        const won = w && w.p === 1
        g.timeout(() => api.onGameOver(won ? 100 + empties * 5 : 0, { won, message: won ? 'You beat the CPU!' : w ? 'The CPU connected four.' : 'Draw!' }), 1500)
      } else g.timeout(() => api.onGameOver(null, { won: !!w, message: w ? `${w.p === 1 ? 'Pink' : 'Blue'} player wins!` : 'Draw!' }), 1500)
      return
    }
    turn = 3 - turn
    if (mode === 'cpu' && turn === 2) g.timeout(() => place(cpuMove()), 350)
  }
  g.onMove((p) => { hover = Math.max(0, Math.min(COLS - 1, Math.floor((p.x - PAD) / S))) })
  g.onDown((p) => {
    if (!mode) {
      if (p.y > H / 2 - 60 && p.y < H / 2 + 10) mode = 'cpu'
      else if (p.y > H / 2 + 30 && p.y < H / 2 + 100) mode = '2p'
      return
    }
    if (mode === 'cpu' && turn === 2) return
    hover = Math.max(0, Math.min(COLS - 1, Math.floor((p.x - PAD) / S))); place(hover)
  })

  g.loop((dt) => {
    t += dt
    if (!mode) { if (g.hit('Digit1')) mode = 'cpu'; if (g.hit('Digit2')) mode = '2p' }
    else if (!(mode === 'cpu' && turn === 2)) {
      if (g.hit('ArrowLeft', 'KeyA')) hover = Math.max(0, hover - 1)
      if (g.hit('ArrowRight', 'KeyD')) hover = Math.min(COLS - 1, hover + 1)
      if (g.hit('Enter', 'Space', 'ArrowDown')) place(hover)
    }
    if (drop) { drop.v = (drop.v || 0) + 3000 * dt; drop.y += drop.v * dt; const ty = TOP + drop.r * S; if (drop.y >= ty) { drop.y = ty; landed() } }
    clear(ctx, W, H)
    if (!mode) {
      text(ctx, 'FOUR GLOW', W / 2, 120, { size: 44, color: COLORS.pink })
      text(ctx, 'Connect four to win', W / 2, 170, { size: 18, color: 'rgba(255,255,255,.6)' })
      const btn = (y, label, col) => { glow(ctx, col, 16); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(W / 2 - 150, y, 300, 70, 14); ctx.fill(); noGlow(ctx); text(ctx, label, W / 2, y + 36, { size: 22, color: '#07070f' }) }
      btn(H / 2 - 60, '1 · Play vs CPU', COLORS.blue); btn(H / 2 + 30, '2 · Two players', COLORS.pink)
      return
    }
    const label = mode === 'cpu' ? (turn === 1 ? 'Your turn' : 'CPU thinking…') : `${turn === 1 ? 'Pink' : 'Blue'}'s turn`
    if (!over) text(ctx, label, W / 2, 40, { size: 22, color: P[turn] })
    if (!over && !drop && !(mode === 'cpu' && turn === 2)) { glow(ctx, P[turn], 18); ctx.fillStyle = P[turn]; ctx.beginPath(); ctx.arc(PAD + hover * S + S / 2, TOP - 30, S / 2 - 12, 0, 7); ctx.fill(); noGlow(ctx) }
    if (drop) { glow(ctx, P[drop.p], 18); ctx.fillStyle = P[drop.p]; ctx.beginPath(); ctx.arc(PAD + drop.c * S + S / 2, drop.y + S / 2, S / 2 - 9, 0, 7); ctx.fill(); noGlow(ctx) }
    ctx.fillStyle = '#161650'; ctx.beginPath(); ctx.roundRect(PAD - 8, TOP - 8, COLS * S + 16, ROWS * S + 16, 16)
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { ctx.moveTo(PAD + c * S + S / 2 + S / 2 - 9, TOP + r * S + S / 2); ctx.arc(PAD + c * S + S / 2, TOP + r * S + S / 2, S / 2 - 9, 0, Math.PI * 2, true) }
    ctx.fill('evenodd')
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const v = b[r][c]; if (!v) continue
      const inWin = winLine && winLine.some(([a, d]) => a === r && d === c)
      glow(ctx, P[v], inWin ? 30 + Math.sin(t * 10) * 10 : 10); ctx.fillStyle = inWin ? '#fff' : P[v]
      ctx.beginPath(); ctx.arc(PAD + c * S + S / 2, TOP + r * S + S / 2, S / 2 - 9, 0, 7); ctx.fill()
    }
    noGlow(ctx)
  })
  return () => g.destroy()
}
