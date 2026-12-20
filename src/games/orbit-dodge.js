import { createGame, clear, glow, noGlow, text, hud, rand, particles, beep, dist, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 640, H = 640, CX = W / 2, CY = H / 2, R_OUT = 190, R_IN = 110
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  let ang = 0, dirn = 1, inner = false, rad = R_OUT, t = 0, score = 0, over = false, spawn = 1, shards = [], stars = [], holdT = 0, holding = false, bonusPts = 0
  const flip = () => { if (!over) { dirn *= -1; beep(600, 0.04, 'triangle', 0.03) } }
  g.onDown(() => { holding = true; holdT = 0 })
  g.onUp(() => { if (holdT < 0.22) flip(); holding = false })

  g.loop((dt) => {
    t += dt
    if (g.hit('Space', 'Enter', 'ArrowLeft', 'ArrowRight')) flip()
    const wantInner = g.key('ShiftLeft', 'ShiftRight', 'ArrowDown', 'KeyS') || (holding && (holdT += dt) > 0.22)
    if (!over) {
      inner = wantInner
      rad += ((inner ? R_IN : R_OUT) - rad) * Math.min(1, dt * 10)
      const sp = 2.2 + t * 0.02
      ang += dirn * sp * dt * (R_OUT / rad) * 0.85
      score = Math.floor(t * 10) + bonusPts
      spawn -= dt
      if (spawn <= 0) {
        spawn = Math.max(0.22, 0.9 - t * 0.012)
        const a = rand(0, Math.PI * 2), sx = CX + Math.cos(a) * 470, sy = CY + Math.sin(a) * 470
        const ta = rand(0, Math.PI * 2), tr = Math.random() < 0.5 ? R_OUT : R_IN
        const tx = CX + Math.cos(ta) * tr * 0.6, ty = CY + Math.sin(ta) * tr * 0.6
        const d = Math.hypot(tx - sx, ty - sy), s = 170 + t * 3
        shards.push({ x: sx, y: sy, vx: (tx - sx) / d * s, vy: (ty - sy) / d * s, rot: rand(0, 6) })
        if (Math.random() < 0.18) { const sa = rand(0, Math.PI * 2), sr = Math.random() < 0.5 ? R_OUT : R_IN; stars.push({ x: CX + Math.cos(sa) * sr, y: CY + Math.sin(sa) * sr, life: 5 }) }
      }
    }
    const px = CX + Math.cos(ang) * rad, py = CY + Math.sin(ang) * rad
    for (const s of shards) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.rot += dt * 5
      if (!over && dist(s.x, s.y, px, py) < 15) {
        over = true; fx.burst(px, py, COLORS.blue, 40, 250); beep(90, 0.5, 'sawtooth', 0.07)
        g.timeout(() => api.onGameOver(score), 900)
      }
    }
    shards = shards.filter((s) => Math.abs(s.x - CX) < 520 && Math.abs(s.y - CY) < 520)
    for (const s of stars) { s.life -= dt; if (!over && dist(s.x, s.y, px, py) < 20) { s.life = 0; bonusPts += 50; beep(1100, 0.1, 'triangle'); fx.burst(s.x, s.y, COLORS.yellow, 18) } }
    stars = stars.filter((s) => s.life > 0)
    api.onScore(score)
    fx.update(dt)

    clear(ctx, W, H)
    ctx.lineWidth = 2
    ctx.strokeStyle = inner ? '#25253d' : '#3b3b66'; ctx.beginPath(); ctx.arc(CX, CY, R_OUT, 0, 7); ctx.stroke()
    ctx.strokeStyle = inner ? '#3b3b66' : '#25253d'; ctx.beginPath(); ctx.arc(CX, CY, R_IN, 0, 7); ctx.stroke()
    const pulse = 26 + Math.sin(t * 3) * 4
    glow(ctx, COLORS.purple, 40); ctx.fillStyle = COLORS.purple; ctx.beginPath(); ctx.arc(CX, CY, pulse, 0, 7); ctx.fill()
    for (const s of stars) { glow(ctx, COLORS.yellow, 16); ctx.fillStyle = COLORS.yellow; text(ctx, '★', s.x, s.y, { size: 22, color: COLORS.yellow }) }
    glow(ctx, COLORS.red, 14); ctx.fillStyle = COLORS.red
    for (const s of shards) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.fill(); ctx.restore() }
    if (!over) { glow(ctx, COLORS.blue, 22); ctx.fillStyle = '#e0faff'; ctx.beginPath(); ctx.arc(px, py, 10, 0, 7); ctx.fill() }
    noGlow(ctx); fx.draw(ctx)
    hud(ctx, W, `Score ${score}`, `${t.toFixed(1)}s`)
    if (t < 4) text(ctx, 'Tap / Space: reverse   ·   Hold / Shift: inner ring', CX, H - 30, { size: 15, color: 'rgba(255,255,255,.6)' })
  })
  return () => g.destroy()
}
