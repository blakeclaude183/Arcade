import { createGame, clear, glow, noGlow, text, hud, clamp, rand, particles, beep, dist, isTouch, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 480, H = 680
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  const touch = isTouch()
  const ship = { x: W / 2, y: H - 80, hp: 3, inv: 0, power: 1, cd: 0 }
  let bullets = [], enemies = [], shots = [], cores = [], score = 0, t = 0, spawn = 0, over = false
  const stars = Array.from({ length: 70 }, () => ({ x: rand(0, W), y: rand(0, H), s: rand(20, 120) }))
  let target = null
  g.onDown((p) => { target = { x: p.x, y: p.y - 60 } })
  g.onMove((p) => { if (g.pointer.down) target = { x: p.x, y: p.y - 60 } })
  g.onUp(() => { target = null })

  function spawnEnemy() {
    const lvl = Math.floor(t / 20)
    const r = Math.random()
    if (r < 0.6) enemies.push({ x: rand(30, W - 30), y: -20, vx: rand(-40, 40), vy: rand(80, 120) + lvl * 10, hp: 1, r: 14, type: 'drone', color: COLORS.red, pts: 10, cd: rand(1, 3) })
    else if (r < 0.85) enemies.push({ x: rand(40, W - 40), y: -20, vx: 0, vy: 60 + lvl * 6, hp: 3 + lvl, r: 20, type: 'tank', color: COLORS.orange, pts: 30, cd: rand(0.5, 1.5) })
    else enemies.push({ x: Math.random() < 0.5 ? -20 : W + 20, y: rand(60, 220), vx: 0, vy: 0, hp: 2, r: 12, type: 'zip', color: COLORS.pink, pts: 20, cd: 1, phase: rand(0, 6) })
  }

  g.loop((dt) => {
    t += dt
    for (const s of stars) { s.y += s.s * dt; if (s.y > H) { s.y = 0; s.x = rand(0, W) } }
    if (!over) {
      let dx = 0, dy = 0
      if (g.key('ArrowLeft', 'KeyA')) dx--
      if (g.key('ArrowRight', 'KeyD')) dx++
      if (g.key('ArrowUp', 'KeyW')) dy--
      if (g.key('ArrowDown', 'KeyS')) dy++
      ship.x += dx * 320 * dt; ship.y += dy * 320 * dt
      if (target) { ship.x += (target.x - ship.x) * Math.min(1, dt * 12); ship.y += (target.y - ship.y) * Math.min(1, dt * 12) }
      ship.x = clamp(ship.x, 20, W - 20); ship.y = clamp(ship.y, 60, H - 30)
      ship.cd -= dt; ship.inv -= dt
      if (ship.cd <= 0) { // always auto-fire
        ship.cd = 0.16; beep(900, 0.03, 'square', 0.015)
        const p = ship.power
        bullets.push({ x: ship.x, y: ship.y - 20, vx: 0 })
        if (p >= 2) { bullets.push({ x: ship.x - 12, y: ship.y - 10, vx: -40 }, { x: ship.x + 12, y: ship.y - 10, vx: 40 }) }
        if (p >= 3) { bullets.push({ x: ship.x - 18, y: ship.y, vx: -120 }, { x: ship.x + 18, y: ship.y, vx: 120 }) }
      }
      spawn -= dt
      if (spawn <= 0) { spawnEnemy(); spawn = Math.max(0.28, 1.1 - t * 0.012) }
      for (const b of bullets) { b.y -= 640 * dt; b.x += b.vx * dt }
      bullets = bullets.filter((b) => b.y > -10)
      for (const e of enemies) {
        if (e.type === 'zip') { e.phase += dt; e.vx = e.vx || (e.x < 0 ? 160 : -160); e.x += e.vx * dt; e.y += Math.sin(e.phase * 3) * 60 * dt }
        else { e.x += e.vx * dt; e.y += e.vy * dt; if (e.x < 20 || e.x > W - 20) e.vx *= -1 }
        e.cd -= dt
        if (e.cd <= 0 && e.y > 0 && e.y < H - 150) {
          e.cd = e.type === 'tank' ? 1.4 : rand(1.5, 3)
          const a = Math.atan2(ship.y - e.y, ship.x - e.x), sp = 200 + t
          shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp })
        }
        for (const b of bullets) if (!b.dead && dist(b.x, b.y, e.x, e.y) < e.r + 4) {
          b.dead = true; e.hp--; fx.burst(b.x, b.y, e.color, 3, 80)
          if (e.hp <= 0) { e.dead = true; score += e.pts; beep(200, 0.08, 'sawtooth', 0.03); fx.burst(e.x, e.y, e.color, 18); if (Math.random() < (e.type === 'tank' ? 0.5 : 0.07)) cores.push({ x: e.x, y: e.y }) }
        }
        if (!e.dead && ship.inv <= 0 && dist(e.x, e.y, ship.x, ship.y) < e.r + 12) { e.dead = true; hurt() }
      }
      bullets = bullets.filter((b) => !b.dead)
      enemies = enemies.filter((e) => !e.dead && e.y < H + 40 && e.x > -60 && e.x < W + 60)
      for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; if (ship.inv <= 0 && dist(s.x, s.y, ship.x, ship.y) < 12) { s.dead = true; hurt() } }
      shots = shots.filter((s) => !s.dead && s.y < H + 10 && s.y > -10 && s.x > -10 && s.x < W + 10)
      for (const c of cores) { c.y += 90 * dt; if (dist(c.x, c.y, ship.x, ship.y) < 26) { c.dead = true; ship.power = Math.min(3, ship.power + 1); score += 50; beep(1200, 0.15, 'triangle') } }
      cores = cores.filter((c) => !c.dead && c.y < H + 10)
      api.onScore(score)
    }
    function hurt() {
      ship.hp--; ship.inv = 1.6; ship.power = Math.max(1, ship.power - 1); beep(100, 0.3, 'sawtooth', 0.06); fx.burst(ship.x, ship.y, COLORS.blue, 20)
      if (ship.hp <= 0) { over = true; fx.burst(ship.x, ship.y, '#fff', 40, 260); g.timeout(() => api.onGameOver(score), 900) }
    }
    fx.update(dt)
    clear(ctx, W, H)
    ctx.fillStyle = '#fff'; for (const s of stars) { ctx.globalAlpha = s.s / 140; ctx.fillRect(s.x, s.y, 2, 2) } ctx.globalAlpha = 1
    glow(ctx, COLORS.green, 10); ctx.fillStyle = COLORS.green; for (const b of bullets) ctx.fillRect(b.x - 2, b.y - 8, 4, 14)
    glow(ctx, COLORS.red, 10); ctx.fillStyle = '#ff8fa3'; for (const s of shots) { ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, 7); ctx.fill() }
    for (const e of enemies) {
      glow(ctx, e.color, 14); ctx.fillStyle = e.color; ctx.beginPath()
      if (e.type === 'tank') { ctx.roundRect(e.x - e.r, e.y - e.r * 0.7, e.r * 2, e.r * 1.4, 6) }
      else if (e.type === 'zip') { ctx.moveTo(e.x, e.y - e.r); ctx.lineTo(e.x + e.r, e.y); ctx.lineTo(e.x, e.y + e.r); ctx.lineTo(e.x - e.r, e.y) }
      else { ctx.moveTo(e.x - e.r, e.y - e.r * 0.6); ctx.lineTo(e.x + e.r, e.y - e.r * 0.6); ctx.lineTo(e.x, e.y + e.r) }
      ctx.fill()
    }
    glow(ctx, COLORS.blue, 16); ctx.fillStyle = COLORS.blue; for (const c of cores) { ctx.beginPath(); ctx.arc(c.x, c.y, 9, 0, 7); ctx.fill() }
    if (!over && (ship.inv <= 0 || Math.floor(t * 12) % 2)) {
      glow(ctx, COLORS.blue, 22); ctx.fillStyle = '#e0faff'; ctx.beginPath()
      ctx.moveTo(ship.x, ship.y - 20); ctx.lineTo(ship.x + 16, ship.y + 14); ctx.lineTo(ship.x, ship.y + 7); ctx.lineTo(ship.x - 16, ship.y + 14); ctx.fill()
      ctx.fillStyle = COLORS.orange; ctx.fillRect(ship.x - 3, ship.y + 10, 6, 6 + Math.random() * 8)
    }
    noGlow(ctx); fx.draw(ctx)
    hud(ctx, W, `Score ${score}`, '♥'.repeat(Math.max(0, ship.hp)) + '  ⚡' + ship.power)
    if (t < 3) text(ctx, touch ? 'Drag to move, auto-fire' : 'Move: arrows/WASD or mouse drag · auto-fire', W / 2, H / 2, { size: 15, color: 'rgba(255,255,255,.6)' })
  })
  return () => g.destroy()
}
