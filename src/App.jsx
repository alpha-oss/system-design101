import { useEffect, useMemo, useState } from 'react'
import { Engine } from './engine.js'
import { CONCEPTS, defaultOpts } from './concepts.js'
import Stage from './components/Stage.jsx'
import Overview from './components/Overview.jsx'
import { TopBar, Sidebar, Inspector, Caption } from './components/Panels.jsx'

const engine = new Engine()
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const readHash = () => {
  const h = location.hash.slice(1)
  return CONCEPTS.some(c => c.id === h) ? h : 'overview'
}

export default function App() {
  const [route, setRoute] = useState(readHash)
  const [opts, setOpts] = useState(defaultOpts)
  const [paused, setPaused] = useState(reduced)
  const [speed, setSpeed] = useState(1)
  const [view, setView] = useState('3d')
  const [autoOrbit, setAutoOrbit] = useState(false)
  const [runKey, setRunKey] = useState(0)
  const cur = useMemo(() => CONCEPTS.find(c => c.id === route), [route])
  const curOpts = cur ? opts[cur.id] : null

  useEffect(() => { engine.paused = paused }, [paused])
  useEffect(() => { engine.speed = speed }, [speed])
  useEffect(() => {
    if (cur) engine.start(cur, curOpts)
    else engine.stop()
  }, [cur, curOpts, runKey])

  // Keep the URL hash in sync so each concept has a shareable link
  useEffect(() => {
    try { history.replaceState(null, '', route === 'overview' ? location.pathname + location.search : '#' + route) } catch { /* sandboxed */ }
  }, [route])
  useEffect(() => {
    const on = () => setRoute(readHash())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  const open = id => { setRoute(id); document.querySelector('.mid, .ov')?.scrollTo?.(0, 0) }

  useEffect(() => {
    const onKey = e => {
      if (e.target.closest('input') || e.metaKey || e.ctrlKey || e.altKey) return
      const i = CONCEPTS.findIndex(c => c.id === route)
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const j = i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + CONCEPTS.length) % CONCEPTS.length
        setRoute(CONCEPTS[j].id)
      }
      if (!cur) return
      if (e.key === ' ') { e.preventDefault(); setPaused(p => !p) }
      else if (e.key === 'r' || e.key === 'R') setRunKey(k => k + 1)
      else if (e.key === 'v' || e.key === 'V') setView(v => (v === 'top' ? '3d' : 'top'))
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [route, cur])

  const setOpt = (k, v) => setOpts(o => ({ ...o, [cur.id]: { ...o[cur.id], [k]: v } }))

  return (
    <div className={'app' + (cur ? '' : ' wide')}>
      <TopBar cur={cur} paused={paused} onToggle={() => setPaused(p => !p)} onRestart={() => setRunKey(k => k + 1)} />
      <Sidebar route={route} onOpen={open} />
      {cur ? (
        <>
          <main className="mid">
            <Stage engine={engine} title={cur.t} view={view} onView={setView} autoOrbit={autoOrbit} setAutoOrbit={setAutoOrbit} reduced={reduced} />
            <Caption engine={engine} />
          </main>
          <Inspector engine={engine} cur={cur} opts={curOpts} setOpt={setOpt} paused={paused}
            onToggle={() => setPaused(p => !p)} onRestart={() => setRunKey(k => k + 1)} speed={speed} setSpeed={setSpeed} />
        </>
      ) : (
        <Overview onOpen={open} />
      )}
    </div>
  )
}
