# System Design in 3D

Interactive, animated system-design lessons in a Figma-style editor. Each concept is a live 3D
scene: components are extruded blocks, requests arc between them, and labels always face the camera.

Built with **React 19 + Vite**. The 3D is pure CSS 3D transforms (no WebGL), so it is light and
works in every modern browser. Icons from `react-icons`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
```

## Build and host

```bash
npm run build      # outputs static files to dist/
npm run preview    # check the production build
```

`dist/` is a plain static site. Upload it to any static host:

- **Netlify**: drag the `dist` folder onto app.netlify.com/drop, or connect the repo (build `npm run build`, publish `dist`).
- **Vercel / Cloudflare Pages**: import the repo; framework preset “Vite”, output `dist`.
- **GitHub Pages**: push `dist` to a `gh-pages` branch (or use a Pages workflow). `base: './'` in `vite.config.js` makes sub-paths work.

## Project layout

```
src/
  App.jsx               layout, routing (#concept-id), keyboard shortcuts
  engine.js             animation engine: nodes, edges, packets, timing, pause/speed
  concepts.js           the 14 lessons — text, scenarios, layout and animation script
  icons.js              icon mapping
  components/Stage.jsx  3D world: camera (orbit/zoom/presets), blocks, packets, billboards
  components/Panels.jsx top bar, sidebar, inspector, caption, event log
  components/Overview.jsx landing page with 3D tilt cards
  styles.css            theme (light + dark) and all 3D styling
```

## Add a concept

Add an object to `CONCEPTS` in `src/concepts.js`:

```js
{
  id: 'my-concept', g: 'Data', t: 'My concept', icon: 'zap',
  sum: 'One-paragraph explanation', pts: ['key idea', '…'], trade: 'The trade-off',
  ctl: [{ k: 'mode', l: 'Scenario', v: ['Option A', 'Option B'] }],     // optional
  setup: o => ({ nodes: [N('a', 'Client', 'browser', 120, 220, 'client'), N('b', 'API', '', 600, 220, 'server')],
                 edges: [['a', 'b']] }),
  async run(a, o) {
    for (;;) {
      a.say('Client calls the API')
      await a.send('a', 'b', 'GET /', 'blue')
      a.flash('b')
      await a.send('b', 'a', '200', 'green')
      await a.wait(800)
    }
  },
}
```

Node kinds: `client`, `server`, `db`, `cache`, `queue`, `lb`, `edge`. Floor is 800 × 440.
Script API: `send`, `path`, `drop`, `wait`, `say`, `flash`, `sub`, `dots`, `st` ('hot' | 'down'), `show`, `size`, `edge`, `mark`, `go`, `pick`, `rnd`.

## Shortcuts

Space play/pause · R restart · V toggle 3D/top view · ↑ ↓ change concept · drag to orbit · scroll to zoom
