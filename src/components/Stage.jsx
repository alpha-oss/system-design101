import { useEffect, useRef, useState, Fragment } from 'react'
import { FiRotateCcw, FiRotateCw, FiZoomIn, FiZoomOut, FiRefreshCw } from 'react-icons/fi'
import { PC, useStore, ease } from '../engine.js'
import { KIND_ICON, KIND_TAG } from '../icons.js'

// The world is a real CSS 3D scene: an 800×440 floor tilted by the camera, with extruded
// blocks for components and billboard labels that always turn to face you.
const VIEWS = {
  '3d': { rx: 56, rz: -32, label: '3D' },
  top: { rx: 0, rz: 0, label: 'Top' },
  front: { rx: 70, rz: 0, label: 'Front' },
}

export function Prism({ w, h, d, z = 0, x = 0, y = 0, cls = '', style, children }) {
  return (
    <div className={'pr ' + cls} style={{ width: w, height: h, transform: `translate3d(${x}px,${y}px,${z}px)`, ...style }}>
      <div className="f sA" style={{ width: w, height: d, transform: `translateY(${h}px) rotateX(90deg)` }} />
      <div className="f sA" style={{ width: w, height: d, transform: 'rotateX(90deg)' }} />
      <div className="f sB" style={{ width: d, height: h, transform: 'rotateY(-90deg)' }} />
      <div className="f sB" style={{ width: d, height: h, transform: `translateX(${w}px) rotateY(-90deg)` }} />
      <div className="f top" style={{ width: w, height: h, transform: `translateZ(${d}px)` }}>{children}</div>
    </div>
  )
}

function Box3D({ n, i }) {
  const { w, h, d, k } = n
  const Icon = KIND_ICON[k]
  const icon = <Icon className="ico" size={Math.min(26, h * 0.34)} />
  let body
  if (k === 'db') {
    const slab = (d - 8) / 3
    body = [0, 1, 2].map(j => (
      <Prism key={j} w={w} h={h} d={slab} z={j * (slab + 4)}>{j === 2 ? icon : null}</Prism>
    ))
  } else body = <Prism w={w} h={h} d={d}>{icon}</Prism>

  const max = Math.max(0, Math.floor((w - 20) / 15))
  const dots = (n.dots || []).slice(0, max)
  return (
    <div className={`b3 k-${k} ${n.st}`} style={{ width: w, height: h, transform: `translate3d(${n.x - w / 2}px,${n.y - h / 2}px,0)` }}>
      <div className={'vis' + (n.hid ? ' hid' : '')}>
        <div className="shd" />
        {n.flash > 0 && <div key={'r' + n.flash} className="rip" style={{ '--fc': n.fc ? PC[n.fc][0] : 'var(--k)' }} />}
        <div className="drop" style={{ animationDelay: i * 70 + 'ms' }}>
          <div className={'hopw' + (n.flash > 0 ? ' hop' : '')} key={n.flash}>
            {body}
            {dots.map((c, j) => (
              <Prism key={j} w={10} h={10} d={10} x={12 + j * 15} y={h - 22} z={d} cls="mini" style={{ '--k': (PC[c] || PC.gray)[0] }} />
            ))}
          </div>
        </div>
        <div className="bb lbl" style={{ '--x': w / 2 + 'px', '--y': h / 2 + 'px', '--z': d + 10 + 'px' }}>
          <span className="tg">◆ {n.st === 'down' ? 'Down' : n.st === 'hot' ? 'Overloaded' : KIND_TAG[k]}</span>
          <b>{n.l}</b>
          {n.s && <span className="sb">{n.s}{n.dots && n.dots.length > max ? ` · +${n.dots.length - max}` : ''}</span>}
        </div>
      </div>
    </div>
  )
}

function Edge({ e, A, B }) {
  const len = Math.hypot(B.x - A.x, B.y - A.y), ang = Math.atan2(B.y - A.y, B.x - A.x)
  const hid = A.hid || B.hid
  return (
    <>
      <div className={'ed ' + e.st} style={{ left: A.x, top: A.y, width: len, transform: `translateZ(1px) rotate(${ang}rad)`, visibility: hid ? 'hidden' : 'visible' }} />
      {e.st === 'cut' && <div className="bb cutx" style={{ '--x': (A.x + B.x) / 2 + 'px', '--y': (A.y + B.y) / 2 + 'px', '--z': '18px' }}>✕</div>}
    </>
  )
}

function Scene({ engine, title }) {
  useStore(engine, 'scene')
  const { nodes, order, edges, marks, deco, sceneId } = engine
  return (
    <>
      <div className="slab">
        <div className="f sA" style={{ width: 800, height: 16, transform: 'translate3d(0,440px,-16px) rotateX(90deg)' }} />
        <div className="f sB" style={{ width: 16, height: 440, transform: 'translate3d(800px,0,-16px) rotateY(-90deg)' }} />
        <div className="f sB" style={{ width: 16, height: 440, transform: 'translate3d(0,0,-16px) rotateY(-90deg)' }} />
        <div className="f sA" style={{ width: 800, height: 16, transform: 'translate3d(0,0,-16px) rotateX(90deg)' }} />
      </div>
      <div className="floor">
        <span className="flabel"># {title}</span>
        <i style={{ left: -5, top: -5 }} /><i style={{ right: -5, top: -5 }} /><i style={{ left: -5, bottom: -5 }} /><i style={{ right: -5, bottom: -5 }} />
        <span className="fsize">800 × 440</span>
      </div>
      {deco?.ring && (
        <>
          <div className="ring" style={{ left: deco.ring.cx - deco.ring.r, top: deco.ring.cy - deco.ring.r, width: deco.ring.r * 2, height: deco.ring.r * 2 }} />
          <div className="bb ringtxt" style={{ '--x': deco.ring.cx + 'px', '--y': deco.ring.cy + 'px', '--z': '4px' }}>
            {deco.text.map(t => <span key={t}>{t}</span>)}
          </div>
        </>
      )}
      {edges.map(e => <Edge key={e.a + '-' + e.b} e={e} A={nodes[e.a]} B={nodes[e.b]} />)}
      {marks.map((m, i) => <div key={i} className="mk" style={{ left: m.x - 6, top: m.y - 6, background: m.c }} />)}
      {order.map((id, i) => <Box3D key={sceneId + id} n={nodes[id]} i={i} />)}
    </>
  )
}

function Packets({ engine }) {
  useStore(engine, 'frame')
  return [...engine.packets.values()].map(p => {
    const [bg, fg] = PC[p.c] || PC.blue
    return (
      <Fragment key={p.id}>
        <div className="psh" style={{ transform: `translate3d(${p.x - 10}px,${p.y - 6}px,1.5px)`, background: bg }} />
        <div className="bb pk" style={{ '--x': p.x + 'px', '--y': p.y + 'px', '--z': p.z + 'px', background: bg, color: fg }}>{p.label}</div>
      </Fragment>
    )
  })
}

export default function Stage({ engine, title, view, onView, autoOrbit, setAutoOrbit, reduced }) {
  const box = useRef(null), world = useRef(null)
  const cam = useRef({ rx: VIEWS['3d'].rx, rz: VIEWS['3d'].rz, z: 1 })
  const fit = useRef(1)
  const tw = useRef(0)
  const drag = useRef(null)
  const [zoomPct, setZoomPct] = useState(100)

  const apply = () => {
    const el = world.current
    if (!el) return
    const { rx, rz, z } = cam.current, s = fit.current * z
    el.style.setProperty('--rx', rx + 'deg')
    el.style.setProperty('--rz', rz + 'deg')
    el.style.setProperty('--ui', Math.min(1.6, Math.max(1, 0.85 / s)).toFixed(3))
    const yo = (box.current && box.current.clientWidth < 600) ? -56 : -43
    el.style.transform = `translate(-50%,${yo}%) scale(${s}) rotateX(${rx}deg) rotateZ(${rz}deg)`
  }

  const tweenTo = (t, dur = 750) => {
    cancelAnimationFrame(tw.current)
    const s = { ...cam.current }
    if (t.rz != null) s.rz = t.rz + ((((s.rz - t.rz + 540) % 360) + 360) % 360 - 180)
    const end = { rx: t.rx ?? s.rx, rz: t.rz ?? s.rz, z: t.z ?? s.z }
    const t0 = performance.now()
    const step = now => {
      const p = reduced ? 1 : Math.min(1, (now - t0) / dur), e = ease(p)
      cam.current = { rx: s.rx + (end.rx - s.rx) * e, rz: s.rz + (end.rz - s.rz) * e, z: s.z + (end.z - s.z) * e }
      apply()
      if (p < 1) tw.current = requestAnimationFrame(step)
    }
    tw.current = requestAnimationFrame(step)
  }

  // Fit the world to the available space
  useEffect(() => {
    const ro = new ResizeObserver(([en]) => {
      const { width, height } = en.contentRect
      fit.current = Math.max(0.3, Math.min(width / 960, height / 590))
      apply()
    })
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  // Camera presets
  useEffect(() => { if (VIEWS[view]) tweenTo(VIEWS[view]) }, [view])

  // Slow auto-orbit
  useEffect(() => {
    if (!autoOrbit) return
    let raf, last = performance.now()
    const loop = now => {
      const dt = now - last; last = now
      if (!drag.current) { cam.current.rz += dt * 0.008; apply() }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [autoOrbit])

  // Wheel zoom (non-passive so the page doesn't scroll)
  useEffect(() => {
    const el = box.current
    const onWheel = e => {
      e.preventDefault()
      cam.current.z = Math.min(1.8, Math.max(0.6, cam.current.z * (1 - e.deltaY * 0.0012)))
      setZoomPct(Math.round(cam.current.z * 100)); apply()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const onDown = e => {
    if (e.target.closest('.hud')) return
    cancelAnimationFrame(tw.current)
    drag.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = e => {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y
    drag.current = { x: e.clientX, y: e.clientY }
    cam.current.rz += dx * 0.35
    cam.current.rx = Math.min(82, Math.max(0, cam.current.rx - dy * 0.3))
    if (view !== 'free') onView('free')
    apply()
  }
  const onUp = () => { drag.current = null }
  const zoom = f => { const z = Math.min(1.8, Math.max(0.6, cam.current.z * f)); setZoomPct(Math.round(z * 100)); tweenTo({ z }, 300) }
  const rotate = deg => { onView('free'); tweenTo({ rz: cam.current.rz + deg }, 500) }
  const reset = () => { setZoomPct(100); onView('3d'); tweenTo({ ...VIEWS['3d'], z: 1 }) }

  return (
    <div className="stage" ref={box} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <div className="world" ref={world}>
        <Scene engine={engine} title={title} />
        <Packets engine={engine} />
      </div>
      <div className="hud" role="toolbar" aria-label="Camera">
        <div className="seg sm">
          {Object.entries(VIEWS).map(([k, v]) => (
            <button key={k} aria-pressed={view === k} onClick={() => onView(k)}>{v.label}</button>
          ))}
        </div>
        <span className="sep" />
        <button className="hb" onClick={() => rotate(-45)} aria-label="Rotate left" title="Rotate left"><FiRotateCcw /></button>
        <button className="hb" onClick={() => rotate(45)} aria-label="Rotate right" title="Rotate right"><FiRotateCw /></button>
        <span className="sep" />
        <button className="hb" onClick={() => zoom(1 / 1.15)} aria-label="Zoom out"><FiZoomOut /></button>
        <span className="zp">{zoomPct}%</span>
        <button className="hb" onClick={() => zoom(1.15)} aria-label="Zoom in"><FiZoomIn /></button>
        <span className="sep" />
        <button className={'hb tg2' + (autoOrbit ? ' on' : '')} onClick={() => setAutoOrbit(!autoOrbit)} aria-pressed={autoOrbit} title="Auto-orbit">
          <FiRefreshCw /> <span className="otx">Orbit</span>
        </button>
        <button className="hb rst" onClick={reset} title="Reset camera"><span>Reset</span></button>
      </div>
      <div className="hint">Drag to orbit · scroll to zoom</div>
    </div>
  )
}
