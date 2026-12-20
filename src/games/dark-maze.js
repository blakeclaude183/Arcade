import { createGame, clear, text, randInt, shuffle, beep, touchButtons, COLORS } from './engine.js'

export default function start(container, api) {
  const MW = 15, MH = 10, T = 25, GW = MW * 2 + 1, GH = MH * 2 + 1
  const W = GW * T, H = GH * T
  const g = createGame(container, W, H)
  const { ctx } = g
  const dark = document.createElement('canvas'); dark.width = W; dark.height = H
  const dctx = dark.getContext('2d')
  const pads = touchButtons(g, [
    { x: 70, y: H - 110, r: 28, label: '▲', code: 'ArrowUp' }, { x: 70, y: H - 40, r: 28, label: '▼', code: 'ArrowDown' },
    { x: 25 + 0, y: H - 75, r: 24, label: '◀', code: 'ArrowLeft' }, { x: 115, y: H - 75, r: 24, label: '▶', code: 'ArrowRight' },
  ])
  let grid, player, stalker, exit, batteries, floor = 0, score = 0, battery = 100, state = 'play', t = 0, floorT = 0, beatT = 0, face = { x: 1, y: 0 }

  function build() {
    grid = Array.from({ length: GH }, () => Array(GW).fill(1))
    const stack = [[0, 0]], seen = new Set(['0,0']); grid[1][1] = 0
    while (stack.length) {
      const [cx, cy] = stack[stack.length - 1]
      const nb = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]).map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < MW && y < MH && !seen.has(x + ',' + y))
      if (!nb.length) { stack.pop(); continue }
      const [nx, ny, dx, dy] = nb[0]
      grid[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = 0; grid[ny * 2 + 1][nx * 2 + 1] = 0
      seen.add(nx + ',' + ny); stack.push([nx, ny])
    }
    // knock out some extra walls for loops (escape routes)
    for (let i = 0; i < 18 + floor * 2; i++) { const x = randInt(1, GW - 2), y = randInt(1, GH - 2); if (grid[y][x] === 1 && ((grid[y][x - 1] === 0 && grid[y][x + 1] === 0) || (grid[y - 1][x] === 0 && grid[y + 1][x] === 0))) grid[y][x] = 0 }
    player = { x: 1.5 * T, y: 1.5 * T }
    const d = bfs(1, 1); let far = [1, 1], fd = 0
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (d[y][x] > fd) { fd = d[y][x]; far = [x, y] }
    exit = { x: far[0], y: far[1] }
    const open = []; for (let y = 1; y < GH; y += 2) for (let x = 1; x < GW; x += 2) if (d[y][x] > 6) open.push([x, y])
    shuffle(open); batteries = open.slice(0, 3).map(([x, y]) => ({ x, y }))
    stalker = { x: (GW - 2 + 0.5) * T, y: (GH - 2 + 0.5) * T, path: [], repath: 0, active: false }
    if (exit.x === GW - 2 && exit.y === GH - 2) stalker = { ...stalker, x: (GW - 2 + 0.5) * T, y: 1.5 * T }
    floorT = 0
  }
  function bfs(sx, sy) {
    const d = Array.from({ length: GH }, () => Array(GW).fill(-1)); d[sy][sx] = 0
    const q = [[sx, sy]]
    while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (grid[b] && grid[b][a] === 0 && d[b][a] < 0) { d[b][a] = d[y][x] + 1; q.push([a, b]) } } }
    return d
  }
  const wallAt = (px, py) => { const x = Math.floor(px / T), y = Math.floor(py / T); return !grid[y] || grid[y][x] !== 0 }
  const R = 7
  const blocked = (x, y) => wallAt(x - R, y - R) || wallAt(x + R, y - R) || wallAt(x - R, y + R) || wallAt(x + R, y + R)
  build()

  g.loop((dt) => {
    t += dt; floorT += dt
    if (state === 'play') {
      let dx = 0, dy = 0
      if (g.key('ArrowLeft', 'KeyA')) dx--
      if (g.key('ArrowRight', 'KeyD')) dx++
      if (g.key('ArrowUp', 'KeyW')) dy--
      if (g.key('ArrowDown', 'KeyS')) dy++
      if (dx || dy) { const l = Math.hypot(dx, dy); face = { x: dx / l, y: dy / l } }
      const sp = (battery > 0 ? 105 : 65) * dt
      if (dx && !blocked(player.x + dx * sp, player.y)) player.x += dx * sp
      if (dy && !blocked(player.x, player.y + dy * sp)) player.y += dy * sp
      battery = Math.max(0, battery - dt * (2.6 + floor * 0.25))
      const tx = Math.floor(player.x / T), ty = Math.floor(player.y / T)
      batteries = batteries.filter((b) => { if (b.x === tx && b.y === ty) { battery = Math.min(100, battery + 45); score += 10; beep(900, 0.1, 'triangle'); return false } return true })
      if (tx === exit.x && ty === exit.y) { floor++; score += 100 + Math.round(battery); beep(1200, 0.3, 'triangle'); battery = Math.min(100, battery + 30); build(); api.onScore(score) }
      // stalker
      if (!stalker.active && floorT > Math.max(1.5, 4 - floor * 0.4)) { stalker.active = true; beep(70, 0.8, 'sawtooth', 0.05) }
      if (stalker.active) {
        stalker.repath -= dt
        if (stalker.repath <= 0) {
          stalker.repath = 0.25
          const d = bfs(tx, ty); let cx = Math.floor(stalker.x / T), cy = Math.floor(stalker.y / T); const path = []
          for (let i = 0; i < 4 && d[cy] && d[cy][cx] > 0; i++) { let best = null; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = cx + ax, b = cy + ay; if (d[b] && d[b][a] >= 0 && d[b][a] < d[cy][cx]) best = [a, b] } if (!best) break; path.push(best);[cx, cy] = best }
          stalker.path = path
        }
        const next = stalker.path[0]
        const ssp = (48 + floor * 9 + (battery <= 0 ? 15 : 0)) * dt
        if (next) {
          const nx = (next[0] + 0.5) * T, ny = (next[1] + 0.5) * T, ddx = nx - stalker.x, ddy = ny - stalker.y, dd = Math.hypot(ddx, ddy)
          if (dd < ssp) { stalker.x = nx; stalker.y = ny; stalker.path.shift() } else { stalker.x += ddx / dd * ssp; stalker.y += ddy / dd * ssp }
        } else { const ddx = player.x - stalker.x, ddy = player.y - stalker.y, dd = Math.hypot(ddx, ddy) || 1; stalker.x += ddx / dd * ssp; stalker.y += ddy / dd * ssp }
        const near = Math.hypot(player.x - stalker.x, player.y - stalker.y)
        beatT -= dt
        if (near < 220 && beatT <= 0) { beep(55, 0.12, 'sine', 0.12); beatT = 0.25 + near / 300 }
        if (near < 14) { state = 'caught'; beep(40, 1.2, 'sawtooth', 0.12); g.timeout(() => api.onGameOver(score, { message: `It got you on floor ${floor + 1}.` }), 1800) }
      }
    }
    // draw world
    clear(ctx, W, H, '#0b0b10')
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (grid[y][x]) { ctx.fillStyle = '#2a2a3a'; ctx.fillRect(x * T, y * T, T, T); ctx.fillStyle = '#3a3a52'; ctx.fillRect(x * T, y * T, T, 3) }
    ctx.fillStyle = '#39ff14'; ctx.globalAlpha = 0.6 + Math.sin(t * 4) * 0.3; ctx.fillRect(exit.x * T + 4, exit.y * T + 2, T - 8, T - 4); ctx.globalAlpha = 1
    for (const b of batteries) { ctx.fillStyle = COLORS.yellow; ctx.fillRect(b.x * T + 8, b.y * T + 6, 9, 14); ctx.fillRect(b.x * T + 10, b.y * T + 4, 5, 3) }
    if (stalker.active) { ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(stalker.x, stalker.y, 10, 0, 7); ctx.fill() }
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(player.x, player.y, R, 0, 7); ctx.fill()
    // darkness
    dctx.globalCompositeOperation = 'source-over'; dctx.fillStyle = state === 'caught' ? 'rgba(60,0,0,0.97)' : 'rgba(0,0,0,0.985)'; dctx.fillRect(0, 0, W, H)
    dctx.globalCompositeOperation = 'destination-out'
    const flick = battery > 0 && battery < 15 && Math.random() < 0.15 ? 0.3 : 1
    const rad = battery > 0 ? (90 + battery * 1.3) * flick : 34
    const ang = Math.atan2(face.y, face.x)
    let gr = dctx.createRadialGradient(player.x, player.y, 0, player.x, player.y, rad)
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
    dctx.fillStyle = gr
    if (battery > 0) { dctx.beginPath(); dctx.moveTo(player.x, player.y); dctx.arc(player.x, player.y, rad, ang - 0.6, ang + 0.6); dctx.closePath(); dctx.fill() }
    gr = dctx.createRadialGradient(player.x, player.y, 0, player.x, player.y, 40); gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
    dctx.fillStyle = gr; dctx.beginPath(); dctx.arc(player.x, player.y, 40, 0, 7); dctx.fill()
    ctx.drawImage(dark, 0, 0, W, H)
    // exit glimmer & eyes through the dark
    ctx.fillStyle = 'rgba(57,255,20,.25)'; ctx.fillRect(exit.x * T + 10, exit.y * T + 10, 5, 5)
    if (stalker.active) {
      const near = Math.hypot(player.x - stalker.x, player.y - stalker.y)
      if (near < 300) { ctx.globalAlpha = Math.min(1, (300 - near) / 200); ctx.fillStyle = COLORS.red; ctx.shadowColor = COLORS.red; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(stalker.x - 4, stalker.y - 2, 2.2, 0, 7); ctx.arc(stalker.x + 4, stalker.y - 2, 2.2, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1 }
    }
    pads.draw(ctx)
    text(ctx, `Floor ${floor + 1}   Score ${score}`, 10, 12, { size: 13, align: 'left', color: 'rgba(255,255,255,.75)' })
    ctx.fillStyle = '#25253d'; ctx.fillRect(W - 110, 6, 100, 10); ctx.fillStyle = battery < 20 ? COLORS.red : COLORS.yellow; ctx.fillRect(W - 110, 6, battery, 10)
    if (floorT < 3 && state === 'play') text(ctx, floor === 0 ? 'Find the green exit. Something is coming…' : `Floor ${floor + 1}`, W / 2, H / 2 - 40, { size: 20, color: 'rgba(255,255,255,.8)' })
    if (state === 'caught') text(ctx, 'CAUGHT', W / 2, H / 2, { size: 64, color: COLORS.red })
  })
  return () => g.destroy()
}
