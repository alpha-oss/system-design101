// A tiny animation engine for architecture diagrams.
// Concepts describe nodes/edges in a 800×440 floor plane and an async `run` script.
// The engine animates packets in 3D (they arc over the floor) and notifies React through
// three channels: 'scene' (nodes/edges changed), 'frame' (packets moved), 'log' (captions).
import { useCallback, useSyncExternalStore } from 'react'

export const CANCEL = { cancel: true }
export const PC = {
  blue: ['#0D99FF', '#fff'],
  purple: ['#9747FF', '#fff'],
  green: ['#14AE5C', '#fff'],
  red: ['#F24822', '#fff'],
  amber: ['#FFC21A', '#1E1E1E'],
  gray: ['#8C8C8C', '#fff'],
}
const DEPTH = { client: 24, server: 46, db: 48, cache: 34, queue: 32, lb: 32, edge: 38 }
const BASE_Z = 22

export const N = (id, l, s, x, y, k, o = {}) => ({
  id, l, s, x, y, k,
  w: o.w || 150,
  h: o.h || (o.dots ? 86 : 64),
  d: o.d ?? DEPTH[k],
  hid: !!o.hid,
  dots: o.dots ? [] : null,
  st: '',
  flash: 0,
  fc: null,
})

export const ease = p => (p < 0.5 ? 2 * p * p : 1 - ((-2 * p + 2) ** 2) / 2)
const fmt = ms => {
  const s = Math.floor(ms / 1000)
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
}
function clip(n, tx, ty) {
  const dx = tx - n.x, dy = ty - n.y
  if (!dx && !dy) return [n.x, n.y]
  const s = Math.min(n.w / 2 / Math.abs(dx || 1e-9), n.h / 2 / Math.abs(dy || 1e-9))
  return [n.x + dx * s, n.y + dy * s]
}

export class Engine {
  constructor() {
    this.nodes = {}
    this.order = []
    this.edges = []
    this.packets = new Map()
    this.marks = []
    this.deco = null
    this.caption = { m: '', tone: '' }
    this.logs = []
    this.gen = 0
    this.sceneId = 0
    this.pid = 0
    this.lid = 0
    this.paused = false
    this.speed = 1
    this.clock = 0
    this.anims = new Set()
    this.subs = { scene: new Set(), frame: new Set(), log: new Set() }
    this.ver = { scene: 0, frame: 0, log: 0 }
    this.dirty = { scene: false, frame: false, log: false }
    let last = performance.now()
    const tick = now => {
      const dt = Math.min(100, now - last)
      last = now
      if (!this.paused) {
        this.clock += dt * this.speed
        for (const a of [...this.anims]) {
          a.t += dt * this.speed
          const p = Math.min(1, a.t / a.d)
          a.f && a.f(p)
          if (p >= 1) { this.anims.delete(a); a.res() }
        }
      }
      for (const ch of ['scene', 'frame', 'log']) if (this.dirty[ch]) this.emit(ch)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }

  on(ch, fn) { this.subs[ch].add(fn); return () => this.subs[ch].delete(fn) }
  emit(ch) { this.dirty[ch] = false; this.ver[ch]++; this.subs[ch].forEach(f => f()) }
  touch(ch) { this.dirty[ch] = true }

  anim(d, f) {
    const g = this.gen
    return new Promise((res, rej) => {
      if (g !== this.gen) return rej(CANCEL)
      this.anims.add({ t: 0, d, f, res, rej })
    })
  }

  stop() {
    this.gen++
    for (const a of this.anims) a.rej(CANCEL)
    this.anims.clear()
    this.packets.clear()
    this.touch('frame')
  }

  start(concept, opts) {
    this.stop()
    this.marks = []
    this.clock = 0
    this.logs = []
    const s = concept.setup(opts)
    this.nodes = {}
    s.nodes.forEach(n => (this.nodes[n.id] = n))
    this.order = s.nodes.map(n => n.id)
    this.edges = s.edges.map(([a, b]) => ({ a, b, st: '' }))
    this.deco = s.deco || null
    this.caption = { m: this.paused ? 'Paused — press play to start.' : 'Starting…', tone: '' }
    this.sceneId++
    this.touch('scene'); this.touch('log')
    const api = this.api(this.gen)
    api.go(() => concept.run(api, opts))
  }

  seg(a, b) {
    const A = this.nodes[a], B = this.nodes[b]
    const p1 = clip(A, B.x, B.y), p2 = clip(B, A.x, A.y)
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy) || 1
    const sg = a < b ? 1 : -1, ox = (-dy / L) * 9 * sg, oy = (dx / L) * 9 * sg
    return [[p1[0] + ox, p1[1] + oy], [p2[0] + ox, p2[1] + oy]]
  }

  async along(pts, label, c, d, arc) {
    const L = [0]
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const T = L[L.length - 1] || 1
    if (arc == null) arc = Math.min(70, T * 0.18) + 12
    const p = { id: ++this.pid, label, c, x: pts[0][0], y: pts[0][1], z: BASE_Z }
    this.packets.set(p.id, p)
    this.touch('frame')
    try {
      await this.anim(d, q => {
        const e = ease(q) * T
        let i = 1
        while (i < L.length - 1 && L[i] < e) i++
        const f = (e - L[i - 1]) / (L[i] - L[i - 1] || 1)
        p.x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f
        p.y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f
        p.z = BASE_Z + Math.sin(Math.PI * q) * arc
        this.touch('frame')
      })
    } finally {
      this.packets.delete(p.id)
      this.touch('frame')
    }
  }

  // The API handed to each concept's run() script. Every call throws CANCEL once the
  // scene has been restarted, which unwinds the old script cleanly.
  api(g) {
    const E = this
    const live = () => { if (g !== E.gen) throw CANCEL }
    const nd = id => E.nodes[id]
    return {
      n: nd,
      wait: ms => { live(); return E.anim(ms) },
      send: (a, b, label, c = 'blue', d = 1000) => { live(); return E.along(E.seg(a, b), label, c, d) },
      drop: async (a, b, label, c) => {
        live()
        const [p1, p2] = E.seg(a, b)
        await E.along([p1, [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2]], label, c, 700, 24)
      },
      path: (pts, label, c, d, arc = 6) => { live(); return E.along(pts, label, c, d, arc) },
      flash: (id, c) => { live(); const n = nd(id); n.flash++; n.fc = c || null; E.touch('scene') },
      sub: (id, s) => { live(); nd(id).s = s; E.touch('scene') },
      dots: (id, arr) => { live(); nd(id).dots = [...arr]; E.touch('scene') },
      st: (id, s) => { live(); nd(id).st = s; E.touch('scene') },
      show: (id, v = true) => { live(); nd(id).hid = !v; E.touch('scene') },
      size: async (id, w, h, d, dur = 800) => {
        live()
        const n = nd(id), w0 = n.w, h0 = n.h, d0 = n.d
        await E.anim(dur, p => {
          const e = ease(p)
          n.w = w0 + (w - w0) * e
          n.h = h0 + (h - h0) * e
          if (d != null) n.d = d0 + (d - d0) * e
          E.touch('scene')
        })
      },
      edge: (a, b, st) => {
        live()
        const e = E.edges.find(e => e.a === a && e.b === b)
        if (e) { e.st = st; E.touch('scene') }
      },
      mark: (x, y, c) => { live(); E.marks = [...E.marks, { x, y, c }]; E.touch('scene') },
      clearMarks: () => { live(); E.marks = []; E.touch('scene') },
      say: (m, tone = '') => {
        live()
        E.caption = { m, tone }
        E.logs = [{ m, tone, t: fmt(E.clock), id: ++E.lid }, ...E.logs].slice(0, 8)
        E.touch('log')
      },
      go: fn => { fn().catch(e => { if (e !== CANCEL) console.error(e) }) },
      pick: arr => arr[Math.floor(Math.random() * arr.length)],
      rnd: (x, y) => x + Math.random() * (y - x),
    }
  }
}

export function useStore(engine, ch) {
  const sub = useCallback(fn => engine.on(ch, fn), [engine, ch])
  return useSyncExternalStore(sub, () => engine.ver[ch])
}
