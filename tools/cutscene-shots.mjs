// Contact sheet of a cutscene. node tools/cutscene-shots.mjs [out.png] [intro|skiptown|<story id>] [WxH=412x915] [stepSeconds=1.2] [shotId[@from-to]]
// `--live` instead plays it in real time and checks fps, single onDone, cleanup, tap-to-advance and hidden pause.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const live = process.argv.includes('--live');
const [out = 'cutscene.png', which = 'intro', size = '412x915', step = '1.2', only = ''] = process.argv.slice(2).filter(a => a !== '--live');
const [w, h] = size.split('x').map(Number), root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png' };
const mods = fs.readdirSync(path.join(root, 'js/art')).filter(f => f.endsWith('.js')).sort((a, b) => (a === 'raster.js') - (b === 'raster.js')); // painted art last, it replaces vectors
const page0 = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>@font-face{font-family:"Lilita One";src:url(/fonts/lilita-one-latin-400-normal.woff2)}html,body{margin:0;height:100%;background:#000;overflow:hidden}#app{position:absolute;inset:0}</style><div id=app></div>
<script type=module>import * as sp from '/js/sprites.js'; import * as base from '/js/cutscene.js'; import { SCENES, playStory } from '/js/story/index.js'; const cs = { ...base }; for (const id in SCENES) cs['story_' + id] = (c, o) => playStory(id, c, o);
for (const m of ${JSON.stringify(mods)}) { try { const x = await import('/js/art/' + m); sp.register(...Object.values(x).filter(v => v && typeof v === 'object')); } catch (e) { console.warn('skipped ' + m + ': ' + e.message); } }
window.cs = cs; window.ready = true;</script>`;
const server = http.createServer((q, r) => {
  const url = q.url.split('?')[0];
  if (url === '/') { r.setHeader('content-type', 'text/html'); return r.end(page0); }
  const f = path.join(root, path.normalize(url));
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f));
}).listen(0);
await new Promise(ok => server.once('listening', ok));
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }), errors = [];
p.on('pageerror', e => errors.push(e.message)); p.on('console', m => /error|warning/.test(m.type()) && !/404/.test(m.text()) && errors.push(m.text()));
await p.goto(`http://localhost:${server.address().port}/`); await p.waitForFunction(() => window.ready);
const fn = which === 'skiptown' ? 'playSkipTown' : which === 'intro' ? 'playIntro' : 'story_' + which;
if (live) {
  const run = await p.evaluate(fn => new Promise(res => {
    const log = [], t0 = performance.now(); let n = 0, frames = 0, worst = 0, prev = 0, on = true;
    const tick = now => { if (!on) return; frames++; if (prev) worst = Math.max(worst, now - prev); prev = now; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    const audio = { sfx: s => log.push(s), music: m => log.push('music:' + m) };
    window.cs[fn](document.getElementById('app'), { audio, onDone: () => { n++; on = false; const s = (performance.now() - t0) / 1000; setTimeout(() => res({ onDone: n, seconds: +s.toFixed(1), fps: +(frames / s).toFixed(1), worstFrameMs: Math.round(worst), left: document.getElementById('app').children.length, log: log.join(' ') }), 300); } });
  }), fn);
  console.log('real time', run);
  const taps = await p.evaluate(async fn => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); let n = 0, taps = 0; const app = document.getElementById('app');
    window.cs[fn](app, { onDone: () => n++ }); await wait(1500);
    while (!n && taps < 20) { app.querySelector('canvas').click(); taps++; await wait(260); }
    let m = 0; const a = window.cs[fn](app, { onDone: () => m++ }); a.skip(); a.skip(); await wait(300);
    let q = 0; window.cs[fn](app, { onDone: () => q++ }); await wait(1200); app.querySelector('button').click(); await wait(200);
    return { tapsToFinish: taps, onDoneTaps: n, earlySkip: m, skipButton: q, left: app.children.length };
  }, fn);
  console.log('interaction', taps);
} else {
  await p.evaluate(async fn => { window.ended = 0; window.c = window.cs[fn](document.getElementById('app'), { manual: true, onDone: () => window.ended++ }); await window.c.ready; }, fn);
  const [id, range] = only.split('@'), [from, to] = range ? range.split('-').map(Number) : [0, 99], shots = [];
  if (id) await p.evaluate(id => window.c.goto(id), id);
  if (from) await p.evaluate(ms => window.c.step(ms), from * 1000);
  const dt = +step; let first = true;
  for (let i = 0; i < 80; i++) {
    const info = await p.evaluate(ms => { window.c.step(ms); return { id: window.c.shot, t: window.c.t, done: window.c.done }; }, first ? (id ? 1 : 300) : dt * 1000); first = false;
    if (info.done || (id && (info.id !== id || info.t > to + .001))) break;
    shots.push({ label: `${info.id} ${info.t.toFixed(2)}`, png: (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64') });
  }
  const cols = shots.length > 12 ? 7 : Math.min(6, shots.length), cw = Math.min(330, Math.floor(1900 / cols)), q = await b.newPage({ viewport: { width: cols * (cw + 6), height: 600 } });
  await q.setContent(`<body style="margin:0;background:#222;color:#fff;font:13px sans-serif;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:6px">` + shots.map(s => `<div><img src="data:image/jpeg;base64,${s.png}" style="width:100%;display:block">${s.label}</div>`).join(''));
  await q.waitForTimeout(200); await q.screenshot({ path: out, fullPage: true }); console.log(shots.length, 'frames ->', out);
}
if (errors.length) { console.error('ERRORS', [...new Set(errors)].slice(0, 12)); process.exitCode = 1; }
await b.close(); server.close();
