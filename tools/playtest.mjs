// End-to-end play of the shipped APK's assets in mobile Chromium, with real touches.
// node tools/playtest.mjs [outDir] [WxH] [seconds] [--web]   (default reads Stoop-Empire.apk; --web reads web/)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), out = args[0] || path.join(os.tmpdir(), 'stoop-play'), [W, H] = (args[1] || '412x915').split('x').map(Number), secs = +(args[2] || 90);
let root = path.resolve('web'); if (!process.argv.includes('--web')) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'apk-')); execFileSync('unzip', ['-q', 'Stoop-Empire.apk', 'assets/*', '-d', d]); root = path.join(d, 'assets'); }
fs.mkdirSync(out, { recursive: true });
const ORIGIN = 'https://appassets.androidplatform.net/', MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
export async function launch({ save, query = 'debug', w = W, h = H, insets = '36,20' } = {}) {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await p.route('**/*', r => { const u = new URL(r.request().url()); if (!u.href.startsWith(ORIGIN)) { if (!/^(data|blob):/.test(u.href)) errors.push('external request ' + u.href); return r.abort(); } const f = path.join(root, u.pathname); if (!fs.existsSync(f)) { if (!f.endsWith('favicon.ico')) errors.push('404 ' + u.pathname); return r.fulfill({ status: 404, body: '' }); } return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[f.split('.').pop()] || 'application/octet-stream' }); });
  await p.addInitScript(([save, insets]) => { let mem = sessionStorage.getItem('n') ?? save ?? ''; window.StoopNative = { insets: () => insets, save: x => { mem = x; sessionStorage.setItem('n', x); }, load: () => mem, haptic() {}, exit() {} }; }, [save, insets]);
  await p.goto(ORIGIN + 'index.html?' + query); return { b, p, errors };
}
if (import.meta.url === 'file://' + path.resolve(process.argv[1])) {
  const { b, p, errors } = await launch(); let n = 0; const shot = async name => p.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${name}.png` });
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(3000); await shot('intro'); if (!(await p.locator('#cutscene').isVisible())) break; } await p.waitForFunction(() => window.__game && document.getElementById('cutscene').hidden, null, { timeout: 60000 });
  await p.waitForTimeout(700); await shot('start');
  const L = await p.evaluate(async () => { const { computeLayout } = await import('./js/layout.js'); const r = document.getElementById('app').getBoundingClientRect(); return { ...computeLayout(r.width, r.height, { top: 36, bottom: 20 }), left: r.left }; });
  const t0 = Date.now(); let next = 10, taps = 0;
  while ((Date.now() - t0) / 1000 < secs) {
    const st = await p.evaluate(() => { const { game } = window.__game, s = game.s; return { n: game.potSlots(), pots: s.pots.map((q, i) => ({ lv: q.lv, on: q.on, ripe: game.potInfo(i).ripe })), stock: game.units(), cop: s.cop?.phase }; });
    if (st.cop === 'look') { await p.waitForTimeout(200); continue; }
    const i = st.pots.findIndex((q, k) => q.lv && k < st.n && (!q.on || q.ripe || !st.stock));
    if (i >= 0) { const slot = Math.min(L.w / st.n, 150), x = L.w / 2 + (i - (st.n - 1) / 2) * slot; await p.touchscreen.tap(L.left + x, L.potsTop + L.potsH * .55); } else await p.touchscreen.tap(L.left + L.w * .55, L.streetH * .62);
    if (++taps % 12 === 0) for (const kind of ['quest', 'buy']) { const c = p.locator(`[data-act="${kind}"].ready:visible, [data-act="${kind}"]:not(.no):not([disabled]):visible`).first(); if (await c.count()) await c.tap({ timeout: 400 }).catch(() => {}); }
    if ((Date.now() - t0) / 1000 > next) { await shot('play' + next); next += 15; }
  }
  console.log(JSON.stringify(await p.evaluate(() => { const s = window.__game.game.s; return { block: s.block, served: s.served, cash: s.cash, jay: s.jay, pots: s.pots.map(q => q.lv), crew: s.crew, quest: s.quest, stats: s.stats }; })));
  await p.reload(); await p.waitForFunction(() => window.__game, null, { timeout: 20000 }); await p.waitForTimeout(800); await shot('reload'); console.log('after reload block', await p.evaluate(() => window.__game.game.s.block));
  await b.close(); console.log(errors.length ? 'ERRORS\n' + [...new Set(errors)].join('\n') : 'no errors'); process.exit(errors.length ? 1 : 0);
}
