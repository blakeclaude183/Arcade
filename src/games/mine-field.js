import { createGame, clear, glow, noGlow, text, beep, particles, COLORS } from './engine.js'

const NUM_COLORS = ['', '#22d3ee', '#39ff14', '#f472b6', '#a855f7', '#fb923c', '#facc15', '#fff', '#fff']

export default function start(container, api) {
  const COLS = 16, ROWS = 12, MINES = 30, S = 40, TOP = 56
  const W = COLS * S, H = TOP + ROWS * S
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  const cells = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({ mine: false, open: false, flag: false, n: 0 })))
  let first = true, over = false, time = 0, flagMode = false, revealed = 0, boom = null
  const each = (r, c, f) => { for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const a = r + dr, b = c + dc; if ((dr || dc) && a >= 0 && a < ROWS && b >= 0 && b < COLS) f(a, b) } }
  function plant(sr, sc) {
    let n = 0
    while (n < MINES) {
      const r = Math.floor(Math.random() * ROWS), c = Math.floor(Math.random() * COLS)
      if (cells[r][c].mine || (Math.abs(r - sr) <= 1 && Math.abs(c - sc) <= 1)) continue
      cells[r][c].mine = true; n++
    }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) each(r, c, (a, b) => { if (cells[a][b].mine) cells[r][c].n++ })
  }
  function reveal(r, c) {
    const stack = [[r, c]]
    while (stack.length) {
      const [a, b] = stack.pop(), cl = cells[a][b]
      if (cl.open || cl.flag) continue
      cl.open = true; revealed++
      if (cl.n === 0 && !cl.mine) each(a, b, (x, y) => stack.push([x, y]))
    }
  }
  function click(r, c, flag) {
    if (over) return
    const cl = cells[r][c]
    if (flag) { if (!cl.open) { cl.flag = !cl.flag; beep(700, 0.03, 'triangle', 0.02) } return }
    if (cl.flag) return
    if (first) { plant(r, c); first = false }
    if (cl.open && cl.n > 0) { // chord: open neighbors if flags match
      let f = 0; each(r, c, (a, b) => { if (cells[a][b].flag) f++ })
      if (f === cl.n) each(r, c, (a, b) => { if (!cells[a][b].flag && !cells[a][b].open) open1(a, b) })
      return
    }
    open1(r, c)
  }
  function open1(r, c) {
    const cl = cells[r][c]
    if (cl.mine) {
      over = true; boom = { r, c }; cl.open = true; beep(80, 0.6, 'sawtooth', 0.08)
      fx.burst(c * S + S / 2, TOP + r * S + S / 2, COLORS.red, 50, 300)
      for (const row of cells) for (const x of row) if (x.mine) x.open = true
      g.timeout(() => api.onGameOver(null, { won: false, message: 'Boom! You hit a mine. Only cleared boards count.' }), 1500)
      return
    }
    reveal(r, c); beep(500, 0.03, 'triangle', 0.02)
    if (revealed === ROWS * COLS - MINES) {
      over = true; beep(1200, 0.4, 'triangle')
      g.timeout(() => api.onGameOver(Math.round(time), { won: true }), 900)
    }
  }
  g.onDown((p, e) => {
    if (p.y < TOP) { if (p.x > W - 150) flagMode = !flagMode; return }
    const c = Math.floor(p.x / S), r = Math.floor((p.y - TOP) / S)
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) click(r, c, e.button === 2 || flagMode)
  })

  g.loop((dt) => {
    if (!first && !over) { time += dt; api.onScore(Math.floor(time)) }
    fx.update(dt)
    clear(ctx, W, H)
    const flags = cells.flat().filter((x) => x.flag).length
    text(ctx, `💣 ${MINES - flags}`, 14, TOP / 2, { size: 20, align: 'left' })
    text(ctx, `⏱ ${Math.floor(time)}s`, W / 2 - 40, TOP / 2, { size: 20 })
    ctx.fillStyle = flagMode ? COLORS.pink : '#161628'; ctx.beginPath(); ctx.roundRect(W - 150, 10, 136, 36, 8); ctx.fill()
    text(ctx, flagMode ? '🚩 Flag mode ON' : '🚩 Flag mode', W - 82, TOP / 2, { size: 14, color: flagMode ? '#07070f' : '#fff' })
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cl = cells[r][c], x = c * S, y = TOP + r * S
      if (!cl.open) {
        ctx.fillStyle = (r + c) % 2 ? '#2b6cb0' : '#3182ce'; ctx.fillStyle = (r + c) % 2 ? '#1f5f8a' : '#2475a8'
        ctx.fillRect(x + 1, y + 1, S - 2, S - 2)
        if (cl.flag) text(ctx, '🚩', x + S / 2, y + S / 2 + 1, { size: 20 })
      } else {
        ctx.fillStyle = boom && boom.r === r && boom.c === c ? COLORS.red : '#11111f'; ctx.fillRect(x + 1, y + 1, S - 2, S - 2)
        if (cl.mine) { glow(ctx, COLORS.red, 12); ctx.fillStyle = cl.flag ? COLORS.green : '#ff5d7a'; ctx.beginPath(); ctx.arc(x + S / 2, y + S / 2, 9, 0, 7); ctx.fill(); noGlow(ctx) }
        else if (cl.n) text(ctx, String(cl.n), x + S / 2, y + S / 2 + 1, { size: 20, color: NUM_COLORS[cl.n] })
      }
    }
    fx.draw(ctx)
    if (first) text(ctx, 'Click any cell to start. Right-click to flag.', W / 2, TOP + ROWS * S / 2, { size: 18, color: 'rgba(255,255,255,.85)' })
  })
  return () => g.destroy()
}
