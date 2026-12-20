import { createGame, clear, glow, noGlow, text, hud, rand, particles, beep, dist, touchButtons, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 800, H = 560
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  const pads = touchButtons(g, [
    { x: 60, y: H - 60, r: 34, label: '⟲', code: 'ArrowLeft' }, { x: 145, y: H - 60, r: 34, label: '⟳', code: 'ArrowRight' },
    { x: W - 145, y: H - 60, r: 34, label: '▲', code: 'ArrowUp' }, { x: W - 60, y: H - 60, r: 34, label: '●', code: 'Space' },
  ])
  const ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, inv: 2, cd: 0 }
  let rocks = [], bullets = [], score = 0, lives = 3, wave = 0, over = false, t = 0

  const makeRock = (x, y, size) => {
    const n = 10, pts = Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2, r: rand(0.7, 1.15) }))
    const sp = rand(30, 70) + wave * 8 + (3 - size) * 25, a = rand(0, Math.PI * 2)
    return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size, r: size * 16, pts, rot: rand(-1, 1), ang: 0 }
  }
  function nextWave() {
    wave++
    for (let i = 0; i < 3 + wave; i++) {
      let x, y; do { x = rand(0, W); y = rand(0, H) } while (dist(x, y, ship.x, ship.y) < 180)
      rocks.push(makeRock(x, y, 3))
    }
  }
  nextWave()
  const wrap = (o) => { if (o.x < -30) o.x += W + 60; if (o.x > W + 30) o.x -= W + 60; if (o.y < -30) o.y += H + 60; if (o.y > H + 30) o.y -= H + 60 }

  g.loop((dt) => {
    t += dt
    const thrust = !over && g.key('ArrowUp', 'KeyW')
    if (!over) {
      if (g.key('ArrowLeft', 'KeyA')) ship.a -= 4.2 * dt
      if (g.key('ArrowRight', 'KeyD')) ship.a += 4.2 * dt
      if (thrust) { ship.vx += Math.cos(ship.a) * 300 * dt; ship.vy += Math.sin(ship.a) * 300 * dt }
      ship.vx *= 0.992; ship.vy *= 0.992
      ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship)
      ship.cd -= dt; ship.inv -= dt
      if (g.key('Space') && ship.cd <= 0) {
        ship.cd = 0.2; beep(800, 0.04, 'square', 0.02)
        bullets.push({ x: ship.x + Math.cos(ship.a) * 16, y: ship.y + Math.sin(ship.a) * 16, vx: Math.cos(ship.a) * 520 + ship.vx, vy: Math.sin(ship.a) * 520 + ship.vy, life: 1.1 })
      }
    }
    for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; wrap(b) }
    const spawned = []
    for (const r of rocks) {
      r.x += r.vx * dt; r.y += r.vy * dt; r.ang += r.rot * dt; wrap(r)
      for (const b of bullets) if (b.life > 0 && dist(b.x, b.y, r.x, r.y) < r.r) {
        b.life = 0; r.dead = true; score += [0, 100, 50, 20][r.size]; beep(150 + r.size * 40, 0.12, 'sawtooth', 0.04)
        fx.burst(r.x, r.y, COLORS.orange, 10 + r.size * 4)
        if (r.size > 1) spawned.push(makeRock(r.x, r.y, r.size - 1), makeRock(r.x, r.y, r.size - 1))
        break
      }
      if (!over && !r.dead && ship.inv <= 0 && dist(r.x, r.y, ship.x, ship.y) < r.r + 10) {
        lives--; fx.burst(ship.x, ship.y, COLORS.blue, 30, 220); beep(90, 0.5, 'sawtooth', 0.06)
        if (lives <= 0) { over = true; g.timeout(() => api.onGameOver(score), 1000) }
        else Object.assign(ship, { x: W / 2, y: H / 2, vx: 0, vy: 0, inv: 2.5 })
      }
    }
    rocks = rocks.filter((r) => !r.dead).concat(spawned)
    bullets = bullets.filter((b) => b.life > 0)
    if (!rocks.length && !over) { score += 250; nextWave(); ship.inv = 1.5 }
    api.onScore(score)
    fx.update(dt)

    clear(ctx, W, H)
    ctx.lineWidth = 2.5
    for (const r of rocks) {
      glow(ctx, COLORS.orange, 12); ctx.strokeStyle = COLORS.orange; ctx.beginPath()
      r.pts.forEach((p, i) => { const x = r.x + Math.cos(p.a + r.ang) * r.r * p.r, y = r.y + Math.sin(p.a + r.ang) * r.r * p.r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) })
      ctx.closePath(); ctx.stroke()
    }
    glow(ctx, COLORS.green, 10); ctx.fillStyle = COLORS.green; for (const b of bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 2.5, 0, 7); ctx.fill() }
    if (!over && (ship.inv <= 0 || Math.floor(t * 10) % 2)) {
      ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.a)
      glow(ctx, COLORS.blue, 16); ctx.strokeStyle = COLORS.blue; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-11, -10); ctx.lineTo(-6, 0); ctx.lineTo(-11, 10); ctx.closePath(); ctx.stroke()
      if (thrust) { ctx.strokeStyle = COLORS.yellow; ctx.beginPath(); ctx.moveTo(-8, -5); ctx.lineTo(-18 - Math.random() * 8, 0); ctx.lineTo(-8, 5); ctx.stroke() }
      ctx.restore()
    }
    noGlow(ctx); fx.draw(ctx); pads.draw(ctx)
    hud(ctx, W, `Score ${score}   Wave ${wave}`, '♥'.repeat(Math.max(0, lives)))
    if (t < 3 && !pads.visible) text(ctx, '← → rotate · ↑ thrust · Space fire', W / 2, H - 30, { size: 16, color: 'rgba(255,255,255,.55)' })
  })
  return () => g.destroy()
}
