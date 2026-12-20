import { createGame, clear, glow, noGlow, text, hud, gridBg, randInt, particles, beep, COLORS } from './engine.js'

export default function start(container, api) {
  const C = 24, COLS = 30, ROWS = 20
  const g = createGame(container, COLS * C, ROWS * C)
  const { ctx } = g
  const fx = particles()
  let snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]
  let dir = { x: 1, y: 0 }
  const queue = []
  let food = null, gold = null, score = 0, acc = 0, over = false, t = 0

  const free = () => { let p; do { p = { x: randInt(0, COLS - 1), y: randInt(0, ROWS - 1) } } while (snake.some((s) => s.x === p.x && s.y === p.y) || (food && food.x === p.x && food.y === p.y)); return p }
  food = free()
  const turn = (x, y) => {
    const last = queue.length ? queue[queue.length - 1] : dir
    if (last.x === -x && last.y === -y) return
    if (last.x === x && last.y === y) return
    if (queue.length < 3) queue.push({ x, y })
  }
  let sx = 0, sy = 0
  g.onDown((p) => { sx = p.x; sy = p.y })
  g.onUp((p) => { const dx = p.x - sx, dy = p.y - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; Math.abs(dx) > Math.abs(dy) ? turn(Math.sign(dx), 0) : turn(0, Math.sign(dy)) })

  function step() {
    if (queue.length) dir = queue.shift()
    const h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y }
    if (h.x < 0 || h.y < 0 || h.x >= COLS || h.y >= ROWS || snake.some((s) => s.x === h.x && s.y === h.y)) {
      over = true; beep(110, 0.4, 'sawtooth', 0.06)
      snake.forEach((s) => fx.burst(s.x * C + C / 2, s.y * C + C / 2, COLORS.green, 3))
      g.timeout(() => api.onGameOver(score), 900); return
    }
    snake.unshift(h)
    if (h.x === food.x && h.y === food.y) {
      score += 1; beep(660, 0.06); fx.burst(h.x * C + 12, h.y * C + 12, COLORS.green); food = free()
      if (!gold && Math.random() < 0.18) gold = { ...free(), ttl: 6 }
    } else if (gold && h.x === gold.x && h.y === gold.y) {
      score += 5; beep(990, 0.12, 'triangle'); fx.burst(h.x * C + 12, h.y * C + 12, COLORS.yellow, 24); gold = null
      snake.push({ ...snake[snake.length - 1] }, { ...snake[snake.length - 1] })
    } else snake.pop()
    api.onScore(score)
  }

  g.loop((dt) => {
    t += dt
    if (g.hit('ArrowUp', 'KeyW')) turn(0, -1)
    if (g.hit('ArrowDown', 'KeyS')) turn(0, 1)
    if (g.hit('ArrowLeft', 'KeyA')) turn(-1, 0)
    if (g.hit('ArrowRight', 'KeyD')) turn(1, 0)
    if (!over) {
      const speed = Math.max(0.055, 0.13 - snake.length * 0.0025)
      acc += dt
      while (acc >= speed && !over) { acc -= speed; step() }
      if (gold) { gold.ttl -= dt; if (gold.ttl <= 0) gold = null }
    }
    fx.update(dt)
    clear(ctx, g.width, g.height); gridBg(ctx, g.width, g.height, C, 'rgba(57,255,20,0.05)')
    const pulse = 1 + Math.sin(t * 8) * 0.15
    glow(ctx, COLORS.green, 18); ctx.fillStyle = COLORS.green
    ctx.beginPath(); ctx.arc(food.x * C + C / 2, food.y * C + C / 2, 6 * pulse, 0, 7); ctx.fill()
    if (gold) { glow(ctx, COLORS.yellow, 20); ctx.fillStyle = gold.ttl < 2 && Math.sin(t * 20) > 0 ? '#fff' : COLORS.yellow; ctx.beginPath(); ctx.arc(gold.x * C + C / 2, gold.y * C + C / 2, 8 * pulse, 0, 7); ctx.fill() }
    if (!over) snake.forEach((s, i) => {
      const k = 1 - i / (snake.length + 8)
      glow(ctx, COLORS.blue, i === 0 ? 20 : 8)
      ctx.fillStyle = i === 0 ? '#fff' : `rgba(34,211,238,${0.35 + k * 0.65})`
      ctx.beginPath(); ctx.roundRect(s.x * C + 2, s.y * C + 2, C - 4, C - 4, i === 0 ? 7 : 5); ctx.fill()
    })
    noGlow(ctx); fx.draw(ctx)
    hud(ctx, g.width, `Score ${score}`, `Length ${snake.length}`)
    if (t < 2.5 && !over) text(ctx, 'Arrows / WASD / swipe', g.width / 2, g.height - 30, { size: 16, color: 'rgba(255,255,255,.5)' })
  })
  return () => g.destroy()
}
