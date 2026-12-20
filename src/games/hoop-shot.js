import { createGame, clear, glow, noGlow, text, particles, beep, clamp, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 800, H = 560, GRAV = 1500, BR = 18
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  const home = { x: 160, y: H - 110 }
  const hoop = { x: 600, y: 230, w: 72, vx: 0 }
  let ball = { ...home, vx: 0, vy: 0, live: false, scored: false, touched: false }
  let aim = null, score = 0, streak = 0, time = 60, over = false, flash = null, t = 0, shots = 0, made = 0

  const reset = () => {
    ball = { x: home.x, y: home.y, vx: 0, vy: 0, live: false, scored: false, touched: false }
    if (score >= 10) { hoop.vx = hoop.vx || 90 }
    if (score >= 25) home.x = 120 + Math.random() * 140
    ball.x = home.x
  }
  g.onDown((p) => { if (!ball.live && !over && Math.hypot(p.x - ball.x, p.y - ball.y) < 140) aim = { x: p.x, y: p.y } })
  g.onMove((p) => { if (aim) { aim.cx = p.x; aim.cy = p.y } })
  g.onUp((p) => {
    if (!aim) return
    const dx = aim.x - p.x, dy = aim.y - p.y
    aim = null
    if (Math.hypot(dx, dy) < 15) return
    const pw = clamp(Math.hypot(dx, dy), 0, 220) / 220
    const ang = Math.atan2(dy, dx)
    ball.vx = Math.cos(ang) * pw * 1250; ball.vy = Math.sin(ang) * pw * 1250
    ball.live = true; shots++; beep(300, 0.06, 'triangle', 0.03)
  })
  const rimL = () => ({ x: hoop.x - hoop.w / 2, y: hoop.y }), rimR = () => ({ x: hoop.x + hoop.w / 2, y: hoop.y })

  g.loop((dt) => {
    t += dt
    if (!over) {
      time -= dt
      if (time <= 0) { time = 0; over = true; g.timeout(() => api.onGameOver(score, { message: `${made}/${shots} shots made` }), 600) }
    }
    if (hoop.vx) { hoop.x += hoop.vx * dt; if (hoop.x < 440 || hoop.x > 700) hoop.vx *= -1 }
    if (ball.live) {
      const sub = 4
      for (let i = 0; i < sub; i++) {
        const d = dt / sub
        ball.vy += GRAV * d; ball.x += ball.vx * d; ball.y += ball.vy * d
        for (const r of [rimL(), rimR()]) {
          const dx = ball.x - r.x, dy = ball.y - r.y, dd = Math.hypot(dx, dy)
          if (dd < BR + 4) { const nx = dx / dd, ny = dy / dd, dot = ball.vx * nx + ball.vy * ny; if (dot < 0) { ball.vx -= 1.6 * dot * nx; ball.vy -= 1.6 * dot * ny; ball.touched = true; beep(200, 0.04) } ball.x = r.x + nx * (BR + 4); ball.y = r.y + ny * (BR + 4) }
        }
        // backboard
        const bbx = hoop.x + hoop.w / 2 + 14
        if (ball.x + BR > bbx && ball.x < bbx + 10 && ball.y > hoop.y - 110 && ball.y < hoop.y + 10 && ball.vx > 0) { ball.vx *= -0.6; ball.x = bbx - BR; ball.touched = true; beep(150, 0.05) }
        if (!ball.scored && ball.vy > 0 && ball.y > hoop.y && ball.y - ball.vy * d <= hoop.y && Math.abs(ball.x - hoop.x) < hoop.w / 2 - 4) {
          ball.scored = true; streak++; made++
          const pts = (ball.touched ? 2 : 3) * Math.min(streak, 5)
          score += pts; api.onScore(score); beep(ball.touched ? 700 : 1000, 0.15, 'triangle')
          flash = { txt: (ball.touched ? '+' : 'SWISH! +') + pts, t: 1 }; fx.burst(hoop.x, hoop.y + 20, ball.touched ? COLORS.orange : COLORS.green, 24)
          time = Math.min(time + 1, 60)
        }
        if (ball.y > H - BR) { ball.y = H - BR; ball.vy *= -0.5; ball.vx *= 0.8 }
      }
      if ((ball.y >= H - BR - 1 && Math.abs(ball.vy) < 120) || ball.x < -50 || ball.x > W + 50) {
        if (!ball.scored) { streak = 0; flash = { txt: 'Miss', t: 0.7 } }
        reset()
      }
    }
    if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null }
    fx.update(dt)
    clear(ctx, W, H)
    ctx.fillStyle = '#120a1e'; ctx.fillRect(0, H - 40, W, 40)
    glow(ctx, COLORS.purple, 10); ctx.strokeStyle = COLORS.purple; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, H - 40); ctx.lineTo(W, H - 40); ctx.stroke()
    // backboard + pole
    const bbx = hoop.x + hoop.w / 2 + 14
    noGlow(ctx); ctx.fillStyle = '#2a2a44'; ctx.fillRect(bbx + 4, hoop.y - 110, 6, H)
    glow(ctx, '#e5e7f0', 10); ctx.strokeStyle = '#e5e7f0'; ctx.strokeRect(bbx, hoop.y - 110, 10, 120)
    // net
    noGlow(ctx); ctx.strokeStyle = 'rgba(229,231,240,.6)'; ctx.lineWidth = 1.5; ctx.beginPath()
    for (let i = 0; i <= 6; i++) { const x = hoop.x - hoop.w / 2 + (hoop.w / 6) * i; ctx.moveTo(x, hoop.y); ctx.lineTo(hoop.x - hoop.w / 3 + (hoop.w / 1.5 / 6) * i, hoop.y + 50) }
    ctx.stroke()
    // ball
    glow(ctx, COLORS.orange, 20); ctx.fillStyle = COLORS.orange; ctx.beginPath(); ctx.arc(ball.x, ball.y, BR, 0, 7); ctx.fill()
    noGlow(ctx); ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ball.x, ball.y, BR, 0, 7); ctx.moveTo(ball.x - BR, ball.y); ctx.lineTo(ball.x + BR, ball.y); ctx.stroke()
    // rim in front
    glow(ctx, COLORS.orange, 16); ctx.strokeStyle = COLORS.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hoop.x - hoop.w / 2, hoop.y); ctx.lineTo(hoop.x + hoop.w / 2, hoop.y); ctx.stroke()
    noGlow(ctx)
    if (aim && aim.cx != null) {
      const dx = aim.x - aim.cx, dy = aim.y - aim.cy, pw = clamp(Math.hypot(dx, dy), 0, 220) / 220, ang = Math.atan2(dy, dx)
      let x = ball.x, y = ball.y, vx = Math.cos(ang) * pw * 1250, vy = Math.sin(ang) * pw * 1250
      ctx.fillStyle = COLORS.blue
      for (let i = 0; i < 14; i++) { for (let k = 0; k < 3; k++) { vy += GRAV * 0.016; x += vx * 0.016; y += vy * 0.016 } ctx.globalAlpha = 1 - i / 14; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill() }
      ctx.globalAlpha = 1
    }
    fx.draw(ctx)
    text(ctx, `Score ${score}`, 16, 24, { size: 20, align: 'left' })
    text(ctx, `${Math.ceil(time)}s`, W / 2, 24, { size: 22, color: time < 10 ? COLORS.red : COLORS.white })
    if (streak > 1) text(ctx, `Streak x${Math.min(streak, 5)}`, W - 16, 24, { size: 18, align: 'right', color: COLORS.green })
    if (flash) text(ctx, flash.txt, hoop.x, hoop.y - 140, { size: 30, color: flash.txt === 'Miss' ? COLORS.red : COLORS.green })
    if (t < 4 && !ball.live) text(ctx, 'Drag back from the ball, release to shoot', W / 2, H / 2 - 120, { size: 18, color: 'rgba(255,255,255,.6)' })
  })
  return () => g.destroy()
}
