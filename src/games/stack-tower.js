import { createGame, clear, glow, noGlow, text, beep, particles, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 420, H = 680, BH = 28, BASEW = 220
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  let stack = [{ x: (W - BASEW) / 2, w: BASEW }], cur, dir = 1, speed = 200, score = 0, over = false, cam = 0, chips = [], perfectRun = 0, t = 0
  const hue = (i) => `hsl(${(190 + i * 9) % 360} 90% 60%)`
  const spawn = () => { const top = stack[stack.length - 1]; dir = stack.length % 2 ? 1 : -1; cur = { x: dir > 0 ? -top.w : W, w: top.w } }
  spawn()
  function drop() {
    if (over) return
    const top = stack[stack.length - 1]
    const l = Math.max(cur.x, top.x), r = Math.min(cur.x + cur.w, top.x + top.w), w = r - l
    if (w <= 0) {
      over = true; chips.push({ x: cur.x, w: cur.w, y: stack.length, vy: 0, i: stack.length }); beep(100, 0.5, 'sawtooth', 0.06)
      g.timeout(() => api.onGameOver(score, { message: `Tower height ${stack.length - 1}` }), 1100); return
    }
    if (Math.abs(cur.x - top.x) < 5) {
      perfectRun++; const grow = perfectRun >= 3 ? Math.min(BASEW, top.w + 10) - top.w : 0
      stack.push({ x: top.x - grow / 2, w: top.w + grow }); score += 2; beep(600 + perfectRun * 60, 0.12, 'triangle')
      fx.burst(W / 2, 0, '#fff', 0)
      flashPerfect = 0.6
    } else {
      perfectRun = 0
      const cutX = cur.x < top.x ? cur.x : r, cutW = cur.w - w
      chips.push({ x: cutX, w: cutW, y: stack.length, vy: 0, i: stack.length })
      stack.push({ x: l, w }); score += 1; beep(400, 0.06, 'triangle', 0.03)
    }
    speed = Math.min(520, 200 + stack.length * 8)
    api.onScore(score); spawn()
  }
  let flashPerfect = 0
  g.onDown(drop)

  g.loop((dt) => {
    t += dt
    if (g.hit('Space', 'Enter', 'ArrowDown')) drop()
    if (!over) { cur.x += dir * speed * dt; if (cur.x > W - cur.w * 0.2 && dir > 0) dir = -1; if (cur.x < -cur.w * 0.8 && dir < 0) dir = 1 }
    const target = Math.max(0, stack.length - 12) * BH
    cam += (target - cam) * Math.min(1, dt * 5)
    for (const c of chips) { c.vy += 900 * dt; c.fall = (c.fall || 0) + c.vy * dt }
    chips = chips.filter((c) => c.fall < H)
    flashPerfect = Math.max(0, flashPerfect - dt)
    fx.update(dt)
    const grd = ctx.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, `hsl(${(250 + stack.length * 4) % 360} 60% 10%)`); grd.addColorStop(1, '#07070f')
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H)
    const yOf = (i) => H - 80 - i * BH + cam
    stack.forEach((b, i) => { if (yOf(i) > H + BH) return; glow(ctx, hue(i), i === stack.length - 1 ? 18 : 6); ctx.fillStyle = hue(i); ctx.fillRect(b.x, yOf(i), b.w, BH - 2) })
    for (const c of chips) { ctx.fillStyle = hue(c.i); ctx.globalAlpha = 0.8; ctx.fillRect(c.x, yOf(c.y) + c.fall, c.w, BH - 2) } ctx.globalAlpha = 1
    if (!over) { glow(ctx, hue(stack.length), 20); ctx.fillStyle = hue(stack.length); ctx.fillRect(cur.x, yOf(stack.length), cur.w, BH - 2) }
    noGlow(ctx); fx.draw(ctx)
    text(ctx, String(score), W / 2, 70, { size: 56, color: '#fff' })
    if (flashPerfect > 0) text(ctx, perfectRun >= 3 ? 'PERFECT! +GROW' : 'PERFECT!', W / 2, 120, { size: 22, color: COLORS.green })
    if (t < 3) text(ctx, 'Tap / Space to drop', W / 2, H / 2, { size: 18, color: 'rgba(255,255,255,.6)' })
  })
  return () => g.destroy()
}
