import { createGame, clear, glow, noGlow, text, beep, randInt, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 560, H = 660, TOP = 90
  const g = createGame(container, W, H)
  const { ctx } = g
  let level = 1, n, board, moves, par, score = 0, flash = 0, t = 0
  function setup() {
    n = Math.min(3 + Math.floor((level - 1) / 2), 7)
    board = Array.from({ length: n }, () => Array(n).fill(false))
    // build solvable puzzle by applying random presses
    par = Math.min(2 + level, n * n - 1)
    const pressed = new Set()
    while (pressed.size < par) pressed.add(randInt(0, n * n - 1))
    pressed.forEach((k) => toggle(Math.floor(k / n), k % n))
    if (board.flat().every((v) => !v)) toggle(0, 0)
    moves = 0
  }
  function toggle(r, c) {
    for (const [dr, dc] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = r + dr, b = c + dc; if (a >= 0 && a < n && b >= 0 && b < n) board[a][b] = !board[a][b] }
  }
  const cell = () => (W - 60) / n
  setup()
  g.onDown((p) => {
    if (flash > 0) return
    const s = cell(), c = Math.floor((p.x - 30) / s), r = Math.floor((p.y - TOP) / s)
    if (r < 0 || c < 0 || r >= n || c >= n) return
    if (p.y > H - 60) return
    toggle(r, c); moves++; beep(400 + (r * n + c) * 20, 0.05, 'triangle', 0.03)
    if (board.flat().every((v) => !v)) {
      const pts = Math.max(10, 100 * level - Math.max(0, moves - par) * 15)
      score += pts; flash = 1.2; beep(1000, 0.3, 'triangle'); api.onScore(score)
      g.timeout(() => { level++; setup(); flash = 0 }, 1200)
    }
  })
  g.onDown((p) => { if (p.y > H - 60 && p.x > W - 190 && flash <= 0) api.onGameOver(score) })

  g.loop((dt) => {
    t += dt
    clear(ctx, W, H)
    text(ctx, `Level ${level}`, 30, 32, { size: 24, align: 'left', color: COLORS.yellow })
    text(ctx, `Moves ${moves}  ·  Par ${par}`, 30, 62, { size: 15, align: 'left', color: 'rgba(255,255,255,.6)' })
    text(ctx, `Score ${score}`, W - 30, 32, { size: 20, align: 'right' })
    const s = cell()
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const on = board[r][c], x = 30 + c * s, y = TOP + r * s
      if (on) glow(ctx, COLORS.yellow, 22)
      ctx.fillStyle = on ? COLORS.yellow : flash > 0 ? `rgba(57,255,20,${0.2 + 0.2 * Math.sin(t * 20)})` : '#161628'
      ctx.beginPath(); ctx.roundRect(x + 4, y + 4, s - 8, s - 8, 10); ctx.fill(); noGlow(ctx)
    }
    if (flash > 0) text(ctx, 'Cleared!', W / 2, TOP + (W - 60) / 2, { size: 48, color: COLORS.green })
    ctx.fillStyle = '#161628'; ctx.beginPath(); ctx.roundRect(W - 190, H - 52, 160, 38, 8); ctx.fill()
    text(ctx, 'Finish & submit', W - 110, H - 33, { size: 15, color: 'rgba(255,255,255,.75)' })
    text(ctx, 'Turn every light off', 30, H - 33, { size: 15, align: 'left', color: 'rgba(255,255,255,.45)' })
  })
  return () => g.destroy()
}
