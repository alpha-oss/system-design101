import { useRef } from 'react'
import { FiArrowRight } from 'react-icons/fi'
import { CONCEPTS, GROUPS } from '../concepts.js'
import { CONCEPT_ICON } from '../icons.js'
import { Prism } from './Stage.jsx'

const KCOL = { client: '#0D99FF', server: '#9747FF', db: '#14AE5C', cache: '#F24822', queue: '#E8900C', lb: '#00A3A3', edge: '#FF7262' }

// Three tiny blocks built from the kinds of components each concept uses
function MiniScene({ concept, big }) {
  const s = concept.setup(Object.fromEntries((concept.ctl || []).map(k => [k.k, k.v[0]])))
  const kinds = [...new Set(s.nodes.map(n => n.k))].slice(0, 3)
  const u = big ? 1.6 : 1
  return (
    <div className={'mini3d' + (big ? ' big' : '')}>
      <div className="miniworld">
        {kinds.map((k, i) => (
          <Prism key={k} w={46 * u} h={46 * u} d={(k === 'client' ? 18 : 30 + i * 12) * u} x={i * 58 * u} y={i % 2 ? 26 * u : 0} style={{ '--k': KCOL[k] }} cls="mini" />
        ))}
      </div>
    </div>
  )
}

function TiltCard({ c, onOpen }) {
  const ref = useRef(null)
  const I = CONCEPT_ICON[c.icon]
  const move = e => {
    const r = ref.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5
    ref.current.style.setProperty('--ry', px * 14 + 'deg')
    ref.current.style.setProperty('--rx', -py * 14 + 'deg')
    ref.current.style.setProperty('--gx', (px + 0.5) * 100 + '%')
    ref.current.style.setProperty('--gy', (py + 0.5) * 100 + '%')
  }
  const leave = () => { ref.current.style.setProperty('--ry', '0deg'); ref.current.style.setProperty('--rx', '0deg') }
  return (
    <button ref={ref} className="tcard" onPointerMove={move} onPointerLeave={leave} onClick={() => onOpen(c.id)}>
      <span className="glare" />
      <MiniScene concept={c} />
      <span className="tmeta"><I size={14} /> {c.g}{c.ctl ? ` · ${c.ctl.reduce((n, k) => n + k.v.length, 0)} scenarios` : ''}</span>
      <span className="ttitle">{c.t}</span>
      <span className="tsum">{c.sum.split('. ')[0]}.</span>
      <span className="tgo">Open <FiArrowRight /></span>
    </button>
  )
}

export default function Overview({ onOpen }) {
  const hero = CONCEPTS.find(c => c.id === 'api-gateway')
  return (
    <main className="ov">
      <section className="hero">
        <div className="htext">
          <h1>Learn system design by watching it run</h1>
          <p>Fourteen core concepts as live 3D diagrams. Drag to orbit the scene, switch scenarios, and follow every request from client to database.</p>
          <div className="row">
            <button className="btn pri lg" onClick={() => onOpen('client-server')}>Start with client–server <FiArrowRight /></button>
            <button className="btn lg" onClick={() => onOpen('load-balancer')}>Jump to load balancer</button>
          </div>
        </div>
        <div className="hpic" aria-hidden="true"><MiniScene concept={hero} big /></div>
      </section>
      {GROUPS.map(g => (
        <section key={g} className="ovg">
          <h2>{g}</h2>
          <div className="grid">{CONCEPTS.filter(c => c.g === g).map(c => <TiltCard key={c.id} c={c} onOpen={onOpen} />)}</div>
        </section>
      ))}
    </main>
  )
}
