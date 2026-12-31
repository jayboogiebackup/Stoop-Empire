// Balance bot. node tools/sim.mjs [minutes=180] [tapsPerSec=5] [seed=1] [prestige=1]
import { createGame, fmt } from '../web/js/engine.js';
import * as D from '../web/js/data.js';
export function rngOf(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function play({ minutes = 180, tps = 5, seed = 1, prestige = true, duty = 1, log = () => {}, onStep, hook, eager = false, skill = .7, days = null, stop = null, crank = 0 }) { // crank: 0 = never touches a lamp, 1 = perfect, in between = share of rides that end in time (see lamps())
  let ms = 1.7e12; const g = createGame({ now: () => ms, rng: rngOf(seed) }); const s = g.s, marks = []; let gapStart = 0, worst = [0, 0], lastBuy = 0, bossTry = 0, tapAcc = 0;
  const mark = t => { marks.push([s.clock, t]); log(`${(s.clock / 60).toFixed(1).padStart(6)}m  ${t}  cash=${fmt(s.cash)} inc=${fmt(g.idleIncome())}/s rec=${fmt(g.recent())} prod=${fmt(g.prodRate())} sell=${fmt(g.crewRate())} tap=${fmt(g.tapPower())}`); };
  g.on('buy', e => { const gap = s.clock - lastBuy; if (gap > worst[0]) worst = [gap, s.clock]; lastBuy = s.clock; if (e.first && e.kind !== 'up' && e.kind !== 'perk') mark(`FIRST ${e.kind} ${e.i}`); });
  g.on('bosswin', e => { log('   '+Object.entries(g.ledger).map(([k,v])=>k+'='+fmt(v)).join(' ')); mark(`BEAT ${e.boss.name} (block ${s.block - 1}) left ${e.boss.t.toFixed(0)}s`); }); g.on('bosslose', e => { mark(`lost to ${e.boss.name}`); bossTry = s.clock + 45; });
  hook?.(g); let react = 0; g.on('bossmove', m => { react = rngB() < skill ? m.dur * .6 : 0; }); const rngB = rngOf(seed + 99);
  const dt = .1; let next = 0;
  // Lamps: cranks a cold one a second or two after it is ready, and switches off late in the red; now and then too late (crank = .9: one ride in ten pops).
  const rngC = rngOf(seed + 7), lamps = [0, 1].map(() => ({ off: 0, wait: 0 })), cranks = { rides: 0, pops: 0 }; g.on('lamppop', () => cranks.pops++); const rideLamps = awake => s.hot.forEach((i, k) => { const q = lamps[k], l = g.lamp(i); if (!l || s.boss || s.cop) return; if (l.on) { if (l.heat >= q.off) g.crank(i); return; } if (!awake || (q.wait -= dt) > 0 || l.cool || l.dark || (s.stock[i] > g.stashCap(i) * .8)) return; if (g.crank(i) === 'on') { cranks.rides++; q.off = crank >= 1 ? .97 : rngC() < crank ? .78 + rngC() * .16 : 2; q.wait = crank >= 1 ? 0 : 1 + rngC() * 3; } });
  // days = { sessions:[minutes...], gaps:[hours...] }: play a session, close the app, come back, repeat. s.played = active minutes.
  let played = 0, left = days ? days.sessions[0] * 60 : Infinity, ix = 0; g.active = () => played / 60;
  while (days ? played < minutes * 60 : s.clock < minutes * 60) {
    played += dt; if ((left -= dt) <= 0) { const gap = days.gaps[ix % days.gaps.length] * 3600; ix++; left = days.sessions[ix % days.sessions.length] * 60; if (s.boss) g.flee(); ms += gap * 1000; if (g.applyOffline(gap)) g.collectOffline(); lastBuy = s.clock; bossTry = 0; }
    ms += dt * 1000; g.tick(dt); onStep?.(g); if (stop?.(g)) break;
    const active = (s.clock % 60) < 60 * duty;
    if (s.boss?.move && react && s.boss.move.t < react) { g.counter(); react = 0; }
    if (crank) rideLamps(active);
    if (active || s.boss) {
      if (s.cop?.phase === 'look') g.hide(true);
      else { tapAcc += dt * tps; while (tapAcc >= 1) { tapAcc--; const manual = s.pots.findIndex((p, i) => p.lv && i < g.potSlots() && !p.auto && (!p.on || p.t >= D.PRODUCTS[i].time)); if (manual >= 0 && s.stock[manual] < g.stashCap(manual) * .95) g.tapPot(manual); else if (g.bestStock() >= 0) g.tap(); else { const k = s.pots.findIndex((p, i) => p.lv && g.isHot(i) && i < g.potSlots() && p.t < D.PRODUCTS[i].time); if (k >= 0) g.tapPot(k); } } }
      if (s.pigeonGone) g.pigeonTap();
      if (s.clock > next) { next = s.clock + 1; // decide purchases by payback
        while (g.claimQuest()); if (g.isBossBlock() && !s.boss && s.clock > bossTry && (eager ? (!s.losses || g.readiness().ratio > .95 || s.clock > bossTry + 400) : g.readiness().ratio > 1)) g.challenge();
        for (const k of D.SKILLS) g.skill(k.id);
        for (const c of g.corners()) if (c.fill > .5) g.collectCorner(c.block); for (const o of [...s.orders]) if (s.stock[o.p] > g.stashCap(o.p) * .6 && !g.isBossBlock()) g.deliver(o.id); { const st = g.storyReady(); if (st) g.storySeen(st); }
        for (const t of Object.keys(s.crates)) while (s.crates[t]) g.openCrate(t); for (const sl of D.SLOTS) { const best = D.GEAR.filter(x => x.slot === sl[0] && s.gear[x.id]).sort((a, b) => b.val - a.val)[0]; if (best && s.equip[sl[0]] !== best.id) g.equip(best.id); }
        if (s.teeth >= 22) g.shop('epic');
        if (g.labOpen() && g.canBuy('lab')) g.buy('lab');
        if (g.labOpen() && s.cash > 8 * g.cookCost(0)) for (let p = 0; p < 8; p++) if (s.pots[p].lv && s.cash > 6 * g.cookCost(p)) { const av = D.INGREDIENTS.filter(x => g.ingUnlocked(x.id)).slice(-s.lab).map(x => x.id); const pv = g.previewMix(p, av); if (!s.mix[p] || pv.mult > s.mix[p].mult * 1.01) g.cook(p, av, .5); }
        if (g.marketOpen()) for (let p = 0; p < 8; p++) if (s.market[p].m > 1.7 && s.stock[p] > g.stashCap(p) * .5) g.dump(p);
        for (let guard = 0; guard < 60; guard++) {
          if (g.canBuy('hideout')) { g.buy('hideout'); continue; }
          const up = g.upgrades()[0]; if (up && g.canBuy('up', up.id)) { g.buy('up', up.id); continue; }
          const taps = tps * (s.stock.some(x => x > 0) ? .8 : .3) * g.tapPower(), sellR = g.crewRate() + taps, prod = g.prodRate();
          const opts = []; const open = (k, i) => k === 'pot' ? (i ? g.has('seeds') : g.has('grow')) : g.has(k === 'jay' ? 'jay' : k); const push = (k, i, v) => { if (v > 0 && open(k, i)) opts.push({ k, i, c: g.cost(k, i), v }); }; const top = Math.max(...s.pots.map((p, i) => p.lv ? g.price(i) : 0));
          for (let i = 0; i < g.potSlots(); i++) { if (i && !s.pots[i - 1].lv) break; const cur = s.pots[i].lv ? g.potYield(i) / g.potTime(i) : 0, one = D.PRODUCTS[i].units / g.potTime(i) * (cur ? cur / (D.PRODUCTS[i].units * s.pots[i].lv / g.potTime(i)) : g.mults().yield); const near = D.MILESTONES.some(m => m > s.pots[i].lv && m - s.pots[i].lv <= 4) ? 3 : 1; push('pot', i, one * g.price(i) * near * (prod < sellR * 1.3 || g.price(i) >= top ? 1 : .1)); if (s.pots[i].lv && !s.pots[i].auto) { push('auto', i, cur * g.price(i) * .8); if (g.canBuy('rig', i) || Number.isFinite(g.cost('rig', i)) && s.stats.harvests >= (D.RIGS[s.pots[i].rig].harvests || 0)) push('rig', i, cur * g.price(i) * .25); } }
          for (let i = 0; i < 8; i++) if (g.crewVisible(i)) { const one = (s.crew[i] ? g.crewSell(i) / s.crew[i] : D.CREW[i].sell * g.mults().crew); const near = D.MILESTONES.some(m => m > s.crew[i] && m - s.crew[i] <= 4) ? 3 : 1; push('crew', i, one * top * .7 * near * (sellR < prod * 1.3 ? 1 : .12)); }
          push('jay', 0, taps / s.jay * top * .7 * (sellR < prod * 1.3 ? 1 : .15));
          opts.sort((a, b) => b.v / b.c - a.v / a.c); const o = opts[0]; if (o && g.canBuy(o.k, o.i)) g.buy(o.k, o.i); else break;
        }
        if (prestige && g.canPrestige() && s.clock - lastBuy > 1 && g.prestigeGain() >= Math.max(10, s.credTotal * .6) ) { const b = s.block; const c = g.prestigeGain(); g.prestige(); mark(`*** PRESTIGE at block ${b} +${c} cred`); for (let q = 0; q < 200; q++) { const o = D.PERKS.map(p => [g.perkCost(p.id), p.id]).sort((a, b) => a[0] - b[0])[0]; if (!g.buyPerk(o[1])) break; } }
      }
    }
  }
  return { g, marks, worst, cranks };
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const [m = 180, t = 5, seed = 1, p = 1, duty = 1] = process.argv.slice(2).map(Number);
  const r = play({ minutes: m, tps: t, seed, prestige: !!p, duty, log: console.log }); const s = r.g.s;
  console.log(`END block ${s.block} hideout ${s.hideout} cash ${fmt(s.cash)} life ${fmt(s.lifetime)} cred ${s.credTotal} teeth ${s.teeth} jay ${s.jay} pots ${s.pots.map(p => p.lv)} crew ${s.crew} worst no-buy gap ${r.worst[0].toFixed(0)}s @${(r.worst[1] / 60).toFixed(1)}m`, s.stats);
}
