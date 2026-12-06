import { useState } from 'react'
import {
  FiPlay, FiPause, FiRotateCcw, FiSearch, FiGrid, FiMousePointer, FiHash, FiSquare, FiPenTool, FiType, FiMessageCircle,
} from 'react-icons/fi'
import { CONCEPTS, GROUPS } from '../concepts.js'
import { CONCEPT_ICON } from '../icons.js'
import { useStore } from '../engine.js'

export function TopBar({ cur, paused, onToggle, onRestart }) {
  return (
    <header className="top">
      <div className="logo" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 22 22"><rect x="1" y="1" width="9" height="9" rx="2.5" fill="#0D99FF" /><rect x="12" y="1" width="9" height="9" rx="4.5" fill="#9747FF" /><rect x="1" y="12" width="9" height="9" rx="4.5" fill="#14AE5C" /><rect x="12" y="12" width="9" height="9" rx="2.5" fill="#FF7262" /></svg>
      </div>
      <div className="tools" aria-hidden="true">
        {[FiMousePointer, FiHash, FiSquare, FiPenTool, FiType, FiMessageCircle].map((I, i) => <span key={i} className={'tool' + (i === 0 ? ' on' : '')}><I size={16} /></span>)}
      </div>
      <div className="crumb"><span>System design / </span>{cur ? cur.t : 'Overview'}</div>
      {cur && (
        <>
          <button className="ib" onClick={onRestart} aria-label="Restart animation" title="Restart (R)"><FiRotateCcw size={16} /></button>
          <button className="ib pri" onClick={onToggle} aria-label={paused ? 'Play animation' : 'Pause animation'} title="Play / pause (Space)">
            {paused ? <FiPlay size={16} /> : <FiPause size={16} />}
          </button>
        </>
      )}
    </header>
  )
}

export function Sidebar({ route, onOpen }) {
  const [q, setQ] = useState('')
  const ql = q.trim().toLowerCase()
  const match = c => !ql || (c.t + ' ' + c.sum).toLowerCase().includes(ql)
  return (
    <nav className="left" aria-label="Concepts">
      <div className="sec search">
        <label className="srch"><FiSearch size={15} /><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search concepts" aria-label="Search concepts" /></label>
      </div>
      <div className="list">
        <button className="lay" aria-current={route === 'overview'} onClick={() => onOpen('overview')}><FiGrid size={15} /><span>Overview</span></button>
        {GROUPS.map(g => {
          const items = CONCEPTS.filter(c => c.g === g && match(c))
          if (!items.length) return null
          return (
            <div key={g} className="grpw">
              <div className="grp">{g}</div>
              {items.map(c => {
                const I = CONCEPT_ICON[c.icon]
                return <button key={c.id} className="lay" aria-current={route === c.id} onClick={() => onOpen(c.id)}><I size={15} /><span>{c.t}</span></button>
              })}
            </div>
          )
        })}
        {ql && !CONCEPTS.some(match) && <p className="empty pad">No concept matches “{q}”.</p>}
      </div>
    </nav>
  )
}

export function Caption({ engine }) {
  useStore(engine, 'log')
  const { m, tone } = engine.caption
  return (
    <div className={'cap ' + tone} aria-live="polite">
      <span className="av">SD</span><span>{m}</span>
    </div>
  )
}

function Log({ engine }) {
  useStore(engine, 'log')
  if (!engine.logs.length) return <p className="empty">Events appear here as the animation runs.</p>
  return (
    <ol className="log">
      {engine.logs.map(l => (
        <li key={l.id}><b className={l.tone} /><span className="t">{l.t}</span><span>{l.m}</span></li>
      ))}
    </ol>
  )
}

const LEGEND = [['#0D99FF', 'Request'], ['#14AE5C', 'Success / response'], ['#F24822', 'Failure / miss'], ['#9747FF', 'Internal call'], ['#FFC21A', 'Data / message'], ['#8C8C8C', 'Control / lookup']]

export function Inspector({ engine, cur, opts, setOpt, paused, onToggle, onRestart, speed, setSpeed }) {
  return (
    <aside className="right" aria-label="Inspector">
      <div className="sec">
        <div className="h">Playback</div>
        <div className="row">
          <button className="btn pri" onClick={onToggle}>{paused ? <><FiPlay /> Play</> : <><FiPause /> Pause</>}</button>
          <button className="btn" onClick={onRestart}><FiRotateCcw /> Restart</button>
        </div>
        <div className="lab">Speed</div>
        <div className="seg">
          {[0.5, 1, 2].map(s => <button key={s} aria-pressed={speed === s} onClick={() => setSpeed(s)}>{s}×</button>)}
        </div>
        <p className="hint2">Space plays or pauses · R restarts · V switches 3D / top · ↑ ↓ changes concept</p>
      </div>
      {cur.ctl && (
        <div className="sec">
          <div className="h">Scenario</div>
          {cur.ctl.map(k => (
            <div key={k.k}>
              <div className="lab">{k.l}</div>
              <div className="seg">
                {k.v.map(v => <button key={v} aria-pressed={opts[k.k] === v} onClick={() => setOpt(k.k, v)}>{v}</button>)}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="sec"><div className="h">What it is</div><p>{cur.sum}</p></div>
      <div className="sec"><div className="h">Key ideas</div><ul className="pts">{cur.pts.map(p => <li key={p}>{p}</li>)}</ul></div>
      <div className="sec"><div className="h">Trade-off</div><p>{cur.trade}</p></div>
      <div className="sec">
        <div className="h">Packet colours</div>
        <div className="leg">{LEGEND.map(([c, l]) => <span key={l}><i style={{ background: c }} />{l}</span>)}</div>
      </div>
      <div className="sec"><div className="h">Event log</div><Log engine={engine} /></div>
    </aside>
  )
}
