// Sets T.demand / T.bossNeed so a normal player reaches and beats every 5th block at the target active minutes.
// node tools/calibrate.mjs [knots=8] [secondsBudget=55] [stateFile]   (resumes from stateFile; prints the tables to paste into T)
import fs from 'node:fs'; import { T } from '../web/js/engine.js'; import { play } from './sim.mjs'; import { PROFILES } from './profiles.mjs';
const [, , knots = '8', budget = '55', file = '/tmp/calibrate.json'] = process.argv, end = Date.now() + budget * 1000;
//            b5  b10 b15 b20  b25  b30  b35  b40  b45  b50  b55  b60   b65   b70   b75   b80
const ARRIVE = [9, 27, 52, 82, 128, 185, 260, 350, 470, 590, 740, 930, 1150, 1400, 1700, 2050];
const BEAT =  [14, 37, 61, 95, 140, 205, 280, 380, 490, 630, 780, 990, 1200, 1480, 1780, 2200];
const DAY = { sessions: [25, 15, 20, 30], gaps: [4, 3.5, 4, 11] };
const st = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { demand: [], boss: [], got: [] };
function when(k, kind, seed) { // active minute at which knot k is reached / beaten
  const b = 5 * (k + 1), [tps, duty, skill] = PROFILES.normal, lim = BEAT[k] * 1.6 + 8; let hit = lim;
  play({ minutes: lim, tps, duty, skill, seed, eager: true, prestige: b > 45, days: DAY, stop: g => { if (g.s.stats.bestBlock >= (kind === 'arrive' ? b : b + 1)) { hit = g.active(); return true; } } }); return hit;
}
const avg = (k, kind) => (when(k, kind, 1) + when(k, kind, 2) + when(k, kind, 3)) / 3;
function solve(table, k, kind, target, lo, hi) {
  let best = null; for (let i = 0; i < 9; i++) { const m = Math.sqrt(lo * hi); table[k] = m; const t = avg(k, kind); if (!best || Math.abs(Math.log(t / target)) < Math.abs(Math.log(best.t / target))) best = { m, t }; if (Math.abs(t / target - 1) < .04) break; t < target ? lo = m : hi = m; }
  table[k] = best.m; return best.t;
}
while (st.boss.length < +knots && Date.now() < end) {
  const k = st.boss.length, prev = k ? st.demand[k - 1] * (k === 1 ? st.in0 : T.demandIn) ** 4 : 0;
  T.demand = [...st.demand, 1]; T.bossNeed = [...st.boss, 1e300];
  // The very first customer stays easy (10 units); there only the slope is solved.
  let a; if (k) { T.demandIn0 = st.in0; a = solve(T.demand, k, 'arrive', ARRIVE[k], prev * (k === 1 ? .45 : .9), prev * 400); } else { T.demand[0] = 10; const o = {}; Object.defineProperty(o, 0, { set: v => T.demandIn0 = v, get: () => T.demandIn0 }); a = solve(o, 0, 'arrive', ARRIVE[0], 1.1, 8); st.in0 = T.demandIn0; }
  const last = k ? st.boss[k - 1] : 10; const b = solve(T.bossNeed, k, 'beat', Math.max(BEAT[k], a * 1.06), last * .9, last * 3000);
  st.demand.push(T.demand[k]); st.boss.push(T.bossNeed[k]); st.got.push([a, b].map(x => +x.toFixed(1))); fs.writeFileSync(file, JSON.stringify(st));
  console.log(`b${5 * (k + 1)} arrive ${a.toFixed(0)}/${ARRIVE[k]} beat ${b.toFixed(0)}/${BEAT[k]} demand ${T.demand[k].toPrecision(3)} boss ${T.bossNeed[k].toPrecision(3)}`);
}
console.log(`demandIn0: ${st.in0?.toPrecision(3)}, demand: [${st.demand.map(x => +x.toPrecision(3)).join(', ')}], bossNeed: [${st.boss.map(x => +x.toPrecision(3)).join(', ')}],`);
