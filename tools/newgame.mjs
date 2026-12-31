// Plays the real app from a brand-new save at high speed and photographs every unlock, story scene, boss result and home.
// node tools/newgame.mjs outDir [WxH=412x915] [stopBlock=12] [seconds=50] [startSave.json] [--web]   writes outDir/save.json at the end, to continue from
import fs from 'node:fs';
import { launch } from './playtest.mjs';
const a = process.argv.slice(2).filter(x => !x.startsWith('--')), [out = '/tmp/newgame', size = '412x915', stop = '12', secs = '50', from] = a, [w, h] = size.split('x').map(Number);
fs.mkdirSync(out, { recursive: true });
const { b, p, errors } = await launch({ save: from && fs.readFileSync(from, 'utf8'), query: 'debug&nointro', w, h }), log = []; let n = 0;
const shot = async name => { await p.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${name}.png` }); };
await p.waitForFunction(() => window.__game && !document.getElementById('boot')); await p.waitForTimeout(800); await shot('start');
await p.evaluate(stop => {
  const { game: g } = window.__game, s = g.s, D = window.__bot = { events: [], speed: 40, hold: false };
  for (const e of ['feature', 'bosswin', 'bosslose', 'order', 'busted', 'story']) g.on(e, x => { D.events.push([e, x.f?.id || x.id || x.boss?.name || '', +(s.clock / 60).toFixed(1), s.block]); if (e !== 'story') D.hold = performance.now() + 2600; });
  const step = () => {
    if (s.block >= stop) { D.done = true; return; }
    const busy = !document.getElementById('cutscene').hidden || document.querySelector('.modal') || g.storyReady() || performance.now() < D.hold;
    if (!busy) for (let k = 0; k < D.speed; k++) {
      g.tick(.1); if (s.cop?.phase === 'look') g.hide(true); if (s.boss?.move && Math.random() < .1) g.counter();
      const i = s.hot.slice(0, g.has('seeds') ? 2 : 1).find(i => s.pots[i].lv && (!s.pots[i].on || g.potInfo(i).ripe) && s.stock[i] < g.stashCap(i) * .9); if (i !== undefined) g.tapPot(i); else { const j = s.hot.find(i => s.pots[i].lv && s.pots[i].on); if (j !== undefined && k % 3 === 0) g.tapPot(j); g.tap(); }
      if (k % 10 === 0) {
        while (g.claimQuest()); if (g.canBuy('hideout')) g.buy('hideout'); const u = g.upgrades()[0]; if (u && g.canBuy('up', u.id)) g.buy('up', u.id);
        const o = [['jay', 0, .8]]; for (let q = 0; q < 8; q++) { o.push(['pot', q, 1]); if (g.crewVisible(q)) o.push(['crew', q, 1]); if (!s.pots[q].auto) o.push(['auto', q, .5], ['rig', q, .5]); }
        const c = o.map(([kind, q, f]) => [g.cost(kind, q) * f, kind, q]).filter(x => g.canBuy(x[1], x[2])).sort((x, y) => x[0] - y[0])[0]; if (c) g.buy(c[1], c[2]);
        if (g.isBossBlock() && !s.boss && !s.rematch && !s.cop && g.readiness().ratio > .8) g.challenge();
        if (D.hold > performance.now()) break;
      }
    }
    requestAnimationFrame(step);
  }; requestAnimationFrame(step);
}, +stop);
const end = Date.now() + secs * 1000; let seen = 0, scenes = 0;
while (Date.now() < end) {
  const st = await p.evaluate(() => ({ ev: window.__bot.events, done: window.__bot.done, scene: !document.getElementById('cutscene').hidden, modal: !!document.querySelector('.modal') }));
  for (const e of st.ev.slice(seen)) log.push(e.join(' '));
  if (st.scene) { await p.waitForTimeout(900); await shot('scene' + scenes++); await p.locator('#cutscene button').last().click({ timeout: 900 }).catch(() => {}); await p.waitForTimeout(500); }
  else if (st.modal) { await p.waitForTimeout(500); await shot('modal'); const big = p.locator('.modal .big:visible').last(); if (await big.count()) await big.click({ timeout: 900 }).catch(() => {}); else await p.evaluate(() => window.StoopHost.back()); await p.waitForTimeout(400); }
  else if (st.ev.length > seen) { const last = st.ev.at(-1); await p.waitForTimeout(700); await shot(`${last[0]}-${String(last[1]).replace(/\W/g, '')}`); }
  else await p.waitForTimeout(120);
  seen = st.ev.length; if (st.done && !st.scene && !st.modal) break;
}
await p.waitForTimeout(800); await shot('end');
fs.writeFileSync(`${out}/save.json`, await p.evaluate(() => window.__game.game.serialize()));
console.log(log.join('\n')); const s = await p.evaluate(() => { const s = window.__game.game.s; return `block ${s.block} home ${s.hideout} clock ${(s.clock / 60).toFixed(0)}m open ${s.open.length} seen ${s.seen.join()}`; });
console.log(s, '| shots', n, '| errors', errors.length ? errors.slice(0, 5) : 'none'); await b.close();
