// EMPIRE tab: the next home, skipping town, perks, trophies, stats. Sections appear as the game opens them.
import { el, q, text, html, cls, show, fill, bar, svg, has, button, press, segments, floater, bump } from './dom.js';
import { fmt, money, time, T } from '../engine.js';
import { HIDEOUTS, DISTRICTS, FEATURES, PERKS, ACHIEVEMENTS, RECIPES, GEAR } from '../data.js';

const art = (kind, id) => has(kind + id) ? svg(kind + id, kind === 'bg_' ? 'bg' : 'hm') : ''; // homes without art yet simply show less
export const scenery = id => `<div class="scenery">${art('bg_', id) || '<i class="dusk"></i>'}${art('home_', id) || svg('ic_hideout', 'hm')}</div>`;
const TICON = { taps: 'ic_tap', served: 'ic_crew', harvests: 'ic_grow', earned: 'ic_cash', bosses: 'ic_skull', crits: 'ic_crit', fevers: 'ic_hype', pigeons: 'pablo', smooth: 'box_flap', busted: 'siren', dumps: 'ic_market', mixes: 'ic_lab', secrets: 'ic_star', gear: 'ic_drip', block: 'ic_empire', prestiges: 'ic_cred' };

export function createEmpire(ui, kit) {
  const { game, s, sfx, hap } = ui; let view = 'home', hKey = '', sel = null;
  const head = el('mhead under'), seg = segments([['home', 'HOME'], ['perks', 'PERKS'], ['goals', 'TROPHIES'], ['stats', 'STATS']], v => { view = v; body.scrollTop = 0; update(); }, 'mseg'); head.append(seg);
  const body = el('list mlist em'), home = el('em-home'), perks = el(''), goals = el(''), stats = el('em-stats'); body.append(home, perks, goals, stats);
  // --- the next home: one big card worth wanting
  const card = el('em-card', `<div class="em-pic"></div><div class="em-t"><b></b><span></span></div><div class="em-gain"></div><div class="em-req"><div class="em-boss"></div><div class="em-cash">${bar('gold')}<em></em></div></div>`), pic = q(card, '.em-pic'), nm = q(card, '.em-t b'), blurb = q(card, '.em-t span'), gain = q(card, '.em-gain'), bossR = q(card, '.em-boss'), cashR = q(card, '.em-cash'), cashBar = q(cashR, '.bar i'), cashT = q(cashR, 'em'), reqs = q(card, '.em-req');
  const mv = kit.buyBtn('movein', { tap: () => {
    const h = HIDEOUTS[s.hideout + 1]; if (!h) return; if (game.buy('hideout')) { sfx('buy_big'); hap('heavy'); return; }
    kit.deny(mv, s.block < h.block ? { icon: 'ic_skull', title: `BEAT ${bossOf(h).toUpperCase()} FIRST`, text: `They run Block ${h.block - 1}. You are on Block ${s.block}.` } : null);
  } }); reqs.append(mv); home.append(card);
  const bossOf = h => DISTRICTS[Math.floor((h.block - 2) / 10) % DISTRICTS.length].bossName;
  const skip = kit.row({ icon: 'ic_skip', name: 'Skip Town', c: 'skipr', detail(m) { m.append(el('mblurb', 'New city, same box. Cash, plants, crew and homes start over. Street Cred, gear, teeth, recipes and trophies stay.')); } });
  const skB = kit.buyBtn('skipb', { tap: () => game.canPrestige() ? ui.confirmSkip() : kit.deny(skB, { icon: 'ic_lock', title: `REACH BLOCK ${T.prestigeBlock}`, text: 'Then start over with permanent Street Cred.' }) }); skip._zone.after(skB); home.append(skip);
  // --- perks
  const cred = el('em-line', `${svg('ic_cred')}<b></b><span></span>`), cN = q(cred, 'b'), cT = q(cred, 'span'); perks.append(cred);
  const pN = PERKS.map(p => { const n = kit.row({ icon: p.icon, name: p.name, c: 'perk2', detail(m) { m.append(el('mblurb', `${p.text}. Goes up to level ${p.max}, and you keep it in every city.`)); } }); text(n._st, p.text); n._d = p; n._b = kit.buyBtn('cred2', { tap: () => { if (game.buyPerk(p.id)) { sfx('buy_big'); hap('medium'); floater(n, 'LEVEL UP!', 'mil'); bump(n._ic); update(); } else kit.deny(n._b, s.credTotal ? null : { icon: 'ic_cred', title: 'NEED STREET CRED', text: 'Skip town to earn it.' }); } }); n._zone.after(n._b); perks.append(n); return n; });
  // --- trophies: a grid of progress, details in the line above it
  const tl = el('em-line'), tI = el('', '', 'i'), tB = el('', '', 'b'), tS = el('', '', 'span'), sumMax = ACHIEVEMENTS.reduce((a, b) => a + b.tiers.length, 0), grid = el('em-grid'); tl.append(tI, tB, tS); goals.append(tl, grid);
  const aN = ACHIEVEMENTS.map(a => { const n = press(el('em-a', `${svg(TICON[a.id])}<b></b>${bar('gold')}`), { tap: () => { sel = sel === a.id ? null : a.id; body.scrollTo({ top: 0, behavior: 'smooth' }); update(); } }); n._a = a; n._t = q(n, 'b'); n._bar = q(n, '.bar i'); grid.append(n); return n; });
  // --- stats
  const lab = () => game.has('lab'), drip = () => game.has('drip'), sKeys = [['Time hustling', () => time(s.stats.playtime)], ['Lifetime cash', () => money(s.lifetime)], ['This city', () => money(s.runEarned), () => s.stats.prestiges], ['Customers served', () => fmt(s.stats.served)], ['Taps', () => fmt(s.stats.taps)], ['BIG SALES', () => fmt(s.stats.crits)], ['Furthest block', () => s.stats.bestBlock], ['Bosses beaten', () => s.stats.bosses], ['Fevers', () => s.stats.fevers], ['Pigeons caught', () => s.stats.pigeons, () => game.has('pigeon')], ['Hid from 5-0', () => s.stats.smooth], ['Busted', () => s.stats.busted], ['Phone orders', () => fmt(s.stats.orders), () => game.has('phone')], ['Mixes found', () => s.found.length, lab], ['Secret recipes', () => `${s.secrets.length}/${RECIPES.length}`, lab], ['Gear found', () => `${Object.keys(s.gear).length}/${GEAR.length}`, drip], ['Towns skipped', () => s.stats.prestiges, () => s.stats.prestiges], ['Price bonus', () => 'x' + fmt(game.priceMult())]];
  const stN = sKeys.map(([k, f, on]) => { const n = el('em-st', `<span>${k}</span><b></b>`); n._get = f; n._on = on; n._b = q(n, 'b'); stats.append(n); return n; });

  const open = { home: () => true, perks: () => game.has('skip') || s.credTotal > 0, goals: () => game.has('trophies'), stats: () => game.has('trophies') };
  function update() {
    for (const k in open) show(seg.item(k), open[k]()); if (!open[view]()) view = 'home'; const tabs = open.perks() || open.goals(); show(head, tabs && !body.hidden); cls(home, 'solo', !tabs); cls(home, 'pair', game.has('skip'));
    seg.set(view); show(home, view === 'home'); show(perks, view === 'perks'); show(goals, view === 'goals'); show(stats, view === 'stats'); seg.dot('perks', open.perks() && view !== 'perks' && perkDot()); seg.dot('home', view !== 'home' && homeDot());
    if (view === 'home') {
      const h = HIDEOUTS[s.hideout + 1], cur = HIDEOUTS[s.hideout];
      if (hKey !== cur.id) { hKey = cur.id; html(pic, scenery((h || cur).id)); text(nm, h ? h.name : cur.name); text(blurb, (h || cur).blurb); const f = h && FEATURES.find(x => x.need[0] === 'hideout' && x.need[1] === s.hideout + 1 && x.say && !game.has(x.id));
        html(gain, h ? `${h.pots > cur.pots ? `<i>${svg('ic_grow')}+1 pot</i>` : ''}<i>${svg('ic_cash')}Prices x${T.hideoutPrice}</i>${f ? `<i>${svg(f.icon)}${f.say[0][0] + f.say[0].slice(1).toLowerCase()}</i>` : ''}` : ''); }
      show(reqs, !!h); show(gain, !!h); cls(card, 'top', !h); if (h) { const ok = s.block >= h.block, rich = s.cash >= h.cost; html(bossR, `${svg(ok ? 'ic_check' : 'ic_skull')}<b>${ok ? bossOf(h) + ' is out' : 'Beat ' + bossOf(h)}</b>`); cls(bossR, 'ok', ok); fill(cashBar, s.cash / h.cost); text(cashT, rich ? 'You can afford it' : `${Math.floor(s.cash / h.cost * 100)}% saved`); mv.set(money(h.cost), ok && rich, 'MOVE IN'); cls(mv, 'glow', ok && rich); }
      const sk = game.has('skip'); show(skip, sk); if (sk) { const can = game.canPrestige(), g = game.prestigeGain(); text(skip._st, can ? `+${g * 10}% prices, forever` : `Block ${s.block} of ${T.prestigeBlock}`); skB.set(can ? `${svg('ic_cred')}+${fmt(g)}` : 'LOCKED', can, can ? 'GAIN' : ''); cls(skB, 'glow', can && g >= Math.max(8, s.credTotal * .5)); }
    } else if (view === 'perks') {
      text(cN, `${fmt(s.cred)} Street Cred`); text(cT, s.credTotal ? `+${fmt(s.credTotal * 10)}% prices` : 'from skipping town');
      for (const n of pN) { const p = n._d, lv = s.perks[p.id] || 0, c = game.perkCost(p.id), max = lv >= p.max; text(n._lv, lv ? 'LV ' + lv : ''); n._b.set(max ? 'MAX' : `${svg('ic_cred')}${fmt(c)}`, !max && s.cred >= c); cls(n._b, 'maxed', max); }
    } else if (view === 'goals') {
      const got = Object.values(s.ach).reduce((a, b) => a + b, 0), pick = sel && ACHIEVEMENTS.find(a => a.id === sel); cls(tl, 'two', !!pick);
      if (pick) { const t = s.ach[pick.id] || 0, v = game.value(pick.stat), f = pick.money ? money : fmt; html(tI, svg('ic_trophy')); text(tB, pick.name); text(tS, t >= pick.tiers.length ? 'All done. Legend.' : `${pick.text}: ${f(v)} / ${f(pick.tiers[t])}`); }
      else { html(tI, svg('ic_trophy')); text(tB, `${got}/${sumMax} trophies`); text(tS, `+${got * 2}% prices`); }
      for (const n of aN) { const a = n._a, t = s.ach[a.id] || 0, m = a.tiers.length, v = game.value(a.stat); text(n._t, `${t}/${m}`); fill(n._bar, t >= m ? 1 : v / a.tiers[t]); cls(n, 'fin', t >= m); cls(n, 'zero', !t); cls(n, 'sel', sel === a.id); }
    } else for (const n of stN) { const on = !n._on || !!n._on(); show(n, on); if (on) text(n._b, String(n._get())); }
  }
  const perkDot = () => s.cred > 0 && PERKS.some(p => (s.perks[p.id] || 0) < p.max && s.cred >= game.perkCost(p.id)), homeDot = () => game.canBuy('hideout') || (game.canPrestige() && s.stats.prestiges === 0);
  return { id: 'empire', head, body, update, dot: () => perkDot() || homeDot(), target: st => st === 'hideout' ? mv : st === 'prestiges' && game.has('skip') ? skB : null, setView: v => { view = open[v]?.() ? v : 'home'; body.scrollTop = 0; update(); } };
}
