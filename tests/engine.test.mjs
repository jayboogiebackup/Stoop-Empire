import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, fmt, sanitize, T, BLOCK_SIZE } from '../web/js/engine.js';
import * as D from '../web/js/data.js';

export function rngOf(seed) { let a = seed; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clock = { ms: 1.7e12 };
const fresh = (save, seed = 7) => createGame({ now: () => clock.ms, rng: rngOf(seed), save });
const make = (save, seed) => { const g = fresh(save, seed); if (!save) g.debug.openAll(); return g; }; // everything unlocked
const run = (g, sec, dt = .1, each) => { for (let t = 0; t < sec; t += dt) { clock.ms += dt * 1000; g.tick(dt); each?.(); } };
const rich = g => { g.s.cash = 1e40; return g; };

test('first plant, first harvest, first sale', () => {
  const g = fresh(); g.tick(.1);
  assert.equal(g.tap().reason, 'locked'); assert.equal(g.s.cust, null);
  assert.equal(g.tapPot(0), 'plant'); assert.equal(g.tapPot(0), 'grow'); run(g, 5);
  assert.equal(g.tapPot(0), 'harvest'); assert.ok(g.s.stock[0] > 0);
  run(g, 1); assert.ok(g.has('sell') && g.s.cust); const r = g.tap(); assert.ok(r.ok && r.cash > 0 && g.s.cash > 0); assert.equal(g.tapPot(5), null);
});
test('a new game opens one thing at a time, and nothing shows before its turn', () => {
  const g = fresh(), order = []; g.on('feature', e => order.push(e.f.id)); assert.deepEqual(g.s.open, []);
  for (const k of ['pot', 'jay', 'crew', 'hideout', 'auto']) { g.s.cash = 1e9; assert.equal(g.canBuy(k, 0), false, k); } g.s.cash = 0;
  assert.equal(g.upgrades().length, 0); assert.ok(!g.crewVisible(0)); assert.ok(!g.marketOpen() && !g.labOpen()); assert.equal(g.storyReady(), null);
  let last = 0; g.on('feature', () => { assert.ok(g.s.clock >= last, 'one card at a time'); last = g.s.clock; });
  run(g, 600, .1, () => { g.s.stock[0] = Math.max(g.s.stock[0], 50); g.s.stats.harvests ||= 1; g.tap(); g.buy('pot', 0); if (g.s.jay < 30) g.buy('jay'); });
  const want = ['sell', 'cash', 'grow', 'jay', 'goals', 'blocks', 'crew']; assert.deepEqual(order.filter(x => want.includes(x)), want); assert.ok(!g.has('map') && !g.has('lab') && !g.has('market'));
  g.s.fever = 0; g.s.cop = null; assert.equal(g.storyReady(), 'mo'); g.storySeen('mo'); assert.notEqual(g.storyReady(), 'mo');
  assert.deepEqual(fresh(g.serialize()).s.open, g.s.open); for (const f of D.FEATURES) assert.equal(typeof g.value(f.need[0]), 'number', f.id); for (const f of D.STORY) assert.equal(typeof g.value(f.need[0]), 'number', f.id);
});
test('corners fill over hours and pay once; phone orders deliver in parts, pay well and expire quietly', () => {
  const g = make(); g.s.block = 11; g.s.stats.bestBlock = 11; g.s.corners = { 5: g.s.clock, 10: g.s.clock }; assert.equal(g.collectCorner(5), 0); run(g, 7200, .5); const [c] = g.corners(); assert.ok(c.fill > .45 && c.fill < .55 && c.cash > 0);
  const cash = g.s.cash; assert.ok(g.collectCorner(5) > 0); assert.ok(g.s.cash > cash); assert.equal(g.collectCorner(5), 0); assert.equal(g.collectCorner(15), 0);
  assert.ok(g.s.orders.length); const o = g.s.orders[0]; g.s.stock[o.p] = o.units / 2; let r = g.deliver(o.id); assert.ok(r && !r.done); assert.equal(g.s.stock[o.p], 0); assert.equal(g.deliver(o.id), null); g.s.stock[o.p] = o.units * 2; const t = g.s.teeth; r = g.deliver(o.id); assert.ok(r.done && r.cash > o.units * g.price(o.p) * 1.5); assert.ok(g.s.teeth > t); assert.equal(g.deliver(o.id), null);
  g.s.orders = [{ ...o, id: 'late', until: g.s.clock + 1 }]; let gone = 0; g.on('ordergone', () => gone++); run(g, 3); assert.equal(gone, 1);
});
test('a save from before the story keeps everything it had earned', () => {
  const o = JSON.parse(rich(make()).serialize()); delete o.open; delete o.seen; delete o.corners; o.block = 23; o.hideout = 2; o.stats.bestBlock = 23; o.stats.bestHideout = 2; o.stats.served = 300; o.stats.harvests = 50; o.jay = 40; o.pots[0].lv = 40; const g = fresh(JSON.stringify(o));
  assert.ok(g.legacy); for (const f of ['grow', 'crew', 'map', 'market', 'phone']) assert.ok(g.has(f), f); assert.ok(!g.has('lab')); assert.equal(g.storyReady(), null); assert.deepEqual(Object.keys(g.s.corners), ['5', '10', '15', '20']);
});
test('stock is never oversold or negative, cash never negative', () => {
  const g = make(); const rnd = rngOf(3); g.s.pots[0].on = true; let sold = 0; g.on('sell', e => sold += e.units);
  run(g, 900, .1, () => { const x = rnd(); if (x < .5) g.tap(); else if (x < .8) g.tapPot(Math.floor(rnd() * 3)); else if (x < .85) g.buy('pot', Math.floor(rnd() * 3), 1); else if (x < .88) g.buy('jay'); else if (x < .9) g.buy('crew', 0, 'max'); else if (x < .905) g.hide(rnd() < .5);
    assert.ok(g.s.stock.every(q => q >= 0 && Number.isFinite(q))); assert.ok(g.s.cash >= 0 && Number.isFinite(g.s.cash)); });
  assert.ok(sold > 0 && g.s.stats.served > 5);
});
test('ten customers clear a block and block 5 needs a boss win', () => {
  const g = make(); g.s.jay = 60; let guard = 0; while (g.s.block < 5 && guard++ < 1e5) { g.s.stock[0] = 1e3; g.tap(); if (guard % 20 === 0) run(g, .1); if (g.s.cop) run(g, 12); }
  assert.equal(g.s.block, 5); const served = g.s.served; for (let i = 0; i < 300; i++) { g.s.stock[0] = 1e3; g.tap(); } assert.equal(g.s.block, 5); assert.equal(g.s.served, served);
  g.s.cop = null; assert.ok(g.challenge()); assert.equal(g.tap().reason, 'intro'); run(g, g.bossInfo().time + T.bossIntro - .5); assert.ok(g.s.boss, 'intro must not eat into the clock'); run(g, 1.5); assert.equal(g.s.boss, null); assert.equal(g.s.block, 5);
  assert.equal(g.s.rematch, T.rematch); assert.equal(g.challenge(), false, 'must farm before a rematch'); assert.ok(g.grudge() > 0); let ready = 0; g.on('rematchready', () => ready++);
  for (let k = 0; k < 4000 && g.s.rematch; k++) { g.s.stock[0] = 1e5; g.s.cop = null; g.tick(.1); g.tap(); } assert.equal(ready, 1); assert.equal(g.s.block, 5);
  g.s.cop = null; assert.ok(g.challenge()); run(g, T.bossIntro + .1); while (g.s.boss) { g.s.stock[0] = 1e6; g.s.jay = 500; g.tick(.1); g.tap(); } assert.equal(g.s.block, 6); assert.ok(g.s.crates.common >= 1); assert.equal(BLOCK_SIZE, 10);
});
test('bulk cost equals the sum of singles and max is exact', () => {
  const g = make(); let sum = 0; for (let n = 0; n < 10; n++) { sum += D.PRODUCTS[0].cost * D.PRODUCTS[0].growth ** (1 + n); } assert.ok(Math.abs(g.cost('pot', 0, 10) - sum) < 6);
  g.s.cash = 12345; const n = g.maxBuy('pot', 0); assert.ok(g.cost('pot', 0, n) <= 12345 && g.cost('pot', 0, n + 1) > 12345); assert.ok(g.buy('pot', 0, 'max')); assert.equal(g.s.pots[0].lv, 1 + n); assert.ok(!g.buy('hideout'));
});
test('busted only when tapping in view; hiding pays', () => {
  const g = make(); g.s.block = 6; g.s.stats.bestBlock = 6; let smooth = 0, busted = 0; g.on('smooth', () => smooth++); g.on('busted', () => busted++);
  const cop = act => { g.s.stock[0] = 100; g.s.heat = 1; g.tap(); run(g, .2); assert.equal(g.s.cop?.phase, 'warn'); run(g, T.warn + .1); assert.equal(g.s.cop.phase, 'look'); act(); run(g, 8); assert.equal(g.s.cop, null); assert.equal(g.s.hidden, false); };
  cop(() => g.hide(true)); assert.deepEqual([smooth, busted], [1, 0]); cop(() => {}); assert.deepEqual([smooth, busted], [1, 0]); cop(() => g.tap()); assert.deepEqual([smooth, busted], [1, 1]);
});
test('automation earns, and offline pays the advertised share with a cap', () => {
  const g = make(); g.s.cash = 1e9; g.buy('pot', 0, 20); g.buy('auto', 0); g.s.stats.bestBlock = 3; g.buy('crew', 0, 20); g.s.cash = 0; run(g, 120); assert.ok(g.s.cash > 0);
  const rate = g.idleIncome(); assert.ok(rate > 0); const save = g.serialize(); clock.ms += 3600e3; const h = make(save); assert.ok(h.offline); assert.ok(Math.abs(h.offline.cash / (rate * 3600 * T.offlineRate) - 1) < .02);
  const before = h.s.cash; h.collectOffline(); assert.ok(h.s.cash > before); assert.equal(h.collectOffline(), 0); const late = h.serialize(); clock.ms += 1e9; assert.equal(make(late).offline.counted, 8 * 3600);
});
test('save round-trips and damaged saves cannot poison the game', () => {
  const g = rich(make()); g.buy('pot', 0, 5); g.buy('jay', 0, 30); g.s.crates.epic = 2; g.openCrate('epic'); g.s.cash = 5; const h = make(g.serialize());
  for (const k of ['jay', 'block', 'cash']) assert.deepEqual(h.s[k], g.s[k]); assert.deepEqual(h.s.gear, g.s.gear); assert.equal(h.tapPower(), g.tapPower());
  for (const bad of ['', '{', 'null', '[]', '{"v":2}', '{"v":3}', JSON.stringify({ v: 3, cash: 'x', pots: 5, crew: [NaN, -4, 'a'], gear: { nope: 9, crown: -1 }, equip: { head: 'laser' }, market: [1], mix: [{}], stats: null, settings: [], ups: ['zzz'], block: -5, quest: 1e9 })]) {
    const b = make(bad); run(b, 5); b.tapPot(0); b.tap(); assert.ok(Number.isFinite(b.s.cash) && b.s.block >= 1); b.quest(); assert.ok(Number.isFinite(b.tapPower())); JSON.parse(b.serialize()); }
  assert.equal(sanitize({ v: 2 }, 0), null);
});
test('lab: mixes discover, improve and never downgrade; secrets are reachable', () => {
  const g = rich(make()); g.s.stats.bestHideout = 3; g.s.stats.bestBlock = 62; g.s.lab = 3; const r = D.RECIPES[0];
  const a = g.cook(0, r.ing, 1); assert.ok(a.isNew && a.secret && a.better); const m = g.s.mix[0].mult; const b = g.cook(0, ['cola'], 0); assert.ok(!b.better); assert.equal(g.s.mix[0].mult, m); assert.equal(g.cook(7, ['cola']), null); assert.equal(g.cook(0, []), null);
  for (const x of D.RECIPES) { assert.equal(new Set(x.ing).size, 3); assert.ok(x.ing.every(i => D.INGREDIENTS.some(d => d.id === i))); assert.equal(g.previewMix(0, [...x.ing].reverse()).recipe.id, x.id); }
});
test('market stays bounded, dumping empties the stash and depresses the price', () => {
  const g = make(); g.s.stats.bestHideout = 1; g.s.pots[1].lv = 1; run(g, 3000, .5); for (const m of g.s.market) assert.ok(m.m >= .1 && m.m <= 5 && m.hist.length <= 40); assert.ok(g.s.news);
  g.s.stock[0] = g.stashCap(0); const v = g.dumpValue(0), c = g.s.cash, m = g.s.market[0].m; assert.equal(g.dump(0), v); assert.ok(g.s.cash >= c + v * .99); assert.ok(g.s.market[0].m < m * .6); assert.ok(g.s.stock[0] < 1);
});
test('crates: odds are respected, legend never yields commons, equip toggles', () => {
  const g = make(); g.s.crates.legend = 200; const seen = {}; for (let i = 0; i < 200; i++) for (const o of g.openCrate('legend')) seen[o.item.rarity] = (seen[o.item.rarity] || 0) + 1; assert.ok(!seen.common && seen.legend > 60 && seen.legend < 180); assert.equal(g.openCrate('legend'), null);
  const id = Object.keys(g.s.gear)[0], slot = D.GEAR.find(x => x.id === id).slot; if (g.s.equip[slot] === id) g.equip(id); assert.notEqual(g.s.equip[slot], id); g.equip(id); assert.equal(g.s.equip[slot], id); assert.equal(g.equip('nope'), false);
});
test('prestige resets the run, keeps the meta, and makes the next run stronger', () => {
  const g = rich(make()); g.buy('jay', 0, 50); g.s.gear.crown = 1; g.s.teeth = 9; assert.equal(g.prestige(), 0); g.s.block = T.prestigeBlock + 5; const gain = g.prestigeGain(); assert.ok(gain > 0); const p0 = make().price(0); assert.equal(g.prestige(), gain);
  assert.deepEqual([g.s.jay, g.s.hideout, g.s.cash, g.s.block, g.s.teeth, g.s.gear.crown, g.s.cred], [1, 0, 0, 1, 9, 1, gain]); assert.ok(g.price(0) > p0); assert.ok(g.buyPerk('trust') || gain < 1); for (let b = T.prestigeBlock; b < 150; b++) assert.ok(g.prestigeGain(b + 1) >= g.prestigeGain(b));
});
test('quests are claimable in order and side quests never run dry', () => {
  const g = rich(make()); assert.equal(g.claimQuest(), null); g.buy('pot', 0, 5); assert.ok(g.claimQuest()); g.s.quest = D.QUESTS.length; for (let i = 0; i < 40; i++) { const q = g.quest(); assert.ok(q.n > 0 && !q.main); assert.equal(q.done, false); g.s.stats[q.stat] += q.n; assert.ok(g.claimQuest()); }
  for (const q of D.QUESTS) assert.equal(typeof g.value(q.stat), 'number');
});
test('daily reward: once a day, streak loops, gap resets', () => {
  const g = make(); assert.ok(g.claimDaily()); assert.equal(g.claimDaily(), null); for (let i = 0; i < 7; i++) { clock.ms += 864e5; assert.ok(g.claimDaily()); } assert.equal(g.s.daily.streak, 1); clock.ms += 3 * 864e5; assert.equal(g.dailyInfo().index, 0);
});
test('content tables are consistent', () => {
  for (const list of [D.PRODUCTS, D.CREW, D.UPGRADES, D.GEAR, D.PERKS, D.INGREDIENTS, D.RECIPES, D.HIDEOUTS]) assert.equal(new Set(list.map(x => x.id)).size, list.length);
  for (const u of D.UPGRADES) assert.ok(u.name && u.cost > 0 && ['jay', 'pot', 'crew', 'cranks'].includes(u.need[0]), u.id); for (const c of Object.values(D.CRATES)) assert.ok(Math.abs(Object.values(c.odds).reduce((a, b) => a + b) - 1) < 1e-9); for (const [s] of D.SLOTS) assert.equal(D.GEAR.filter(g => g.slot === s).length, 5);
});
test('number formatting', () => {
  assert.deepEqual([0, 5, 9.5, 999, 1000, 1234, 12345, 999999, 1e6, 1.5e12, 1e15, 1e18, 1e93].map(n => fmt(n)), ['0', '5', '9.5', '999', '1.00K', '1.23K', '12.3K', '1.00M', '1.00M', '1.50T', '1.00aa', '1.00ab', '1.00ba']);
});
test('extreme late game stays finite', () => {
  const g = rich(make()); g.s.credTotal = 1e6; g.debug.recompute(); g.s.hideout = 8; for (let i = 0; i < 8; i++) { g.s.pots[i].lv = 900; g.s.pots[i].auto = true; g.s.crew[i] = 900; } g.s.block = 301; g.debug.recompute(); const t = performance.now(); run(g, 60, .1, () => g.tap()); assert.ok(Number.isFinite(g.s.cash) && Number.isFinite(g.bossInfo().need)); assert.ok(performance.now() - t < 3000);
});
test('hotbar: only two pots can be tap-grown, new seeds take the weaker slot, slots can be swapped', () => {
  const g = rich(make()); g.s.hideout = 1; g.buy('pot', 1); g.buy('pot', 2); assert.deepEqual([...g.s.hot].sort(), [1, 2]);
  g.s.pots.forEach(p => { p.on = true; p.t = 0; }); assert.equal(g.tapPot(0), 'slow'); assert.equal(g.s.pots[0].t, 0); assert.equal(g.tapPot(2), 'grow'); assert.ok(g.s.pots[2].t > 0);
  run(g, 5); assert.equal(g.tapPot(0), 'harvest'); assert.ok(g.setHot(0, 0)); assert.ok(g.isHot(0)); assert.equal(g.setHot(1, 5), false);
  const [a, b] = g.s.hot; assert.ok(g.setHot(0, b)); assert.deepEqual(g.s.hot, [b, a]); assert.deepEqual(make(g.serialize()).s.hot, [b, a]); assert.deepEqual(make(JSON.stringify({ v: 3, hot: [3, 3] })).s.hot, [0, 1]);
});
test('boss moves: countering hurts him, missing hurts you, and the loss report is honest', () => {
  const g = rich(make()), seen = []; g.s.block = 5; g.s.stats.bestBlock = 5; g.s.stock[0] = 1e6; for (const e of ['bossmove', 'bosscounter', 'bosshit', 'bosslose']) g.on(e, p => seen.push([e, p]));
  assert.equal(g.counter(), false); assert.ok(g.challenge()); run(g, T.bossIntro + T.moveFirst + .2); assert.ok(g.s.boss.move, 'first move'); const before = g.s.boss.left; assert.ok(g.counter()); assert.ok(g.s.boss.left < before); assert.equal(g.counter(), false);
  for (let k = 0; k < 600 && g.s.boss; k++) g.tick(.1); assert.ok(seen.some(([e]) => e === 'bosshit')); const lose = seen.find(([e]) => e === 'bosslose')[1]; assert.ok(lose.sold >= 0 && lose.sold <= 1 && lose.times > 1); assert.ok(['stock', 'power'].includes(lose.short)); assert.ok(g.bossTips().every(t => t.name && t.cost > 0));
  const r = make(g.serialize()); assert.equal(r.s.rematch, g.s.rematch); assert.equal(r.s.losses, 1);
});
test('an autoclicker cannot tap faster than a person', () => {
  const g = make(); let ok = 0; g.s.stock[0] = 1e6; for (let k = 0; k < 100; k++) { g.tick(.01); for (let j = 0; j < 10; j++) if (g.tap().ok) ok++; } assert.ok(ok <= T.tapCap + 7, String(ok));
});
test('helpers: the drip bottle tends a pot slowly, the timer faster, the grower fully, and tapping still beats them', () => {
  const pick = (setup, sec = 120, each) => { const g = make(); g.s.pots[0].on = true; setup(g); const h = g.s.stats.harvests; run(g, sec, .1, () => { g.s.stock[0] = 0; each?.(g); }); return g.s.stats.harvests - h; };
  const none = pick(() => {}), drip = pick(g => { g.s.pots[0].rig = 1; }), timer = pick(g => { g.s.pots[0].rig = 2; }), auto = pick(g => { g.s.pots[0].auto = true; }), hands = pick(g => { g.s.pots[0].rig = 1; }, 120, g => g.tapPot(0));
  assert.equal(none, 0); assert.ok(drip > 0 && drip < timer && timer < auto && auto < hands, [none, drip, timer, auto, hands].join()); assert.ok(Math.abs(drip / auto - D.RIGS[0].rate) < .06 && Math.abs(timer / auto - D.RIGS[1].rate) < .06);
});
test('helpers are bought in order, step aside for the grower, and earn while you are away', () => {
  const g = make(); assert.equal(g.canBuy('rig', 1), false, 'no pot yet'); g.s.cash = 0; g.s.stats.harvests = 60; assert.equal(g.helperOffer().kind, 'rig'); const c1 = g.cost('rig', 0); g.s.cash = c1; assert.ok(g.buy('rig', 0)); assert.equal(g.s.cash, 0); assert.equal(g.s.pots[0].rig, 1); assert.equal(g.s.pots[0].on, true);
  g.s.cash = 1e9; assert.equal(g.canBuy('rig', 0), false, 'the timer waits its turn'); g.s.cash = 0; g.s.stats.harvests = 120; assert.ok(g.cost('rig', 0) > c1 && g.cost('rig', 0) < g.cost('auto', 0)); g.s.crew[0] = 40; const r = g.idleIncome(); assert.ok(r > 0); const save = g.serialize(); clock.ms += 3600e3; const h = make(save); assert.equal(h.s.pots[0].rig, 1); assert.ok(Math.abs(h.offline.cash / (r * 3600 * T.offlineRate) - 1) < .02);
  rich(g); assert.equal(g.helperOffer().kind, 'auto'); assert.ok(g.buy('rig', 0)); assert.equal(g.buy('rig', 0), false); assert.equal(g.cost('rig', 0), Infinity); assert.ok(g.buy('auto', 0)); assert.equal(g.canBuy('rig', 0), false); assert.equal(g.helperOffer(), null);
});
test('the first helper comes early, before the first boss, and never in a brand-new game', () => {
  const g = fresh(); g.s.cash = 1e9; assert.equal(g.canBuy('rig', 0), false); assert.equal(g.helperOffer(), null); const at = {}; g.on('feature', e => { at[e.f.id] = g.s.clock; }); g.s.cash = 0;
  run(g, 420, .1, () => { const p = g.s.pots[0]; if (!p.on || p.t >= D.PRODUCTS[0].time) g.tapPot(0); else if (Math.round(g.s.clock * 10) % 3 === 0) g.tap(); g.buy('jay'); g.buy('pot', 0); }); assert.ok(at.rig > 120 && at.rig < 360, 'at ' + at.rig); assert.ok(!at.boss || at.boss > at.rig);
});
test('saves from before the helpers load, keep their growers and get no card for them', () => {
  const o = JSON.parse(rich(make()).serialize()); o.pots.forEach(p => delete p.rig); o.open = o.open.filter(x => x !== 'rig'); o.pots[0].auto = true; o.block = 23; o.stats.bestBlock = 23; const g = fresh(JSON.stringify(o)), cards = []; g.on('feature', e => cards.push(e.f.id)); run(g, 20);
  assert.ok(g.s.pots[0].auto && g.has('rig')); assert.deepEqual(g.s.pots.map(p => p.rig), Array(8).fill(0)); assert.ok(!cards.includes('rig')); for (const bad of [-1, 99, 'x', null]) { o.pots[0].rig = bad; const r = fresh(JSON.stringify(o)).s.pots[0].rig; assert.ok(r >= 0 && r <= D.RIGS.length); }
});
test('Pablo visits before the first boss, pays no teeth yet and chains bonuses; try-out flags ship off', () => {
  for (const k in D.FLAGS) assert.equal(D.FLAGS[k], false, k);
  const g = fresh(); g.s.stats.harvests = 1; g.s.stats.served = 30; g.s.lifetime = 1; g.s.block = 3; g.s.stats.bestBlock = 3; let n = 0; g.on('pigeon', () => n++); run(g, 60); assert.ok(!n && !g.has('pigeon')); g.s.block = 4; g.s.stats.bestBlock = 4; run(g, 120); assert.ok(n >= 1 && g.has('pigeon'));
  const kinds = new Set(); for (let i = 0; i < 80; i++) { g.s.pigeonGone = g.s.clock + 9; kinds.add(g.pigeonTap().id); g.s.buffs = []; } assert.ok(!kinds.has('tooth') && kinds.size >= 3, [...kinds].join());
  g.s.buffs = [{ id: 'x', price: 2, dur: 10, until: g.s.clock + 10 }]; let combo; g.on('pigeonbuff', p => { combo = p.combo; }); g.s.pigeonGone = g.s.clock + 9; g.pigeonTap(); assert.ok(combo); assert.ok(Math.abs(g.s.buffs.find(b => b.id === 'x').until - g.s.clock - 10 - D.PABLO.combo) < 1e-6);
});
test('Pablo: catching the same bonus twice still adds the combo seconds', () => {
  const g = fresh(), long = D.PIGEON_BUFFS.filter(b => b.dur); g.s.stats.pigeons = 5; let hit = 0;
  for (let i = 0; i < 60; i++) { g.s.buffs = [{ id: 'x', price: 2, dur: 10, until: g.s.clock + 10 }]; g.s.pigeonGone = g.s.clock + 9; const b = g.pigeonTap(), def = long.find(d => d.id === b.id); if (!def) continue; hit++; assert.ok(Math.abs(g.s.buffs.find(q => q.id === b.id).until - g.s.clock - def.dur - D.PABLO.combo) < 1e-6, b.id); }
  assert.ok(hit > 10);
});
// ---- lamps -----
const L = D.LAMP, lampGame = () => { const g = make(); g.s.pots[0].lv = 25; g.s.pots[0].on = true; g.s.pots[0].auto = true; g.s.jay = 20; g.s.crew[0] = 60; g.s.pigeonAt = 1e9; g.s.marketAt = 1e9; g.s.orderAt = 1e9; g.s.block = 3; g.s.stats.bestBlock = 13; g.debug.recompute(); return g; };
test('lamp: only a hotbar plant with a lamp, only once the feature is open', () => {
  const g = lampGame(); g.s.pots[0].lv = L.lv - 1; assert.equal(g.crank(0), null); assert.equal(g.lamp(0), null); g.s.pots[0].lv = L.lv; g.s.hot = [1, 2]; assert.equal(g.crank(0), null); g.s.hot = [0, 1]; g.s.open = g.s.open.filter(x => x !== 'crank'); assert.equal(g.crank(0), null); g.s.open.push('crank'); for (const i of [-1, 9, undefined]) assert.equal(g.crank(i), null); assert.equal(g.crank(0), 'on');
});
test('lamp: x3 of the plant\'s own speed while lit, added to other bonuses, and switching off in time is safe', () => {
  const grown = (crank, buff) => { const g = lampGame(); g.s.crew[0] = 1e4; g.debug.recompute(); if (buff) g.s.buffs = [{ id: 'grow', grow: 8, dur: 60, until: g.s.clock + 60 }]; if (crank) assert.equal(g.crank(0), 'on'); const h = g.s.stats.harvests; let units = 0; g.on('harvest', e => { units += e.units; }); run(g, 12); if (crank) { assert.equal(g.crank(0), 'off'); assert.ok(g.lamp(0).cool > .99); } return units; };
  assert.ok(Math.abs(grown(1) / grown(0) - 3) < .35, grown(1) / grown(0)); const k = grown(1, 1) / grown(0, 1); assert.ok(k < 1.5, 'with Pablo x8: ' + k);
  const g = lampGame(); g.crank(0); run(g, 10); g.crank(0); assert.equal(g.crank(0), 'cooling'); assert.equal(g.s.stats.pops, 0); run(g, L.cool + .3); assert.equal(g.crank(0), 'on'); run(g, .5); g.crank(0); run(g, 3); assert.equal(g.crank(0), 'on', 'a slip of the finger costs a moment, not a whole wait');
});
test('lamp: pops when left too long, warns well before, and nothing owned is lost', () => {
  const g = lampGame(), at = {}; for (const e of ['lampwarn', 'lamppop', 'lampfix']) g.on(e, () => { at[e] = g.s.clock; }); g.s.crew[0] = 0; g.s.jay = 1; g.s.stock[0] = 5; const t0 = g.s.clock, keep = () => JSON.stringify([g.s.pots.map(p => [p.lv, p.auto, p.rig]), g.s.crew, g.s.ups, g.s.jay]), before = keep(), cash = g.s.cash; g.s.stock[0] = 0; const cap = g.stashCap(0); assert.ok(cap > 0);
  g.crank(0); run(g, L.heat + .3, .1, () => { g.s.stock[0] = Math.min(g.s.stock[0], cap * .5); }); assert.ok(at.lampwarn - t0 > 10); assert.ok(at.lamppop - at.lampwarn >= 5, 'seconds to react: ' + (at.lamppop - at.lampwarn)); assert.equal(keep(), before); assert.ok(g.s.cash >= cash); assert.equal(g.s.stats.pops, 1);
  const st = g.s.stock[0], h = g.s.stats.harvests; assert.equal(g.crank(0), 'dark'); assert.equal(g.boost(0), 0); g.s.pots[0].t = 0; assert.equal(g.tapPot(0), 'dark'); run(g, 30); assert.equal(g.s.stats.harvests, h); assert.equal(g.s.stock[0], st); run(g, 31); assert.ok(at.lampfix - at.lamppop > 55 && at.lampfix - at.lamppop < 65); run(g, 10); assert.ok(g.s.stats.harvests > h); assert.equal(g.crank(0), 'on');
});
test('lamp: a pop makes the 5-0 curious, but only once they exist', () => {
  for (const cops of [true, false]) { const g = lampGame(); if (!cops) { g.s.open = g.s.open.filter(x => x !== 'cops'); g.s.stats.bestBlock = 7; } g.s.heat = .1; g.crank(0); run(g, L.heat + .5, .1, () => { g.s.stock[0] = 0; }); assert.equal(g.s.stats.pops, 1); assert.ok(cops ? g.s.heat > .1 + L.police * .9 : g.s.heat <= .1, g.s.heat); }
});
test('lamp: boss, cop, full stash, leaving the hotbar, a modal and the background all switch it off safely', () => {
  const lit = () => { const g = lampGame(), why = []; g.on('lampoff', e => why.push(e.why)); g.on('lamppop', () => why.push('POP')); g.crank(0); run(g, 15, .1, () => { g.s.stock[0] = 0; }); assert.ok(g.lamp(0).warn); return [g, why]; };
  { const [g, why] = lit(); g.s.block = 5; g.challenge(); run(g, .2); assert.deepEqual(why, ['boss']); assert.equal(g.crank(0), 'busy'); run(g, 20); assert.deepEqual(why, ['boss']); }
  { const [g, why] = lit(); g.s.heat = 1; g.tap(); g.s.stock[0] = 5; g.tap(); g.s.heat = 1; run(g, .3); assert.ok(g.s.cop); assert.deepEqual(why, ['cop']); assert.equal(g.crank(0), 'busy'); }
  { const [g, why] = lit(); g.s.stock[0] = g.stashCap(0); run(g, .2); assert.deepEqual(why, ['full']); run(g, 20, .1, () => { g.s.stock[0] = g.stashCap(0); }); assert.equal(g.crank(0), 'full'); }
  { const [g, why] = lit(); g.s.hideout = 1; g.s.pots[1].lv = 5; g.s.pots[2].lv = 5; g.setHot(0, 1); g.setHot(1, 2); run(g, .2); assert.deepEqual(why, ['moved']); }
  { const [g, why] = lit(); g.coolLamps(); assert.deepEqual(why, ['away']); run(g, 30); assert.deepEqual(why, ['away']); }
  { const [g, why] = lit(); g.hold = true; run(g, 30); assert.deepEqual(why, ['away'], 'hot lamp under a card'); const h = lampGame(); h.crank(0); run(h, 5); h.hold = true; const heat = h.lamp(0).heat; assert.equal(h.boost(0), 1, 'no free growth under a card'); run(h, 60); assert.equal(h.lamp(0).heat, heat); h.hold = false; run(h, 1); assert.ok(h.lamp(0).heat > heat); }
});
test('lamp: a ripe plant waiting for a hand does not heat up', () => {
  const g = lampGame(); g.s.pots[0].auto = false; g.s.pots[0].rig = 0; g.crank(0); run(g, 40); assert.equal(g.s.stats.pops, 0); assert.ok(g.lamp(0).on && g.potInfo(0).ripe);
});
test('lamp: offline, rates and rewards never count it, and time away ends a blackout', () => {
  const g = lampGame(), a = [g.idleIncome(), g.prodRate(), g.flow(), g.offlineFor(7200).cash]; g.crank(0); assert.deepEqual([g.idleIncome(), g.prodRate(), g.flow(), g.offlineFor(7200).cash], a); assert.ok(g.prodNow() > a[1] * 2.5); g.s.pots[0].crank = false; g.s.pots[0].dark = 50; assert.deepEqual([g.idleIncome(), g.offlineFor(7200).cash], [a[0], a[3]]); g.s.block = 5; g.s.pots[0].dark = 0; const sup = g.readiness().supply; g.s.pots[0].dark = 50; assert.ok(g.readiness().supply < sup, 'a dark plant is not promised to a fight');
  g.applyOffline(600); assert.equal(g.s.pots[0].dark, 0); g.crank(0); g.applyOffline(600); assert.equal(g.lamp(0).on, false); assert.equal(g.s.stats.pops, 0);
});
test('lamp: saves without it load, bad values are cleaned, prestige starts cold', () => {
  const o = JSON.parse(lampGame().serialize()); for (const k of ['crank', 'heat', 'cool', 'dark']) o.pots.forEach(p => delete p[k]); delete o.stats.cranks; delete o.stats.pops; let g = fresh(JSON.stringify(o)); assert.deepEqual([g.s.pots[0].crank, g.s.pots[0].heat, g.s.pots[0].dark, g.s.stats.cranks], [false, 0, 0, 0]); assert.equal(g.crank(0), 'on'); g = fresh(g.serialize()); assert.equal(g.s.pots[0].crank, false, 'never comes back lit');
  for (const bad of [-5, 1e9, 'x', null, NaN, {}]) { Object.assign(o.pots[0], { crank: bad, heat: bad, cool: bad, dark: bad }); const p = fresh(JSON.stringify(o)).s.pots[0]; assert.ok(p.crank === false && p.heat === 0 && p.cool >= 0 && p.cool <= L.cool && p.dark >= 0 && p.dark <= L.dark, String(bad)); }
  g = lampGame(); g.s.block = 45; g.s.pots[0].dark = 40; g.prestige(); assert.ok(g.s.pots.every(p => !p.crank && !p.dark && !p.heat && !p.cool));
});
test('lamp: ice pack and overclocker turn up after some use, and work', () => {
  const g = rich(lampGame()); assert.ok(!g.upgrades().some(u => /^u_k/.test(u.id))); g.s.stats.cranks = 10; assert.ok(g.buy('up', 'u_k1') && g.buy('up', 'u_k2')); assert.equal(g.lamp(0).mult, L.mult + 1); g.crank(0); assert.ok(Math.abs(g.boost(0) - L.mult - 1) < 1e-9); run(g, 10); g.crank(0); run(g, L.cool / 2 + .2); assert.equal(g.crank(0), 'on');
});
