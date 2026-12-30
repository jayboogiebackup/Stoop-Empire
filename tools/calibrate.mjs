// Sets T.demand / T.bossNeed so a normal player reaches and beats every 5th block at the target active minutes.
// node tools/calibrate.mjs [knots=8] [secondsBudget=55] [stateFile]   (resumes from stateFile; prints the tables to paste into T)
import fs from 'node:fs'; import { T } from '../web/js/engine.js'; import { play } from './sim.mjs'; import { PROFILES } from './profiles.mjs';
const [, , knots = '8', budget = '55', file = '/tmp/calibrate.json'] = process.argv, end = Date.now() + budget * 1000;
//            b5 b10 b15 b20 b25  b30  b35  b40  b45  b50  b55  b60   b65   b70   b75   b80
const ARRIVE = [9, 27, 52, 82, 128, 185, 260, 350, 470, 700, 920, 1180, 1480, 1820, 2200, 2650];
// A boss needs this many times what the player can sell in one fight when they first get there: lose, farm, win.
const HARD = [1.25, 1.45, 1.35, 1.55, 1.35, 1.5, 1.35, 1.5, 1.35, 1.5, 1.35, 1.5, 1.35, 1.5, 1.35, 1.6], PROBE = 1e13;
const DAY = { sessions: [25, 15, 20, 30], gaps: [4, 3.5, 4, 11] };
const st = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { demand: [], boss: [], got: [] };
function when(k, kind, seed) { // active minute at which knot k is reached / beaten
  const b = 5 * (k + 1), [tps, duty, skill] = PROFILES.normal, lim = ARRIVE[k] * 1.6 + 30; let hit = kind === 'sold' ? 0 : lim;
  play({ minutes: lim, tps, duty, skill, seed, eager: true, prestige: b > 45, days: DAY, hook: g => { let units = 0; const tick = g.tick; g.tick = dt => { if (g.s.boss && !(g.s.boss.intro > 0) && g.s.block === b && g.units() > 1) units += g.crewRate() * dt; tick(dt); }; g.on('sell', e => { if (g.s.boss && g.s.block === b) units += e.units; }); g.on('bosslose', e => { if (kind === 'sold' && g.s.block === b && !e.fled && !hit) hit = units; }); },
    stop: g => { if (kind === 'sold') return hit > 0; if (g.s.stats.bestBlock >= b) { hit = g.active(); return true; } } }); return hit;
}
const avg = (k, kind) => { const v = (k < 8 ? [1, 2, 3] : [1, 2]).map(x => when(k, kind, x)); return v.reduce((p, q) => p + q) / v.length; };
function solve(table, k, kind, target, lo, hi) {
  let best = null; for (let i = 0; i < 9; i++) { const m = Math.sqrt(lo * hi); table[k] = m; const t = avg(k, kind); if (!best || Math.abs(Math.log(t / target)) < Math.abs(Math.log(best.t / target))) best = { m, t }; if (Math.abs(t / target - 1) < .04) break; t < target ? lo = m : hi = m; }
  table[k] = best.m; return best.t;
}
while (st.boss.length < +knots && Date.now() < end) {
  const k = st.boss.length, prev = k ? st.demand[k - 1] * (k === 1 ? st.in0 : T.demandIn) ** 4 : 0;
  T.demand = [...st.demand, 1]; T.bossNeed = [...st.boss, PROBE];
  // The very first customer stays easy (10 units); there only the slope is solved.
  let a; if (k) { T.demandIn0 = st.in0; a = solve(T.demand, k, 'arrive', ARRIVE[k], prev * (k === 1 ? .45 : .9), prev * 400); } else { T.demand[0] = 10; const o = {}; Object.defineProperty(o, 0, { set: v => T.demandIn0 = v, get: () => T.demandIn0 }); a = solve(o, 0, 'arrive', ARRIVE[0], 1.1, 8); st.in0 = T.demandIn0; }
  T.bossNeed[k] = PROBE; const sold = avg(k, 'sold'); T.bossNeed[k] = Math.max(sold * HARD[k], k ? st.boss[k - 1] * 1.1 : 0);
  st.demand.push(T.demand[k]); st.boss.push(T.bossNeed[k]); st.got.push(+a.toFixed(1)); fs.writeFileSync(file, JSON.stringify(st));
  console.log(`b${5 * (k + 1)} arrive ${a.toFixed(0)}/${ARRIVE[k]} sells ${sold.toPrecision(3)} demand ${T.demand[k].toPrecision(3)} boss ${T.bossNeed[k].toPrecision(3)}`);
}
console.log(`demandIn0: ${st.in0?.toPrecision(3)}, demand: [${st.demand.map(x => +x.toPrecision(3)).join(', ')}], bossNeed: [${st.boss.map(x => +x.toPrecision(3)).join(', ')}],`);
