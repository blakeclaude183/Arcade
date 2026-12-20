import { createGame, clear, glow, noGlow, text, hud, rand, randInt, particles, beep, pick, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 420, H = 680, LANES = 4, LW = 80, RX = (W - LANES * LW) / 2
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  const laneX = (l) => RX + l * LW + LW / 2
  const car = { lane: 1, x: laneX(1), y: H - 110 }
  let cars = [], cells = [], speed = 320, dist = 0, bonus = 0, over = false, spawn = 0, roadY = 0, boost = 0, t = 0
  const move = (d) => { if (!over) { car.lane = Math.max(0, Math.min(LANES - 1, car.lane + d)); beep(500, 0.03, 'triangle', 0.02) } }
  g.onDown((p) => move(p.x < W / 2 ? -1 : 1))

  g.loop((dt) => {
    t += dt
    if (g.hit('ArrowLeft', 'KeyA')) move(-1)
    if (g.hit('ArrowRight', 'KeyD')) move(1)
    if (!over) {
      speed += dt * 9
      boost = Math.max(0, boost - dt)
      const sp = speed + (boost > 0 ? 250 : 0)
      dist += sp * dt / 10
      roadY = (roadY + sp * dt) % 60
      car.x += (laneX(car.lane) - car.x) * Math.min(1, dt * 16)
      spawn -= dt
      if (spawn <= 0) {
        spawn = Math.max(0.35, 1.1 - speed / 1400)
        const used = new Set()
        const n = Math.random() < Math.min(0.6, speed / 1500) ? 2 : 1
        for (let i = 0; i < n; i++) { let l; do { l = randInt(0, LANES - 1) } while (used.has(l)); used.add(l); cars.push({ lane: l, y: -80, v: rand(0.35, 0.6), color: pick([COLORS.red, COLORS.purple, COLORS.orange, COLORS.pink]) }) }
        if (Math.random() < 0.35) { let l; do { l = randInt(0, LANES - 1) } while (used.has(l)); cells.push({ lane: l, y: -40 }) }
      }
      for (const c of cars) {
        c.y += sp * (1 - c.v) * dt
        if (Math.abs(c.y - car.y) < 62 && Math.abs(laneX(c.lane) - car.x) < 44) {
          over = true; fx.burst(car.x, car.y, COLORS.blue, 40, 250); fx.burst(car.x, car.y, COLORS.yellow, 20); beep(80, 0.6, 'sawtooth', 0.07)
          g.timeout(() => api.onGameOver(Math.floor(dist) + bonus), 1000)
        }
      }
      for (const c of cells) {
        c.y += sp * dt
        if (!c.got && Math.abs(c.y - car.y) < 40 && Math.abs(laneX(c.lane) - car.x) < 40) { c.got = true; bonus += 50; boost = 1.5; beep(1000, 0.12, 'triangle'); fx.burst(laneX(c.lane), c.y, COLORS.green, 16) }
      }
      cars = cars.filter((c) => c.y < H + 100); cells = cells.filter((c) => !c.got && c.y < H + 50)
      api.onScore(Math.floor(dist) + bonus)
    }
    fx.update(dt)
    // sky / road
    const grd = ctx.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#1a0633'); grd.addColorStop(1, '#07070f')
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#0b0b18'; ctx.fillRect(RX, 0, LANES * LW, H)
    glow(ctx, COLORS.purple, 14); ctx.fillStyle = COLORS.purple; ctx.fillRect(RX - 4, 0, 4, H); ctx.fillRect(RX + LANES * LW, 0, 4, H)
    noGlow(ctx); ctx.fillStyle = 'rgba(250,204,21,.6)'
    for (let l = 1; l < LANES; l++) for (let y = -60 + roadY; y < H; y += 60) ctx.fillRect(RX + l * LW - 2, y, 4, 30)
    for (const c of cells) { glow(ctx, COLORS.green, 18); ctx.fillStyle = COLORS.green; ctx.beginPath(); ctx.roundRect(laneX(c.lane) - 12, c.y - 16, 24, 32, 5); ctx.fill(); noGlow(ctx); text(ctx, '⚡', laneX(c.lane), c.y + 1, { size: 16, color: '#000' }) }
    const drawCar = (x, y, color, me) => {
      glow(ctx, color, 18); ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - 22, y - 38, 44, 76, 10); ctx.fill()
      noGlow(ctx); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - 16, y + (me ? -22 : 8), 32, 16); ctx.fillRect(x - 16, y + (me ? 12 : -26), 32, 10)
      ctx.fillStyle = me ? '#fff' : '#ffd'; ctx.fillRect(x - 18, y + (me ? -40 : 34), 8, 4); ctx.fillRect(x + 10, y + (me ? -40 : 34), 8, 4)
    }
    for (const c of cars) drawCar(laneX(c.lane), c.y, c.color, false)
    if (!over) { drawCar(car.x, car.y, COLORS.blue, true); if (boost > 0) { ctx.fillStyle = COLORS.green; ctx.globalAlpha = 0.7; ctx.fillRect(car.x - 10, car.y + 38, 20, 10 + Math.random() * 25); ctx.globalAlpha = 1 } }
    fx.draw(ctx)
    hud(ctx, W, `${Math.floor(dist) + bonus}`, `${Math.floor((speed + (boost > 0 ? 250 : 0)) / 3)} km/h`)
    if (t < 3) text(ctx, '← → or tap left/right', W / 2, H / 2, { size: 16, color: 'rgba(255,255,255,.6)' })
  })
  return () => g.destroy()
}
