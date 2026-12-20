import { createGame, clear, glow, noGlow, text, randInt, particles, beep, COLORS } from './engine.js'

const KEYMAP = ['KeyQ', 'KeyW', 'KeyE', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyX', 'KeyC']
const NUMMAP = ['Numpad7', 'Numpad8', 'Numpad9', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad1', 'Numpad2', 'Numpad3']

export default function start(container, api) {
  const W = 560, H = 620, S = 150, GAP = 20, OX = (W - (3 * S + 2 * GAP)) / 2, OY = 110
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  const holes = Array.from({ length: 9 }, () => null)
  let score = 0, lives = 3, t = 0, spawn = 0.8, over = false, hitFx = []
  const rect = (i) => ({ x: OX + (i % 3) * (S + GAP), y: OY + Math.floor(i / 3) * (S + GAP) })
  function whack(i) {
    if (over) return
    const h = holes[i], r = rect(i)
    hitFx.push({ i, t: 0.15 })
    if (!h || h.hit) return
    h.hit = true; h.life = Math.min(h.life, 0.15)
    if (h.type === 'friend') { lives--; beep(120, 0.3, 'sawtooth', 0.06); fx.burst(r.x + S / 2, r.y + S / 2, COLORS.green, 14); checkDead() }
    else { const pts = h.type === 'gold' ? 30 : 10; score += pts; beep(h.type === 'gold' ? 1200 : 800, 0.07, 'square', 0.03); fx.burst(r.x + S / 2, r.y + S / 2, h.type === 'gold' ? COLORS.yellow : COLORS.red, 18); api.onScore(score) }
  }
  function checkDead() { if (lives <= 0 && !over) { over = true; g.timeout(() => api.onGameOver(score), 800) } }
  g.onDown((p) => { for (let i = 0; i < 9; i++) { const r = rect(i); if (p.x > r.x && p.x < r.x + S && p.y > r.y && p.y < r.y + S) whack(i) } })

  g.loop((dt) => {
    t += dt
    for (let i = 0; i < 9; i++) if (g.hit(KEYMAP[i], NUMMAP[i])) whack(i)
    if (!over) {
      spawn -= dt
      if (spawn <= 0) {
        spawn = Math.max(0.32, 0.9 - t * 0.008)
        const empty = holes.map((h, i) => (h ? -1 : i)).filter((i) => i >= 0)
        if (empty.length) {
          const i = empty[randInt(0, empty.length - 1)], r = Math.random()
          const life = Math.max(0.55, 1.4 - t * 0.012)
          holes[i] = { type: r < 0.12 ? 'gold' : r < 0.3 ? 'friend' : 'glitch', life, max: life, hit: false }
        }
      }
      for (let i = 0; i < 9; i++) {
        const h = holes[i]; if (!h) continue
        h.life -= dt
        if (h.life <= 0) {
          if (!h.hit && h.type !== 'friend') { lives--; beep(200, 0.15, 'triangle', 0.04); checkDead() }
          holes[i] = null
        }
      }
    }
    hitFx.forEach((f) => (f.t -= dt)); hitFx = hitFx.filter((f) => f.t > 0)
    fx.update(dt)
    clear(ctx, W, H)
    text(ctx, `Score ${score}`, 30, 50, { size: 26, align: 'left' })
    text(ctx, '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives)), W - 30, 50, { size: 26, align: 'right', color: COLORS.pink })
    for (let i = 0; i < 9; i++) {
      const r = rect(i), h = holes[i]
      ctx.fillStyle = hitFx.some((f) => f.i === i) ? '#2a2a50' : '#161628'; ctx.strokeStyle = '#25253d'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.roundRect(r.x, r.y, S, S, 18); ctx.fill(); ctx.stroke()
      text(ctx, KEYMAP[i].slice(3), r.x + 16, r.y + 18, { size: 12, color: 'rgba(255,255,255,.2)' })
      if (!h) continue
      const k = h.hit ? h.life / 0.15 : Math.min(1, (h.max - h.life) / 0.12, h.life / 0.12)
      const sz = (S - 40) * Math.max(0, Math.min(1, k)), cx = r.x + S / 2, cy = r.y + S / 2
      const col = h.type === 'gold' ? COLORS.yellow : h.type === 'friend' ? COLORS.green : COLORS.red
      glow(ctx, col, 20); ctx.fillStyle = col
      ctx.beginPath(); ctx.roundRect(cx - sz / 2 + (h.type === 'glitch' ? (Math.random() - 0.5) * 6 : 0), cy - sz / 2, sz, sz, 14); ctx.fill(); noGlow(ctx)
      if (sz > 30) {
        ctx.fillStyle = '#07070f'
        if (h.type === 'friend') { ctx.beginPath(); ctx.arc(cx - 16, cy - 8, 6, 0, 7); ctx.arc(cx + 16, cy - 8, 6, 0, 7); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#07070f'; ctx.beginPath(); ctx.arc(cx, cy + 6, 16, 0.2, Math.PI - 0.2); ctx.stroke() }
        else { ctx.fillRect(cx - 24, cy - 14, 14, 8); ctx.fillRect(cx + 10, cy - 14, 14, 8); ctx.fillRect(cx - 20, cy + 14, 40, 6); if (Math.random() < 0.3) { ctx.fillStyle = COLORS.blue; ctx.fillRect(cx - sz / 2, cy + randInt(-30, 30), sz, 3) } }
      }
    }
    fx.draw(ctx)
    if (t < 3) text(ctx, 'Zap red & gold · spare the green bots', W / 2, H - 25, { size: 16, color: 'rgba(255,255,255,.6)' })
  })
  return () => g.destroy()
}
