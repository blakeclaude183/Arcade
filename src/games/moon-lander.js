import { createGame, clear, glow, noGlow, text, rand, particles, beep, touchButtons, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 800, H = 560, GRAV = 55
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  const pads = touchButtons(g, [
    { x: 60, y: H - 60, r: 34, label: '⟲', code: 'ArrowLeft' }, { x: 145, y: H - 60, r: 34, label: '⟳', code: 'ArrowRight' },
    { x: W - 70, y: H - 60, r: 40, label: '▲', code: 'ArrowUp' },
  ])
  let level = 1, score = 0, ship, terrain, landing, state, msgT = 0, t = 0
  const stars = Array.from({ length: 80 }, () => ({ x: rand(0, W), y: rand(0, H * 0.7), a: rand(0.2, 0.9) }))

  function setup() {
    terrain = []; landing = []
    const n = 40, step = W / n
    let y = rand(H - 160, H - 90)
    const padCount = Math.max(1, 3 - Math.floor((level - 1) / 2))
    const padAt = new Set(); while (padAt.size < padCount) padAt.add(Math.floor(rand(3, n - 6)))
    for (let i = 0; i <= n; i++) {
      if (padAt.has(i)) {
        const mult = level > 1 && Math.random() < 0.5 ? 3 : padCount === 1 ? 4 : 2
        const w = Math.max(2, 4 - Math.floor(level / 2))
        landing.push({ x1: i * step, x2: (i + w) * step, y, mult })
        for (let k = 0; k < w; k++) terrain.push({ x: (i + k) * step, y })
        i += w - 1; continue
      }
      y = Math.max(H * 0.45, Math.min(H - 30, y + rand(-60, 60) * (1 + level * 0.1)))
      terrain.push({ x: i * step, y })
    }
    terrain.push({ x: W, y })
    ship = { x: rand(150, W - 150), y: 60, vx: rand(-40, 40), vy: 0, a: 0, fuel: Math.max(400, 1000 - level * 80) }
    state = 'fly'
  }
  setup()
  const groundAt = (x) => { for (let i = 0; i < terrain.length - 1; i++) { const a = terrain[i], b = terrain[i + 1]; if (x >= a.x && x <= b.x) return a.y + (b.y - a.y) * ((x - a.x) / (b.x - a.x || 1)) } return H }

  g.loop((dt) => {
    t += dt
    const thrust = state === 'fly' && g.key('ArrowUp', 'KeyW', 'Space') && ship.fuel > 0
    if (state === 'fly') {
      if (g.key('ArrowLeft', 'KeyA')) ship.a -= 2.5 * dt
      if (g.key('ArrowRight', 'KeyD')) ship.a += 2.5 * dt
      ship.a = Math.max(-1.6, Math.min(1.6, ship.a))
      if (thrust) { ship.vx += Math.sin(ship.a) * 120 * dt; ship.vy -= Math.cos(ship.a) * 120 * dt; ship.fuel -= 60 * dt; if (Math.random() < 0.6) fx.burst(ship.x - Math.sin(ship.a) * 14, ship.y + Math.cos(ship.a) * 14, COLORS.orange, 1, 60) }
      ship.vy += GRAV * dt; ship.x += ship.vx * dt; ship.y += ship.vy * dt
      if (ship.x < 0) ship.x += W; if (ship.x > W) ship.x -= W
      const feet = ship.y + 12
      if (feet >= groundAt(ship.x - 9) || feet >= groundAt(ship.x + 9) || feet >= groundAt(ship.x)) {
        const pad = landing.find((p) => ship.x - 9 >= p.x1 && ship.x + 9 <= p.x2)
        const soft = ship.vy < 45 && Math.abs(ship.vx) < 25 && Math.abs(ship.a) < 0.25
        if (pad && soft) {
          const pts = Math.round((50 + ship.fuel / 10) * pad.mult)
          score += pts; state = 'landed'; msgT = 2; beep(1000, 0.3, 'triangle'); fx.burst(ship.x, ship.y, COLORS.green, 30)
          api.onScore(score)
          g.timeout(() => { level++; setup() }, 2000)
        } else {
          state = 'crashed'; beep(80, 0.6, 'sawtooth', 0.08); fx.burst(ship.x, ship.y, COLORS.orange, 50, 250); fx.burst(ship.x, ship.y, '#fff', 20)
          g.timeout(() => api.onGameOver(score, { message: `Crashed on level ${level}` }), 1400)
        }
      }
      if (ship.y < -200) ship.vy = Math.max(ship.vy, 0)
    }
    if (thrust && Math.random() < 0.3) beep(60 + Math.random() * 40, 0.05, 'sawtooth', 0.015)
    fx.update(dt)
    clear(ctx, W, H)
    for (const s of stars) { ctx.globalAlpha = s.a; ctx.fillStyle = '#fff'; ctx.fillRect(s.x, s.y, 1.5, 1.5) } ctx.globalAlpha = 1
    ctx.fillStyle = '#10101e'; ctx.beginPath(); ctx.moveTo(0, H); terrain.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.lineTo(W, H); ctx.fill()
    glow(ctx, '#14b8a6', 10); ctx.strokeStyle = '#14b8a6'; ctx.lineWidth = 2; ctx.beginPath(); terrain.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke()
    for (const p of landing) { glow(ctx, COLORS.green, 16); ctx.strokeStyle = COLORS.green; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(p.x1, p.y); ctx.lineTo(p.x2, p.y); ctx.stroke(); noGlow(ctx); text(ctx, `x${p.mult}`, (p.x1 + p.x2) / 2, p.y + 16, { size: 13, color: COLORS.green }) }
    if (state !== 'crashed') {
      ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.a)
      glow(ctx, '#e5e7f0', 12); ctx.strokeStyle = '#e5e7f0'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(0, -4, 8, Math.PI, 0); ctx.lineTo(8, 4); ctx.lineTo(-8, 4); ctx.closePath(); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-10, 12); ctx.moveTo(6, 4); ctx.lineTo(10, 12); ctx.stroke()
      if (thrust) { glow(ctx, COLORS.orange, 20); ctx.fillStyle = COLORS.orange; ctx.beginPath(); ctx.moveTo(-4, 5); ctx.lineTo(0, 12 + Math.random() * 12); ctx.lineTo(4, 5); ctx.fill() }
      ctx.restore()
    }
    noGlow(ctx); fx.draw(ctx); pads.draw(ctx)
    const vOk = ship.vy < 45, hOk = Math.abs(ship.vx) < 25, aOk = Math.abs(ship.a) < 0.25
    text(ctx, `Score ${score}   Level ${level}`, 14, 20, { size: 16, align: 'left' })
    text(ctx, `Fuel`, 14, 44, { size: 13, align: 'left', color: 'rgba(255,255,255,.6)' })
    ctx.fillStyle = '#25253d'; ctx.fillRect(54, 38, 150, 10); ctx.fillStyle = ship.fuel < 150 ? COLORS.red : COLORS.yellow; ctx.fillRect(54, 38, 150 * Math.max(0, ship.fuel) / 1000, 10)
    text(ctx, `↓ ${Math.round(ship.vy)}`, W - 14, 20, { size: 15, align: 'right', color: vOk ? COLORS.green : COLORS.red })
    text(ctx, `→ ${Math.round(Math.abs(ship.vx))}`, W - 14, 40, { size: 15, align: 'right', color: hOk ? COLORS.green : COLORS.red })
    text(ctx, `∠ ${Math.round(ship.a * 57)}°`, W - 14, 60, { size: 15, align: 'right', color: aOk ? COLORS.green : COLORS.red })
    if (state === 'landed') text(ctx, 'Touchdown!', W / 2, H / 2 - 60, { size: 40, color: COLORS.green })
    if (t < 4 && level === 1 && !pads.visible) text(ctx, '↑ thrust · ← → rotate · land slow & upright on green', W / 2, H / 2 - 100, { size: 16, color: 'rgba(255,255,255,.6)' })
  })
  return () => g.destroy()
}
