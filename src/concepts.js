// Each concept: text for the inspector, optional scenario controls (ctl),
// setup(opts) → { nodes, edges, deco }, and an async run(api, opts) loop.
// Coordinates live on an 800 × 440 floor.
import { N } from './engine.js'

export const RP = g => {
  const r = (g * Math.PI) / 180
  return [400 + 160 * Math.sin(r), 222 - 160 * Math.cos(r)]
}

export const CONCEPTS = [
  {
    id: 'client-server', g: 'Basics', t: 'Client–server', icon: 'monitor',
    sum: 'A client (browser or app) sends a request over the network. A server does the work, often with help from a database, and sends back a response. Almost every system is built from this one exchange.',
    pts: ['HTTP is request → response: the client always speaks first.', 'Keep servers stateless so any copy can answer any request.', 'Every network hop adds latency — count the arrows.', 'The database holds the state and is usually the slowest part.'],
    trade: 'Simple and universal, but a single server is a single point of failure and a hard limit on capacity.',
    setup: () => ({
      nodes: [N('c', 'Client', 'browser / app', 110, 220, 'client'), N('s', 'API server', 'Node / FastAPI', 400, 220, 'server', { w: 170 }), N('d', 'Database', 'PostgreSQL', 690, 220, 'db')],
      edges: [['c', 's'], ['s', 'd']],
    }),
    async run(a) {
      let i = 0
      for (;;) {
        const id = 10 + (i++ % 7)
        a.say(`The client asks for user ${id}.`)
        await a.send('c', 's', `GET /users/${id}`, 'blue')
        a.flash('s'); a.sub('s', 'handling request…'); await a.wait(300)
        a.say('The server needs data, so it queries the database.')
        await a.send('s', 'd', 'SELECT …', 'purple'); a.flash('d'); await a.wait(350)
        await a.send('d', 's', '1 row', 'green'); a.sub('s', 'Node / FastAPI')
        a.say('The server builds the response and returns 200 OK with JSON.', 'ok')
        await a.send('s', 'c', '200 OK {json}', 'green'); a.flash('c', 'green'); await a.wait(1100)
      }
    },
  },
  {
    id: 'dns', g: 'Basics', t: 'DNS lookup', icon: 'globe',
    sum: 'DNS turns a name like example.com into an IP address. A resolver walks a hierarchy — root, top-level domain, then the domain’s own name server — and caches the answer.',
    pts: ['Root servers know where each TLD (.com, .in) lives.', 'The authoritative server holds the real record (A, AAAA, CNAME…).', 'Answers are cached for their TTL, so repeat lookups are instant.', 'Low TTLs make changes spread fast; high TTLs cut lookup traffic.'],
    trade: 'Caching makes DNS fast and resilient, but a change can take up to the old TTL to reach everyone.',
    setup: () => ({
      nodes: [N('b', 'Browser', 'example.com', 110, 110, 'client'), N('r', 'DNS resolver', 'ISP / 8.8.8.8', 110, 330, 'lb', { w: 170 }), N('root', 'Root server', '“.” zone', 420, 80, 'server'), N('tld', 'TLD server', '.com', 420, 220, 'server'), N('au', 'Authoritative', 'ns1.example.com', 420, 360, 'server', { w: 170 }), N('web', 'Web server', '93.184.216.34', 700, 110, 'server', { w: 170 })],
      edges: [['b', 'r'], ['r', 'root'], ['r', 'tld'], ['r', 'au'], ['b', 'web']],
    }),
    async run(a) {
      let warm = false
      for (;;) {
        if (!warm) {
          a.say('You type example.com. The browser asks its DNS resolver for the IP address.')
          await a.send('b', 'r', 'example.com?', 'blue')
          a.say('Nothing cached, so the resolver starts at a root server.')
          await a.send('r', 'root', 'example.com?', 'gray'); a.flash('root')
          await a.send('root', 'r', 'ask .com TLD', 'purple')
          a.say('Root points to the .com TLD server, which points to the domain’s own name server.')
          await a.send('r', 'tld', 'example.com?', 'gray'); a.flash('tld')
          await a.send('tld', 'r', 'ask ns1', 'purple')
          await a.send('r', 'au', 'example.com?', 'gray'); a.flash('au')
          a.say('The authoritative server returns the A record: the real IP.', 'ok')
          await a.send('au', 'r', 'A 93.184.216.34', 'green')
          a.sub('r', 'cached · TTL 300 s'); a.flash('r', 'green')
          await a.send('r', 'b', '93.184.216.34', 'green')
        } else {
          a.say('Next visit: the resolver answers from its cache. No extra hops.', 'ok')
          await a.send('b', 'r', 'example.com?', 'blue', 700)
          await a.send('r', 'b', '93.184.216.34', 'green', 700)
        }
        a.say('Now the browser connects to the web server directly by IP.')
        await a.send('b', 'web', 'GET /', 'blue'); a.flash('web')
        await a.send('web', 'b', '200 OK', 'green'); await a.wait(1100)
        if (warm) { a.say('The TTL expires and the cached record is dropped.'); a.sub('r', 'ISP / 8.8.8.8'); await a.wait(1400) }
        warm = !warm
      }
    },
  },
  {
    id: 'scaling', g: 'Basics', t: 'Vertical vs horizontal scaling', icon: 'maximize',
    ctl: [{ k: 'mode', l: 'Strategy', v: ['Vertical', 'Horizontal'] }],
    sum: 'Vertical scaling (scale up) means a bigger machine. Horizontal scaling (scale out) means more machines behind a load balancer. Large systems almost always end up scaling out.',
    pts: ['Scale up is easy: no code changes, but there is a biggest machine.', 'Scale out needs stateless servers and a load balancer.', 'More machines also means no single point of failure.', 'Databases are harder to scale out — see replication and sharding.'],
    trade: 'Vertical is simple but capped and fragile; horizontal is near-limitless but adds coordination.',
    setup: o => o.mode === 'Vertical'
      ? { nodes: [N('u', 'Users', 'incoming traffic', 110, 220, 'client'), N('s', 'App server', '2 vCPU · 4 GB', 450, 220, 'server', { w: 160, h: 70 })], edges: [['u', 's']] }
      : {
          nodes: [N('u', 'Users', 'traffic', 90, 220, 'client', { w: 120 }), N('lb', 'Load balancer', 'spreads requests', 320, 220, 'lb', { w: 170 }), ...[1, 2, 3, 4].map(i => N('s' + i, 'Server ' + i, '4 vCPU · 16 GB', 640, 70 + (i - 1) * 100, 'server', { w: 170, h: 60, hid: i > 1 }))],
          edges: [['u', 'lb'], ['lb', 's1'], ['lb', 's2'], ['lb', 's3'], ['lb', 's4']],
        },
    async run(a, o) {
      if (o.mode === 'Vertical') {
        const st = [['2 vCPU · 4 GB', 160, 70, 46], ['8 vCPU · 32 GB', 200, 100, 90], ['32 vCPU · 128 GB', 240, 140, 140], ['96 vCPU · 384 GB', 280, 180, 200]]
        for (;;) {
          for (let i = 0; i < st.length; i++) {
            const [t, w, h, d] = st[i]
            if (i) { a.say(`Scale up: move to a bigger machine (${t}).`); a.st('s', ''); await a.size('s', w, h, d); a.sub('s', t) }
            else { a.sub('s', t); a.say('One server handles all the traffic.') }
            for (let k = 0; k < 3 + i * 2; k++) { a.go(() => a.send('u', 's', 'req', 'blue', 900)); await a.wait(240) }
            await a.wait(900)
            if (i < 3) { a.st('s', 'hot'); a.say(`Traffic grows and ${t} hits 90% CPU. Users start waiting.`, 'bad'); await a.wait(1400) }
          }
          a.st('s', 'down')
          a.say('That is the biggest machine on offer. Vertical scaling has a ceiling — and it is still one point of failure.', 'bad')
          await a.wait(2800); a.st('s', ''); await a.size('s', 160, 70, 46)
        }
      }
      for (;;) {
        for (let n = 1; n <= 4; n++) {
          if (n > 1) { a.show('s' + n); a.say(`Scale out: add server ${n}. The load balancer sends it traffic right away.`, 'ok'); await a.wait(700) }
          else a.say('Start with one server behind a load balancer.')
          for (let k = 0; k < n * 2 + 1; k++) {
            const s = 's' + (1 + (k % n))
            a.go(async () => { await a.send('u', 'lb', 'req', 'blue', 700); await a.send('lb', s, 'req', 'blue', 800); a.flash(s) })
            await a.wait(300)
          }
          await a.wait(1600)
        }
        a.st('s2', 'down'); a.sub('s2', 'crashed')
        a.say('Server 2 crashes. The others keep serving — no single point of failure.', 'ok')
        for (let k = 0; k < 6; k++) {
          const s = ['s1', 's3', 's4'][k % 3]
          a.go(async () => { await a.send('u', 'lb', 'req', 'blue', 700); await a.send('lb', s, 'req', 'blue', 800) })
          await a.wait(320)
        }
        await a.wait(2200); a.st('s2', ''); a.sub('s2', '4 vCPU · 16 GB')
        for (let n = 4; n > 1; n--) a.show('s' + n, false)
        await a.wait(900)
      }
    },
  },
  {
    id: 'load-balancer', g: 'Traffic', t: 'Load balancer', icon: 'shuffle',
    ctl: [{ k: 'algo', l: 'Algorithm', v: ['Round robin', 'Least connections', 'IP hash'] }, { k: 'health', l: 'Server health', v: ['All healthy', 'Server 2 down'] }],
    sum: 'A load balancer sits in front of a pool of servers and decides which one gets each request. It also runs health checks and stops sending traffic to servers that fail them.',
    pts: ['Round robin: take turns. Simple, ignores how busy servers are.', 'Least connections: pick the server with the fewest open requests.', 'IP hash: the same client always lands on the same server (sticky sessions).', 'Health checks remove dead servers automatically.'],
    trade: 'Adds a hop and is itself a component to make redundant — usually run as an active/standby pair.',
    setup: o => ({
      nodes: [...['A', 'B', 'C'].map((c, i) => N(c, 'Client ' + c, 'IP 10.0.0.' + (i + 1), 100, 90 + i * 130, 'client', { w: 130 })), N('lb', 'Load balancer', o.algo, 370, 220, 'lb', { w: 180 }), ...[1, 2, 3].map(i => N('s' + i, 'Server ' + i, '0 active', 670, 90 + (i - 1) * 130, 'server', { w: 160, dots: 1 }))],
      edges: [['A', 'lb'], ['B', 'lb'], ['C', 'lb'], ['lb', 's1'], ['lb', 's2'], ['lb', 's3']],
    }),
    async run(a, o) {
      const act = { s1: [], s2: [], s3: [] }, cc = { A: 'blue', B: 'purple', C: 'amber' }, hm = { A: 's1', B: 's3', C: 's2' }, down = o.health !== 'All healthy'
      let rr = 0, n = 0
      const upd = s => { a.sub(s, down && s === 's2' ? 'failed health check' : `${act[s].length} active`); a.dots(s, act[s]) }
      if (down) a.st('s2', 'down')
      ;['s1', 's2', 's3'].forEach(upd)
      const healthy = () => ['s1', 's2', 's3'].filter(s => !(down && s === 's2'))
      a.go(async () => {
        for (;;) {
          await a.wait(6000)
          a.say('Health check: the load balancer pings every server.')
          await Promise.all(['s1', 's2', 's3'].map(async s => {
            await a.send('lb', s, 'ping', 'gray', 600)
            if (down && s === 's2') { a.flash(s, 'red'); a.say('Server 2 did not answer, so it stays out of rotation.', 'bad') }
            else await a.send(s, 'lb', 'pong', 'gray', 600)
          }))
        }
      })
      a.say(`Requests arrive at the load balancer, which picks a server by ${o.algo.toLowerCase()}.`)
      for (;;) {
        const c = a.pick(['A', 'B', 'C'])
        a.go(async () => {
          await a.send(c, 'lb', c + ' · req', cc[c], 700)
          const h = healthy()
          let s, why
          if (o.algo === 'Round robin') { s = h[rr++ % h.length]; why = `Next in turn: ${a.n(s).l}.` }
          else if (o.algo === 'Least connections') { s = h.reduce((m, x) => (act[x].length < act[m].length ? x : m), h[0]); why = `${a.n(s).l} has the fewest open requests (${act[s].length}).` }
          else {
            s = hm[c]; why = `hash(client ${c}) always maps to ${a.n(s).l} — a sticky session.`
            if (!h.includes(s)) { s = h[0]; why = `Client ${c}’s server is down, so it falls back to ${a.n(s).l}.` }
          }
          a.flash('lb')
          if (++n % 4 === 1) a.say(why)
          act[s].push(cc[c]); upd(s)
          await a.send('lb', s, c + ' · req', cc[c], 700)
          await a.wait(a.rnd(700, 3200))
          act[s].splice(act[s].indexOf(cc[c]), 1); upd(s)
          await a.send(s, 'lb', '200', 'green', 600)
          await a.send('lb', c, '200', 'green', 600)
        })
        await a.wait(a.rnd(350, 800))
      }
    },
  },
  {
    id: 'cdn', g: 'Traffic', t: 'CDN', icon: 'cloud',
    ctl: [{ k: 'cdn', l: 'Content delivery network', v: ['CDN on', 'CDN off'] }],
    sum: 'A content delivery network keeps copies of static files (images, scripts, video) on edge servers close to users. Only the first request in a region travels to the origin.',
    pts: ['Distance is latency: crossing an ocean and back takes 150–250 ms.', 'Edges cache by URL and expire copies after a TTL.', 'The origin sees a fraction of the traffic.', 'Change a file? Version its URL or purge the cache.'],
    trade: 'Huge speed-up for static content, but cached copies can be stale until they expire or are purged.',
    setup: o => {
      const on = o.cdn === 'CDN on'
      return {
        nodes: [N('u1', 'User in Mumbai', 'India', 110, 110, 'client', { w: 170 }), N('u2', 'User in New York', 'USA', 110, 330, 'client', { w: 170 }), N('e1', 'Edge · Mumbai', 'empty', 420, 110, 'edge', { w: 160, hid: !on }), N('e2', 'Edge · Virginia', 'empty', 420, 330, 'edge', { w: 160, hid: !on }), N('o', 'Origin server', 'San Francisco', 690, 220, 'server', { w: 180 })],
        edges: on ? [['u1', 'e1'], ['u2', 'e2'], ['e1', 'o'], ['e2', 'o']] : [['u1', 'o'], ['u2', 'o']],
      }
    },
    async run(a, o) {
      if (o.cdn === 'CDN off') {
        for (;;) {
          const u = a.pick(['u1', 'u2']), far = u === 'u1', d = far ? 2600 : 1700
          a.say(`No CDN: every request goes all the way to San Francisco — about ${far ? '250' : '70'} ms round trip.`, 'bad')
          await a.send(u, 'o', 'GET logo.png', 'blue', d); a.flash('o')
          await a.send('o', u, 'logo.png', 'green', d); await a.wait(700)
        }
      }
      const cached = { e1: false, e2: false }
      let n = 0
      for (;;) {
        const [u, e] = a.pick([['u1', 'e1'], ['u2', 'e2']])
        await a.send(u, e, 'GET logo.png', 'blue', 600)
        if (cached[e]) {
          a.flash(e, 'green'); a.say(`${a.n(e).l} has a copy — served from nearby in about 20 ms.`, 'ok')
          await a.send(e, u, 'logo.png', 'green', 600)
        } else {
          a.flash(e, 'red'); a.say(`${a.n(e).l} has no copy yet, so it fetches once from the origin.`, 'bad')
          await a.send(e, 'o', 'GET logo.png', 'gray', 1500); a.flash('o')
          await a.send('o', e, 'logo.png', 'green', 1500)
          cached[e] = true; a.sub(e, 'cached · TTL 1 h')
          await a.send(e, u, 'logo.png', 'green', 600)
        }
        await a.wait(700)
        if (++n % 8 === 0) {
          a.say('The TTL expires. Edges drop their copies and will refetch.')
          cached.e1 = cached.e2 = false; a.sub('e1', 'empty'); a.sub('e2', 'empty'); await a.wait(1200)
        }
      }
    },
  },
  {
    id: 'rate-limiting', g: 'Traffic', t: 'Rate limiting', icon: 'clock',
    ctl: [{ k: 'traffic', l: 'Traffic pattern', v: ['Burst', 'Steady'] }],
    sum: 'A rate limiter caps how many requests a client may make. The token bucket is the classic design: each request spends a token, and tokens refill at a fixed rate up to a maximum.',
    pts: ['Bucket size sets the largest burst allowed.', 'Refill rate sets the long-run average.', 'Over the limit, the API answers 429 Too Many Requests.', 'Limits are usually per user, API key or IP, stored in Redis.'],
    trade: 'Protects the service from abuse and overload, but a limit set too low turns away real users.',
    setup: () => ({
      nodes: [N('c', 'Client', 'mobile app', 110, 220, 'client'), N('l', 'Rate limiter', '5/5 tokens', 400, 220, 'lb', { w: 220, dots: 1 }), N('api', 'API', 'orders service', 690, 220, 'server')],
      edges: [['c', 'l'], ['l', 'api']],
    }),
    async run(a, o) {
      let tok = 5, i = 0
      const upd = () => { a.dots('l', Array(tok).fill('amber')); a.sub('l', `${tok}/5 tokens · +1 per second`) }
      upd()
      a.go(async () => { for (;;) { await a.wait(1000); if (tok < 5) { tok++; upd() } } })
      const req = async n => {
        await a.send('c', 'l', 'req ' + n, 'blue', 600)
        if (tok > 0) {
          tok--; upd()
          await a.send('l', 'api', 'req ' + n, 'blue', 600); a.flash('api')
          await a.send('api', 'l', '200', 'green', 600); await a.send('l', 'c', '200 OK', 'green', 600)
        } else {
          a.flash('l', 'red'); a.say('Bucket is empty — the request is rejected with 429 Too Many Requests.', 'bad')
          await a.send('l', 'c', '429', 'red', 600)
        }
      }
      for (;;) {
        if (o.traffic === 'Steady') {
          a.say('Steady traffic, about one request per second. Tokens refill as fast as they are spent.', 'ok')
          for (let k = 0; k < 6; k++) { a.go(() => req(++i)); await a.wait(1150) }
        } else {
          a.say('A burst: 9 requests in about 1.5 seconds. The first 5 spend saved-up tokens.')
          for (let k = 0; k < 9; k++) { a.go(() => req(++i)); await a.wait(170) }
          await a.wait(3500)
          a.say('Tokens refill at one per second, so short bursts are fine up to the bucket size.', 'ok')
          await a.wait(3500)
        }
      }
    },
  },
  {
    id: 'api-gateway', g: 'Traffic', t: 'API gateway & microservices', icon: 'merge',
    ctl: [{ k: 'req', l: 'Incoming requests', v: ['Some bad tokens', 'All valid'] }],
    sum: 'In a microservice system, each service owns one business area and its own database. An API gateway is the single front door: it authenticates, rate-limits and routes each request to the right service.',
    pts: ['Clients talk to one URL; the gateway hides the internal layout.', 'Cross-cutting work (auth, limits, logging) happens once, at the edge.', 'Services call each other over the network, not shared tables.', 'Each service can be deployed and scaled on its own.'],
    trade: 'Teams move independently, but you pay in network calls, distributed failures and harder debugging.',
    setup: () => ({
      nodes: [N('m', 'Mobile app', 'iOS / Android', 90, 130, 'client', { w: 140 }), N('wb', 'Web app', 'React', 90, 310, 'client', { w: 140 }), N('g', 'API gateway', 'auth · rate limit · routing', 320, 220, 'lb', { w: 190, h: 70 }), N('us', 'Users service', 'profiles', 550, 80, 'server'), N('os', 'Orders service', 'checkout', 550, 220, 'server'), N('ps', 'Payments service', 'charges', 550, 360, 'server'), N('ud', 'Users DB', '', 730, 80, 'db', { w: 110 }), N('od', 'Orders DB', '', 730, 220, 'db', { w: 110 }), N('pd', 'Payments DB', '', 730, 360, 'db', { w: 110 })],
      edges: [['m', 'g'], ['wb', 'g'], ['g', 'us'], ['g', 'os'], ['os', 'ps'], ['us', 'ud'], ['os', 'od'], ['ps', 'pd']],
    }),
    async run(a, o) {
      const R = [['GET /users/me', 'us', 'ud'], ['POST /orders', 'os', 'od'], ['GET /orders/12', 'os', 'od']]
      let n = 0
      for (;;) {
        const c = a.pick(['m', 'wb'])
        const [r, s, d] = n++ % 3 === 1 ? R[1] : a.pick(R)
        a.say(`The ${a.n(c).l.toLowerCase()} calls ${r}. Every request enters through one front door.`)
        await a.send(c, 'g', r, 'blue', 800); a.sub('g', 'checking token…'); a.flash('g'); await a.wait(500)
        if (o.req === 'Some bad tokens' && Math.random() < 0.3) {
          a.sub('g', 'auth · rate limit · routing')
          a.say('The token is invalid. The gateway rejects it before any service does work.', 'bad')
          await a.send('g', c, '401', 'red', 800); await a.wait(1000); continue
        }
        a.sub('g', 'route → ' + a.n(s).l)
        await a.send('g', s, r, 'purple', 800); a.flash(s)
        await a.send(s, d, 'query', 'gray', 600); await a.send(d, s, 'rows', 'green', 600)
        if (r === 'POST /orders') {
          a.say('Orders calls Payments over the network. Each service owns its own database.')
          await a.send('os', 'ps', 'charge ₹499', 'amber', 700); a.flash('ps')
          await a.send('ps', 'pd', 'insert', 'gray', 600); await a.send('pd', 'ps', 'ok', 'green', 600)
          await a.send('ps', 'os', 'paid', 'green', 700)
        }
        await a.send(s, 'g', '200', 'green', 800); a.sub('g', 'auth · rate limit · routing')
        await a.send('g', c, '200 OK', 'green', 800); await a.wait(1000)
      }
    },
  },
  {
    id: 'caching', g: 'Data', t: 'Caching', icon: 'zap',
    ctl: [{ k: 'pattern', l: 'Access pattern', v: ['Popular keys', 'Random keys'] }],
    sum: 'A cache keeps hot data in memory (e.g. Redis) in front of a slower database. With cache-aside, the app checks the cache first and only reads the database on a miss, then stores the result.',
    pts: ['A memory read is far faster than a database round trip.', 'Hit ratio depends on access pattern: popular keys cache well.', 'A full cache evicts entries — here, the least recently used (LRU).', 'Writes must update or delete the cached copy, or reads go stale.'],
    trade: 'Big latency and cost wins, but you now have two copies of data to keep in sync — cache invalidation is famously hard.',
    setup: () => ({
      nodes: [N('app', 'App server', 'hits 0 · misses 0', 140, 220, 'server', { w: 220 }), N('cache', 'Redis cache', 'empty · holds 3 keys', 490, 90, 'cache', { w: 250 }), N('db', 'Database', 'slow disk reads', 490, 350, 'db', { w: 180 })],
      edges: [['app', 'cache'], ['app', 'db']],
    }),
    async run(a, o) {
      const keys = o.pattern === 'Popular keys' ? ['user:1', 'user:1', 'user:2', 'user:1', 'user:3', 'user:2'] : [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => 'user:' + i)
      let lru = [], hit = 0, miss = 0
      const show = () => {
        a.sub('cache', lru.length ? lru.join(' · ') : 'empty · holds 3 keys')
        a.sub('app', `hits ${hit} · misses ${miss} · ${Math.round((100 * hit) / Math.max(1, hit + miss))}% hit`)
      }
      a.say('Cache-aside: check the cache first, go to the database only on a miss.'); await a.wait(1200)
      for (;;) {
        const k = a.pick(keys)
        await a.send('app', 'cache', 'GET ' + k, 'blue', 650)
        if (lru.includes(k)) {
          lru = [k, ...lru.filter(x => x !== k)]; hit++
          a.flash('cache', 'green'); a.say(`Cache hit for ${k} — answered from memory in well under a millisecond.`, 'ok')
          await a.send('cache', 'app', 'HIT', 'green', 650); show()
        } else {
          miss++; a.flash('cache', 'red'); a.say(`Cache miss for ${k}. Fall back to the database — many times slower.`, 'bad')
          await a.send('cache', 'app', 'MISS', 'red', 650)
          await a.send('app', 'db', 'SELECT ' + k, 'purple', 1500); a.flash('db'); await a.wait(400)
          await a.send('db', 'app', 'row', 'green', 1500)
          lru = [k, ...lru]
          const ev = lru.length > 3 ? lru.pop() : ''
          await a.send('app', 'cache', 'SET ' + k, 'amber', 650)
          if (ev) a.say(`The cache is full, so it evicts the least recently used key (${ev}).`)
          show()
        }
        await a.wait(600)
      }
    },
  },
  {
    id: 'replication', g: 'Data', t: 'Database replication', icon: 'copy',
    ctl: [{ k: 'mode', l: 'Replication mode', v: ['Async', 'Sync'] }],
    sum: 'Replication keeps copies of a database on several machines. Writes go to the primary, which ships them to replicas; reads can be spread across replicas.',
    pts: ['Read replicas multiply read capacity.', 'If the primary dies, a replica can be promoted (failover).', 'Async: fast writes, but replicas lag and reads can be stale.', 'Sync: no stale reads, but every write waits for the slowest replica.'],
    trade: 'More copies mean more read capacity and safety, at the cost of either lag (async) or slower writes (sync).',
    setup: () => ({
      nodes: [N('w', 'Writer', 'app instance', 110, 110, 'client'), N('rd', 'Reader', 'app instance', 110, 330, 'client'), N('p', 'Primary', 'balance v1', 400, 220, 'db', { w: 170 }), N('r1', 'Replica 1', 'balance v1', 690, 110, 'db'), N('r2', 'Replica 2', 'balance v1', 690, 330, 'db')],
      edges: [['w', 'p'], ['p', 'r1'], ['p', 'r2'], ['rd', 'r2']],
    }),
    async run(a, o) {
      const v = { p: 1, r1: 1, r2: 1 }
      const upd = () => ['p', 'r1', 'r2'].forEach(n => a.sub(n, 'balance v' + v[n]))
      a.say(o.mode === 'Async' ? 'Async replication: the primary confirms writes at once and copies them in the background.' : 'Sync replication: the primary waits for every replica before confirming a write.')
      await a.wait(1600)
      for (;;) {
        const nv = v.p + 1
        await a.send('w', 'p', 'UPDATE → v' + nv, 'blue'); v.p = nv; upd(); a.flash('p')
        if (o.mode === 'Async') {
          a.go(() => a.send('p', 'w', 'OK', 'green', 700))
          const rep = Promise.all([
            a.send('p', 'r1', 'v' + nv, 'purple', 900).then(() => { v.r1 = nv; upd(); a.flash('r1') }),
            a.send('p', 'r2', 'v' + nv, 'purple', 3400).then(() => { v.r2 = nv; upd(); a.flash('r2') }),
          ])
          rep.catch(() => {})
          await a.wait(600)
          a.say('The reader queries Replica 2 before the copy has arrived…')
          await a.send('rd', 'r2', 'SELECT balance', 'blue', 700)
          const got = v.r2
          await a.send('r2', 'rd', 'v' + got, got < nv ? 'red' : 'green', 700)
          a.say(got < nv ? `Stale read: got v${got}, though v${nv} was already confirmed. That is replication lag.` : 'Fresh read.', got < nv ? 'bad' : 'ok')
          await rep
        } else {
          a.say('The primary sends the write to both replicas and waits for both acks.')
          await Promise.all(['r1', 'r2'].map(async (r, i) => {
            await a.send('p', r, 'v' + nv, 'purple', i ? 1700 : 900); v[r] = nv; upd(); a.flash(r)
            await a.send(r, 'p', 'ack', 'gray', i ? 1700 : 900)
          }))
          await a.send('p', 'w', 'OK', 'green', 700)
          a.say('Confirmed only after every copy has it: slower writes, no stale reads.', 'ok')
          await a.send('rd', 'r2', 'SELECT balance', 'blue', 700)
          await a.send('r2', 'rd', 'v' + v.r2, 'green', 700)
        }
        await a.wait(1800)
      }
    },
  },
  {
    id: 'sharding', g: 'Data', t: 'Sharding', icon: 'columns',
    ctl: [{ k: 'by', l: 'Shard key strategy', v: ['Hash (id mod 3)', 'Range (by name)'] }],
    sum: 'Sharding splits one big dataset across several databases. A shard key decides where each row lives, so every shard holds only part of the data and part of the load.',
    pts: ['Hash sharding spreads rows evenly but scatters ranges.', 'Range sharding keeps neighbours together but can create hot spots.', 'Queries that span shards are slow — pick a key that matches your access.', 'Resharding is painful; consistent hashing makes it gentler.'],
    trade: 'Near-linear write scaling, but joins, transactions and rebalancing across shards get much harder.',
    setup: o => {
      const lab = o.by.startsWith('Hash') ? ['id mod 3 = 0', 'id mod 3 = 1', 'id mod 3 = 2'] : ['names A–H', 'names I–P', 'names Q–Z']
      return {
        nodes: [N('app', 'App', 'users service', 100, 220, 'server', { w: 140 }), N('router', 'Shard router', 'waiting', 340, 220, 'lb', { w: 190 }), ...[0, 1, 2].map(i => N('s' + i, 'Shard ' + i, lab[i] + ' · 0 rows', 660, 90 + i * 130, 'db', { w: 190, dots: 1 }))],
        edges: [['app', 'router'], ['router', 's0'], ['router', 's1'], ['router', 's2']],
      }
    },
    async run(a, o) {
      const hash = o.by.startsWith('Hash'), lab = hash ? ['id mod 3 = 0', 'id mod 3 = 1', 'id mod 3 = 2'] : ['names A–H', 'names I–P', 'names Q–Z']
      const P = [['Asha', 42], ['Bruno', 7], ['Chen', 19], ['Diego', 88], ['Elif', 23], ['Farah', 56], ['Ivan', 31], ['Kofi', 64], ['Lena', 15], ['Mei', 70], ['Noor', 9], ['Omar', 47], ['Priya', 12], ['Ravi', 38], ['Sara', 53], ['Tomas', 26], ['Yuki', 81], ['Zara', 4]]
      let rows = [[], [], []], tot = 0
      a.say(hash ? 'Each new user is routed by hashing the id: id mod 3 picks the shard.' : 'Each new user is routed by the first letter of their name.')
      for (;;) {
        const [n, id] = a.pick(P)
        await a.send('app', 'router', `save ${n} #${id}`, 'blue', 800)
        let k
        if (hash) { k = id % 3; a.sub('router', `${id} mod 3 = ${k}`) }
        else { const c = n[0]; k = c <= 'H' ? 0 : c <= 'P' ? 1 : 2; a.sub('router', `“${c}” → ${lab[k].slice(6)}`) }
        a.flash('router'); await a.wait(500)
        await a.send('router', 's' + k, `${n} #${id}`, 'purple', 800)
        rows[k].push('purple'); a.dots('s' + k, rows[k]); a.sub('s' + k, `${lab[k]} · ${rows[k].length} rows`); a.flash('s' + k)
        if (++tot === 15) {
          a.say('Each shard holds only part of the data, so each stays small and fast.', 'ok'); await a.wait(2500)
          rows = [[], [], []]; tot = 0
          ;[0, 1, 2].forEach(i => { a.dots('s' + i, []); a.sub('s' + i, lab[i] + ' · 0 rows') })
        }
        await a.wait(500)
      }
    },
  },
  {
    id: 'consistent-hashing', g: 'Data', t: 'Consistent hashing', icon: 'disc',
    ctl: [{ k: 'mode', l: 'Cluster', v: ['3 servers', 'Add server D'] }],
    sum: 'Consistent hashing places servers and keys on the same circular hash space. Each key belongs to the first server clockwise from it, so adding or removing a server only moves the keys next to it.',
    pts: ['With hash mod N, changing N remaps almost every key.', 'On a ring, only keys between the new server and its neighbour move.', 'Virtual nodes (many points per server) even out the load.', 'Used by DynamoDB, Cassandra and many caches.'],
    trade: 'Rebalancing becomes cheap and gradual, at the cost of a little more routing logic.',
    setup: o => {
      const S = o.mode === '3 servers' ? [['A', 30], ['B', 150], ['C', 270]] : [['A', 30], ['B', 150], ['D', 210], ['C', 270]]
      return {
        nodes: S.map(([s, g]) => { const [x, y] = RP(g); return N(s, 'Server ' + s, '0 keys', x, y, 'server', { w: 112, h: 54, d: 40 }) }),
        edges: [],
        deco: { ring: { cx: 400, cy: 222, r: 160 }, text: ['hash ring', 'keys walk clockwise ↻'] },
      }
    },
    async run(a, o) {
      const added = o.mode !== '3 servers'
      const S = added ? [['A', 30], ['B', 150], ['D', 210], ['C', 270]] : [['A', 30], ['B', 150], ['C', 270]]
      const K = [['song:4', 10], ['cart:7', 70], ['user:3', 110], ['img:9', 175], ['user:8', 192], ['post:2', 232], ['tag:5', 300], ['user:1', 340]]
      for (;;) {
        const cnt = {}
        S.forEach(([s]) => { cnt[s] = 0; a.sub(s, '0 keys') })
        a.clearMarks()
        a.say(added ? 'Server D joins the ring between B and C. Watch which keys move.' : 'Servers and keys hash onto the same ring. Each key walks clockwise to the first server it meets.')
        await a.wait(1400)
        for (const [k, g] of K) {
          const t = S.find(([, sg]) => sg >= g) || S[0], end = t[1] >= g ? t[1] : t[1] + 360, pts = []
          for (let d = g; d < end; d += 4) pts.push(RP(d))
          pts.push(RP(end))
          a.mark(...RP(g), '#FFC21A')
          const moved = added && t[0] === 'D'
          await a.path(pts, k, moved ? 'red' : 'amber', 500 + (end - g) * 14)
          cnt[t[0]]++; a.sub(t[0], cnt[t[0]] + (cnt[t[0]] === 1 ? ' key' : ' keys')); a.flash(t[0])
          if (moved) a.say(`${k} now lands on D instead of C — one of only 2 keys out of 8 that moved.`, 'bad')
          await a.wait(250)
        }
        a.say(added ? 'Only 25% of keys moved. With plain “hash mod N”, going from 3 to 4 servers would remap about 75%.' : 'Adding or removing a server only moves the keys right next to it. Try “Add server D”.', 'ok')
        await a.wait(3800)
      }
    },
  },
  {
    id: 'cap-theorem', g: 'Data', t: 'CAP theorem', icon: 'triangle',
    ctl: [{ k: 'mode', l: 'During a partition, choose', v: ['CP — refuse', 'AP — answer'] }],
    sum: 'CAP says that when a network partition splits a distributed system, it must choose: stay Consistent (refuse requests it can’t guarantee) or stay Available (answer, possibly with stale data).',
    pts: ['C: every read sees the latest write.', 'A: every request gets a non-error answer.', 'P: the system keeps working when messages are lost.', 'Partitions do happen, so the real choice is C or A while one lasts.'],
    trade: 'CP suits money and inventory; AP suits feeds, carts and likes, which can reconcile later.',
    setup: () => ({
      nodes: [N('a', 'Client A', 'writer', 100, 220, 'client', { w: 130 }), N('n1', 'Node 1', 'x = 0', 320, 220, 'db', { w: 140 }), N('n2', 'Node 2', 'x = 0', 540, 220, 'db', { w: 140 }), N('b', 'Client B', 'reader', 710, 220, 'client', { w: 130 })],
      edges: [['a', 'n1'], ['n1', 'n2'], ['n2', 'b']],
    }),
    async run(a, o) {
      const cp = o.mode.startsWith('CP'), x = {}
      const upd = () => { a.sub('n1', 'x = ' + x.n1); a.sub('n2', 'x = ' + x.n2) }
      for (;;) {
        x.n1 = x.n2 = 0; upd(); a.edge('n1', 'n2', '')
        a.say('Two replicas of the same data. Normally each write is copied to both.')
        await a.send('a', 'n1', 'write x = 1', 'blue'); x.n1 = 1; upd()
        await a.send('n1', 'n2', 'sync x = 1', 'purple'); x.n2 = 1; upd(); a.flash('n2')
        await a.send('n1', 'a', 'OK', 'green', 700)
        await a.send('b', 'n2', 'read x', 'blue', 800); await a.send('n2', 'b', 'x = 1', 'green', 800)
        a.say('Consistent and available — easy while the network works.', 'ok'); await a.wait(1600)
        a.edge('n1', 'n2', 'cut'); a.say('Network partition: the link between the nodes fails.', 'bad'); await a.wait(1800)
        await a.send('a', 'n1', 'write x = 2', 'blue'); await a.drop('n1', 'n2', 'sync x = 2', 'purple')
        if (cp) {
          a.say('CP: Node 1 can’t reach its replica, so it refuses the write to stay consistent.', 'bad')
          await a.send('n1', 'a', '503 unavailable', 'red')
          await a.send('b', 'n2', 'read x', 'blue', 800); await a.send('n2', 'b', 'x = 1', 'green', 800)
          a.say('Everyone sees the same value, but Client A was turned away: consistency over availability.', 'ok')
        } else {
          x.n1 = 2; upd(); a.flash('n1'); a.say('AP: Node 1 accepts the write anyway and answers.', 'ok')
          await a.send('n1', 'a', 'OK', 'green', 700)
          await a.send('b', 'n2', 'read x', 'blue', 800); await a.send('n2', 'b', 'x = 1 (stale)', 'red', 800)
          a.say('Everyone got an answer, but Client B read stale data: availability over consistency.', 'bad')
        }
        await a.wait(2400); a.edge('n1', 'n2', ''); a.say('The partition heals and the nodes resync.')
        if (!cp) { await a.send('n1', 'n2', 'sync x = 2', 'purple'); x.n2 = 2; upd(); a.flash('n2') }
        await a.wait(2000)
      }
    },
  },
  {
    id: 'message-queue', g: 'Async', t: 'Message queue', icon: 'inbox',
    ctl: [{ k: 'w', l: 'Consumers', v: ['1 worker', '3 workers'] }],
    sum: 'A message queue lets producers hand off work without waiting for it to finish. Jobs wait in the queue; workers pull them at their own pace and acknowledge each one when done.',
    pts: ['Producers and consumers are decoupled — either can be down for a while.', 'The queue absorbs spikes; workers drain them steadily.', 'A job is only removed after its ack, so crashes don’t lose work.', 'Scale throughput by adding workers. Examples: SQS, RabbitMQ.'],
    trade: 'Smooths load and adds resilience, but work becomes eventually done — not done before the response.',
    setup: o => ({
      nodes: [N('p1', 'Checkout API', 'producer', 110, 130, 'server'), N('p2', 'Mobile API', 'producer', 110, 310, 'server'), N('q', 'Job queue', '0 waiting', 400, 220, 'queue', { w: 230, dots: 1 }), ...[1, 2, 3].map(i => N('c' + i, 'Worker ' + i, 'idle', 690, 90 + (i - 1) * 130, 'server', { hid: o.w === '1 worker' && i > 1 }))],
      edges: [['p1', 'q'], ['p2', 'q'], ['q', 'c1'], ['q', 'c2'], ['q', 'c3']],
    }),
    async run(a, o) {
      const Q = [], W = o.w === '1 worker' ? 1 : 3
      let n = 0
      const upd = () => { a.sub('q', Q.length + ' waiting'); a.dots('q', Q.map(() => 'amber')) }
      a.say('Producers drop jobs into the queue and move on. Workers pull jobs when they’re free.')
      for (let i = 1; i <= W; i++) {
        const c = 'c' + i
        a.go(async () => {
          for (;;) {
            if (!Q.length) { a.sub(c, 'idle'); await a.wait(250); continue }
            const j = Q.shift(); upd(); a.sub(c, 'working on #' + j)
            await a.send('q', c, 'job #' + j, 'amber', 700); a.flash(c); await a.wait(1800)
            a.sub(c, 'done #' + j); await a.send(c, 'q', 'ack #' + j, 'green', 600)
          }
        })
      }
      for (;;) {
        a.say('A burst of orders arrives — the queue absorbs it.')
        for (let k = 0; k < 8; k++) {
          const p = a.pick(['p1', 'p2']), j = ++n
          a.go(async () => { await a.send(p, 'q', 'job #' + j, 'blue', 650); Q.push(j); upd() })
          await a.wait(320)
        }
        await a.wait(1400)
        a.say(W === 1 ? 'One worker drains the backlog slowly — but no job is lost and producers never waited.' : 'Three workers drain the backlog in parallel. More workers, more throughput.', W === 1 ? 'bad' : 'ok')
        while (Q.length) await a.wait(300)
        await a.wait(2400); a.say('Backlog cleared.', 'ok'); await a.wait(1200)
      }
    },
  },
  {
    id: 'pub-sub', g: 'Async', t: 'Pub/Sub', icon: 'radio',
    ctl: [{ k: 'mode', l: 'Delivery', v: ['Pub/Sub · fan-out', 'Queue · one consumer'] }],
    sum: 'In publish/subscribe, a service publishes an event to a topic and every subscriber gets its own copy. The publisher doesn’t know or care who is listening.',
    pts: ['Fan-out: one event, many independent reactions.', 'Add a new subscriber without touching the publisher.', 'Compare a work queue, where each message goes to just one worker.', 'Examples: Kafka topics, Google Pub/Sub, SNS.'],
    trade: 'Very loose coupling, but the overall flow is harder to see and debug, and ordering is limited.',
    setup: o => {
      const f = o.mode.startsWith('Pub')
      const L = f ? [['Email service', 'send receipt'], ['Analytics', 'record sale'], ['Inventory', 'reserve stock']] : [['Worker 1', ''], ['Worker 2', ''], ['Worker 3', '']]
      return {
        nodes: [N('pub', 'Order service', 'publisher', 110, 220, 'server', { w: 160 }), N('t', 'order.created', f ? 'topic' : 'queue', 380, 220, 'queue', { w: 180 }), ...L.map(([l, s], i) => N('s' + (i + 1), l, s, 680, 90 + i * 130, 'server', { w: 160 }))],
        edges: [['pub', 't'], ['t', 's1'], ['t', 's2'], ['t', 's3']],
      }
    },
    async run(a, o) {
      const f = o.mode.startsWith('Pub')
      let n = 100, rr = 0
      a.say(f ? 'Pub/Sub: every subscriber receives each event.' : 'Work queue: each message goes to exactly one consumer — for sharing work, not broadcasting.')
      await a.wait(1200)
      for (;;) {
        const id = ++n
        await a.send('pub', 't', 'order #' + id, 'blue', 800); a.flash('t')
        if (f) {
          a.say(`Order #${id} fans out: email a receipt, record the sale, reserve stock — all at once.`)
          await Promise.all(['s1', 's2', 's3'].map(s => a.send('t', s, '#' + id, 'amber', 900).then(() => a.flash(s))))
        } else {
          const s = ['s1', 's2', 's3'][rr++ % 3]
          a.say(`Message #${id} goes only to ${a.n(s).l}.`)
          await a.send('t', s, '#' + id, 'amber', 900); a.flash(s)
        }
        await a.wait(1100)
      }
    },
  },
]

export const GROUPS = [...new Set(CONCEPTS.map(c => c.g))]
export const defaultOpts = () => Object.fromEntries(CONCEPTS.map(c => [c.id, Object.fromEntries((c.ctl || []).map(k => [k.k, k.v[0]]))]))
