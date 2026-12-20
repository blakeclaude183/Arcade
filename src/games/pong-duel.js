import { createGame, clear, glow, noGlow, text, clamp, particles, beep, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 800, H = 500, PH = 90, PW = 12, WIN = 7
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  let mode = null, s1 = 0, s2 = 0, over = false, serveT = 1, hits = 0, t = 0
  const p1 = { y: H / 2 }, p2 = { y: H / 2 }
  const ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 }
  const serve = (dir) => { Object.assign(ball, { x: W / 2, y: H / 2, vx: 0, vy: 0 }); serveT = 1; hits = 0; ball.dir = dir }
  serve(1)
  let touchY = null
  g.onDown((p) => {
    if (!mode) { if (p.y > 220 && p.y < 290) mode = 'cpu'; else if (p.y > 310 && p.y < 380) mode = '2p'; return }
    touchY = p.y
  })
  g.onMove((p) => { if (mode && (g.pointer.down || mode === 'cpu')) touchY = p.y })

  g.loop((dt) => {
    t += dt
    if (!mode) {
      if (g.hit('Digit1')) mode = 'cpu'; if (g.hit('Digit2')) mode = '2p'
      clear(ctx, W, H)
      text(ctx, 'PADDLE DUEL', W / 2, 130, { size: 46, color: COLORS.pink })
      text(ctx, `First to ${WIN}`, W / 2, 175, { size: 18, color: 'rgba(255,255,255,.6)' })
      const btn = (y, label, col) => { glow(ctx, col, 16); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(W / 2 - 160, y, 320, 70, 14); ctx.fill(); noGlow(ctx); text(ctx, label, W / 2, y + 36, { size: 22, color: '#07070f' }) }
      btn(220, '1 · Play vs CPU', COLORS.blue); btn(310, '2 · Two players (W/S vs ↑/↓)', COLORS.pink)
      return
    }
    if (!over) {
      if (g.key('KeyW')) { p1.y -= 480 * dt; touchY = null }
      if (g.key('KeyS')) { p1.y += 480 * dt; touchY = null }
      if (mode === 'cpu' && g.key('ArrowUp')) { p1.y -= 480 * dt; touchY = null }
      if (mode === 'cpu' && g.key('ArrowDown')) { p1.y += 480 * dt; touchY = null }
      if (touchY != null) p1.y += (touchY - p1.y) * Math.min(1, dt * 14)
      if (mode === '2p') { if (g.key('ArrowUp')) p2.y -= 480 * dt; if (g.key('ArrowDown')) p2.y += 480 * dt }
      else {
        const target = ball.vx > 0 ? ball.y + Math.sin(t * 2) * 20 : H / 2
        const sp = 300 + s1 * 25
        p2.y += clamp(target - p2.y, -sp * dt, sp * dt)
      }
      p1.y = clamp(p1.y, PH / 2, H - PH / 2); p2.y = clamp(p2.y, PH / 2, H - PH / 2)
      if (serveT > 0) { serveT -= dt; if (serveT <= 0) { ball.vx = 360 * ball.dir; ball.vy = (Math.random() - 0.5) * 300 } }
      ball.x += ball.vx * dt; ball.y += ball.vy * dt
      if (ball.y < 8 || ball.y > H - 8) { ball.vy *= -1; ball.y = clamp(ball.y, 8, H - 8); beep(250, 0.03) }
      const hit = (px, py, side) => {
        if (Math.abs(ball.x - px) < PW / 2 + 8 && Math.abs(ball.y - py) < PH / 2 + 8 && Math.sign(ball.vx) === side) {
          hits++; const off = (ball.y - py) / (PH / 2), sp = Math.min(900, Math.hypot(ball.vx, ball.vy) * 1.06)
          const a = off * 0.9
          ball.vx = -side * Math.cos(a) * sp; ball.vy = Math.sin(a) * sp
          beep(side < 0 ? 520 : 440, 0.05); fx.burst(ball.x, ball.y, side < 0 ? COLORS.blue : COLORS.pink, 10)
        }
      }
      hit(30, p1.y, -1); hit(W - 30, p2.y, 1)
      if (ball.x < -20 || ball.x > W + 20) {
        const p1Scored = ball.x > W
        if (p1Scored) s1++; else s2++
        beep(p1Scored ? 900 : 160, 0.25, 'triangle'); api.onScore(s1)
        if (s1 >= WIN || s2 >= WIN) {
          over = true
          if (mode === 'cpu') g.timeout(() => api.onGameOver(Math.max(0, s1 * 10 + (s1 >= WIN ? 50 : 0) - s2 * 2), { won: s1 >= WIN, message: `${s1} – ${s2}` }), 800)
          else g.timeout(() => api.onGameOver(null, { won: true, message: `${s1 >= WIN ? 'Left' : 'Right'} player wins ${Math.max(s1, s2)} – ${Math.min(s1, s2)}!` }), 800)
        } else serve(p1Scored ? 1 : -1)
      }
    }
    fx.update(dt)
    clear(ctx, W, H)
    ctx.setLineDash([10, 12]); ctx.strokeStyle = '#25253d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.setLineDash([])
    text(ctx, String(s1), W / 2 - 60, 50, { size: 48, color: COLORS.blue }); text(ctx, String(s2), W / 2 + 60, 50, { size: 48, color: COLORS.pink })
    glow(ctx, COLORS.blue, 20); ctx.fillStyle = COLORS.blue; ctx.beginPath(); ctx.roundRect(30 - PW / 2, p1.y - PH / 2, PW, PH, 6); ctx.fill()
    glow(ctx, COLORS.pink, 20); ctx.fillStyle = COLORS.pink; ctx.beginPath(); ctx.roundRect(W - 30 - PW / 2, p2.y - PH / 2, PW, PH, 6); ctx.fill()
    if (!over) { glow(ctx, '#fff', 20); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, 8, 0, 7); ctx.fill() }
    noGlow(ctx); fx.draw(ctx)
    if (serveT > 0 && !over) text(ctx, mode === 'cpu' ? 'Mouse / touch or W/S to move' : 'Left: W/S · Right: ↑/↓', W / 2, H - 30, { size: 15, color: 'rgba(255,255,255,.5)' })
  })
  return () => g.destroy()
}
