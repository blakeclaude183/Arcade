import { createGame, clear, glow, noGlow, text, beep, randInt, COLORS } from './engine.js'

const TILE_COLORS = { 2: '#1e3a5f', 4: '#1e4d6b', 8: '#22d3ee', 16: '#38bdf8', 32: '#818cf8', 64: '#a855f7', 128: '#c026d3', 256: '#e879f9', 512: '#f472b6', 1024: '#fb923c', 2048: '#39ff14', 4096: '#facc15' }

export default function start(container, api) {
  const N = 4, S = 110, GAP = 12, PAD = 20, TOP = 80
  const W = PAD * 2 + N * S + (N - 1) * GAP, H = TOP + W
  const g = createGame(container, W, H)
  const { ctx } = g
  let grid = Array.from({ length: N }, () => Array(N).fill(0))
  let anim = [], score = 0, over = false, won = false, t = 0
  const pos = (i) => PAD + i * (S + GAP)

  function addTile() {
    const empty = []
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!grid[r][c]) empty.push([r, c])
    if (!empty.length) return
    const [r, c] = empty[randInt(0, empty.length - 1)]
    grid[r][c] = Math.random() < 0.9 ? 2 : 4
    anim.push({ r, c, t: 0, kind: 'pop' })
  }
  addTile(); addTile()

  function slide(dr, dc) {
    if (over) return
    let moved = false
    const merged = Array.from({ length: N }, () => Array(N).fill(false))
    const order = [...Array(N).keys()]
    const rows = dr > 0 ? [...order].reverse() : order, cols = dc > 0 ? [...order].reverse() : order
    for (const r of rows) for (const c of cols) {
      const v = grid[r][c]; if (!v) continue
      let nr = r, nc = c
      while (true) {
        const tr = nr + dr, tc = nc + dc
        if (tr < 0 || tr >= N || tc < 0 || tc >= N) break
        if (!grid[tr][tc]) { nr = tr; nc = tc; continue }
        if (grid[tr][tc] === v && !merged[tr][tc]) { nr = tr; nc = tc }
        break
      }
      if (nr !== r || nc !== c) {
        moved = true
        if (grid[nr][nc] === v) { grid[nr][nc] = v * 2; merged[nr][nc] = true; score += v * 2; anim.push({ r: nr, c: nc, t: 0, kind: 'merge' }); if (v * 2 === 2048 && !won) { won = true; beep(1400, 0.4, 'triangle') } }
        else grid[nr][nc] = v
        grid[r][c] = 0
      }
    }
    if (moved) {
      beep(300 + Math.min(score, 3000) / 10, 0.05, 'triangle', 0.03)
      addTile(); api.onScore(score)
      if (!canMove()) { over = true; g.timeout(() => api.onGameOver(score), 900) }
    }
  }
  function canMove() {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (!grid[r][c]) return true
      if (c < N - 1 && grid[r][c] === grid[r][c + 1]) return true
      if (r < N - 1 && grid[r][c] === grid[r + 1][c]) return true
    }
    return false
  }
  let sx = 0, sy = 0
  g.onDown((p) => { sx = p.x; sy = p.y })
  g.onUp((p) => { const dx = p.x - sx, dy = p.y - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return; Math.abs(dx) > Math.abs(dy) ? slide(0, Math.sign(dx)) : slide(Math.sign(dy), 0) })

  g.loop((dt) => {
    t += dt
    if (g.hit('ArrowUp', 'KeyW')) slide(-1, 0)
    if (g.hit('ArrowDown', 'KeyS')) slide(1, 0)
    if (g.hit('ArrowLeft', 'KeyA')) slide(0, -1)
    if (g.hit('ArrowRight', 'KeyD')) slide(0, 1)
    anim.forEach((a) => (a.t += dt)); anim = anim.filter((a) => a.t < 0.18)
    clear(ctx, W, H)
    text(ctx, 'MERGE GRID', PAD, 40, { size: 26, align: 'left', color: COLORS.blue })
    ctx.fillStyle = '#161628'; ctx.beginPath(); ctx.roundRect(W - PAD - 130, 18, 130, 48, 8); ctx.fill()
    text(ctx, 'SCORE', W - PAD - 65, 32, { size: 11, color: 'rgba(255,255,255,.5)' }); text(ctx, String(score), W - PAD - 65, 52, { size: 20 })
    ctx.save(); ctx.translate(0, TOP - PAD)
    ctx.fillStyle = '#0f0f1c'; ctx.beginPath(); ctx.roundRect(PAD / 2, PAD / 2, W - PAD, W - PAD, 14); ctx.fill()
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = pos(c), y = pos(r), v = grid[r][c]
      ctx.fillStyle = '#161628'; ctx.beginPath(); ctx.roundRect(x, y, S, S, 10); ctx.fill()
      if (!v) continue
      const a = anim.find((q) => q.r === r && q.c === c)
      const sc = a ? (a.kind === 'pop' ? 0.5 + (a.t / 0.18) * 0.5 : 1 + Math.sin((a.t / 0.18) * Math.PI) * 0.12) : 1
      const col = TILE_COLORS[v] || '#fff'
      ctx.save(); ctx.translate(x + S / 2, y + S / 2); ctx.scale(sc, sc)
      if (v >= 8) glow(ctx, col, 18)
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-S / 2, -S / 2, S, S, 10); ctx.fill(); noGlow(ctx)
      text(ctx, String(v), 0, 2, { size: v >= 1024 ? 32 : v >= 128 ? 38 : 44, color: v >= 8 && v !== 128 && v !== 64 ? '#07070f' : '#fff' })
      ctx.restore()
    }
    ctx.restore()
    if (won && !over && t % 4 < 2) text(ctx, '2048 reached! Keep going', W / 2, H - 10, { size: 13, color: COLORS.green })
  })
  return () => g.destroy()
}
