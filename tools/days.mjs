// Multi-day report. node tools/days.mjs [activeMinutes=600] [normal|hard|casual] [seeds=2] [T override JSON]
// A day is 4 sessions (25, 15, 20, 30 min) with 4h, 3.5h, 4h and 11h away. Prints active minutes / day number for each milestone.
import { T, fmt } from '../web/js/engine.js'; import * as D from '../web/js/data.js'; import { play } from './sim.mjs'; import { PROFILES } from './profiles.mjs';
const [, , min = '600', prof = 'normal', seeds = '2', over = '{}'] = process.argv; Object.assign(T, JSON.parse(over));
const DAY = { sessions: [25, 15, 20, 30], gaps: [4, 3.5, 4, 11] }, perDay = 90;
for (let seed = 1; seed <= +seeds; seed++) {
  const [tps, , skill] = PROFILES[prof], homes = [], bosses = {}, feats = [], skips = []; let hs = 0, bestB = 0;
  const at = g => { const m = g.active(); return `${m.toFixed(0)}m/d${1 + Math.floor(m / perDay)}`; };
  const { g } = play({ minutes: +min, tps, duty: prof === 'casual' ? .5 : .75, seed, eager: true, skill, prestige: true, days: DAY,
    onStep: g => { if (g.s.hideout > hs) { hs = g.s.hideout; if (hs > bestB) { bestB = hs; homes.push(`${D.HIDEOUTS[hs].id} ${at(g)}`); } } else if (g.s.hideout < hs) hs = 0; },
    hook: g => { g.on('feature', e => feats.push(`${e.f.id} ${g.active().toFixed(1)}`)); g.on('prestige', e => skips.push(`${at(g)} +${e.gain}`)); g.on('bosslose', () => { const b = g.s.block, e = bosses[b] ||= { l: 0 }; if (!e.w) e.l++; }); g.on('bosswin', () => { const b = g.s.block - 1, e = bosses[b] ||= { l: 0 }; e.w ||= at(g); }); } });
  console.log(`\n${prof}#${seed}\n unlocks: ${feats.join(', ')}\n homes: ${homes.join(', ')}\n bosses: ${Object.entries(bosses).map(([b, e]) => `B${b} ${e.w || '…'} L${e.l}`).join(', ')}\n skips: ${skips.join(', ') || '-'} | end block ${g.s.block} best ${g.s.stats.bestBlock} life ${fmt(g.s.lifetime)} orders ${g.s.stats.orders}\n money: ${Object.entries(g.ledger).map(([k, v]) => k + ' ' + (100 * v / g.s.lifetime).toFixed(0) + '%').join(' ')}`);
}
