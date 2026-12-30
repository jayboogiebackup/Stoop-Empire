// Menu checks in the real app: node tools/menu-shots.mjs [outDir] [WxH] [stage,...] [--touch]
// Shoots every open tab at each stage, counts full rows visible at rest, reports small targets and clipped text.
import fs from 'node:fs'; import path from 'node:path';
process.argv.push('--web'); const { launch } = await import('./playtest.mjs');
import { createGame } from '../web/js/engine.js'; import { FEATURES, STORY } from '../web/js/data.js';
const a = process.argv.slice(2).filter(x => !x.startsWith('--')), out = a[0] || '/tmp/menus', [w, h] = (a[1] || '412x915').split('x').map(Number), only = a[2]?.split(','), touch = process.argv.includes('--touch'); fs.mkdirSync(out, { recursive: true });
//            hideout block pots crew jay cash
const STAGES = {
  start: [0, 1, [1], [], 1, 6], first: [0, 1, [2], [], 1, 30], jay: [0, 2, [4], [], 3, 90], mo: [0, 4, [9], [0], 7, 260], ups: [0, 9, [20, 6], [8], 16, 5e3], home: [0, 11, [28, 14], [14], 24, 3e4],
  mid: [2, 24, [60, 45, 28, 9], [40, 26, 14, 0], 55, 4e7], lab: [3, 33, [80, 66, 50, 30, 8], [60, 45, 30, 16, 2], 78, 9e8], late: [6, 63, [150, 140, 130, 110, 90, 70, 50, 20], [120, 110, 95, 80, 60, 45, 24, 3], 130, 5e14] };
export function makeSave(k) {
  const [hide, block, pots, crew, jay, cash] = STAGES[k], g = createGame({ rng: Math.random }), s = g.s; Object.assign(s, { intro: true, hideout: hide, block, jay, cash, lifetime: cash * 3 + 50, quest: Math.min(30, 8 + block / 2 | 0), daily: { day: 1e6, streak: 1 }, served: 2 });
  Object.assign(s.stats, { bestHideout: hide, bestBlock: block, served: k === 'start' ? 3 : 20 + block * 10, taps: 100 * block, harvests: 20 * block, planted: 4, bosses: block / 5 | 0 }); pots.forEach((l, i) => Object.assign(s.pots[i], { lv: l, on: true, auto: i < pots.length - 2 })); crew.forEach((l, i) => { s.crew[i] = l; }); s.hot = pots.length > 1 ? [pots.length - 2, pots.length - 1] : [0, 1];
  for (const f of FEATURES) if (g.value(f.need[0]) >= f.need[1]) s.open.push(f.id); s.seen = STORY.map(x => x.id); s.orderAt = 1e9; s.pigeonAt = 1e9; s.settings.met = crew.map((l, i) => l && 'c' + (i + 1)).filter(Boolean); s.teeth = 0;
  pots.forEach((l, i) => { s.stock[i] = g.stashCap(i) * (i % 3 === 0 ? .4 : .2); });
  if (block > 13) { s.crates.common = 2; s.gear = { cap: 1, goldchain: 2 }; s.equip = { head: 'cap', neck: 'goldchain' }; s.teeth = 14; }
  if (k === 'late') { Object.assign(s.gear, { crown: 1, laser: 1, disco: 1, goldsuit: 2, rockets: 1, cone: 1, shades: 3, durag: 2 }); s.equip = { head: 'crown', face: 'laser', neck: 'disco', fit: 'goldsuit', feet: 'rockets' }; s.cred = 60; s.credTotal = 90; s.stats.prestiges = 2; s.lab = 3; s.perks = { mouth: 3 }; }
  if (block > 30) { s.mix[1] = { ing: ['cola'], mult: 1.24, name: 'Fizzy Haze' }; s.found = ['1:cola', '0:gummies', '0:hotsauce']; s.stats.cooks = 3; if (k === 'late') { s.secrets = ['r1']; s.found.push('0:cola+gummies+hotsauce'); } }
  s.ach = block > 15 ? { taps: 2, served: 2, bosses: 1, earned: 2 } : {}; g.debug.recompute(); g.tick(.1); for (let i = 0; i < 400; i++) { s.market.forEach(m => { m.hist.push(+(m.m = Math.max(.3, m.m + (Math.random() - .48) * .12)).toFixed(3)); if (m.hist.length > 40) m.hist.shift(); }); } return JSON.stringify(s);
}
const audit = () => { const L = [...document.querySelectorAll('.panel .list')].find(x => !x.hidden), B = document.querySelector('.bodies').getBoundingClientRect(), rows = [...L.querySelectorAll('.mr,.row')].filter(x => x.offsetParent).map(x => x.getBoundingClientRect()), bad = [];
  for (const n of document.querySelectorAll('.panel [data-b]')) { const r = n.getBoundingClientRect(); if (!r.width || r.bottom < B.top - 60 || r.top > B.bottom) continue; const c = getComputedStyle(n, '::before'), e = c.content !== 'none' && c.position === 'absolute' ? [parseFloat(c.width), parseFloat(c.height)] : [0, 0], W = Math.max(r.width, e[0]), H = Math.max(r.height, e[1]); if (W < 43 || H < 43) bad.push(`small ${n.className} ${W | 0}x${H | 0}`); }
  for (const n of L.querySelectorAll('.mn span,.ms1,.mfacts b,.lb-t b,.dr-info span,.em-line b,.em-line span,.lb-say b,.ct')) if (n.offsetParent && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') bad.push(`cut "${n.textContent}"`);
  if (L.scrollWidth > L.clientWidth + 1) bad.push('H-SCROLL'); const vis = rows.map(r => Math.max(0, Math.min(r.bottom, B.bottom) - Math.max(r.top, B.top)) / r.height); return { rows: +vis.reduce((x, y) => x + y, 0).toFixed(1), rh: rows[0]?.height | 0, body: B.height | 0, bad: [...new Set(bad)] }; };
if (import.meta.url === 'file://' + path.resolve(process.argv[1])) {
  const jobs = Object.keys(STAGES).filter(k => !only || only.includes(k)).map(async k => { const { b, p, errors } = await launch({ save: makeSave(k), w, h }); try {
    await p.waitForFunction(() => window.__game && !document.getElementById('boot'), null, { timeout: 30000 }); await p.waitForTimeout(900);
    for (const t of ['grow', 'crew', 'market', 'lab', 'drip', 'empire']) for (const v of { empire: ['home', 'perks', 'goals', 'stats'], drip: ['fit', 'crates'] }[t] || ['']) {
      const gate = { crew: 'jay', empire: 'home' }[t] || t; if (!(await p.evaluate(g => window.__game.game.has(g), gate))) continue; if (await p.evaluate(([t, v]) => window.__game.host.ui.openTab(t, v || undefined) === false, [t, v])) { console.log(k, t, 'would not open'); continue; }
      await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${k}-${t}${v}.png` }); const r = await p.evaluate(audit); console.log(`${w}x${h} ${k} ${t}${v}: ${r.rows} rows of ${r.rh}px in ${r.body}px ${r.bad.join(' | ')}`);
    } } catch (e) { console.log('FAIL', k, e.message.split('\n')[0]); } if (errors.length) console.log('ERRORS', k, [...new Set(errors)].join(' | ')); await b.close(); });
  if (!touch) await Promise.all(jobs);
}
