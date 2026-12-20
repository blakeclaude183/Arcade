import { createGame, clear, glow, noGlow, text, rand, particles, beep, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 420, H = 680
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  const P = { x: W / 2, y: H - 120, vx: 0, vy: -800, r: 14 }
  let plats = [], camY = 0, maxH = 0, over = false, t = 0
  const JUMP = -820, SPRING = -1450, GRAV = 1700
  function addPlat(y) {
    const h = -y / 100
    const r = Math.random()
    let type = 'normal'
    if (h > 15 && r < Math.min(0.3, h / 300)) type = 'moving'
    else if (h > 25 && r < 0.42 && r > 0.3) type = 'crumble'
    plats.push({ x: rand(10, W - 80), y, w: 70, type, dir: Math.random() < 0.5 ? -1 : 1, spring: type !== 'crumble' && Math.random() < 0.08 })
  }
  plats.push({ x: W / 2 - 35, y: H - 60, w: 70, type: 'normal' })
  for (let y = H - 140; y > -H; y -= rand(70, 100)) addPlat(y)
  let touchDir = 0
  g.onDown((p) => { touchDir = p.x < W / 2 ? -1 : 1 })
  g.onMove((p) => { if (g.pointer.down) touchDir = p.x < W / 2 ? -1 : 1 })
  g.onUp(() => { touchDir = 0 })

  g.loop((dt) => {
    t += dt
    if (!over) {
      let dir = touchDir
      if (g.key('ArrowLeft', 'KeyA')) dir = -1
      if (g.key('ArrowRight', 'KeyD')) dir = 1
      P.vx += (dir * 420 - P.vx) * Math.min(1, dt * 10)
      P.x += P.vx * dt
      if (P.x < -P.r) P.x = W + P.r; if (P.x > W + P.r) P.x = -P.r
      const prevY = P.y
      P.vy += GRAV * dt; P.y += P.vy * dt
      for (const pl of plats) {
        if (pl.type === 'moving') { pl.x += pl.dir * 90 * dt; if (pl.x < 0 || pl.x + pl.w > W) pl.dir *= -1 }
        if (pl.gone) continue
        if (P.vy > 0 && prevY + P.r <= pl.y && P.y + P.r >= pl.y && P.x > pl.x - 6 && P.x < pl.x + pl.w + 6) {
          if (pl.type === 'crumble') { pl.gone = true; fx.burst(P.x, pl.y, COLORS.red, 12); beep(160, 0.1, 'sawtooth', 0.03); continue }
          if (pl.spring && Math.abs(P.x - (pl.x + pl.w / 2)) < 16) { P.vy = SPRING; beep(900, 0.15, 'triangle'); fx.burst(P.x, pl.y, COLORS.yellow, 14) }
          else { P.vy = JUMP; beep(440, 0.04, 'triangle', 0.02) }
          P.y = pl.y - P.r
        }
      }
      // camera follows upward
      const target = P.y - H * 0.42
      if (target < camY) camY = target
      maxH = Math.max(maxH, Math.floor((H - 120 - P.y) / 10))
      plats = plats.filter((pl) => pl.y < camY + H + 40)
      let top = Math.min(...plats.map((pl) => pl.y))
      while (top > camY - 120) { top -= rand(70, 100 + Math.min(60, maxH / 40)); addPlat(top) }
      if (P.y - camY > H + 40) { over = true; beep(150, 0.6, 'sawtooth', 0.05); g.timeout(() => api.onGameOver(maxH), 700) }
      api.onScore(maxH)
    }
    fx.update(dt)
    const grd = ctx.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#0d0221'); grd.addColorStop(1, '#07070f')
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H)
    ctx.save(); ctx.translate(0, -camY)
    for (const pl of plats) {
      if (pl.gone) continue
      const c = pl.type === 'moving' ? COLORS.purple : pl.type === 'crumble' ? COLORS.red : COLORS.green
      glow(ctx, c, 12); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(pl.x, pl.y, pl.w, 10, 5); ctx.fill()
      if (pl.type === 'crumble') { noGlow(ctx); ctx.strokeStyle = '#07070f'; ctx.beginPath(); ctx.moveTo(pl.x + 25, pl.y); ctx.lineTo(pl.x + 32, pl.y + 10); ctx.moveTo(pl.x + 48, pl.y); ctx.lineTo(pl.x + 42, pl.y + 10); ctx.stroke() }
      if (pl.spring) { glow(ctx, COLORS.yellow, 10); ctx.fillStyle = COLORS.yellow; ctx.fillRect(pl.x + pl.w / 2 - 9, pl.y - 8, 18, 8) }
    }
    if (!over || P.y - camY < H) {
      glow(ctx, COLORS.blue, 20); ctx.fillStyle = COLORS.blue; ctx.beginPath(); ctx.arc(P.x, P.y, P.r, 0, 7); ctx.fill()
      noGlow(ctx); ctx.fillStyle = '#07070f'; ctx.beginPath(); ctx.arc(P.x - 5 + P.vx / 120, P.y - 3, 2.5, 0, 7); ctx.arc(P.x + 5 + P.vx / 120, P.y - 3, 2.5, 0, 7); ctx.fill()
    }
    noGlow(ctx); fx.draw(ctx); ctx.restore()
    text(ctx, `${maxH} m`, 14, 22, { size: 18, align: 'left' })
    if (t < 3) text(ctx, '← → or hold left/right side', W / 2, H / 2 + 120, { size: 16, color: 'rgba(255,255,255,.6)' })
  })
  return () => g.destroy()
}
