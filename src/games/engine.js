// Tiny shared engine for canvas games: scaled canvas, input, game loop, helpers.
// Every game module exports `default function start(container, api)` and returns a cleanup fn.
// api: { onGameOver(score, meta?), onScore(score) }

export const COLORS = {
  bg: '#07070f', blue: '#22d3ee', purple: '#a855f7', green: '#39ff14', pink: '#f472b6',
  yellow: '#facc15', orange: '#fb923c', red: '#f43f5e', white: '#e5e7f0', dim: '#25253d',
}

export function createGame(container, width, height) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const canvas = document.createElement('canvas')
  canvas.width = width * dpr
  canvas.height = height * dpr
  canvas.tabIndex = 0
  canvas.style.aspectRatio = `${width} / ${height}`
  canvas.style.objectFit = 'contain'
  container.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)
  setTimeout(() => canvas.focus(), 0)

  const cleanups = []
  const keys = new Set()
  const pressed = new Set() // keys pressed since last consumed
  const on = (target, ev, fn, opts) => { target.addEventListener(ev, fn, opts); cleanups.push(() => target.removeEventListener(ev, fn, opts)) }

  on(window, 'keydown', (e) => { if (!keys.has(e.code)) pressed.add(e.code); keys.add(e.code) })
  on(window, 'keyup', (e) => keys.delete(e.code))
  on(window, 'blur', () => keys.clear())

  const pointer = { x: 0, y: 0, down: false }
  const toLocal = (e) => {
    // Handles object-fit: contain letterboxing (used in fullscreen).
    const r = canvas.getBoundingClientRect()
    const s = Math.min(r.width / width, r.height / height)
    const ox = r.left + (r.width - width * s) / 2, oy = r.top + (r.height - height * s) / 2
    return { x: (e.clientX - ox) / s, y: (e.clientY - oy) / s }
  }
  const handlers = { down: [], move: [], up: [] }
  on(canvas, 'pointerdown', (e) => { e.preventDefault(); canvas.focus(); Object.assign(pointer, toLocal(e), { down: true }); handlers.down.forEach((f) => f(pointer, e)) })
  on(canvas, 'pointermove', (e) => { Object.assign(pointer, toLocal(e)); handlers.move.forEach((f) => f(pointer, e)) })
  on(window, 'pointerup', (e) => { if (!pointer.down) return; Object.assign(pointer, toLocal(e), { down: false }); handlers.up.forEach((f) => f(pointer, e)) })
  on(canvas, 'contextmenu', (e) => e.preventDefault())

  let raf = 0
  let running = false
  const g = {
    canvas, ctx, width, height, keys, pointer,
    key: (...codes) => codes.some((c) => keys.has(c)),
    // true once per physical key press
    hit: (...codes) => { for (const c of codes) if (pressed.has(c)) { pressed.delete(c); return true } return false },
    onDown: (f) => handlers.down.push(f),
    onMove: (f) => handlers.move.push(f),
    onUp: (f) => handlers.up.push(f),
    on,
    loop(update) {
      running = true
      let last = performance.now()
      const frame = (t) => {
        if (!running) return
        const dt = Math.min((t - last) / 1000, 1 / 20)
        last = t
        update(dt, t / 1000)
        pressed.clear()
        raf = requestAnimationFrame(frame)
      }
      raf = requestAnimationFrame(frame)
    },
    stop() { running = false; cancelAnimationFrame(raf) },
    timeout(fn, ms) { const id = setTimeout(fn, ms); cleanups.push(() => clearTimeout(id)); return id },
    destroy() { g.stop(); cleanups.forEach((f) => f()); canvas.remove() },
  }
  return g
}

// ---------- drawing helpers ----------
export function clear(ctx, w, h, color = COLORS.bg) { ctx.fillStyle = color; ctx.fillRect(0, 0, w, h) }
export function glow(ctx, color, blur = 15) { ctx.shadowColor = color; ctx.shadowBlur = blur }
export function noGlow(ctx) { ctx.shadowBlur = 0 }
export function text(ctx, str, x, y, { size = 20, color = COLORS.white, align = 'center', base = 'middle', weight = 'bold', font = 'system-ui, sans-serif' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base
  ctx.fillText(str, x, y)
}
export function roundRect(ctx, x, y, w, h, r = 6) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r)
}
export function gridBg(ctx, w, h, size = 40, color = 'rgba(168,85,247,0.08)') {
  ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath()
  for (let x = 0; x <= w; x += size) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h) }
  for (let y = 0; y <= h; y += size) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5) }
  ctx.stroke()
}

// ---------- math helpers ----------
export const rand = (a, b) => a + Math.random() * (b - a)
export const randInt = (a, b) => Math.floor(rand(a, b + 1))
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by)
export const rectsHit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
export function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[arr[i], arr[j]] = [arr[j], arr[i]] } return arr }

// ---------- particles ----------
export function particles() {
  const list = []
  return {
    burst(x, y, color, n = 14, speed = 160) {
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = rand(speed * 0.3, speed); list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 0.8), max: 0.8, color }) }
    },
    update(dt) { for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; p.life -= dt; if (p.life <= 0) list.splice(i, 1) } },
    draw(ctx) { for (const p of list) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.color; ctx.fillRect(p.x - 2, p.y - 2, 4, 4) } ctx.globalAlpha = 1 },
  }
}

// ---------- tiny synth sounds (WebAudio, no assets) ----------
let actx = null
export function beep(freq = 440, dur = 0.08, type = 'square', vol = 0.04) {
  try {
    if (localStorage.getItem('arcade.muted') === '1') return
    actx = actx || new (window.AudioContext || window.webkitAudioContext)()
    const o = actx.createOscillator(), gn = actx.createGain()
    o.type = type; o.frequency.value = freq
    gn.gain.setValueAtTime(vol, actx.currentTime)
    gn.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur)
    o.connect(gn).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur)
  } catch { /* audio unavailable */ }
}

// Simple HUD line drawn at top of canvas
export function hud(ctx, w, left, right, color = COLORS.white) {
  text(ctx, left, 12, 18, { size: 16, align: 'left', color })
  if (right) text(ctx, right, w - 12, 18, { size: 16, align: 'right', color })
}

// On-screen buttons for touch devices. Each button maps to a key code, so games just read g.key().
// buttons: [{ x, y, r, label, code }]
export const isTouch = () => typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window)
export function touchButtons(g, buttons) {
  const active = new Map() // pointerId -> code
  const toLocal = (e) => {
    const r = g.canvas.getBoundingClientRect()
    const s = Math.min(r.width / g.width, r.height / g.height)
    return { x: (e.clientX - r.left - (r.width - g.width * s) / 2) / s, y: (e.clientY - r.top - (r.height - g.height * s) / 2) / s }
  }
  const find = (p) => buttons.find((b) => Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.25)
  g.on(g.canvas, 'pointerdown', (e) => { const b = find(toLocal(e)); if (b) { active.set(e.pointerId, b.code); g.keys.add(b.code) } })
  g.on(g.canvas, 'pointermove', (e) => {
    if (!active.has(e.pointerId)) return
    const b = find(toLocal(e)); const old = active.get(e.pointerId)
    if (b && b.code !== old) { g.keys.delete(old); active.set(e.pointerId, b.code); g.keys.add(b.code) }
  })
  const up = (e) => { const c = active.get(e.pointerId); if (c) { g.keys.delete(c); active.delete(e.pointerId) } }
  g.on(window, 'pointerup', up); g.on(window, 'pointercancel', up)
  const show = isTouch()
  return {
    visible: show,
    isButton: (p) => !!find(p),
    draw(ctx) {
      if (!show) return
      for (const b of buttons) {
        const on = g.keys.has(b.code)
        ctx.globalAlpha = on ? 0.55 : 0.25; ctx.fillStyle = '#fff'
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill()
        ctx.globalAlpha = 0.9; text(ctx, b.label, b.x, b.y + 1, { size: b.r * 0.8, color: '#07070f' })
      }
      ctx.globalAlpha = 1
    },
  }
}
