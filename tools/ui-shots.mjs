// UI screenshots + layout assertions. node tools/ui-shots.mjs [outDir] [sceneRegex] [WxH,WxH] [--real] (real = use js/stage.js when present)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { play } from './sim.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const web = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web'), args = process.argv.slice(2).filter(a => !a.startsWith('--')), real = process.argv.includes('--real');
const out = args[0] || '/tmp/ui-shots', filter = new RegExp(args[1] || '.'), sizes = (args[2] || '412x915,320x568,430x932').split(',').map(x => x.split('x').map(Number));
fs.mkdirSync(out, { recursive: true });

// Saves from the balance bot at different points in a run.
const cuts = { m3: 3, m9: 9, m30: 30, m70: 70, late: 170 }, saves = {}, cacheFile = path.join(out, 'saves.json');
if (fs.existsSync(cacheFile)) Object.assign(saves, JSON.parse(fs.readFileSync(cacheFile)));
else { play({ minutes: 171, prestige: false, onStep: g => { for (const k in cuts) if (!saves[k] && g.s.clock > cuts[k] * 60) { g.s.quest = Math.min(g.s.quest, 30); saves[k] = g.serialize(); } } }); fs.writeFileSync(cacheFile, JSON.stringify(saves)); }

const page_html = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href=css/style.css><body><div id=app><canvas id=stage></canvas><div id=ui></div><div id=cutscene hidden></div></div><script type=module>
import * as S from './js/sprites.js'; import { createGame } from './js/engine.js'; import { computeLayout } from './js/layout.js'; import { createUI } from './js/ui.js'; import { HIDEOUTS } from './js/data.js';
for (const m of ['heroes','customers','rivals','places','plants','icons']) try { S.register(...Object.values(await import('./js/art/' + m + '.js')).filter(v => v && typeof v === 'object')); } catch (e) { console.warn('art', m, e.message); }
const save = JSON.parse(localStorage.getItem('T') || 'null'); if (save) save.time = Date.now(); const game = createGame({ save, rng: Math.random }), s = game.s; let expanded = false, stage = null; const log = window.__log = [];
const app = document.getElementById('app'), cv = document.getElementById('stage');
const insets = { top: +new URLSearchParams(location.search).get('top') || 0, bottom: +new URLSearchParams(location.search).get('bottom') || 0 };
document.documentElement.style.setProperty('--sat', insets.top + 'px'); document.documentElement.style.setProperty('--sab', insets.bottom + 'px');
const host = { audio: { sfx: n => log.push(n), music() {}, setSound() {}, setMusic() {} }, native: { haptic() {} }, setExpanded(on) { expanded = on; relayout(); }, save() {}, reset() { log.push('RESET'); }, importSave: t => { try { return JSON.parse(t).v === 3 && !!log.push('IMPORT'); } catch { return false; } }, replayIntro() { log.push('INTRO'); }, applySettings() {}, skipTown: () => new Promise(d => setTimeout(() => d(game.prestige()), 50)) };
function fake(l) { cv.width = l.w * 2; cv.height = l.stageH * 2; cv.style.cssText = 'width:' + l.w + 'px;height:' + l.stageH + 'px'; const c = cv.getContext('2d'); c.scale(2, 2); const id = HIDEOUTS[s.hideout].id;
  const paint = () => { const k = Math.max(l.w / 480, l.streetH / 440); S.draw(c, 'bg_' + id, l.w / 2, l.streetH + 60 * k, { scale: k }); const h = Math.min(l.streetH * .5, l.w * .5) / 260, y = l.streetH - 24; S.draw(c, 'home_' + id, l.w * .27, y, { scale: h * 1.05 }); S.draw(c, 'jay_idle', l.w * .33, y, { scale: h }); S.draw(c, s.boss ? s.boss.sprite : 'k1', l.w * .75, y, { scale: h }); S.draw(c, 'shelf_' + id, l.w / 2, l.stageH, { scale: Math.max(l.w / 480, l.potsH / 150) }); const n = game.potSlots(), pk = Math.min(l.potsH / 170, l.w / n / 125); for (let i = 0; i < n; i++) { const x = l.w * (i + .5) / n, yb = l.potsTop + l.potsH * .82; if (s.pots[i].lv) S.draw(c, 'p' + (i + 1) + '_4', x, yb - 50 * pk, { scale: pk }); S.draw(c, 'pot_p' + (i + 1), x, yb, { scale: pk }); } };
  paint(); setTimeout(paint, 300); setTimeout(paint, 700); }
let ui; function relayout() { const l = computeLayout(innerWidth, innerHeight, insets, expanded); stage ? stage.resize(l) : fake(l); ui.resize(l); }
S.setPixelScale(2); if (${real}) try { stage = (await import('./js/stage.js')).createStage(cv, game, host); host.stage = stage; } catch (e) { console.warn('stage', e.message); }
ui = createUI(app, game, host); host.ui = ui; if (stage) stage.ui = ui; await document.fonts.ready; relayout();
let last = performance.now(), at = 0; window.__run = true; (function f(t) { requestAnimationFrame(f); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!window.__run) return; if (!ui.paused()) game.tick(dt); stage?.frame(dt, t / 1000); ui.frame(dt); if (t > at) { at = t + 100; ui.update(); } })(last);
window.T = { game, s, ui, host, d: ui.debug, log }; window.__ready = true;</script>`;
const types = { js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/t.html') { r.setHeader('content-type', 'text/html'); return r.end(page_html); } fs.readFile(path.join(web, u), (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[u.split('.').pop()] || 'text/plain'); r.end(d); }); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}`;

// name, save, in-page setup, wait ms
const go = (t, v) => `T.ui.openTab('${t}'${v ? `,'${v}'` : ''});`;
const scenes = [
  ['fresh', null, '', 500], ['fresh2', null, `T.game.tapPot(0);for(let i=0;i<30;i++)T.game.tapPot(0);T.s.quest=3;T.s.cash=40;T.s.stats.served=3;T.s.served=3;T.s.stock[0]=20;T.s.stats.taps=80;`, 400], ['claim', null, `T.game.tapPot(0);`, 900],
  ['crew3', 'm3', go('crew'), 400], ['grow3', 'm3', '', 400], ['boss5', 'm3', `T.s.block=5;T.s.stats.bestBlock=5;`, 500], ['locked', 'm3', `document.querySelector('.n-lab').click;`, 300],
  ['grow9', 'm9', '', 400], ['market9', 'm9', `T.s.hideout=1;T.s.stats.bestHideout=1;for(let i=0;i<60;i++)T.game.tick(4);` + go('market'), 500],
  ['grow30', 'm30', '', 400], ['grow30x', 'm30', `T.d.expand(true)`, 700], ['crew30', 'm30', go('crew'), 400], ['crew30x', 'm30', go('crew') + `T.d.expand(true)`, 700],
  ['market30', 'm30', `const m=T.s.market;m[0].m=2.9;m[0].base=3;m[0].until=T.s.clock+40;m[1].m=.3;T.s.news={i:0,up:true,text:'Drought upstate! Everyone wants Ditch Weed.',at:T.s.clock};` + go('market'), 5200], ['market30x', 'm30', go('market') + `T.d.expand(true)`, 700],
  ['lab30', 'm30', `T.s.lab=2;T.s.mix[1]={ing:['cola'],mult:1.24,name:'Fizzy Haze'};` + go('lab') + `T.d.lab.debug.pick(['cola','hotsauce']);`, 500], ['lab30x', 'm30', go('lab') + `T.d.expand(true)`, 700], ['recipes', 'm70', go('lab') + `T.s.secrets=['r1','r4'];T.d.lab.debug.view('book');T.d.expand(true)`, 700],
  ['stir', 'm30', go('lab') + `T.d.lab.debug.stirGame(1,['cola','hotsauce'])`, 1500, 'stir'], ['result', 'm30', go('lab') + `T.s.lab=3;T.s.stats.bestBlock=60;T.s.cash=1e12;T.d.lab.debug.finish(2,['cola','gummies','hotsauce'],.93)`, 1500],
  ['drip', 'm30', go('drip'), 500], ['dripx', 'late', go('drip') + `T.d.expand(true)`, 700], ['crates', 'm30', `T.s.crates.common=3;T.s.crates.epic=1;` + go('drip', 'crates'), 500], ['shop', 'm30', `T.s.teeth=24;` + go('drip', 'shop'), 500],
  ['crate1', 'm30', `T.s.crates.epic=2;T.d.drip.openCrate('epic')`, 700], ['crate2', 'm30', `T.s.crates.epic=2;T.d.drip.openCrate('epic')`, 5600],
  ['home', 'm9', go('empire'), 500], ['homex', 'm70', go('empire') + `T.d.expand(true)`, 700], ['perks', 'late', `T.s.cred=31;T.s.credTotal=31;T.s.perks={mouth:2,trust:1};` + go('empire', 'perks'), 500], ['trophies', 'm70', go('empire', 'goals') + `T.d.expand(true)`, 700], ['stats', 'm70', go('empire', 'stats') + `T.d.expand(true)`, 700],
  ['skip', 'late', `T.s.block=Math.max(40,T.s.block);T.ui.back();` + go('empire') + `T.d.pops.confirmSkip()`, 700], ['fight', 'm30', `T.s.block=20;T.game.challenge();T.s.boss.left*=.6;`, 900], ['fight2', 'm3', `T.s.block=5;T.game.challenge();T.s.boss.left*=.3;T.s.boss.t=6`, 4000],
  ['bready', 'm30', `T.s.block=20;`, 700], ['copwarn', 'm9', `T.s.block=7;T.s.heat=1;T.s.stats.taps++;T.game.tap();`, 700], ['copsafe', 'm9', `T.s.cop={phase:'look',t:4,dur:5,hid:0};T.s.hidden=true;`, 500], ['coplook', 'm9', `T.s.cop={phase:'look',t:4,dur:5,hid:0};`, 500],
  ['offline', 'm30', `T.game.offline={seconds:41000,counted:28800,cash:4.2e9};T.ui.showOffline()`, 1500], ['daily', 'm30', `T.s.quest=12;T.s.daily={day:Math.floor(Date.now()/864e5)-1,streak:2};T.d.pops.daily()`, 700], ['settings', 'm70', `T.d.pops.settings()`, 600], ['backup', 'm30', `T.d.pops.exportSave()`, 600], ['wipe', 'm30', `T.d.pops.wipe(1)`, 600],
  ['celemove', 'm9', `T.s.cash=1e9;T.s.block=20;T.game.buy('hideout')`, 900], ['celeskill', 'm9', `T.s.boss=null;T.d.pops.celebrate({art:'<img class=spr src=\\"'+document.querySelector('.sk .spr').src+'\\">',small:'NEW SKILL',title:'Miracle Grow',text:'Every pot ripens now, x3 speed 10s'})`, 900], ['bosswin', 'm30', `T.s.block=20;T.game.challenge();T.s.boss.left=1;T.s.stock[0]=1e6;T.game.tap()`, 900],
  ['fever', 'm30', `T.s.fever=8;T.s.buffs=[{id:'frenzy',name:'BLOCK IS HOT',price:5,dur:25,until:T.s.clock+18},{id:'smooth',name:'SMOOTH CRIMINAL',price:2,dur:20,until:T.s.clock+7}];T.game.skill('flash');T.s.skills.miracle={until:0,ready:T.s.clock+100}`, 900], ['toast', 'm30', `T.ui.toast({icon:'ic_trophy',title:'Learning Experience',text:'Trophy 2/5: +2% prices, +1 gold tooth',kind:'gold',ms:5000})`, 700], ['late', 'late', `T.d.expand(true)`, 700], ['latecrew', 'late', go('crew'), 500]
];
const check = () => { // horizontal overflow, clipped text, small tap targets, tiny fonts, text collisions
  const bad = [], W = innerWidth, vis = n => { if (n.closest('.bye,.floater,.confetti,.rain,.ladder .spr')) return null; const r = n.getBoundingClientRect(), c = getComputedStyle(n); if (!r.width || !r.height || c.visibility === 'hidden' || +c.opacity === 0) return null; for (let p = n.parentElement; p; p = p.parentElement) { if (p.scrollHeight > p.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(p).overflowY)) { const q = p.getBoundingClientRect(); if (r.bottom > q.bottom || r.top < q.top) return null; } } return r; }, nm = n => (n.className?.baseVal ?? n.className ?? n.tagName) + ':' + (n.textContent || '').trim().slice(0, 28);
  if (document.documentElement.scrollWidth > W || document.getElementById('ui').scrollWidth > W + 1) bad.push('H-OVERFLOW ' + document.getElementById('ui').scrollWidth);
  for (const l of document.querySelectorAll('.list')) if (!l.hidden && l.scrollWidth > l.clientWidth + 1) bad.push('LIST-OVERFLOW ' + l.className);
  for (const n of document.querySelectorAll('#ui *')) { const r = vis(n); if (!r) continue; const c = getComputedStyle(n), own = [...n.childNodes].some(x => x.nodeType === 3 && x.data.trim());
    if (own) { if (parseFloat(c.fontSize) < 12) bad.push('TINY ' + c.fontSize + ' ' + nm(n)); if (n.scrollWidth > n.clientWidth + 1 && c.overflow === 'hidden') bad.push('CLIP ' + nm(n)); if (!n.closest('.tw,.ups,.hs,.toast,.fly') && (r.left < -1 || r.right > W + 1)) bad.push('OFF ' + nm(n)); const b = n.closest('.b,.sg,.quest,.pb,.ing,.sec,.stt,.day,.kl,.lad,.gcard,.pv,.opt'); if (b && b !== n && !n.closest('.gcard')) { const q = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(n); const t = g.getBoundingClientRect(); if (t.left < q.left - 7 || t.right > q.right + 7) bad.push('SPILL ' + nm(n) + ' ' + Math.round(t.width) + '>' + Math.round(q.width)); } }
    if (n.matches('[data-b],.hidebtn') && !n.matches('.modal,textarea')) { let w = r.width, h = r.height; if (n.matches('.ticker,.sg')) h = 44; if (n.matches('.teeth')) h = 44; if (n.classList.contains('sg')) w = Math.max(w, 44 * (innerWidth < 350 ? 0 : 1)) || 44; if (w < 43.5 || h < 43.5) bad.push('SMALL ' + Math.round(w) + 'x' + Math.round(h) + ' ' + nm(n)); } }
  return [...new Set(bad)]; };
const b = await chromium.launch(); let fails = 0;
for (const [w, h] of sizes) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w === 412 ? 2 : 1.5, hasTouch: true, isMobile: true }), p = await ctx.newPage(); let errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.text().startsWith('stage') || m.text().startsWith('art')) errs.push(m.text()); });
  for (const [name, sv, js, wait, act] of scenes) { if (!filter.test(name)) continue; errs = [];
    await p.goto(base + '/t.html' + (w === 430 ? '?top=36&bottom=24' : '')); await p.evaluate(x => x ? localStorage.setItem('T', x) : localStorage.removeItem('T'), sv ? saves[sv] : null); await p.reload(); await p.waitForFunction('window.__ready', null, { timeout: 9000 }).catch(() => errs.push('NOT READY'));
    await p.waitForTimeout(150); await p.evaluate(`{${js}}`).catch(e => errs.push(e.message)); 
    if (act === 'stir') { const k = await p.locator('.kettle').boundingBox(); await p.mouse.move(k.x + k.width / 2 + 80, k.y + k.height * .35); await p.mouse.down(); for (let i = 0; i < 90; i++) { const a = i / 90 * 14; await p.mouse.move(k.x + k.width / 2 + Math.cos(a) * 80, k.y + k.height * .35 + Math.sin(a) * 30); await p.waitForTimeout(14); } } else await p.waitForTimeout(wait);
    await p.screenshot({ path: `${out}/${name}_${w}.png` }); const bad = [...errs.map(e => 'ERR ' + e), ...await p.evaluate(check)]; if (bad.length) { fails += bad.length; console.log(`${name} ${w}: ${bad.join(' | ')}`); } }
  await ctx.close();
}
await b.close(); srv.close(); console.log(fails ? fails + ' problems' : 'all clean'); process.exit(fails ? 1 : 0);
