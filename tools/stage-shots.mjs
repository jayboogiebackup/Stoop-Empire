// Stage harness: drives the canvas with real pointer input on a deterministic game and saves screenshots.
// node tools/stage-shots.mjs <outDir> [scenarioRegex=.] [sizes=412x915,320x568,430x932] [--perf]
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web'), args = process.argv.slice(2).filter(a => !a.startsWith('--')), perf = process.argv.includes('--perf');
const out = args[0] || '/tmp/stage-shots', re = new RegExp(args[1] || '.'), sizes = (args[2] || '412x915,320x568,430x932').split(',').map(x => x.split('x').map(Number)); fs.mkdirSync(out, { recursive: true });
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.css': 'text/css' };
const PAGE = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1d1030;overflow:hidden;touch-action:none}canvas{position:absolute;left:0;top:0}.g{position:absolute;box-sizing:border-box;pointer-events:none;border-radius:12px;background:#2a1245cc;border:2px solid #1d1030}</style><canvas id="c"></canvas><div id="g"></div><script type="module">
const names={heroes:'HEROES',customers:'CUSTOMER_ART',rivals:'RIVALS_ART',places:'PLACES',plants:'PLANTS',icons:'ICONS'};
const S=await import('/js/sprites.js');window.missing=[];for(const n in names)try{const m=await import('/js/art/'+n+'.js');S.register(m[names[n]]||Object.values(m)[0])}catch(e){missing.push(n+': '+e.message)}
const [{createGame},{computeLayout},{createStage},D]=await Promise.all([import('/js/engine.js'),import('/js/layout.js'),import('/js/stage.js'),import('/js/data.js')]);
let seed=7;const rng=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646};Math.random=(()=>{let q=99;return()=>{q=q*16807%2147483647;return(q-1)/2147483646}})();
S.setPixelScale(Math.min(2,devicePixelRatio));const game=createGame({now:()=>1.8e12,rng}),log={};
const host={audio:{sfx:(n)=>{log[n]=(log[n]||0)+1}},native:{haptic(){}},ui:{openTab:t=>{log['tab:'+t]=1}}};
const stage=createStage(document.getElementById('c'),game,host),l=computeLayout(innerWidth,innerHeight,{top:0,bottom:0});stage.resize(l);
const box=(x,y,w,h)=>'<div class="g" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px"></div>';
window.guides=()=>{document.getElementById('g').innerHTML=box(8,8,l.w*.5,42)+box(l.w-150,8,142,42)+box(8,58,l.w-16,26)+[0,1,2,3].map(i=>box(l.w-50-i*50,l.streetH-50,44,44)).join('')+box(0,l.stageH,l.w,l.h-l.stageH)};
let t=0;window.cpu=[];window.step=(n,dt=1/60)=>{for(let i=0;i<n;i++){t+=dt;game.tick(dt);const a=performance.now();stage.frame(dt,t);cpu.push(performance.now()-a)}};
window.settle=async()=>{for(let i=0;i<40;i++){step(1);await new Promise(r=>setTimeout(r,12));if(i>12&&!stage.G.busy)break}};
Object.assign(window,{game,stage,host,layout:l,log,D,ready:true});
</script>`;
const srv = http.createServer((q, r) => { const p = q.url.split('?')[0]; if (p === '/stage') { r.setHeader('content-type', 'text/html'); return r.end(PAGE); } const f = path.join(root, path.normalize(p)); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); r.end(d); }); }).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r)); const url = `http://127.0.0.1:${srv.address().port}/stage`;

const mid = `const s=game.s;s.hideout=3;s.block=17;s.stats.bestBlock=17;s.stats.served=160;s.jay=60;s.crew=[40,30,20,10,3,0,0,0];s.pots.forEach((p,i)=>{if(i<4){p.lv=[60,40,25,8][i];p.on=true;p.auto=i<2;p.t=D.PRODUCTS[i].time*[.1,.5,1,.8][i]}});s.stock=[9e6,9e6,9e6,900,0,0,0,0];s.quest=20;s.equip={head:'crown',neck:'goldchain',fit:'puffer'};s.gear={crown:1,goldchain:1,puffer:1};s.cust=null;s.cash=8e5;s.pigeonAt=1e9;game.debug.recompute();`;
const boss = (b, hp) => mid + `s.block=${b};s.stats.bestBlock=${b};s.hideout=${b > 30 ? 4 : 2};s.crew=[2,1,0,0,0,0,0,0];s.jay=30;s.stock=s.stock.map((x,i)=>i<3?1e6:0);`;
// Each scenario: setup code, then async drive(api). api: ev(code), step(n), tap(x,y), shot(name)
const SCN = {
  first: { setup: 'game.s.pigeonAt=1e9;', async drive(a) { await a.step(200); await a.shot('hint-plant'); await a.pot(0); await a.step(4); for (let i = 0; i < 6; i++) { await a.pot(0); await a.step(5); } await a.shot('growing'); await a.ev('game.s.pots[0].t=9'); await a.step(12); await a.shot('ripe'); await a.pot(0); await a.step(11); await a.shot('harvest'); await a.step(30); await a.tap(.6, .7); await a.step(3); await a.shot('sale1'); await a.step(8); await a.tap(.7, .6); await a.step(5); await a.shot('sale2'); for (let i = 0; i < 5; i++) { await a.tap(.6, .6); await a.step(6); } await a.shot('soldout'); } },
  served: { setup: 'game.s.pigeonAt=1e9;game.s.pots[0].on=true;game.s.stock[0]=5000;game.s.jay=6;game.s.pots[1].lv=1;', async drive(a) { await a.step(60); await a.tap(.6, .6); await a.step(6); await a.shot('hit'); await a.tap(.6, .6); await a.step(9); await a.shot('happy'); await a.step(14); await a.shot('next'); await a.step(25); await a.shot('next2'); } },
  mid: { setup: mid, async drive(a) { await a.step(90); for (let i = 0; i < 8; i++) { await a.tap(.55, .65); await a.step(7); } await a.shot('tapping'); await a.step(40); await a.shot('idle'); } },
  crit: { setup: mid, async drive(a) { await a.step(60); await a.ev('game.mults().crit=1'); await a.tap(.5, .6); await a.step(7); await a.shot('a'); await a.step(10); await a.shot('b'); } },
  fever: { setup: mid + 's.hype=.995;', async drive(a) { await a.step(60); await a.tap(.55, .65); await a.step(2); await a.tap(.5, .7); await a.step(16); await a.shot('start'); for (let i = 0; i < 14; i++) { await a.tap(.55, .65); await a.step(7); } await a.shot('mid'); await a.step(20); await a.shot('mid2'); } },
  boss: { setup: boss(20), async drive(a) { await a.step(80); await a.shot('lurk'); await a.ev('game.challenge()'); await a.step(38); await a.shot('intro'); await a.step(75); await a.ev('game.s.boss.need=game.s.boss.left=game.tapPower()*40'); for (let i = 0; i < 8; i++) { await a.tap(.6, .6); await a.step(6); } await a.shot('fight'); await a.ev('game.s.boss.left=game.s.boss.need*.4'); for (let i = 0; i < 6; i++) { await a.tap(.6, .6); await a.step(6); } await a.shot('mad'); await a.ev('game.s.boss.left=.1'); await a.tap(.6, .6); await a.step(9); await a.shot('win1'); await a.step(22); await a.shot('win2'); await a.step(40); await a.shot('win3'); } },
  rival: { setup: boss(35), async drive(a) { await a.step(80); await a.ev('game.challenge()'); await a.step(45); await a.shot('intro'); await a.step(90); await a.tap(.6, .6); await a.step(4); await a.shot('fight'); await a.ev('game.flee()'); await a.step(40); await a.shot('lose'); } },
  cop: { setup: mid, async drive(a) { await a.step(60); await a.ev('s=game.s;s.heat=1'); await a.tap(.5, .6); await a.step(60); await a.shot('warn'); await a.step(100); await a.ev('game.hide(true)'); await a.step(50); await a.shot('hidden'); await a.tap(.5, .6); await a.step(5); await a.ev('game.s.cop.t=.02;game.s.cop.hid=9'); await a.step(20); await a.shot('smooth'); } },
  bust: { setup: mid, async drive(a) { await a.step(60); await a.ev('s=game.s;s.heat=1'); await a.tap(.5, .6); await a.step(230); await a.shot('look'); await a.tap(.5, .6); await a.step(12); await a.shot('stamp'); await a.step(25); await a.shot('stamp2'); } },
  pigeon: { setup: mid, async drive(a) { await a.step(60); await a.ev('game.s.pigeonAt=0'); await a.step(150); await a.shot('fly'); const p = await a.ev('({x:stage.probe().x/innerWidth,y:stage.probe().y/layout.streetH})'); await a.tap(p.x, p.y); await a.step(14); await a.shot('hit'); await a.step(60); await a.tap(.6, .7); await a.step(5); await a.shot('buff'); } },
  vip: { setup: mid + 's.crew=[0,0,0,0,0,0,0,0];s.jay=8;', async drive(a) { await a.step(60); await a.ev('game.s.cust={k:"vip",vip:true,demand:900,left:900,crave:1}'); await a.step(70); await a.tap(.6, .6); await a.step(5); await a.shot('in'); } },
  late: { setup: mid + 's.hideout=7;s.block=62;s.stats.bestBlock=62;s.crew=[300,200,150,100,60,30,10,2];s.jay=200;s.pots.forEach((p,i)=>{p.lv=120-i*14;p.on=true;p.auto=i<6;p.t=D.PRODUCTS[i].time*(i*.37%1)});s.stock=[1e5,1e6,1e6,1e7,1e7,1e6,1e6,1e8];s.equip={head:"cone",face:"laser",fit:"goldsuit",neck:"disco",feet:"rockets"};s.gear={cone:1,laser:1,goldsuit:1,disco:1,rockets:1};', async drive(a) { await a.step(120); for (let i = 0; i < 10; i++) { await a.tap(.55, .65); await a.step(6); } await a.shot('tapping'); await a.step(30); await a.shot('crowd'); } },
  slots: { setup: mid + 's.hideout=6;', async drive(a) { await a.step(60); await a.shot('locked'); await a.pot(4); await a.step(5); await a.ev('game.s.cash=1e9;game.buy("pot",4,1)'); await a.step(10); await a.shot('drop'); await a.drag(0, 6); await a.step(6); await a.shot('swipe'); } }
};
const browser = await chromium.launch(); let bad = 0;
for (const [w, h] of sizes) for (const [name, sc] of Object.entries(SCN)) {
  if (!re.test(name)) continue; const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await ctx.newPage();
  p.on('pageerror', e => { bad++; console.error(name, w, 'ERR', e.stack?.slice(0, 400)); }); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && (bad++, console.error(name, m.text())));
  await p.goto(url); await p.waitForFunction('window.ready', null, { timeout: 15000 }); await p.evaluate(sc.setup); await p.evaluate('stage.resize(layout);game.debug.recompute();guides();settle()'); await p.evaluate('settle()');
  const L = await p.evaluate('layout'), a = {
    ev: c => p.evaluate(c), step: n => p.evaluate(async n => { for (; n > 0; n -= 10) { step(Math.min(10, n)); await new Promise(r => setTimeout(r, 4)); } }, n), tap: (x, y) => p.touchscreen.tap(x * w, y * L.streetH),
    async pot(i) { const n = await p.evaluate('game.potSlots()'), sw = Math.min(w / n, w * .42, 150); await p.touchscreen.tap(w / 2 + (i - (n - 1) / 2) * sw, L.potsTop + L.potsH * .5); },
    async drag(i, j) { const n = await p.evaluate('game.potSlots()'), sw = Math.min(w / n, w * .42, 150), X = k => w / 2 + (k - (n - 1) / 2) * sw; await p.mouse.move(X(i), L.potsTop + 40); await p.mouse.down(); await p.mouse.move(X(j), L.potsTop + 44, { steps: 3 }); await p.mouse.up(); },
    async shot(n) { await p.evaluate('new Promise(r=>setTimeout(r,60))'); await p.screenshot({ path: `${out}/${w}-${name}-${n}.png`, clip: { x: 0, y: 0, width: w, height: L.stageH } }); }
  };
  try { await sc.drive(a); } catch (e) { bad++; console.error(name, w, e.message); }
  const m = await p.evaluate('missing'); if (m.length) console.log('missing modules:', m.join(' | '));
  if (perf) { const c = await ctx.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await p.evaluate('settle()'); const r = await p.evaluate(() => { cpu.length = 0; for (let k = 0; k < 40; k++) { game.s.hidden = false; game.tap(); step(6); } const a = cpu.slice().sort((x, y) => x - y); return { avg: a.reduce((x, y) => x + y, 0) / a.length, p95: a[a.length * .95 | 0], max: a[a.length - 1], live: stage.F.live }; }); console.log(`perf ${name} ${w}x${h} 4x: avg ${r.avg.toFixed(2)}ms p95 ${r.p95.toFixed(2)}ms max ${r.max.toFixed(1)}ms particles ${r.live}`); }
  console.log(name, w, JSON.stringify(await p.evaluate('log'))); await ctx.close();
}
await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
