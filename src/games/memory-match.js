import { createGame, clear, glow, noGlow, text, shuffle, beep, COLORS } from './engine.js'

const SYMBOLS = ['★', '♦', '♣', '♠', '♥', '☀', '☾', '⚡', '♫', '✿', '⚑', '☂', '✈', '♛', '⚙', '☯', '✦', '❄']
const COLS_BY_LEVEL = [[4, 3], [4, 4], [6, 4], [6, 5], [6, 6]]

export default function start(container, api) {
  const W = 720, H = 600, TOP = 60
  const g = createGame(container, W, H)
  const { ctx } = g
  let level = 0, cards, open = [], moves = 0, time = 0, score = 0, lock = false, cols, rows, matched = 0, between = 0, combo = 0
  function setup() {
    [cols, rows] = COLS_BY_LEVEL[Math.min(level, COLS_BY_LEVEL.length - 1)]
    const pairs = (cols * rows) / 2
    const syms = shuffle([...SYMBOLS]).slice(0, pairs)
    const palette = [COLORS.blue, COLORS.purple, COLORS.green, COLORS.pink, COLORS.yellow, COLORS.orange]
    cards = shuffle(syms.flatMap((s, i) => [{ s, c: palette[i % palette.length] }, { s, c: palette[i % palette.length] }])).map((c) => ({ ...c, up: false, done: false, flip: 0 }))
    open = []; moves = 0; matched = 0; time = 0
  }
  setup()
  const geom = () => { const cw = Math.min((W - 40) / cols, (H - TOP - 20) / rows * 0.78); const ch = cw / 0.78; return { cw, ch, ox: (W - cw * cols) / 2, oy: TOP + (H - TOP - 10 - ch * rows) / 2 } }
  g.onDown((p) => {
    if (lock || between > 0) return
    const { cw, ch, ox, oy } = geom(), c = Math.floor((p.x - ox) / cw), r = Math.floor((p.y - oy) / ch)
    if (c < 0 || r < 0 || c >= cols || r >= rows) return
    const card = cards[r * cols + c]
    if (card.up || card.done) return
    card.up = true; open.push(card); beep(500, 0.04, 'triangle', 0.03)
    if (open.length === 2) {
      moves++
      const [a, b] = open
      if (a.s === b.s) {
        a.done = b.done = true; open = []; matched++; combo++; score += 10 * combo; beep(900 + combo * 80, 0.12, 'triangle'); api.onScore(score)
        if (matched === cards.length / 2) {
          const bonus = Math.max(0, Math.round(cards.length * 15 - moves * 4 - time * 2))
          score += bonus; api.onScore(score); between = 1.6
          g.timeout(() => {
            between = 0
            if (level >= COLS_BY_LEVEL.length - 1) api.onGameOver(score, { won: true, message: 'All levels cleared!' })
            else { level++; setup() }
          }, 1600)
        }
      } else { combo = 0; lock = true; g.timeout(() => { a.up = b.up = false; open = []; lock = false }, 750) }
    }
  })
  g.onDown((p) => { if (p.y < TOP && p.x > W - 170 && between <= 0) api.onGameOver(score, { message: `Stopped at level ${level + 1}` }) })

  g.loop((dt) => {
    if (between <= 0) time += dt
    clear(ctx, W, H)
    text(ctx, `Level ${level + 1}/${COLS_BY_LEVEL.length}`, 20, 30, { size: 20, align: 'left', color: '#e879f9' })
    text(ctx, `Moves ${moves} · ${Math.floor(time)}s · Score ${score}`, W / 2 - 20, 30, { size: 16, color: 'rgba(255,255,255,.7)' })
    ctx.fillStyle = '#161628'; ctx.beginPath(); ctx.roundRect(W - 160, 14, 140, 32, 8); ctx.fill(); text(ctx, 'Finish & submit', W - 90, 30, { size: 13, color: 'rgba(255,255,255,.7)' })
    const { cw, ch, ox, oy } = geom()
    cards.forEach((cd, i) => {
      cd.flip += ((cd.up || cd.done ? 1 : 0) - cd.flip) * Math.min(1, dt * 14)
      const x = ox + (i % cols) * cw + cw / 2, y = oy + Math.floor(i / cols) * ch + ch / 2
      const sx = Math.abs(Math.cos(cd.flip * Math.PI)), face = cd.flip > 0.5
      ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(0.05, sx), 1)
      if (face) { if (cd.done) glow(ctx, cd.c, 14); ctx.fillStyle = '#161628'; ctx.strokeStyle = cd.c; ctx.lineWidth = 2 }
      else { ctx.fillStyle = '#2a1a44'; ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 1 }
      ctx.beginPath(); ctx.roundRect(-cw / 2 + 5, -ch / 2 + 5, cw - 10, ch - 10, 10); ctx.fill(); ctx.stroke(); noGlow(ctx)
      if (face) text(ctx, cd.s, 0, 2, { size: cw * 0.42, color: cd.c, weight: 'normal' })
      else text(ctx, '?', 0, 2, { size: cw * 0.3, color: 'rgba(168,85,247,.5)' })
      ctx.restore()
    })
    if (between > 0) text(ctx, level >= COLS_BY_LEVEL.length - 1 ? 'All clear!' : 'Level clear!', W / 2, H / 2, { size: 48, color: COLORS.green })
  })
  return () => g.destroy()
}
