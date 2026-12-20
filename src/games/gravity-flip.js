import { createGame, clear, glow, noGlow, text, hud, rand, particles, beep, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 800, H = 450, TOP = 50, BOT = H - 50, PW = 26
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  const p = { x: 160, y: BOT - PW, vy: 0, grav: 1, onSurf: true }
  let obs = [], speed = 300, dist = 0, over = false, nextAt = 600, t = 0, scroll = 0
  const flip = () => { if (!over && p.onSurf) { p.grav *= -1; p.onSurf = false; beep(p.grav > 0 ? 300 : 600, 0.06, 'triangle', 0.03) } }
  g.onDown(flip)

  // obstacles: spikes on floor/ceiling, or gaps (holes in floor/ceiling)
  function gen(x) {
    const kind = Math.random()
    const side = Math.random() < 0.5 ? 'bot' : 'top'
    if (kind < 0.55) { const n = 1 + Math.floor(Math.random() * 3); obs.push({ type: 'spike', side, x, w: n * 28 }) }
    else if (kind < 0.85) obs.push({ type: 'gap', side, x, w: rand(90, 140) + speed * 0.05 })
    else { obs.push({ type: 'spike', side: 'bot', x, w: 56 }); obs.push({ type: 'spike', side: 'top', x: x + 180, w: 56 }) }
  }

  g.loop((dt) => {
    t += dt
    if (g.hit('Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'Enter')) flip()
    if (!over) {
      speed += dt * 6
      const dx = speed * dt
      dist += dx; scroll = (scroll + dx) % 40
      for (const o of obs) o.x -= dx
      obs = obs.filter((o) => o.x + o.w > -50)
      nextAt -= dx
      if (nextAt <= 0) { gen(W + 20); nextAt = rand(220, 380) + speed * 0.25 }
      // physics
      p.vy += p.grav * 2600 * dt
      p.y += p.vy * dt
      const overGap = (side) => obs.some((o) => o.type === 'gap' && o.side === side && p.x + 4 > o.x && p.x + PW - 4 < o.x + o.w)
      p.onSurf = false
      if (p.grav > 0 && p.y + PW >= BOT && !overGap('bot') && p.y + PW < BOT + 20) { p.y = BOT - PW; p.vy = 0; p.onSurf = true }
      if (p.grav < 0 && p.y <= TOP && !overGap('top') && p.y > TOP - 20) { p.y = TOP; p.vy = 0; p.onSurf = true }
      let dead = p.y > H + 40 || p.y < -40 - PW
      for (const o of obs) if (o.type === 'spike' && p.x + PW - 5 > o.x && p.x + 5 < o.x + o.w) {
        if (o.side === 'bot' && p.y + PW > BOT - 22) dead = true
        if (o.side === 'top' && p.y < TOP + 22) dead = true
      }
      if (dead) { over = true; fx.burst(p.x + PW / 2, Math.max(20, Math.min(H - 20, p.y + PW / 2)), COLORS.blue, 40, 240); beep(90, 0.5, 'sawtooth', 0.06); g.timeout(() => api.onGameOver(Math.floor(dist / 10)), 900) }
      api.onScore(Math.floor(dist / 10))
    }
    fx.update(dt)
    clear(ctx, W, H)
    ctx.strokeStyle = 'rgba(132,204,22,.08)'; ctx.lineWidth = 1; ctx.beginPath()
    for (let x = -scroll; x < W; x += 40) { ctx.moveTo(x, TOP); ctx.lineTo(x, BOT) } ctx.stroke()
    // surfaces with gaps
    const drawSurface = (side) => {
      const y = side === 'bot' ? BOT : 0, h = side === 'bot' ? H - BOT : TOP
      const gaps = obs.filter((o) => o.type === 'gap' && o.side === side).sort((a, b) => a.x - b.x)
      glow(ctx, '#84cc16', 14); ctx.fillStyle = '#84cc16'
      let x = 0
      for (const gp of gaps) { if (gp.x > x) ctx.fillRect(x, y, gp.x - x, h); x = Math.max(x, gp.x + gp.w) }
      if (x < W) ctx.fillRect(x, y, W - x, h)
      noGlow(ctx); ctx.fillStyle = '#0a1405'
      x = 0; for (const gp of gaps) { if (gp.x > x) ctx.fillRect(x, side === 'bot' ? y + 4 : 0, gp.x - x, h - 4); x = Math.max(x, gp.x + gp.w) }
      if (x < W) ctx.fillRect(x, side === 'bot' ? y + 4 : 0, W - x, h - 4)
    }
    drawSurface('bot'); drawSurface('top')
    glow(ctx, COLORS.red, 12); ctx.fillStyle = COLORS.red
    for (const o of obs) if (o.type === 'spike') {
      ctx.beginPath()
      for (let x = o.x; x < o.x + o.w - 1; x += 28) {
        if (o.side === 'bot') { ctx.moveTo(x, BOT); ctx.lineTo(x + 14, BOT - 24); ctx.lineTo(x + 28, BOT) }
        else { ctx.moveTo(x, TOP); ctx.lineTo(x + 14, TOP + 24); ctx.lineTo(x + 28, TOP) }
      }
      ctx.fill()
    }
    if (!over) {
      glow(ctx, COLORS.blue, 20); ctx.fillStyle = COLORS.blue; ctx.beginPath(); ctx.roundRect(p.x, p.y, PW, PW, 5); ctx.fill()
      noGlow(ctx); ctx.fillStyle = '#07070f'; const ey = p.grav > 0 ? p.y + 8 : p.y + PW - 12; ctx.fillRect(p.x + 15, ey, 5, 5)
    }
    noGlow(ctx); fx.draw(ctx)
    text(ctx, `${Math.floor(dist / 10)} m`, 14, TOP + 20, { size: 16, align: 'left' })
    if (t < 3) text(ctx, 'Space / tap to flip gravity', W / 2, H / 2, { size: 18, color: 'rgba(255,255,255,.6)' })
  })
  return () => g.destroy()
}
