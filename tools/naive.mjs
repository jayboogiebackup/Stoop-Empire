// A careless player: buys whatever is cheapest, taps 5/s half of the time, fights every chance they get, blocks half the boss moves.
// The game must not wall this player off. node tools/naive.mjs [activeMinutes=400] [seed=1] [state.json from calibrate]
import fs from 'node:fs'; import { createGame, T, fmt } from '../web/js/engine.js'; import { rngOf } from './sim.mjs';
// crank: share of lamp rides this player remembers to end in time; 0 = never touches a lamp
export function careless({ minutes: min = 400, seed = 1, hook, crank = 0 }) {
let ms = 1.7e12, played = 0, ix = 0; const SES = [25, 15, 20, 30], GAP = [4, 3.5, 4, 11], rnd = rngOf(+seed + 5), g = createGame({ now: () => ms, rng: rngOf(+seed) }), s = g.s, lost = {}, won = [], homes = []; let left = SES[0] * 60, home = 0, react = false;
hook?.(g, () => played / 60); g.on('bosslose', () => { lost[s.block] = (lost[s.block] || 0) + 1; }); g.on('bosswin', () => won.push(`B${s.block - 1} ${(played / 60).toFixed(0)}m L${lost[s.block - 1] || 0}`)); g.on('bossmove', () => { react = rnd() < .5; });
for (let k = 0; played < min * 60; k++) {
  played += .1; ms += 100; g.tick(.1); if ((left -= .1) <= 0) { const h = GAP[ix++ % 4] * 3600; left = SES[ix % 4] * 60; if (s.boss) g.flee(); ms += h * 1000; if (g.applyOffline(h)) g.collectOffline(); }
  if (s.hideout > home) { home = s.hideout; homes.push(`${home}@${(played / 60).toFixed(0)}m`); } if (s.cop?.phase === 'look') { g.hide(true); continue; } if (s.boss?.move && react && s.boss.move.t < 1) { g.counter(); react = false; }
  if (k % 2 && ((played % 60) < 30 || s.boss)) { const hot = s.hot.slice(0, g.has('seeds') ? 2 : 1), i = hot.find(i => s.pots[i].lv && !s.pots[i].auto && (!s.pots[i].on || g.potInfo(i).ripe)); if (i !== undefined) g.tapPot(i); else if (g.bestStock() >= 0) g.tap(); else { const j = hot.find(i => s.pots[i].lv && s.pots[i].on); if (j !== undefined) g.tapPot(j); } }
  if (crank && k % 10 === 0 && (played % 60) < 30) for (const i of s.hot) { const l = g.lamp(i); if (!l) continue; if (l.on) { if (l.warn && s.pots[i].care) g.crank(i); } else if (rnd() < .15 && g.crank(i) === 'on') s.pots[i].care = rnd() < crank; } // forgets the rest, and lets them pop
  if (k % 20 === 0) {
    while (g.claimQuest()); const st = g.storyReady(); if (st) g.storySeen(st); for (const c of g.corners()) if (c.fill > .5) g.collectCorner(c.block); if (g.canBuy('hideout')) g.buy('hideout'); const u = g.upgrades()[0]; if (u && g.canBuy('up', u.id)) g.buy('up', u.id);
    const o = [['jay', 0]]; for (let q = 0; q < 8; q++) o.push(['pot', q], ['crew', q], ['auto', q], ['rig', q]);
    const c = o.map(([kind, q]) => [g.cost(kind, q), kind, q]).filter(x => g.canBuy(x[1], x[2])).sort((x, y) => x[0] - y[0])[0]; if (c) g.buy(c[1], c[2]);
    if (g.isBossBlock() && !s.boss && !s.rematch && !s.cop) g.challenge();
  }
}
return `naive#${seed} block ${s.block} life ${fmt(s.lifetime)}\n homes ${homes.join(', ')}\n ${won.join(', ')} | stuck losses at ${s.block}: ${lost[s.block] || 0}`;
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const [, , min = '400', seed = '1', file] = process.argv; if (file) { const c = JSON.parse(fs.readFileSync(file)); T.demand = c.demand; T.bossNeed = c.boss; T.demandIn0 = c.in0; }
  console.log(careless({ minutes: +min, seed: +seed }));
}
