import { createGame, clear, glow, noGlow, text, randInt, shuffle, beep, particles, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 600, H = 560
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  let score = 0, streak = 0, time = 60, q, over = false, flash = null, solved = 0
  function make() {
    const lvl = Math.min(6, Math.floor(solved / 5))
    const ops = ['+', '−', '×', '÷'].slice(0, Math.min(4, 2 + Math.floor(lvl / 2) + (lvl > 0 ? 1 : 0)))
    const op = ops[randInt(0, ops.length - 1)]
    const m = 10 + lvl * 8
    let a, b, ans
    if (op === '+') { a = randInt(2, m); b = randInt(2, m); ans = a + b }
    else if (op === '−') { a = randInt(5, m + 5); b = randInt(1, a); ans = a - b }
    else if (op === '×') { a = randInt(2, 5 + lvl * 2); b = randInt(2, 9 + lvl); ans = a * b }
    else { b = randInt(2, 9 + lvl); ans = randInt(2, 9 + lvl); a = b * ans }
    const opts = new Set([ans])
    while (opts.size < 4) { const d = ans + randInt(-10, 10) * (Math.random() < 0.5 ? 1 : (op === '×' ? b : 1)); if (d !== ans && d >= 0) opts.add(d) }
    q = { text: `${a} ${op} ${b}`, ans, opts: shuffle([...opts]) }
  }
  make()
  const boxes = () => [0, 1, 2, 3].map((i) => ({ x: 60 + (i % 2) * 250, y: 280 + Math.floor(i / 2) * 120, w: 230, h: 100 }))
  function answer(i) {
    if (over) return
    const b = boxes()[i]
    if (q.opts[i] === q.ans) {
      streak++; solved++; const pts = 10 * Math.min(1 + Math.floor(streak / 3), 5); score += pts; time = Math.min(99, time + 1)
      beep(700 + Math.min(streak, 10) * 40, 0.08, 'triangle'); fx.burst(b.x + b.w / 2, b.y + b.h / 2, COLORS.green, 16); flash = { i, ok: true, t: 0.25 }
    } else { streak = 0; time -= 3; beep(150, 0.2, 'sawtooth', 0.05); flash = { i, ok: false, t: 0.35 } }
    api.onScore(score); make()
  }
  g.onDown((p) => boxes().forEach((b, i) => { if (p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h) answer(i) }))

  g.loop((dt) => {
    for (let k = 0; k < 4; k++) if (g.hit('Digit' + (k + 1), 'Numpad' + (k + 1))) answer(k)
    if (!over) { time -= dt; if (time <= 0) { time = 0; over = true; beep(200, 0.5, 'triangle'); g.timeout(() => api.onGameOver(score, { message: `${solved} solved` }), 500) } }
    if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null }
    fx.update(dt)
    clear(ctx, W, H)
    ctx.fillStyle = '#25253d'; ctx.fillRect(40, 30, W - 80, 10)
    ctx.fillStyle = time < 10 ? COLORS.red : COLORS.green; ctx.fillRect(40, 30, (W - 80) * Math.min(1, time / 60), 10)
    text(ctx, `${Math.ceil(time)}s`, W / 2, 62, { size: 16, color: 'rgba(255,255,255,.6)' })
    text(ctx, `Score ${score}`, 40, 62, { size: 16, align: 'left' })
    if (streak >= 3) text(ctx, `🔥 x${Math.min(1 + Math.floor(streak / 3), 5)}`, W - 40, 62, { size: 16, align: 'right', color: COLORS.orange })
    glow(ctx, '#e879f9', 20); text(ctx, q.text, W / 2, 175, { size: 72, color: '#fff' }); noGlow(ctx)
    boxes().forEach((b, i) => {
      const f = flash && flash.i === i
      ctx.fillStyle = f ? (flash.ok ? 'rgba(57,255,20,.3)' : 'rgba(244,63,94,.35)') : '#161628'
      ctx.strokeStyle = '#3b3b66'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 14); ctx.fill(); ctx.stroke()
      text(ctx, String(q.opts[i]), b.x + b.w / 2, b.y + b.h / 2 + 2, { size: 38 })
      text(ctx, String(i + 1), b.x + 16, b.y + 18, { size: 12, color: 'rgba(255,255,255,.3)' })
    })
    fx.draw(ctx)
  })
  return () => g.destroy()
}
