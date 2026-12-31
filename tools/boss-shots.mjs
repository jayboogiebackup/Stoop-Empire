// Any boss in the real app: VS card, stare-down, fight, rage. node tools/boss-shots.mjs outDir WxH block[,block...] (10 = Knuckles)
import fs from 'node:fs'; import { createGame } from '../web/js/engine.js';
const [out, size, blocks] = process.argv.slice(2), [w, h] = size.split('x').map(Number); process.argv.push('--web'); fs.mkdirSync(out, { recursive: true });
const { launch } = await import('./playtest.mjs'); let bad = 0;
for (const block of blocks.split(',').map(Number)) {
  const g = createGame({ rng: Math.random }), s = g.s; Object.assign(s, { intro: true, quest: 12, daily: { day: 1e6, streak: 1 }, block, cash: 5e4, jay: 30, served: 3 }); s.stats.bestBlock = block; s.stats.served = 200; s.stats.taps = 900; s.crew[0] = 5; s.stock[0] = 1e9; s.pots[0].lv = 30; s.pots[0].on = true;
  if (process.env.EQUIP) { s.equip = JSON.parse(process.env.EQUIP); s.gear = Object.fromEntries(Object.values(s.equip).map(k => [k, 1])); }
  g.debug.openAll(); g.debug.recompute(); g.tick(.1); const { b, p, errors } = await launch({ save: JSON.stringify(s), w, h }), shot = n => p.screenshot({ path: `${out}/${w}-b${block}-${n}.png` });
  await p.waitForFunction(() => window.__game && !document.getElementById('boot')); await p.waitForTimeout(1200); await shot('0lurk'); await p.evaluate(() => { window.__game.host.ui.back(); window.__game.game.challenge(); });
  await p.waitForTimeout(900); await shot('1vs'); await p.waitForFunction(() => window.__game.game.s.boss?.intro === 0, null, { timeout: 9000 }); await p.waitForTimeout(400); await shot('2fight');
  await p.evaluate(() => { const B = window.__game.game.s.boss; B.need = B.left = window.__game.game.tapPower() * 60; B.moveIn = 99; }); for (let i = 0; i < 6; i++) { await p.touchscreen.tap(w * .6, h * .33); await p.waitForTimeout(60); } await shot('3tap');
  await p.evaluate(() => { const B = window.__game.game.s.boss; B.left = B.need * .4; }); await p.touchscreen.tap(w * .6, h * .33); await p.waitForTimeout(900); await shot('4rage'); if (errors.length) { bad++; console.log(errors.join('\n')); } await b.close();
}
process.exit(bad ? 1 : 0);
