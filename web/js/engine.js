// Pure game state. No DOM, no timers: the caller drives tick(dt) and passes now()/rng for determinism.
//
// const g = createGame({ now, rng, save })
//   g.s                      live state (read-only for callers)
//   g.on(event, fn)          events listed in EVENTS below; fn(payload)
//   g.tick(dt)               advance dt seconds (dt <= 1 in real time)
//   Boss:    challenge() emits 'bossintro' (s.boss.intro counts down, no selling, clock stopped), then 'boss' = fight on
//            Every few seconds the boss makes a move: s.boss.move = { id, name, t, dur }. counter() before t hits 0 knocks a
//            chunk off the boss ('bosscounter'); too late and it lands ('bosshit': poach = wins customers back,
//            stun = s.boss.stun seconds without selling, swipe = takes stock). Below half health: s.boss.rage, faster moves.
//            Losing or running sets s.rematch = customers to serve before challenge() works again ('rematchready' at 0).
//            'bosslose' = { boss, fled, sold: 0..1, short: 'power'|'stock', times: how many more times stronger to be, rematch }
//            s.losses = defeats at this block; each adds grudge() (+5%, max +40%) boss power until he falls. bossTips() -> [{ kind, i, name, cost, ok }] the upgrades that help most now.
//   Opening: has(id) is the one gate for every feature (data FEATURES). 'feature' { f } fires when one opens. Show nothing that is not open.
//   Story:   'story' { id } asks for a cutscene (data STORY); call storySeen(id) after it played. storyReady() = next waiting id or null.
//   Corners: beaten boss blocks pay over time, on the Map. corners() -> [{ block, name, sprite, cash, fill 0..1 }] collectCorner(block)  T.cornerCap seconds to fill
//   Phone:   s.orders [{ id, k, text, p, units, left, pay, tooth, until, dur }] deliver(id) dropOrder(id); 'order' 'orderdone' 'ordergone'
//   Street:  tap() hide(bool) challenge() flee() pigeonTap() skill(id)
//   Pots:    tapPot(i) -> 'plant' | 'grow' | 'harvest' | 'full' | 'slow' | null. Only the two hotbar pots (s.hot) can be
//            tap-grown; the rest of the grow room can be planted and harvested but returns 'slow' while growing.
//            isHot(i) setHot(slot 0|1, i)
//   Lamps:   crank(i) -> 'on' | 'off' | 'cooling' | 'dark' | 'full' | 'busy' | null. Hotbar plants with a lamp only (data LAMP). lamp(i) -> { on, heat 0..1, warn, left, cool 0..1, dark } or null
//            events lampon, lampoff { i, why, heat }, lampwarn, lamppop, lampfix. coolLamps() switches all off safely: call it when the player cannot see or reach them
//            (background, scene, modal). g.hold = true freezes heat and bonus while something small is in the way. A boss, a cop or a full stash switch lamps off here.
//            boost(i) = growth right now against normal (0 in the dark), prodNow() = prodRate with it. prodRate, idleIncome, flow and offline never count a cranked lamp.
//   Buying:  cost(kind,i,n) maxBuy(kind,i) buy(kind,i,n)   kind: jay pot rig crew auto up hideout lab
//            rig = the next helper on pot i (data RIGS): it tends itself at tended(i) of full speed. helperOffer() -> { kind: 'rig'|'auto', i, cost, def } or null
//   Lab:     cook(product, [ing...], quality 0..1)   previewMix(product, ings)
//   Market:  dumpValue(i) dump(i)
//   Drip:    openCrate(type) equip(id) shop(id)
//   Meta:    claimQuest() claimDaily() dailyInfo() prestigeGain() prestige() perkCost(id) buyPerk(id)
//   Save:    serialize() ; offline result at g.offline after creation, collectOffline()
//   Queue:   s.cust is being served; s.line lists the kinds behind them, next first
//   Read:    price(i) tapPower() crewRate() idleIncome() flow() potInfo(i) crewInfo(i) boss() readiness() ...
import * as D from './data.js';

export const EVENTS = ['sell','crewsell','customer','served','block','bossready','bossintro','boss','bossmove','bosscounter','bosshit','bossrage','bosswin','bosslose','rematchready','stockout','full',
  'grow','slow','indark','hot','plant','ripe','harvest','buy','milestone','unlock','fever','feverend','cop','copend','busted','smooth','pigeon','pigeongone','pigeonbuff',
  'lampon','lampoff','lampwarn','lamppop','lampfix','skill','skillend','feature','story','corner','order','orderdone','ordergone','news','dump','mix','crate','gear','quest','questclaim','achieve','daily','prestige','cash','tooth','buffend'];

export const VERSION = 3;
export const BLOCK_SIZE = 10;
const N = 8;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const milestoneMult = lv => { let m = 1; for (const x of D.MILESTONES) if (lv >= x) m *= 2; return m; };
export const nextMilestone = lv => D.MILESTONES.find(x => x > lv) || null;
const geo = (base, g, lv, n) => base * g ** lv * (g ** n - 1) / (g - 1);

// ---- tuning -------------------------------------------------------------------------------------
export const T = {
  // Units a customer wants at the start of each 5-block stretch, and what each boss (every 5th block) needs. Baked by tools/calibrate.mjs.
  demand: [10, 2030, 8200, 44100, 75500, 229000, 475000, 689000, 1430000, 2070000, 3000000, 4310000, 60000000, 93400000, 284000000], bossNeed: [2300, 9500, 39900, 123000, 148000, 244000, 540000, 777000, 855000, 2210000, 2430000, 6510000, 19900000, 38300000, 91800000], demandIn: 1.12, demandIn0: 4.58, demandG: 1.6, blockPrice: 1.029, hideoutPrice: 1.38, tip: .25,
  bossTime: 30, bossIntro: 3.2, rematch: 8, rematchFled: 5, moveFirst: 4.5, moveGap: 6, moveTime: 2, counter: .05, poach: .08, stun: 2, swipe: .12, tapCap: 15, grudge: .05, grudgeMax: 8, critBase: .03, critMult: 8,
  hypePerTap: .0068, hypeDecay: .06, feverTime: 10, feverPay: 3, feverUnits: 2,
  heatPerTap: .0009, heatIdle: .0008, warn: 3, lookMin: 3.5, lookMax: 6, copBlock: 4,
  cornerRate: .014, cornerCap: 4 * 3600, orderGap: 900, orderPay: 2.5, orderMin: 420, featureGap: 4, stashHarvests: 12, offlineRate: .5, offlineHours: 8, prestigeBlock: 41, credBonus: .1,
  autoCost: 60
};

export function freshRun(perks = {}) {
  const start = 1 + 4 * (perks.shortcut || 0);
  return {
    cash: perks.trust ? 200 * 25 ** perks.trust : 0, runEarned: 0, block: start, served: 0,
    jay: 1, pots: Array.from({ length: N }, (_, i) => ({ lv: i ? 0 : 1, auto: i < (perks.auto || 0), rig: 0, on: false, t: 0, crank: false, heat: 0, cool: 0, dark: 0 })),
    hot: [0, 1], crew: Array(N).fill(0), stock: Array(N).fill(0), ups: [], hideout: 0,
    cust: null, line: [], corners: {}, boss: null, rematch: 0, losses: 0, hype: 0, fever: 0, heat: 0, cop: null, hidden: false,
    skills: {}, buffs: [], mix: Array(N).fill(null), lab: 1, peak: 0
  };
}
function freshState(now) {
  return {
    v: VERSION, clock: 0, time: now, intro: false, lifetime: 0, teeth: 0, ...freshRun(),
    tps: 5, pigeonAt: 150, pigeonGone: 0, marketAt: 0, newsAt: 60, news: null,
    market: D.PRODUCTS.map(() => ({ m: .8, base: .8, until: 0, hist: [] })),
    open: [], seen: [], orders: [], orderAt: 0, cities: [], found: [], secrets: [], gear: {}, equip: {}, crates: { common: 0, rare: 0, epic: 0, legend: 0 },
    quest: 0, side: null, ach: {}, daily: { day: 0, streak: 0 }, cred: 0, credTotal: 0, perks: {},
    stats: { taps: 0, served: 0, harvests: 0, planted: 0, bosses: 0, crits: 0, fevers: 0, pigeons: 0, smooth: 0, busted: 0, dumps: 0, cooks: 0, cranks: 0, pops: 0, prestiges: 0, corners: 0, orders: 0, bestBlock: 1, bestHideout: 0, playtime: 0 },
    settings: { sound: true, music: true, haptics: true, autoBoss: false, buyN: 1 }
  };
}

const finite = x => typeof x === 'number' && Number.isFinite(x) && x >= 0;
// Merge a parsed save over defaults, dropping anything of the wrong shape.
export function sanitize(raw, now) {
  const base = freshState(now);
  if (!raw || typeof raw !== 'object' || raw.v !== VERSION) return null;
  const merge = (def, val) => {
    if (Array.isArray(def)) return Array.isArray(val) ? val : def;
    if (def && typeof def === 'object') {
      const out = { ...def };
      if (val && typeof val === 'object' && !Array.isArray(val)) for (const k in val) if (k !== '__proto__') out[k] = k in def ? merge(def[k], val[k]) : val[k];
      return out;
    }
    if (typeof def === 'number') return finite(val) ? val : def;
    if (def === null || typeof def === typeof val) return val === undefined ? def : val;
    return def;
  };
  const s = merge(base, raw);
  const int = (x, hi = 1e6) => clamp(Math.floor(finite(x) ? x : 0), 0, hi);
  s.pots = base.pots.map((d, i) => { const p = s.pots[i] || d; return { lv: Math.max(d.lv, int(p.lv, 1e5)), auto: !!p.auto, rig: int(p.rig, D.RIGS.length), on: !!p.on, t: finite(p.t) ? p.t : 0, crank: false, heat: 0, cool: finite(p.cool) ? Math.min(p.cool, D.LAMP.cool) : 0, dark: finite(p.dark) ? Math.min(p.dark, D.LAMP.dark) : 0 }; }); // a lamp never comes back lit
  s.hot = [0, 1].map(k => int(s.hot[k] ?? k, N - 1)); if (s.hot[0] === s.hot[1]) s.hot = [0, 1];
  s.crew = base.crew.map((_, i) => int(s.crew[i], 1e5));
  s.stock = base.stock.map((_, i) => finite(s.stock[i]) ? s.stock[i] : 0);
  s.jay = Math.max(1, int(s.jay, 1e5)); s.block = Math.max(1, int(s.block, 5000)); s.served = int(s.served, BLOCK_SIZE - 1); s.rematch = int(s.rematch, 20); s.losses = int(s.losses); s.tps = clamp(s.tps, 2, T.tapCap);
  s.hideout = int(s.hideout, D.HIDEOUTS.length - 1); s.lab = clamp(int(s.lab), 1, 3); s.quest = int(s.quest, D.QUESTS.length);
  s.ups = [...new Set(s.ups)].filter(id => D.UPGRADES.some(u => u.id === id));
  s.gear = Object.fromEntries(Object.entries(s.gear).filter(([id, n]) => D.GEAR.some(g => g.id === id) && int(n) > 0).map(([id, n]) => [id, int(n)]));
  for (const k in s.equip) if (!s.gear[s.equip[k]] || D.GEAR.find(g => g.id === s.equip[k]).slot !== k) delete s.equip[k];
  s.found = s.found.filter(x => typeof x === 'string'); s.secrets = s.secrets.filter(id => D.RECIPES.some(r => r.id === id));
  s.mix = base.mix.map((_, i) => { const m = s.mix[i]; return m && finite(m.mult) && Array.isArray(m.ing) ? m : null; });
  s.market = base.market.map((d, i) => { const m = s.market[i]; return m && finite(m.m) && Array.isArray(m.hist) ? { ...d, ...m, hist: m.hist.filter(finite).slice(-40) } : d; });
  s.open = s.open.filter(id => D.FEATURES.some(f => f.id === id)); s.seen = s.seen.filter(id => D.STORY.some(f => f.id === id)); s.cities = s.cities.filter(finite).slice(-50);
  s.orders = s.orders.filter(o => o && D.PRODUCTS[o.p] && finite(o.units) && finite(o.left) && finite(o.pay) && (o.min === undefined || finite(o.min)) && finite(o.until) && typeof o.text === 'string').slice(0, 3);
  s.corners = Object.fromEntries(Object.entries(s.corners).filter(([b, t]) => b % 5 === 0 && b < s.block && finite(t)));
  s.buffs = s.buffs.filter(b => b && finite(b.until) && typeof b.id === 'string');
  s.boss = null; s.cop = null; s.hidden = false; s.cust = null; s.pigeonGone = 0;
  s.line = s.line.filter(k => k === 'vip' || D.CUSTOMERS.includes(k)).slice(0, 4);
  return s;
}

export function createGame({ now = Date.now, rng = Math.random, save = null } = {}) {
  const loaded = save ? sanitize(typeof save === 'string' ? safeParse(save) : save, now()) : null;
  const s = loaded || freshState(now());
  const subs = {};
  const g = { s, ledger: {}, fresh: !loaded, on(ev, fn) { (subs[ev] ||= []).push(fn); return g; } };
  const emit = (ev, p = {}) => { for (const f of subs[ev] || []) f(p); for (const f of subs['*'] || []) f(ev, p); };
  let recent = 0, bucket = 0, flash = 0, crewAcc = { cash: 0, units: 0, t: 0 }, M = {}, sinceTap = 9, outNotified = 0, tokens = 6, tapWin = 0, tapN = 0;

  // ---- derived multipliers ----------------------------------------------------------------------
  const gearLevel = id => s.gear[id] ? 1 + Math.floor(Math.log2(s.gear[id])) : 0;
  const perk = id => s.perks[id] || 0;
  function recompute() {
    const m = { tap: 1.5 ** perk('mouth'), share: 0, crit: T.critBase, critMult: T.critMult, hype: 1, feverTime: T.feverTime, pot: Array(N).fill(1), crewM: Array(N).fill(1),
      crew: 1.35 ** perk('loyal'), yield: 1.35 ** perk('thumb'), price: 1, grow: 1, stash: 1 + .4 * perk('pockets'), tips: 1, fever: 1, boss: 1, cool: 1, lampMult: D.LAMP.mult, lampCool: 1 };
    for (const id of s.ups) {
      const f = D.UPGRADES.find(u => u.id === id).fx;
      if (f.pot != null) m.pot[f.pot] *= f.mult; else if (f.crew != null) m.crewM[f.crew] *= f.mult;
      if (f.tap) m.tap *= f.tap; if (f.crit) m.crit += f.crit; if (f.critMult) m.critMult += f.critMult;
      if (f.hype) m.hype += f.hype; if (f.feverTime) m.feverTime += f.feverTime; if (f.share) m.share += f.share; if (f.lampMult) m.lampMult += f.lampMult; if (f.lampCool) m.lampCool *= f.lampCool;
    }
    for (const id of Object.values(s.equip)) {
      const it = D.GEAR.find(x => x.id === id), v = it.val * gearLevel(id);
      if (it.stat === 'crit') m.crit += v; else if (it.stat === 'cool') m.cool /= 1 + v; else m[it.stat] *= 1 + v;
    }
    const tiers = Object.values(s.ach).reduce((a, b) => a + b, 0);
    m.ach = 1 + .02 * tiers; m.cred = 1 + T.credBonus * s.credTotal; m.book = 1 + .01 * s.found.length;
    m.price *= m.ach * m.cred * m.book * T.hideoutPrice ** s.hideout;
    M = m;
  }
  const buff = key => s.buffs.reduce((a, b) => b[key] ? a * b[key] : a, 1);
  const skillOn = id => (s.skills[id]?.until || 0) > s.clock;
  g.skillOn = skillOn;
  g.mults = () => M;
  g.gearLevel = gearLevel;

  // Losing to a boss builds a grudge: a little more power against that one boss, so no wall lasts forever.
  g.grudge = () => T.grudge * Math.min(s.losses, T.grudgeMax); g.bossMult = () => M.boss * (1 + g.grudge());
  const blockMult = () => T.blockPrice ** (s.block - 1);
  g.priceMult = () => M.price * blockMult() * buff('price') * (skillOn('party') ? 3 : 1);
  g.price = i => D.PRODUCTS[i].value * (s.mix[i]?.mult || 1) * g.priceMult();
  g.tapPower = () => (s.jay * milestoneMult(s.jay) * M.tap + M.share * g.crewRate());
  g.crewSell = i => D.CREW[i].sell * s.crew[i] * milestoneMult(s.crew[i]) * M.crewM[i] * M.crew;
  g.crewRate = () => { let r = 0; for (let i = 0; i < N; i++) if (s.crew[i]) r += g.crewSell(i); return r * (skillOn('lowkey') ? 2 : 1); };
  g.potYield = i => D.PRODUCTS[i].units * Math.max(1, s.pots[i].lv) * milestoneMult(s.pots[i].lv) * M.pot[i] * M.yield;
  g.growSpeed = () => M.grow * buff('grow') * (skillOn('miracle') ? 3 : 1);
  g.potTime = i => D.PRODUCTS[i].time / g.growSpeed();
  g.stashCap = i => Math.max(20, Math.ceil(g.potYield(i) * T.stashHarvests * M.stash));
  g.potSlots = () => D.HIDEOUTS[s.hideout].pots;
  g.units = () => s.stock.reduce((a, b) => a + b, 0);
  // Share of full speed at which pot i looks after itself: 0 = by hand only, 1 = auto-grower.
  g.tended = i => s.pots[i].auto ? 1 : D.RIGS[s.pots[i].rig - 1]?.rate || 0;
  g.prodRate = (autoOnly = false) => s.pots.reduce((a, p, i) => a + (p.lv ? g.potYield(i) / g.potTime(i) * (autoOnly ? g.tended(i) : 1) : 0), 0);
  g.potInfo = i => ({ ...s.pots[i], i, def: D.PRODUCTS[i], yield: g.potYield(i), time: g.potTime(i), progress: clamp(s.pots[i].t / D.PRODUCTS[i].time, 0, 1), ripe: s.pots[i].on && s.pots[i].t >= D.PRODUCTS[i].time, stock: s.stock[i], cap: g.stashCap(i), price: g.price(i), locked: i >= g.potSlots() });
  // Steady-state idle income: auto pots feed the crew, best product first.
  g.idleIncome = () => {
    let cap = g.crewRate(), sum = 0;
    for (const i of ranking()) { const k = g.tended(i); if (!s.pots[i].lv || !k) continue; const q = Math.min(cap, g.potYield(i) / g.potTime(i) * k); sum += q * g.price(i); cap -= q; if (cap <= 0) break; }
    return sum * (1 + T.tip * M.tips);
  };
  g.recent = () => recent;
  g.flow = () => Math.max(.4, g.idleIncome() / buff('price') / (skillOn('party') ? 3 : 1), s.peak);
  const ranking = () => D.PRODUCTS.map((_, i) => i).sort((a, b) => D.PRODUCTS[b].value * (s.mix[b]?.mult || 1) - D.PRODUCTS[a].value * (s.mix[a]?.mult || 1));
  g.bestStock = () => ranking().find(i => s.stock[i] >= .01) ?? -1;

  // ---- money ------------------------------------------------------------------------------------
  function earn(x, why, tag = why || 'sale') {
    if (!(x > 0)) return; g.ledger[tag] = (g.ledger[tag] || 0) + x;
    s.cash += x; s.runEarned += x; s.lifetime += x; if (why !== 'gift') bucket += x;
    if (why === 'gift') emit('cash', { amount: x });
  }
  function teeth(n) { s.teeth += n; emit('tooth', { amount: n }); }

  // ---- customers and bosses ----------------------------------------------------------------------
  const isBossBlock = (b = s.block) => b % 5 === 0;
  g.isBossBlock = isBossBlock;
  // Table lookup, continued at a steady rate past its end.
  const table = (t, i) => i < t.length ? t[i] : t[t.length - 1] * T.demandG ** (i - t.length + 1);
  const demandAt = b => { const i = Math.floor((b - 1) / 5); return table(T.demand, i) * (i ? T.demandIn : T.demandIn0) ** ((b - 1) % 5); };
  const pickBoss = i => { const d = D.DISTRICTS[i % 8]; return { boss: d.boss, bossName: d.bossName + ' ' + 'II III IV V VI VII VIII IX X'.split(' ')[Math.min(8, Math.floor(i / 8) - 1)], taunt: d.taunt }; };
  g.district = (b = s.block) => { const i = Math.floor((b - 1) / 10); return D.DISTRICTS[i] || { name: D.DISTRICT_LOOP, ...pickBoss(i) }; };
  g.bossInfo = (b = s.block) => {
    const big = b % 10 === 0, d = g.district(b), r = Math.floor(b / 10) % D.RIVALS.length;
    return { big, sprite: big ? d.boss : 'rival', name: big ? d.bossName : D.RIVALS[r], taunt: big ? d.taunt : D.RIVAL_TAUNTS[r % D.RIVAL_TAUNTS.length],
      need: table(T.bossNeed, Math.floor(b / 5) - 1), time: T.bossTime + 3 * perk('timer') };
  };
  // 1.0 = should just about win at the speed this player really taps (s.tps is measured).
  g.readiness = () => {
    const b = g.bossInfo(), power = (g.crewRate() + s.tps * g.tapPower()) * g.bossMult(), supply = (g.units() + (g.prodRate() - darkRate(b.time)) * b.time * .8) * g.bossMult();
    return { power: power * b.time / b.need, supply: supply / b.need, ratio: Math.min(power * b.time, supply) / b.need };
  };
  // ---- opening up the game ------------------------------------------------------------------------
  let featAt = 0;
  g.has = id => s.open.includes(id);
  const met = f => g.value(f.need[0]) >= f.need[1] && (!f.and || g.value(f.and[0]) >= f.and[1]);
  function featureTick() {
    if (s.boss || s.clock < featAt) return; const f = D.FEATURES.find(x => !s.open.includes(x.id) && met(x)); if (!f) return;
    s.open.push(f.id); featAt = s.clock + (f.say ? T.featureGap : 0); if (f.id === 'phone') s.orderAt = s.clock + 20; if (f.id === 'pigeon') s.pigeonAt = s.clock + D.PABLO.first; emit('feature', { f });
  }
  g.storyReady = () => s.boss || s.cop || s.fever > 0 ? null : D.STORY.find(x => x.id !== 'intro' && !s.seen.includes(x.id) && met(x))?.id || null;
  g.storySeen = id => { if (!s.seen.includes(id)) s.seen.push(id); storyFlag = ''; };
  let storyFlag = '';
  // ---- corners and the phone ----------------------------------------------------------------------
  g.corners = () => Object.entries(s.corners).map(([b, t]) => { const i = g.bossInfo(+b), sec = clamp(s.clock - t, 0, T.cornerCap); return { block: +b, name: i.name, sprite: i.sprite, big: i.big, fill: sec / T.cornerCap, cash: sec * g.flow() * T.cornerRate }; });
  g.collectCorner = b => { const c = g.corners().find(x => x.block === b); if (!g.has('map') || !c || c.fill < .01) return 0; s.corners[b] = s.clock; s.stats.corners++; earn(c.cash, 'gift', 'corner'); emit('corner', { block: b, cash: c.cash }); return c.cash; };
  function orderTick() {
    if (!g.has('phone')) return;
    const late = s.orders.filter(o => o.until <= s.clock); if (late.length) { s.orders = s.orders.filter(o => o.until > s.clock); for (const o of late) emit('ordergone', { order: o }); }
    if (s.orders.length >= 3 || s.clock < s.orderAt) return; s.orderAt = s.clock + T.orderGap * (.6 + rng() * .8);
    const own = ranking().filter(i => s.pots[i].lv && i < g.potSlots() && !s.orders.some(o => o.p === i)); if (!own.length) return;
    const p = own[Math.floor(rng() * Math.min(3, own.length))], used = s.orders.map(o => o.k), pool = D.TEXTS.filter(t => !used.includes(t.k)), t = pool[Math.floor(rng() * pool.length)], size = 1 + rng() * 2;
    const units = Math.ceil(g.stashCap(p) * size), dur = (3 + rng() * 5) * 3600;
    const o = { id: Math.floor(s.clock * 10) + '-' + p, k: t.k, text: t.text.replace('{n}', fmt(units)).replace('{p}', D.PRODUCTS[p].name), p, units, left: units, pay: T.orderPay, min: g.flow() * T.orderMin * size, tooth: size > 2 ? 2 : 1, until: s.clock + dur, dur };
    s.orders.push(o); emit('order', { order: o });
  }
  g.orderPay = o => Math.max(o.units * g.price(o.p) * o.pay, o.min || 0); // at least some minutes of income
  g.deliver = id => {
    const o = s.orders.find(x => x.id === id); if (!o) return null; const q = Math.min(o.left, s.stock[o.p]); if (!(q > 0)) return null;
    s.stock[o.p] -= q; o.left -= q; if (o.left > o.units * 1e-9) return { units: q, done: false };
    const cash = g.orderPay(o) / buff('price') / (skillOn('party') ? 3 : 1); s.orders = s.orders.filter(x => x !== o); s.stats.orders++; earn(cash, 'gift', 'order'); teeth(o.tooth); emit('orderdone', { order: o, cash }); return { units: q, done: true, cash };
  };
  g.dropOrder = id => { s.orders = s.orders.filter(x => x.id !== id); };

  function nextKind() {
    if (s.stats.served > 15 && rng() < .035) return 'vip';
    const kinds = Math.min(12, 4 + Math.floor(s.stats.bestBlock / 2)), prev = s.line.at(-1);
    let k; do { k = D.CUSTOMERS[Math.floor(rng() * kinds)]; } while (k === prev);
    return k;
  }
  function newCustomer() {
    const farmBlock = isBossBlock() ? s.block - 1 : s.block;
    while (s.line.length < 4) s.line.push(nextKind());
    const k = s.line.shift(), vip = k === 'vip', owned = s.pots.map((p, i) => p.lv && i < g.potSlots() ? i : -1).filter(i => i >= 0);
    s.line.push(nextKind());
    const demand = demandAt(farmBlock) * (.8 + rng() * .4) * (vip ? 4 : 1);
    s.cust = { k, vip, demand, left: demand, crave: owned[Math.floor(rng() * owned.length)] ?? 0 };
    emit('customer', { cust: s.cust });
  }
  function finishCustomer(source, unitPrice) {
    const c = s.cust;
    let tip = c.demand * unitPrice * T.tip * M.tips * (c.vip ? 4 : 1), craved = false;
    if (s.stock[c.crave] >= 1) { s.stock[c.crave] -= 1; tip *= 2; craved = true; }
    earn(tip, '', 'tip'); s.stats.served++;
    let gift = null;
    if (c.vip) { if (rng() < .3) { teeth(1); gift = 'tooth'; } else if (rng() < .25) { s.crates.common++; gift = 'crate'; } }
    emit('served', { cust: c, tip, craved, source, gift });
    if (s.rematch > 0 && isBossBlock() && --s.rematch === 0) emit('rematchready', g.bossInfo());
    if (!isBossBlock()) {
      s.served++;
      if (s.served >= BLOCK_SIZE) {
        s.served = 0; s.block++; s.stats.bestBlock = Math.max(s.stats.bestBlock, s.block);
        emit('block', { block: s.block });
        if (isBossBlock()) emit('bossready', g.bossInfo());
        unlockCheck();
      }
    }
    newCustomer();
  }
  // Sell up to n units. pay multiplies cash only. Returns { units, cash, top }.
  function sell(n, pay, source) {
    let units = 0, cash = 0, top = -1, guard = 0, left = n;
    const order = ranking();
    for (const i of order) {
      while (left > 1e-9 && s.stock[i] > 1e-9) {
        if (s.boss) {
          const need = s.boss.left / g.bossMult(), q = Math.min(left, s.stock[i], need);
          s.stock[i] -= q; left -= q; units += q; cash += q * g.price(i) * pay; if (top < 0) top = i;
          s.boss.left -= q * g.bossMult();
          if (s.boss.left <= s.boss.need * 1e-9) { earn(cash); winBoss(); return { units, cash, top }; }
          continue;
        }
        if (!s.cust) newCustomer();
        let q = Math.min(left, s.stock[i], guard < 40 ? s.cust.left : Infinity);
        s.stock[i] -= q; left -= q; units += q; if (top < 0) top = i;
        cash += q * g.price(i) * pay * (guard < 40 ? 1 : 1 + T.tip);
        if (guard < 40) { s.cust.left -= q; if (s.cust.left <= s.cust.demand * 1e-9) { guard++; finishCustomer(source, g.price(i)); } }
      }
    }
    earn(cash);
    return { units, cash, top };
  }
  g.challenge = () => {
    if (!isBossBlock() || s.boss || s.cop || s.rematch > 0) return false;
    const b = g.bossInfo();
    s.boss = { ...b, left: b.need, t: b.time, intro: T.bossIntro, move: null, moveIn: T.moveFirst, stun: 0, rage: false }; s.hidden = false;
    emit('bossintro', s.boss); return true;
  };
  g.flee = () => { if (s.boss) loseBoss(true); };
  function winBoss() {
    const b = s.boss, first = s.block >= s.stats.bestBlock; s.boss = null;
    const cash = g.flow() * (b.big ? 60 : 30);
    earn(cash, 'gift', 'boss'); s.stats.bosses++;
    const tooth = first ? (b.big ? 5 : 2) : (b.big ? 1 : 0); if (tooth) teeth(tooth);
    let crate = null;
    if (first) crate = b.big ? (s.block % 40 === 0 ? 'epic' : 'rare') : 'common'; else if (rng() < (b.big ? .5 : .2)) crate = 'common';
    if (crate) s.crates[crate]++;
    s.corners[s.block] = s.clock; s.block++; s.served = 0; s.losses = 0; s.rematch = 0; s.stats.bestBlock = Math.max(s.stats.bestBlock, s.block); s.cust = null; newCustomer();
    emit('bosswin', { boss: b, cash, tooth, crate }); emit('block', { block: s.block }); unlockCheck();
  }
  function loseBoss(fled) {
    const b = s.boss, sold = clamp(1 - b.left / b.need, 0, 1), r = g.readiness(); s.boss = null; s.cust = null; s.losses++; s.rematch = fled ? T.rematchFled : T.rematch;
    newCustomer(); emit('bosslose', { boss: b, fled, sold, short: r.supply < r.power ? 'stock' : 'power', times: Math.max(1.1, 1 / Math.max(.05, fled ? r.ratio : sold)), rematch: s.rematch });
  }
  // What to buy to win: best boss power per dollar, or stock per dollar when stock is the problem.
  g.bossTips = (n = 3) => {
    const r = g.readiness(), out = [], add = (kind, i, name, gain) => { const cost = g.cost(kind, i); if (gain > 0 && Number.isFinite(cost)) out.push({ kind, i, name, cost, ok: g.canBuy(kind, i), v: gain / cost }); };
    if (r.supply < r.power) for (let i = 0; i < g.potSlots(); i++) { if (s.pots[i].lv) add('pot', i, D.PRODUCTS[i].name, g.potYield(i) / g.potTime(i) / s.pots[i].lv); }
    else { add('jay', 0, 'Jay', s.tps * g.tapPower() / s.jay); for (let i = 0; i < N; i++) if (g.crewVisible(i)) add('crew', i, D.CREW[i].name, s.crew[i] ? g.crewSell(i) / s.crew[i] : D.CREW[i].sell * M.crew); }
    return out.sort((a, b) => b.v - a.v).slice(0, n);
  };
  const MOVES = [['poach', 'POACHING!'], ['stun', 'TRASH TALK!'], ['swipe', 'STICKY FINGERS!']];
  function bossTick(dt) {
    const b = s.boss; b.t -= dt; if (b.stun > 0) b.stun = Math.max(0, b.stun - dt);
    if (b.t <= 0) return loseBoss(false);
    if (!b.rage && b.left < b.need * .5) { b.rage = true; emit('bossrage', { boss: b }); }
    if (b.move) {
      if ((b.move.t -= dt) > 0) return; const m = b.move; b.move = null; b.moveIn = nextMove(b); let lost = 0;
      if (m.id === 'poach') b.left = Math.min(b.need, b.left + b.need * T.poach); else if (m.id === 'stun') b.stun = T.stun;
      else for (let i = 0; i < N; i++) { const q = s.stock[i] * T.swipe; s.stock[i] -= q; lost += q; }
      emit('bosshit', { move: m, lost });
    } else if ((b.moveIn -= dt) <= 0 && b.t > 3) { const k = MOVES[Math.floor(rng() * MOVES.length)], dur = T.moveTime * (b.big ? .85 : 1); b.move = { id: k[0], name: k[1], t: dur, dur }; emit('bossmove', b.move); }
  }
  const nextMove = b => T.moveGap * (.8 + rng() * .4) * (b.rage ? .65 : 1);
  g.counter = () => {
    const b = s.boss; if (!b?.move) return false; const move = b.move, chunk = Math.min(b.left, b.need * T.counter); b.move = null; b.moveIn = nextMove(b); b.left -= chunk;
    emit('bosscounter', { move, chunk }); if (b.left <= b.need * 1e-9) winBoss(); return true;
  };

  // ---- tapping -----------------------------------------------------------------------------------
  function doTap(auto) {
    if (!g.has('sell')) return { ok: false, reason: 'locked' }; if (s.hidden) return { ok: false, reason: 'hidden' };
    if (s.cop?.phase === 'look') { if (auto) return { ok: false, reason: 'cop' }; bust(); return { ok: false, reason: 'busted' }; }
    if (s.boss?.intro > 0) return { ok: false, reason: 'intro' };
    if (s.boss?.stun > 0) return { ok: false, reason: 'stun' };
    if (!auto) { if (tokens < 1) return { ok: false, reason: 'fast' }; tokens--; tapN++; s.stats.taps++; sinceTap = 0; }
    if (g.bestStock() < 0) { if (s.clock - outNotified > 1) { outNotified = s.clock; emit('stockout', {}); } return { ok: false, reason: 'empty' }; }
    const fever = s.fever > 0, crit = rng() < M.crit;
    const pay = (fever ? T.feverPay * M.fever : 1) * (crit ? M.critMult : 1) * buff('tap');
    const r = sell(g.tapPower() * (fever ? T.feverUnits : 1), pay, 'tap');
    if (crit) s.stats.crits++;
    if (!auto) {
      if (!fever && g.has('hype')) { s.hype = Math.min(1, s.hype + T.hypePerTap * M.hype); if (s.hype >= 1) { s.fever = M.feverTime; s.hype = 1; s.stats.fevers++; emit('fever', { time: s.fever }); } }
      if (g.has('cops')) s.heat = Math.min(1, s.heat + T.heatPerTap * M.cool);
    }
    emit('sell', { ...r, crit, fever, auto });
    return { ok: true, ...r, crit, fever };
  }
  g.tap = () => doTap(false);

  // ---- cops --------------------------------------------------------------------------------------
  g.hide = on => {
    if (!!on === s.hidden) return; if (on && s.boss) return;
    s.hidden = !!on;
  };
  function bust() {
    let lost = 0; for (let i = 0; i < N; i++) { const q = s.stock[i] * .5; s.stock[i] -= q; lost += q; }
    const fine = Math.min(s.cash * .1, g.flow() * 60); s.cash -= fine; s.cop = null; s.heat = 0; s.hidden = false; s.fever = 0; s.hype = 0; s.stats.busted++;
    emit('busted', { lost, fine }); emit('copend', {});
  }
  function copTick(dt) {
    if (!s.cop) {
      if (g.has('cops')) s.heat = Math.min(1, s.heat + T.heatIdle * M.cool * dt);
      if (s.heat >= 1 && !s.boss && sinceTap < 20) { s.cop = { phase: 'warn', t: T.warn, dur: T.lookMin + rng() * (T.lookMax - T.lookMin), hid: 0 }; emit('cop', { phase: 'warn' }); }
      return;
    }
    const c = s.cop; c.t -= dt;
    if (c.phase === 'look' && s.hidden) c.hid += dt;
    if (c.t > 0) return;
    if (c.phase === 'warn') { c.phase = 'look'; c.t = c.dur; emit('cop', { phase: 'look', dur: c.dur }); return; }
    s.cop = null; s.heat = 0;
    if (c.hid >= c.dur * .7) {
      const cash = g.flow() * 25; earn(cash, 'gift', 'smooth'); s.stats.smooth++; addBuff({ id: 'smooth', name: 'SMOOTH CRIMINAL', price: 2 }, 20);
      emit('smooth', { cash });
    }
    s.hidden = false; emit('copend', {});
  }

  // ---- buffs, skills, pigeon ----------------------------------------------------------------------
  function addBuff(b, dur) { s.buffs = s.buffs.filter(x => x.id !== b.id); s.buffs.push({ ...b, dur, until: s.clock + dur }); }
  g.skillInfo = id => { const d = D.SKILLS.find(x => x.id === id), k = s.skills[id] || {}; return { ...d, unlocked: g.has('skills') && s.stats.bestBlock >= d.block, active: Math.max(0, (k.until || 0) - s.clock), wait: Math.max(0, (k.ready || 0) - s.clock) }; };
  g.skill = id => {
    const k = g.skillInfo(id); if (!k.unlocked || k.wait > 0) return false;
    s.skills[id] = { until: s.clock + k.dur, ready: s.clock + k.cd };
    if (id === 'miracle') s.pots.forEach((p, i) => { if (p.lv && i < g.potSlots()) { p.on = true; if (p.t < D.PRODUCTS[i].time) { p.t = D.PRODUCTS[i].time; emit('ripe', { i }); } } });
    if (id === 'lowkey') s.heat = 0;
    emit('skill', { id, dur: k.dur }); return true;
  };
  const schedulePigeon = () => { s.pigeonAt = s.clock + (70 + rng() * 70) * .85 ** perk('feather'); };
  g.pigeonTap = () => {
    if (!s.pigeonGone) return null;
    s.pigeonGone = 0; schedulePigeon(); s.stats.pigeons++;
    let r = rng() * D.PIGEON_BUFFS.reduce((a, b) => a + b.weight, 0), b = D.PIGEON_BUFFS.find(x => (r -= x.weight) < 0) || D.PIGEON_BUFFS[0], cash = 0;
    if (s.stats.pigeons === 1) b = D.PIGEON_BUFFS[1];
    if (b.id === 'tooth' && !g.has('drip')) b = D.PIGEON_BUFFS[0]; // teeth mean nothing yet
    const combo = s.buffs.length > 0 || s.fever > 0; if (combo) { for (const x of s.buffs) { x.until += D.PABLO.combo; x.dur += D.PABLO.combo; } if (s.fever > 0) s.fever = Math.min(M.feverTime, s.fever + D.PABLO.combo); }
    if (b.id === 'rich') { cash = g.flow() * (40 + rng() * 80) + 20; earn(cash, 'gift', 'pigeon'); }
    else if (b.id === 'tooth') teeth(1 + Math.floor(rng() * 3));
    else addBuff({ id: b.id, name: b.name, price: b.price, tap: b.tap, grow: b.grow }, b.dur + (combo ? D.PABLO.combo : 0));
    emit('pigeonbuff', { buff: combo ? { ...b, name: 'COMBO! ' + b.name, text: b.dur ? b.text.replace(b.dur + 's', b.dur + D.PABLO.combo + 's') : b.text } : b, cash, combo }); return b;
  };

  // ---- pots --------------------------------------------------------------------------------------
  function harvest(i, manual) {
    const p = s.pots[i], cap = g.stashCap(i), room = cap - s.stock[i];
    if (room < Math.min(1, cap * .01)) return false;
    const q = Math.min(room, g.potYield(i)); s.stock[i] += q; p.t = 0; p.on = true; s.stats.harvests++;
    emit('harvest', { i, units: q, manual }); return true;
  }
  g.isHot = i => s.hot.includes(i);
  // Put pot i in a hotbar slot. If it already sits in the other slot the two trade places.
  g.setHot = (slot, i) => {
    if ((slot !== 0 && slot !== 1) || !s.pots[i]?.lv || i >= g.potSlots()) return false;
    const other = 1 - slot; if (s.hot[other] === i) s.hot[other] = s.hot[slot]; s.hot[slot] = i; emit('hot', { slot, i }); return true;
  };
  // Fresh seeds are the best plant you own, so they take the weaker hotbar slot.
  function promote(i) { if (g.isHot(i)) return; const v = k => s.pots[k].lv ? D.PRODUCTS[k].value : 0; g.setHot(v(s.hot[0]) <= v(s.hot[1]) ? 0 : 1, i); }
  g.tapPot = i => {
    const p = s.pots[i]; if (!p || !p.lv || i >= g.potSlots()) return null;
    if (!p.on) { p.on = true; p.t = 0; s.stats.planted++; emit('plant', { i }); return 'plant'; }
    const dur = D.PRODUCTS[i].time;
    if (p.t >= dur) { if (harvest(i, true)) return 'harvest'; emit('full', { i }); return 'full'; }
    if (!g.isHot(i)) { emit('slow', { i }); return 'slow'; }
    if (p.dark > 0) { emit('indark', { i }); return 'dark'; }
    p.t += Math.max(.25, dur * .05); emit('grow', { i });
    if (p.t >= dur) { p.t = dur; emit('ripe', { i }); }
    return 'grow';
  };
  // ---- lamps -------------------------------------------------------------------------------------
  g.hold = false;
  const hasLamp = i => g.has('crank') && s.pots[i]?.lv >= D.LAMP.lv && g.isHot(i) && i < g.potSlots(), brim = i => s.stock[i] >= g.stashCap(i) * D.LAMP.full;
  const coolTime = () => D.LAMP.cool * M.lampCool, darkRate = t => s.pots.reduce((a, p, i) => a + (p.lv && p.dark > 0 ? g.potYield(i) / g.potTime(i) * Math.min(1, p.dark / t) : 0), 0);
  g.lamp = i => { if (!hasLamp(i)) return null; const p = s.pots[i]; return { on: p.crank, heat: p.heat, warn: p.crank && p.heat >= D.LAMP.warn, left: p.crank ? (1 - p.heat) * D.LAMP.heat : 0, cool: clamp(p.cool / coolTime(), 0, 1), dark: p.dark, mult: M.lampMult }; };
  // The bonus is added to other growth bonuses, not multiplied with them: x3 of the plant's own speed, whatever else is running.
  const lampSpeed = () => (M.lampMult - 1) * M.grow, lit = p => p.crank && !g.hold;
  g.boost = i => { const p = s.pots[i]; return p.dark > 0 ? 0 : lit(p) ? 1 + lampSpeed() / g.growSpeed() : 1; };
  g.prodNow = () => s.pots.reduce((a, p, i) => a + (p.lv ? g.potYield(i) / g.potTime(i) * g.boost(i) : 0), 0);
  function lampOff(i, why) { const p = s.pots[i]; if (!p.crank) return; const heat = p.heat; p.cool = Math.min(coolTime(), 1 + 3 * heat * D.LAMP.heat); p.crank = false; p.heat = 0; emit('lampoff', { i, why, heat }); }
  g.coolLamps = (why = 'away') => { for (let i = 0; i < N; i++) lampOff(i, why); };
  g.crank = i => {
    if (!hasLamp(i)) return null; const p = s.pots[i]; if (p.crank) { lampOff(i, 'tap'); return 'off'; }
    if (s.boss || s.cop) return 'busy'; if (p.dark > 0) return 'dark'; if (p.cool > 0) return 'cooling'; if (brim(i)) return 'full';
    p.crank = true; p.heat = 0; p.on = true; s.stats.cranks++; emit('lampon', { i }); return 'on';
  };
  function lampTick(i, dt) {
    const p = s.pots[i]; if (p.dark > 0) { p.dark = Math.max(0, p.dark - dt); if (!p.dark) emit('lampfix', { i }); return; }
    if (p.cool > 0) p.cool = Math.max(0, p.cool - dt); if (!p.crank) return;
    if (!hasLamp(i)) return lampOff(i, 'moved'); if (s.boss) return lampOff(i, 'boss'); if (s.cop) return lampOff(i, 'cop'); if (brim(i)) return lampOff(i, 'full');
    if (g.hold) { if (p.heat >= D.LAMP.warn) lampOff(i, 'away'); return; } // never comes back from a card with half a second to go
    if (!g.tended(i) && p.t >= D.PRODUCTS[i].time) return; // ripe and waiting for a hand: nothing grows, nothing heats up
    const was = p.heat; p.heat += dt / D.LAMP.heat; if (was < D.LAMP.warn && p.heat >= D.LAMP.warn) emit('lampwarn', { i });
    if (p.heat >= 1) { p.crank = false; p.heat = 0; p.cool = 0; p.dark = D.LAMP.dark; s.stats.pops++; if (g.has('cops')) s.heat = Math.min(1, s.heat + D.LAMP.police * M.cool); emit('lamppop', { i }); }
  }
  function potTick(dt) {
    const base = g.growSpeed();
    for (let i = 0; i < Math.min(N, g.potSlots()); i++) {
      const p = s.pots[i]; if (!p.lv) continue; lampTick(i, dt); if (p.dark > 0) continue; const rate = g.tended(i), speed = base + (lit(p) ? lampSpeed() : 0); if (!p.on) { if (!rate) continue; p.on = true; }
      const dur = D.PRODUCTS[i].time, was = p.t; if (was < dur || rate) p.t += dt * speed;
      if (p.t >= dur) {
        if (p.auto) { const n = Math.floor(p.t / dur); if (harvest(i, false)) { if (n > 1) s.stock[i] = Math.min(g.stashCap(i), s.stock[i] + g.potYield(i) * (n - 1)); } else p.t = dur; }
        else { if (was < dur) emit('ripe', { i }); if (!rate) p.t = dur; else if (p.t >= dur / rate && !harvest(i, false)) p.t = dur / rate; } // a helper lets it sit ripe for a while first
      }
    }
  }

  // ---- buying ------------------------------------------------------------------------------------
  const track = { jay: () => [D.JAY, s.jay], pot: i => [D.PRODUCTS[i], s.pots[i].lv], crew: i => [D.CREW[i], s.crew[i]] };
  g.cost = (kind, i = 0, n = 1) => {
    if (track[kind]) { const [d, lv] = track[kind](i); return Math.ceil(geo(d.cost, d.growth, lv - (kind === 'jay' ? 1 : 0), n)); }
    if (kind === 'auto') return Math.ceil(D.PRODUCTS[i].cost * T.autoCost);
    if (kind === 'rig') return s.pots[i].rig < D.RIGS.length ? Math.ceil(D.PRODUCTS[i].cost * D.RIGS[s.pots[i].rig].cost) : Infinity;
    if (kind === 'up') return D.UPGRADES.find(u => u.id === i).cost;
    if (kind === 'hideout') return D.HIDEOUTS[s.hideout + 1]?.cost ?? Infinity;
    if (kind === 'lab') return [Infinity, 150e3, 5e6][s.lab] ?? Infinity;
    return Infinity;
  };
  g.maxBuy = (kind, i = 0) => {
    const [d, lv] = track[kind](i), base = d.cost * d.growth ** (lv - (kind === 'jay' ? 1 : 0));
    let n = Math.max(0, Math.floor(Math.log(s.cash * (d.growth - 1) / base + 1) / Math.log(d.growth)));
    while (n > 0 && g.cost(kind, i, n) > s.cash) n--; while (n < 5000 && g.cost(kind, i, n + 1) <= s.cash) n++;
    return n;
  };
  g.crewVisible = i => s.crew[i] > 0 || (g.has('crew') && s.stats.bestBlock >= D.CREW[i].block);
  g.upVisible = u => { if (!g.has('ups') || s.ups.includes(u.id)) return false; const [k, i, lv] = u.need; return (k === 'cranks' ? s.stats.cranks : k === 'jay' ? s.jay : k === 'pot' ? s.pots[i].lv : s.crew[i]) >= lv; };
  g.upgrades = () => D.UPGRADES.filter(g.upVisible).sort((a, b) => a.cost - b.cost);
  g.canBuy = (kind, i = 0, n = 1) => {
    if (n < 1 || s.cash < g.cost(kind, i, n)) return false;
    if (kind === 'pot') return i ? i < g.potSlots() && g.has('seeds') && s.pots[i - 1].lv > 0 : g.has('grow');
    if (kind === 'jay') return g.has('jay');
    if (kind === 'crew') return g.crewVisible(i);
    if (kind === 'auto') return g.has('auto') && s.pots[i].lv > 0 && !s.pots[i].auto;
    if (kind === 'rig') return s.pots[i].lv > 0 && !s.pots[i].auto && rigReady(i);
    if (kind === 'up') return g.upVisible(D.UPGRADES.find(u => u.id === i));
    if (kind === 'hideout') return g.has('home') && !!D.HIDEOUTS[s.hideout + 1] && s.block >= D.HIDEOUTS[s.hideout + 1].block;
    return true;
  };
  const rigReady = i => { const r = D.RIGS[s.pots[i].rig]; return !!r && g.has('rig') && s.stats.harvests >= (r.harvests || 0); };
  // The one automation step worth showing: the cheapest next one, or the full grower as soon as it can be paid.
  g.helperOffer = () => {
    let best = null;
    for (let i = 0; i < g.potSlots(); i++) {
      const p = s.pots[i]; if (!p.lv || p.auto) continue; const rig = rigReady(i), auto = g.has('auto'); if (!rig && !auto) continue;
      const kind = auto && (!rig || s.cash >= g.cost('auto', i)) ? 'auto' : 'rig', cost = g.cost(kind, i); if (!best || cost < best.cost) best = { kind, i, cost, def: kind === 'rig' ? D.RIGS[p.rig] : null };
    }
    return best;
  };
  g.buy = (kind, i = 0, n = 1) => {
    if (n === 'max') n = Math.max(1, g.maxBuy(kind, i));
    if (!g.canBuy(kind, i, n)) return false;
    s.cash = Math.max(0, s.cash - g.cost(kind, i, n));
    if (track[kind]) {
      const before = track[kind](i)[1];
      if (kind === 'jay') s.jay += n; else if (kind === 'pot') { s.pots[i].lv += n; if (!before) { s.pots[i].on = true; s.pots[i].t = 0; promote(i); } } else s.crew[i] += n;
      recompute(); emit('buy', { kind, i, n, first: before === 0 });
      const hit = D.MILESTONES.filter(x => before < x && before + n >= x);
      if (hit.length) emit('milestone', { kind, i, lv: hit[hit.length - 1], mult: 2 ** hit.length });
      return true;
    }
    if (kind === 'auto') { s.pots[i].auto = true; s.pots[i].on = true; }
    if (kind === 'rig') { s.pots[i].rig++; s.pots[i].on = true; }
    if (kind === 'up') s.ups.push(i);
    if (kind === 'lab') s.lab++;
    if (kind === 'hideout') { s.hideout++; s.stats.bestHideout = Math.max(s.stats.bestHideout, s.hideout); }
    recompute(); emit('buy', { kind, i, n: 1, first: true });
    if (kind === 'hideout') emit('unlock', { kind: 'hideout', hideout: D.HIDEOUTS[s.hideout] });
    return true;
  };
  function unlockCheck() {
    if (s.block !== s.stats.bestBlock) return;
    const sk = D.SKILLS.find(k => k.block === s.block); if (sk) emit('unlock', { kind: 'skill', skill: sk });
    const ing = D.INGREDIENTS.filter(k => k.block === s.block); if (ing.length && g.labOpen()) emit('unlock', { kind: 'ingredient', ings: ing });
    if (s.block === T.prestigeBlock) emit('unlock', { kind: 'prestige' });
  }

  // ---- lab ---------------------------------------------------------------------------------------
  g.labOpen = () => g.has('lab'); g.marketOpen = () => g.has('market');
  g.ingUnlocked = id => s.stats.bestBlock >= D.INGREDIENTS.find(x => x.id === id).block;
  g.cookCost = p => Math.ceil(Math.max(D.PRODUCTS[p].cost * 2, g.flow() * 30));
  const mixKey = (p, ings) => p + ':' + [...ings].sort().join('+');
  g.previewMix = (p, ings) => {
    const key = mixKey(p, ings), sorted = [...ings].sort(), rec = D.RECIPES.find(r => r.ing.length === sorted.length && r.ing.every(x => sorted.includes(x)));
    const defs = sorted.map(id => D.INGREDIENTS.find(x => x.id === id)), aff = ings.includes(D.AFFINITY[p]);
    const mult = 1 + defs.reduce((a, d) => a + d.val, 0) + (rec ? rec.bonus : 0) + (aff ? .4 : 0);
    const name = rec ? rec.name : [...defs.map(d => d.fx)].slice(0, 2).join(' ') + ' ' + D.PRODUCTS[p].name.split(' ').pop();
    return { key, known: s.found.includes(key), mult, name, recipe: rec || null, affinity: aff, fx: defs.map(d => d.fx) };
  };
  g.cook = (p, ings, q = .5) => {
    ings = [...new Set(ings)]; const cost = g.cookCost(p);
    if (!g.labOpen() || !s.pots[p]?.lv || !ings.length || ings.length > s.lab || !ings.every(g.ingUnlocked) || s.cash < cost) return null;
    s.cash -= cost; s.stats.cooks++;
    const m = g.previewMix(p, ings), isNew = !m.known, mult = m.mult * (1 + .2 * clamp(q, 0, 1)); let secret = false;
    if (isNew) { s.found.push(m.key); if (s.found.length % 3 === 0) teeth(1); }
    if (m.recipe && !s.secrets.includes(m.recipe.id)) { s.secrets.push(m.recipe.id); secret = true; teeth(5); }
    const old = s.mix[p]; const better = !old || mult >= old.mult;
    const res = { ...m, mult, q, isNew, secret, better, product: p, ing: ings };
    if (better) s.mix[p] = { ing: ings, mult, name: m.name, recipe: m.recipe?.id || null };
    recompute(); emit('mix', res); return res;
  };

  // ---- market ------------------------------------------------------------------------------------
  g.dumpValue = i => Math.floor(s.stock[i]) * g.price(i) * s.market[i].m;
  g.dump = i => {
    const v = g.dumpValue(i); if (!g.marketOpen() || v <= 0) return 0;
    const q = Math.floor(s.stock[i]), m = s.market[i]; s.stock[i] -= q; const full = q / g.stashCap(i);
    earn(v, 'gift', 'dump'); m.m *= 1 - .55 * full; m.until = Math.min(m.until, s.clock); s.stats.dumps++; emit('dump', { i, units: q, cash: v, mult: m.m }); return v;
  };
  function marketTick() {
    if (!g.marketOpen() || s.clock < s.marketAt) return; s.marketAt = s.clock + 4;
    s.market.forEach(m => { const target = m.until > s.clock ? m.base : .8; m.m = clamp(m.m + (target - m.m) * .13 + (rng() - .5) * .16 * m.m, .12, 5); m.hist.push(+m.m.toFixed(3)); if (m.hist.length > 40) m.hist.shift(); });
    if (s.clock >= s.newsAt) {
      s.newsAt = s.clock + 70 + rng() * 70; const own = s.pots.map((p, i) => p.lv ? i : -1).filter(i => i >= 0); if (!own.length) return;
      const i = own[Math.floor(rng() * own.length)], n = D.NEWS[Math.floor(rng() * D.NEWS.length)], m = s.market[i];
      m.base = n.lo + rng() * (n.hi - n.lo); m.until = s.clock + 40; m.m += (m.base - m.m) * .6;
      s.news = { i, up: m.base > 1, text: n.text.replace('{p}', D.PRODUCTS[i].name), at: s.clock }; emit('news', s.news);
    }
  }

  // ---- drip --------------------------------------------------------------------------------------
  g.openCrate = type => {
    if (!(s.crates[type] > 0)) return null; s.crates[type]--;
    const c = D.CRATES[type], out = [], luck = 1 + .15 * perk('luck');
    for (let k = 0; k < c.items; k++) {
      let r = rng(), rarity = 'common'; const o = { legend: c.odds.legend * luck, epic: c.odds.epic * luck, rare: c.odds.rare };
      for (const q of ['legend', 'epic', 'rare']) if ((r -= o[q]) < 0) { rarity = q; break; }
      if (rarity === 'common' && !c.odds.common) rarity = 'rare';
      const pool = D.GEAR.filter(x => x.rarity === rarity), it = pool[Math.floor(rng() * pool.length)], before = gearLevel(it.id);
      s.gear[it.id] = (s.gear[it.id] || 0) + 1; if (!s.equip[it.slot]) s.equip[it.slot] = it.id;
      out.push({ item: it, isNew: !before, lv: gearLevel(it.id), up: gearLevel(it.id) > before });
    }
    recompute(); emit('crate', { type, items: out }); return out;
  };
  g.equip = id => { const it = D.GEAR.find(x => x.id === id); if (!it || !s.gear[id]) return false; if (s.equip[it.slot] === id) delete s.equip[it.slot]; else s.equip[it.slot] = id; recompute(); emit('gear', { id }); return true; };
  g.shop = id => {
    const x = D.TOOTH_SHOP.find(q => q.id === id); if (!x || s.teeth < x.cost) return false; s.teeth -= x.cost;
    if (x.crate) s.crates[x.crate]++; if (x.warp) earn(g.flow() * x.warp, 'gift'); if (x.reset) { s.heat = 0; for (const k in s.skills) s.skills[k].ready = 0; }
    return true;
  };

  // ---- quests, achievements, daily ----------------------------------------------------------------
  g.value = k => {
    if (k in s.stats && k !== 'bestBlock') return s.stats[k];
    if (k === 'block' || k === 'bestBlock') return s.stats.bestBlock; if (k === 'hideout') return s.stats.bestHideout; if (k === 'jay') return s.jay;
    if (k.startsWith('pot')) return s.pots[+k.slice(3)].lv; if (k === 'crewKinds') return s.crew.filter(Boolean).length;
    if (k.startsWith('crew')) return s.crew[+k.slice(4)]; if (k === 'autos') return s.pots.filter(p => p.auto).length; if (k === 'lamps') return s.hot.filter(i => s.pots[i].lv >= D.LAMP.lv).length;
    if (k === 'mixes') return s.found.length; if (k === 'secrets') return s.secrets.length; if (k === 'gearKinds') return Object.keys(s.gear).length; if (k === 'lifetime') return s.lifetime;
    return 0;
  };
  const SIDE = [['served', 'Serve {n} customers', 60, 8], ['harvests', 'Harvest {n} plants', 60, 5], ['taps', 'Make {n} taps', 300, 1], ['fevers', 'Hit FEVER {n} times', 2, 0], ['pigeons', 'Catch Pablo {n} times', 2, 0], ['crits', 'Land {n} BIG SALES', 15, 1], ['dumps', 'Dump {n} stashes', 3, 0]];
  function rollSide() { const [stat, text, n, k] = SIDE[Math.floor(rng() * SIDE.length)], q = Math.round(n * (1 + k * .1 * rng() * 5)); s.side = { stat, n: q, from: g.value(stat), text: text.replace('{n}', q), cash: 300, tooth: 2 }; }
  g.quest = () => {
    const m = D.QUESTS[s.quest]; if (!m && !s.side) rollSide(); const q = m || s.side, have = Math.max(0, g.value(q.stat) - (m ? 0 : q.from));
    return { ...q, have: Math.min(have, q.n), done: have >= q.n, main: !!m, cashValue: q.cash ? Math.max(q.cash, g.flow() * (m ? 20 : q.cash)) : 0 };
  };
  let questFlag = false;
  g.claimQuest = () => {
    const q = g.quest(); if (!q.done) return null; questFlag = false;
    if (q.main) s.quest++; else rollSide();
    if (q.cashValue) earn(q.cashValue, 'gift', 'quest'); if (q.tooth) teeth(q.tooth); if (q.crate) s.crates[q.crate]++;
    emit('questclaim', q); return q;
  };
  function achTick() {
    for (const a of D.ACHIEVEMENTS) { let t = s.ach[a.id] || 0; const v = g.value(a.stat); if (t < a.tiers.length && v >= a.tiers[t]) { s.ach[a.id] = t + 1; teeth(1); recompute(); emit('achieve', { a, tier: t + 1 }); } }
    if (!g.has('goals')) return; const q = g.quest(); if (q.done && !questFlag) { questFlag = true; emit('quest', q); }
  }
  const dayNo = () => { const d = new Date(now()); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
  g.dailyInfo = () => { const d = dayNo(), ready = d > s.daily.day, kept = d - s.daily.day <= 1; return { ready, index: (kept || !ready ? s.daily.streak : 0) % 7, streak: s.daily.streak }; };
  g.claimDaily = () => { const i = g.dailyInfo(); if (!i.ready) return null; const r = D.DAILY[i.index]; s.daily = { day: dayNo(), streak: i.index + 1 }; if (r.tooth) teeth(r.tooth); if (r.crate) s.crates[r.crate]++; emit('daily', r); return r; };

  // ---- prestige ---------------------------------------------------------------------------------
  g.canPrestige = () => g.has('skip') && s.block >= T.prestigeBlock;
  g.prestigeGain = (b = s.block) => b < T.prestigeBlock ? 0 : Math.floor(6 * 1.075 ** (b - T.prestigeBlock) + (b - T.prestigeBlock) * .8);
  g.prestige = () => {
    const gain = g.prestigeGain(); if (!gain) return 0;
    s.cities.push(s.block); s.orders = []; const mix = perk('memory') ? s.mix : null; Object.assign(s, freshRun(s.perks)); if (mix) s.mix = mix;
    s.cred += gain; s.credTotal += gain; s.stats.prestiges++; s.pots[0].on = true; s.market.forEach(m => { m.m = .8; m.until = 0; });
    s.stats.bestBlock = Math.max(s.stats.bestBlock, s.block);
    recent = 0; bucket = 0; recompute(); newCustomer(); emit('prestige', { gain }); return gain;
  };
  g.perkCost = id => { const p = D.PERKS.find(x => x.id === id), lv = perk(id); return lv >= p.max ? Infinity : Math.ceil(p.cost * p.growth ** lv); };
  g.buyPerk = id => { const c = g.perkCost(id); if (s.cred < c) return false; s.cred -= c; s.perks[id] = perk(id) + 1; if (id === 'auto') s.pots.slice(0, s.perks.auto).forEach(p => { p.auto = true; if (p.lv) p.on = true; }); recompute(); emit('buy', { kind: 'perk', i: id, n: 1 }); return true; };

  // ---- time -------------------------------------------------------------------------------------
  let slow = 0;
  g.tick = dt => {
    if (!(dt > 0)) return; dt = Math.min(dt, 5);
    s.clock += dt; s.stats.playtime += dt; s.time = now(); sinceTap += dt; tokens = Math.min(6, tokens + dt * T.tapCap);
    if (sinceTap < 1.5) { tapWin += dt; if (tapWin >= 5) { s.tps = clamp(s.tps + (tapN / tapWin - s.tps) * .25, 2, T.tapCap); tapWin = 0; tapN = 0; } } else { tapWin = 0; tapN = 0; }
    if (!s.cust && !s.boss && g.has('sell')) newCustomer();
    for (const b of s.buffs) if (b.until <= s.clock) emit('buffend', b);
    if (s.buffs.length) s.buffs = s.buffs.filter(b => b.until > s.clock);
    for (const k of D.SKILLS) { const x = s.skills[k.id]; if (x && x.until && x.until <= s.clock) { x.until = 0; emit('skillend', { id: k.id }); } }
    potTick(dt);
    if (skillOn('flash')) { flash += dt * 15; while (flash >= 1) { flash--; doTap(true); } } else flash = 0;
    if (s.cop?.phase !== 'look' && !(s.boss?.intro > 0 || s.boss?.stun > 0)) { const rate = g.crewRate(); if (rate > 0) { const r = sell(rate * dt, 1, 'crew'); crewAcc.cash += r.cash; crewAcc.units += r.units; } }
    crewAcc.t += dt; if (crewAcc.t > .5) { if (crewAcc.cash > 0) emit('crewsell', { cash: crewAcc.cash, units: crewAcc.units }); crewAcc = { cash: 0, units: 0, t: 0 }; }
    if (s.boss?.intro > 0) { s.boss.intro -= dt; if (s.boss.intro <= 0) { s.boss.intro = 0; emit('boss', s.boss); } }
    else if (s.boss) bossTick(dt);
    if (s.fever > 0) { s.fever -= dt; s.hype = clamp(s.fever / M.feverTime, 0, 1); if (s.fever <= 0) { s.fever = 0; s.hype = 0; emit('feverend', {}); } }
    else if (sinceTap > .8) s.hype = Math.max(0, s.hype - T.hypeDecay * dt);
    copTick(dt); marketTick();
    if (s.clock >= s.pigeonAt && !s.pigeonGone && g.has('pigeon')) { s.pigeonGone = s.clock + 11; emit('pigeon', {}); }
    if (s.pigeonGone && s.clock > s.pigeonGone) { s.pigeonGone = 0; schedulePigeon(); emit('pigeongone', {}); }
    const k = Math.min(1, dt / 5); const raw = bucket / dt; recent += (raw - recent) * k; bucket = 0;
// Sustained earning rate (one-minute average, buffs stripped): the yardstick for every "N seconds of income" reward.
    s.peak += (raw / buff('price') / (skillOn('party') ? 3 : 1) / (s.fever > 0 ? 3 : 1) / Math.max(1, buff('tap') / 3) - s.peak) * Math.min(1, dt / 60);
    slow += dt; if (slow > .25) { slow = 0; achTick(); featureTick(); orderTick(); const st = g.storyReady(); if (st && st !== storyFlag) { storyFlag = st; emit('story', { id: st }); } if (s.settings.autoBoss && isBossBlock() && !s.boss && !s.cop && g.readiness().ratio > 1.15 && g.crewRate() * g.bossMult() * g.bossInfo().time > g.bossInfo().need) g.challenge(); }
  };
  g.addIntro = () => { s.intro = true; };

  // ---- saves and offline ------------------------------------------------------------------------
  g.serialize = () => { s.time = now(); return JSON.stringify(s); };
  g.offlineHours = () => T.offlineHours + 2 * perk('night'); g.offlineRate = () => T.offlineRate + .1 * perk('night');
  g.offlineFor = sec => { const t = clamp(sec, 0, g.offlineHours() * 3600); return { seconds: sec, counted: t, cash: g.idleIncome() * t * g.offlineRate() }; };
  g.applyOffline = sec => {
    if (!(sec > 60)) return null; const o = g.offlineFor(sec); s.clock += sec; g.coolLamps(); for (const p of s.pots) { p.cool = 0; p.dark = 0; }
    s.pots.forEach((p, i) => { if (p.lv && p.on && i < g.potSlots()) p.t = D.PRODUCTS[i].time; if (p.lv && g.tended(i) && g.crewRate() < g.prodRate(true)) s.stock[i] = Math.max(s.stock[i], g.stashCap(i) * .9); });
    schedulePigeon(); g.offline = o.cash > 0 ? o : null; return g.offline;
  };
  g.collectOffline = (mult = 1) => { const o = g.offline; if (!o) return 0; g.offline = null; earn(o.cash * mult, 'gift'); return o.cash * mult; };

  recompute();
  g.offline = null;
  if (loaded) {
    if (g.has('auto') && !g.has('rig')) s.open.push('rig'); // saves from before the helpers: no card for something they are past
    // Saves from before the story existed: open everything they had earned and mark those scenes as seen.
    if (!loaded.open.length) { for (const f of D.FEATURES) if (met(f)) s.open.push(f.id); for (const x of D.STORY) if (met(x)) s.seen.push(x.id); for (let b = 5; b < s.block; b += 5) s.corners[b] ??= s.clock; g.legacy = s.stats.served > 20; }
    s.buffs = s.buffs.filter(b => b.until > s.clock); g.applyOffline((now() - loaded.time) / 1000);
  }
  g.debug = { recompute, earn, teeth, newCustomer, openAll() { s.open = D.FEATURES.map(f => f.id); s.seen = D.STORY.map(x => x.id); if (!s.cust) newCustomer(); } };
  return g;
}
function safeParse(x) { try { return JSON.parse(x); } catch { return null; } }

const SUFFIX = ['', 'K', 'M', 'B', 'T'];
export function fmt(n, digits = 3) {
  if (!Number.isFinite(n)) return '∞'; if (n < 0) return '-' + fmt(-n, digits);
  if (n < 1000) return n < 10 && n % 1 > .05 ? n.toFixed(1) : String(Math.floor(n + 1e-9));
  let e = Math.floor(Math.log10(n) / 3 + 1e-12); let v = n / 1000 ** e; if (v >= 999.5) { v /= 1000; e++; }
  const suf = e < SUFFIX.length ? SUFFIX[e] : String.fromCharCode(97 + Math.floor((e - 5) / 26) % 26) + String.fromCharCode(97 + (e - 5) % 26);
  return v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2).slice(0, digits + 1).replace(/\.$/, '') + suf;
}
export const money = n => '$' + fmt(n);
export const time = t => t >= 3600 ? `${Math.floor(t / 3600)}h ${Math.floor(t % 3600 / 60)}m` : t >= 60 ? `${Math.floor(t / 60)}m ${Math.floor(t % 60)}s` : `${Math.ceil(t)}s`;
