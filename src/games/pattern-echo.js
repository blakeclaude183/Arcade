import { createGame, clear, glow, noGlow, text, randInt, beep, COLORS } from './engine.js'

export default function start(container, api) {
  const W = 560, H = 600, CX = W / 2, CY = 330, R = 210
  const g = createGame(container, W, H)
  const { ctx } = g
  const PADS = [
    { color: COLORS.blue, freq: 330, a0: -Math.PI / 2 }, { color: COLORS.green, freq: 392, a0: 0 },
    { color: COLORS.purple, freq: 494, a0: Math.PI / 2 }, { color: COLORS.pink, freq: 587, a0: Math.PI },
  ]
  let seq = [], idx = 0, phase = 'show', lit = -1, litT = 0, showI = 0, showT = 0.8, round = 0, over = false
  function next() { seq.push(randInt(0, 3)); round = seq.length; idx = 0; phase = 'show'; showI = 0; showT = 0.7; api.onScore(round - 1) }
  next()
  const press = (i) => {
    if (phase !== 'input' || over) return
    lit = i; litT = 0.25; beep(PADS[i].freq, 0.25, 'sine', 0.07)
    if (seq[idx] !== i) {
      over = true; phase = 'over'; beep(110, 0.6, 'sawtooth', 0.07)
      g.timeout(() => api.onGameOver(round - 1, { message: `You echoed ${round - 1} step${round - 1 === 1 ? '' : 's'}.` }), 900); return
    }
    idx++
    if (idx === seq.length) { phase = 'wait'; g.timeout(next, 800) }
  }
  g.onDown((p) => {
    const dx = p.x - CX, dy = p.y - CY, d = Math.hypot(dx, dy)
    if (d < 60 || d > R) return
    let a = Math.atan2(dy, dx) + Math.PI / 2; if (a < 0) a += Math.PI * 2
    press(Math.floor(a / (Math.PI / 2)) % 4)
  })

  g.loop((dt) => {
    for (let k = 0; k < 4; k++) if (g.hit('Digit' + (k + 1), 'Numpad' + (k + 1))) press(k)
    if (g.hit('ArrowUp')) press(0); if (g.hit('ArrowRight')) press(1); if (g.hit('ArrowDown')) press(2); if (g.hit('ArrowLeft')) press(3)
    if (phase === 'show') {
      showT -= dt
      if (showT <= 0) {
        if (showI < seq.length) { lit = seq[showI]; litT = Math.max(0.2, 0.45 - round * 0.015); beep(PADS[lit].freq, litT, 'sine', 0.07); showI++; showT = litT + Math.max(0.12, 0.25 - round * 0.01) }
        else { phase = 'input'; lit = -1 }
      }
    }
    if (litT > 0) { litT -= dt; if (litT <= 0) lit = -1 }
    clear(ctx, W, H)
    text(ctx, `Round ${round}`, CX, 50, { size: 28, color: '#a855f7' })
    text(ctx, phase === 'show' ? 'Watch…' : phase === 'input' ? 'Your turn' : phase === 'over' ? 'Wrong pad!' : 'Nice!', CX, 86, { size: 18, color: phase === 'over' ? COLORS.red : 'rgba(255,255,255,.7)' })
    PADS.forEach((p, i) => {
      const on = lit === i
      if (on) glow(ctx, p.color, 40)
      ctx.fillStyle = p.color; ctx.globalAlpha = on ? 1 : 0.28
      ctx.beginPath(); ctx.arc(CX, CY, R, p.a0 - Math.PI / 2 + 0.04, p.a0 - 0.04); ctx.arc(CX, CY, 70, p.a0 - 0.06, p.a0 - Math.PI / 2 + 0.06, true); ctx.closePath(); ctx.fill()
      ctx.globalAlpha = 1; noGlow(ctx)
      const mid = p.a0 - Math.PI / 4
      text(ctx, String(i + 1), CX + Math.cos(mid) * 145, CY + Math.sin(mid) * 145, { size: 18, color: on ? '#07070f' : 'rgba(255,255,255,.4)' })
    })
    ctx.fillStyle = '#0f0f1c'; ctx.beginPath(); ctx.arc(CX, CY, 62, 0, 7); ctx.fill()
    text(ctx, String(Math.max(0, round - 1)), CX, CY + 2, { size: 36, color: '#fff' })
  })
  return () => g.destroy()
}
