import { createGame, clear, glow, noGlow, text, randInt, pick, particles, beep, touchButtons, COLORS } from './engine.js'

export default function start(container, api) {
  const C = 15, R = 11, S = 44, TOP = 44
  const W = C * S, H = TOP + R * S
  const g = createGame(container, W, H)
  const { ctx } = g
  const fx = particles()
  const pads = touchButtons(g, [
    { x: W - 90, y: H - 120, r: 26, label: '▲', code: 'ArrowUp' }, { x: W - 90, y: H - 40, r: 26, label: '▼', code: 'ArrowDown' },
    { x: W - 140, y: H - 80, r: 26, label: '◀', code: 'ArrowLeft' }, { x: W - 40, y: H - 80, r: 26, label: '▶', code: 'ArrowRight' },
  ])
  let map, player = { x: 0, y: 0, hp: 10, max: 10, atk: 2 }, mobs, items, stairs, hasKey, depth = 0, gold = 0, log = [], over = false, floats = []
  const MOBS = [
    { name: 'Slime', glyph: '●', color: '#84cc16', hp: 3, atk: 1, sight: 5 },
    { name: 'Bat', glyph: '⋀', color: '#a855f7', hp: 2, atk: 1, sight: 8, erratic: true },
    { name: 'Skeleton', glyph: '☠', color: '#e5e7f0', hp: 5, atk: 2, sight: 7, minDepth: 2 },
    { name: 'Demon', glyph: '♆', color: '#f43f5e', hp: 8, atk: 3, sight: 9, minDepth: 4 },
  ]
  const say = (m) => { log.unshift(m); log = log.slice(0, 2) }
  const free = () => { let x, y; do { x = randInt(1, C - 2); y = randInt(1, R - 2) } while (map[y][x] || (x === player.x && y === player.y) || mobs.some((m) => m.x === x && m.y === y) || items.some((i) => i.x === x && i.y === y) || (stairs && stairs.x === x && stairs.y === y)); return { x, y } }

  function newFloor() {
    depth++; hasKey = false; mobs = []; items = []; stairs = null
    map = Array.from({ length: R }, () => Array(C).fill(1))
    let x = randInt(2, C - 3), y = randInt(2, R - 3), carved = 0
    player.x = x; player.y = y
    while (carved < 85) { if (map[y][x]) { map[y][x] = 0; carved++ } const [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); x = Math.max(1, Math.min(C - 2, x + dx)); y = Math.max(1, Math.min(R - 2, y + dy)) }
    const floors = []; for (let yy = 0; yy < R; yy++) for (let xx = 0; xx < C; xx++) if (!map[yy][xx]) floors.push({ x: xx, y: yy })
    const spot = () => { let p; do { p = pick(floors) } while ((p.x === player.x && p.y === player.y) || mobs.some((m) => m.x === p.x && m.y === p.y) || items.some((i) => i.x === p.x && i.y === p.y) || (stairs && stairs.x === p.x && stairs.y === p.y)); return { ...p } }
    // stairs farthest-ish
    stairs = floors.reduce((a, b) => (Math.abs(b.x - player.x) + Math.abs(b.y - player.y) > Math.abs(a.x - player.x) + Math.abs(a.y - player.y) ? b : a))
    items.push({ ...spot(), type: 'key' })
    for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) items.push({ ...spot(), type: 'gold', v: randInt(5, 15) * depth })
    if (Math.random() < 0.7) items.push({ ...spot(), type: 'potion' })
    if (depth % 3 === 0) items.push({ ...spot(), type: 'sword' })
    const pool = MOBS.filter((m) => (m.minDepth || 0) <= depth)
    for (let i = 0; i < Math.min(2 + depth, 8); i++) { const t = pick(pool), p = spot(); if (Math.abs(p.x - player.x) + Math.abs(p.y - player.y) < 3) continue; mobs.push({ ...t, ...p, hp: t.hp + Math.floor(depth / 3), max: t.hp + Math.floor(depth / 3) }) }
    say(depth === 1 ? 'Find the 🗝 key, then reach the stairs.' : `You descend to depth ${depth}.`)
  }
  const floatText = (x, y, txt, color) => floats.push({ x: x * S + S / 2, y: TOP + y * S, txt, color, t: 0.8 })

  function tryMove(dx, dy) {
    if (over) return
    const nx = player.x + dx, ny = player.y + dy
    if (map[ny]?.[nx] !== 0) return
    const m = mobs.find((q) => q.x === nx && q.y === ny)
    if (m) {
      const dmg = player.atk + randInt(0, 1); m.hp -= dmg; beep(300, 0.05, 'square', 0.03); floatText(nx, ny, '-' + dmg, COLORS.yellow); fx.burst(nx * S + S / 2, TOP + ny * S + S / 2, m.color, 8)
      if (m.hp <= 0) { mobs = mobs.filter((q) => q !== m); gold += 5 * depth; say(`You slay the ${m.name}.`); beep(180, 0.12, 'sawtooth', 0.03) }
    } else {
      player.x = nx; player.y = ny; beep(220, 0.02, 'triangle', 0.015)
      const it = items.find((i) => i.x === nx && i.y === ny)
      if (it) {
        items = items.filter((i) => i !== it)
        if (it.type === 'key') { hasKey = true; say('Got the key! The stairs are unlocked.'); beep(1000, 0.15, 'triangle') }
        if (it.type === 'gold') { gold += it.v; floatText(nx, ny, '+' + it.v, COLORS.yellow); beep(1300, 0.06, 'triangle') }
        if (it.type === 'potion') { const h = Math.min(4, player.max - player.hp); player.hp += h; floatText(nx, ny, '+' + h, COLORS.green); say('A potion restores you.'); beep(700, 0.2, 'sine') }
        if (it.type === 'sword') { player.atk++; player.max += 2; player.hp += 2; say('A better blade! ATK up.'); beep(900, 0.2, 'triangle') }
      }
      if (nx === stairs.x && ny === stairs.y) {
        if (hasKey) { beep(600, 0.3, 'triangle'); newFloor(); api.onScore(score()); return } else say('The stairs are locked. Find the key.')
      }
    }
    mobTurn(); api.onScore(score())
  }
  const score = () => (depth - 1) * 100 + gold
  function mobTurn() {
    for (const m of mobs) {
      const dx = player.x - m.x, dy = player.y - m.y, d = Math.abs(dx) + Math.abs(dy)
      if (d === 1) {
        const dmg = m.atk + (Math.random() < 0.25 ? 1 : 0); player.hp -= dmg; floatText(player.x, player.y, '-' + dmg, COLORS.red); beep(120, 0.1, 'sawtooth', 0.04)
        if (player.hp <= 0) { over = true; say(`Slain by a ${m.name}.`); fx.burst(player.x * S + S / 2, TOP + player.y * S + S / 2, COLORS.blue, 30); g.timeout(() => api.onGameOver(score(), { message: `Slain by a ${m.name} at depth ${depth}.` }), 1200); return }
        continue
      }
      let step
      if (d <= m.sight && !(m.erratic && Math.random() < 0.4)) step = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]
      else if (Math.random() < 0.5) step = pick([[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (!step) continue
      let [sx, sy] = step
      const ok = (x, y) => map[y]?.[x] === 0 && !mobs.some((q) => q !== m && q.x === x && q.y === y) && !(x === player.x && y === player.y)
      if (!ok(m.x + sx, m.y + sy) && d <= m.sight) { [sx, sy] = sx ? [0, Math.sign(dy) || 1] : [Math.sign(dx) || 1, 0] }
      if (ok(m.x + sx, m.y + sy)) { m.x += sx; m.y += sy }
    }
  }
  g.onDown((p) => {
    if (pads.isButton(p)) return
    const cx = Math.floor(p.x / S), cy = Math.floor((p.y - TOP) / S), dx = cx - player.x, dy = cy - player.y
    if (Math.abs(dx) + Math.abs(dy) === 1) tryMove(dx, dy)
    else if (Math.abs(dx) + Math.abs(dy) > 1) Math.abs(dx) > Math.abs(dy) ? tryMove(Math.sign(dx), 0) : tryMove(0, Math.sign(dy))
  })
  let repeat = 0
  mobs = []; items = []; newFloor()

  g.loop((dt) => {
    if (g.hit('ArrowUp', 'KeyW')) { tryMove(0, -1); repeat = -0.25 }
    else if (g.hit('ArrowDown', 'KeyS')) { tryMove(0, 1); repeat = -0.25 }
    else if (g.hit('ArrowLeft', 'KeyA')) { tryMove(-1, 0); repeat = -0.25 }
    else if (g.hit('ArrowRight', 'KeyD')) { tryMove(1, 0); repeat = -0.25 }
    else if (pads.visible) { // touch buttons: hold-to-repeat
      const dir = g.key('ArrowUp') ? [0, -1] : g.key('ArrowDown') ? [0, 1] : g.key('ArrowLeft') ? [-1, 0] : g.key('ArrowRight') ? [1, 0] : null
      if (dir) { repeat += dt; if (repeat >= 0.18) { repeat = 0; tryMove(...dir) } } else repeat = 0.18
    }
    floats.forEach((f) => { f.t -= dt; f.y -= 30 * dt }); floats = floats.filter((f) => f.t > 0)
    fx.update(dt)
    clear(ctx, W, H)
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
      const px = x * S, py = TOP + y * S
      if (map[y][x]) { ctx.fillStyle = '#1a1a2e'; ctx.fillRect(px, py, S, S); ctx.fillStyle = '#23233d'; ctx.fillRect(px, py, S, 4) }
      else { ctx.fillStyle = (x + y) % 2 ? '#0e0e18' : '#10101c'; ctx.fillRect(px, py, S, S) }
    }
    const cell = (x, y, glyph, color, size = 26, gl = 10) => { glow(ctx, color, gl); text(ctx, glyph, x * S + S / 2, TOP + y * S + S / 2 + 2, { size, color }); noGlow(ctx) }
    cell(stairs.x, stairs.y, hasKey ? '▼' : '🔒', hasKey ? COLORS.green : '#64748b', hasKey ? 30 : 22, hasKey ? 20 : 0)
    for (const it of items) cell(it.x, it.y, { key: '🗝', gold: '◆', potion: '♥', sword: '⚔' }[it.type], { key: COLORS.yellow, gold: COLORS.yellow, potion: COLORS.pink, sword: COLORS.blue }[it.type], it.type === 'gold' ? 18 : 24)
    for (const m of mobs) { cell(m.x, m.y, m.glyph, m.color); if (m.hp < m.max) { ctx.fillStyle = '#300'; ctx.fillRect(m.x * S + 6, TOP + m.y * S + 3, S - 12, 4); ctx.fillStyle = COLORS.red; ctx.fillRect(m.x * S + 6, TOP + m.y * S + 3, (S - 12) * m.hp / m.max, 4) } }
    if (!over) cell(player.x, player.y, '@', COLORS.blue, 30, 18)
    fx.draw(ctx)
    for (const f of floats) text(ctx, f.txt, f.x, f.y, { size: 16, color: f.color })
    pads.draw(ctx)
    ctx.fillStyle = '#0b0b16'; ctx.fillRect(0, 0, W, TOP)
    text(ctx, `♥ ${Math.max(0, player.hp)}/${player.max}`, 10, TOP / 2, { size: 16, align: 'left', color: COLORS.pink })
    text(ctx, `⚔ ${player.atk}`, 110, TOP / 2, { size: 16, align: 'left', color: COLORS.blue })
    text(ctx, `Depth ${depth}  ◆ ${gold}${hasKey ? '  🗝' : ''}`, 170, TOP / 2, { size: 16, align: 'left', color: COLORS.yellow })
    text(ctx, log[0] || '', W - 10, TOP / 2, { size: 13, align: 'right', color: 'rgba(255,255,255,.7)', weight: 'normal' })
  })
  return () => g.destroy()
}
