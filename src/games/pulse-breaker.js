import { createGame, clear, glow, noGlow, text, hud, clamp, particles, beep, pick, COLORS } from './engine.js'

const ROW_COLORS = [COLORS.pink, COLORS.purple, '#818cf8', COLORS.blue, COLORS.green, COLORS.yellow]

export default function start(container, api) {
  const W = 800, H = 560
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  let score = 0, lives = 3, level = 1, over = false
  const pad = { x: W / 2, w: 110, h: 12, y: H - 36, wideT: 0 }
  let balls = [], bricks = [], caps = []

  function buildLevel() {
    bricks = []
    const cols = 12, rows = Math.min(4 + level, 8), bw = 58, bh = 20, gap = 6
    const ox = (W - cols * (bw + gap) + gap) / 2
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (level % 2 === 0 && (r + c) % 5 === 0) continue
      const hp = level > 2 && r < 2 ? 2 : 1
      bricks.push({ x: ox + c * (bw + gap), y: 60 + r * (bh + gap), w: bw, h: bh, hp, color: ROW_COLORS[r % ROW_COLORS.length] })
    }
    resetBall()
  }
  function resetBall() { balls = [{ x: pad.x, y: pad.y - 10, vx: 0, vy: 0, r: 7, stuck: true }]; caps = [] }
  const launch = () => balls.forEach((b) => { if (b.stuck) { b.stuck = false; const sp = 380 + level * 25; b.vx = (Math.random() - 0.5) * 200; b.vy = -Math.sqrt(sp * sp - b.vx * b.vx) } })
  g.onMove((p) => { pad.x = p.x })
  g.onDown((p) => { pad.x = p.x; launch() })
  buildLevel()

  g.loop((dt) => {
    if (!over) {
      if (g.key('ArrowLeft', 'KeyA')) pad.x -= 600 * dt
      if (g.key('ArrowRight', 'KeyD')) pad.x += 600 * dt
      if (g.hit('Space', 'ArrowUp')) launch()
      pad.wideT = Math.max(0, pad.wideT - dt)
      pad.w = pad.wideT > 0 ? 170 : 110
      pad.x = clamp(pad.x, pad.w / 2, W - pad.w / 2)
      for (const b of balls) {
        if (b.stuck) { b.x = pad.x; b.y = pad.y - b.r - 1; continue }
        const steps = 3
        for (let s = 0; s < steps; s++) {
          b.x += (b.vx * dt) / steps; b.y += (b.vy * dt) / steps
          if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) }
          if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) }
          if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) }
          if (b.vy > 0 && b.y + b.r > pad.y && b.y < pad.y + pad.h && Math.abs(b.x - pad.x) < pad.w / 2 + b.r) {
            const sp = Math.hypot(b.vx, b.vy) * 1.01, off = (b.x - pad.x) / (pad.w / 2)
            const a = off * 1.05
            b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; beep(330, 0.04)
          }
          for (const br of bricks) {
            if (br.hp <= 0) continue
            if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
              const ox = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r)), oy = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r))
              if (ox < oy) b.vx *= -1; else b.vy *= -1
              br.hp--; beep(520 + br.y, 0.05)
              if (br.hp <= 0) {
                score += 10 * level; fx.burst(br.x + br.w / 2, br.y + br.h / 2, br.color)
                if (Math.random() < 0.13) caps.push({ x: br.x + br.w / 2, y: br.y, type: pick(['W', 'M', 'M', '+']) })
              }
              break
            }
          }
        }
      }
      balls = balls.filter((b) => b.y < H + 20)
      if (!balls.length) {
        lives--; beep(120, 0.3, 'sawtooth')
        if (lives <= 0) { over = true; g.timeout(() => api.onGameOver(score), 600) } else resetBall()
      }
      for (const c of caps) {
        c.y += 150 * dt
        if (c.y > pad.y - 8 && c.y < pad.y + 16 && Math.abs(c.x - pad.x) < pad.w / 2 + 12) {
          c.got = true; beep(880, 0.1, 'triangle'); score += 25
          if (c.type === 'W') pad.wideT = 12
          if (c.type === '+') lives = Math.min(lives + 1, 6)
          if (c.type === 'M') { const src = balls.find((b) => !b.stuck) || balls[0]; for (let k = 0; k < 2; k++) balls.push({ ...src, stuck: false, vx: (Math.random() - 0.5) * 500, vy: -380 }) }
        }
      }
      caps = caps.filter((c) => !c.got && c.y < H)
      if (bricks.every((b) => b.hp <= 0)) { level++; score += 100; beep(1200, 0.25, 'triangle'); buildLevel() }
      api.onScore(score)
    }
    fx.update(dt)
    clear(ctx, W, H)
    for (const br of bricks) if (br.hp > 0) { glow(ctx, br.color, 10); ctx.fillStyle = br.color; ctx.globalAlpha = br.hp > 1 ? 1 : 0.85; ctx.beginPath(); ctx.roundRect(br.x, br.y, br.w, br.h, 4); ctx.fill(); if (br.hp > 1) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke() } }
    ctx.globalAlpha = 1
    for (const c of caps) { glow(ctx, COLORS.green, 12); ctx.fillStyle = COLORS.green; ctx.beginPath(); ctx.roundRect(c.x - 14, c.y - 8, 28, 16, 8); ctx.fill(); noGlow(ctx); text(ctx, c.type, c.x, c.y + 1, { size: 12, color: '#000' }) }
    glow(ctx, COLORS.blue, 20); ctx.fillStyle = COLORS.blue; ctx.beginPath(); ctx.roundRect(pad.x - pad.w / 2, pad.y, pad.w, pad.h, 6); ctx.fill()
    glow(ctx, '#fff', 16); ctx.fillStyle = '#fff'; for (const b of balls) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill() }
    noGlow(ctx); fx.draw(ctx)
    hud(ctx, W, `Score ${score}   Level ${level}`, '♥'.repeat(Math.max(lives, 0)), COLORS.white)
    if (balls.some((b) => b.stuck) && !over) text(ctx, 'Click / Space to launch', W / 2, H / 2 + 60, { size: 18, color: 'rgba(255,255,255,.6)' })
  })
  return () => g.destroy()
}
