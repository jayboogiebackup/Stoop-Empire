// EMPIRE tab: hideouts, skipping town, perks, trophies, stats.
import { el, q, text, html, cls, show, fill, bar, svg, button, segments, floater, bump } from './dom.js';
import { fmt, money, time, T } from '../engine.js';
import { HIDEOUTS, PERKS, ACHIEVEMENTS, PRODUCTS, RECIPES, GEAR } from '../data.js';

export const scenery = id => `<div class="scenery">${svg('bg_' + id, 'bg')}${svg('home_' + id, 'hm')}</div>`;
export function createEmpire(ui, kit) {
  const { game, s, sfx, hap } = ui; let view = 'home', hKey = '';
  const head = el('ph'), seg = segments([['home', 'HOME'], ['perks', 'PERKS'], ['goals', 'TROPHIES'], ['stats', 'STATS']], v => { view = v; body.scrollTop = 0; update(); }); head.append(seg);
  const body = el('list empire'), home = el('homev'), perks = el('perkv'), goals = el('goalv'), stats = el('statv'); body.append(home, perks, goals, stats);
  // next hideout
  const card = el('move', `<div class="pic"></div><div class="mi"><small class="up">NEXT HIDEOUT</small><div class="nm"></div><div class="gain"></div><div class="req"></div></div>`), pic = q(card, '.pic'), nm = q(card, '.nm'), gain = q(card, '.gain'), req = q(card, '.req');
  const mv = button('buy move', '<small>MOVE IN</small><span class="ct"></span>', { sfx: false, tap: () => {
    const h = HIDEOUTS[s.hideout + 1]; if (!h) return; if (game.buy('hideout')) { sfx('buy_big'); hap('heavy'); return; }
    kit.deny(mv, s.block < h.block ? { icon: 'ic_lock', title: `REACH BLOCK ${h.block}`, text: `You are on Block ${s.block}.` } : null);
  } }), mvC = q(mv, '.ct'); card.append(mv);
  const skip = el('skip', `<div class="ico">${svg('ic_cred')}</div><div class="mi"><div class="nm">Skip Town</div><div class="tx"></div>${bar('mag')}</div>`), skB = button('buy skipb', '<small></small><span class="ct"></span>', { sfx: false, tap: () => game.canPrestige() ? ui.confirmSkip() : kit.deny(skB, { icon: 'ic_lock', title: `REACH BLOCK ${T.prestigeBlock}`, text: 'Then start over with permanent Street Cred.' }) }); skip.append(skB);
  const skT = q(skip, '.tx'), skBar = q(skip, '.bar i'), skS = q(skB, 'small'), skC = q(skB, '.ct');
  const ladder = el('ladder'); home.append(card, skip, el('sect', '<b>YOUR CLIMB</b>'), ladder);
  const lad = HIDEOUTS.map(h => { const n = el('lad', `${svg('home_' + h.id)}<small>${h.name.replace(/^(The|Private|Cardboard|Overpass) /, '')}</small>`); ladder.append(n); return n; });
  // perks
  const credB = el('credbar', `${svg('ic_cred')}<div><b></b><span></span></div>`), cN = q(credB, 'b'), cT = q(credB, 'span'); perks.append(credB);
  const pN = PERKS.map(p => { const n = el('row perk', `<div class="ico">${svg(p.icon)}<b class="lv"></b></div><div class="inf"><div class="nm">${p.name}</div><div class="st">${p.text}</div></div>`); n._lv = q(n, '.lv'); n._p = null; n._d = p; n._b = button('buy cred', '<span class="ct"></span>', { sfx: false, tap: () => { if (game.buyPerk(p.id)) { sfx('buy_big'); hap('medium'); floater(n, 'LEVEL UP!', 'mil'); bump(q(n, '.ico')); update(); } else kit.deny(n._b, s.credTotal ? null : { icon: 'ic_cred', title: 'NEED STREET CRED', text: `Skip town after Block ${T.prestigeBlock} to earn it.` }); } }); n._c = q(n._b, '.ct'); n.append(n._b); perks.append(n); return n; });
  // trophies
  const gHead = el('sect', '<b></b><span></span>'); goals.append(gHead); const sumMax = ACHIEVEMENTS.reduce((a, b) => a + b.tiers.length, 0);
  const aN = ACHIEVEMENTS.map(a => { const n = el('row ach', `<div class="ico">${svg('ic_trophy')}</div><div class="inf"><div class="nm">${a.name}</div><div class="st"></div>${bar('gold')}</div><div class="stars">${a.tiers.map(() => `<i>${svg('ic_star')}</i>`).join('')}</div>`); n._a = a; n._s = q(n, '.st'); n._f = null; n._bar = q(n, '.bar i'); n._st = [...n.querySelectorAll('.stars i')]; goals.append(n); return n; });
  const sKeys = [['Time hustling', () => time(s.stats.playtime)], ['Lifetime cash', () => money(s.lifetime)], ['This city', () => money(s.runEarned)], ['Customers served', () => fmt(s.stats.served)], ['Taps', () => fmt(s.stats.taps)], ['BIG SALES', () => fmt(s.stats.crits)], ['Furthest block', () => s.stats.bestBlock], ['Rivals beaten', () => s.stats.bosses], ['Fevers', () => s.stats.fevers], ['Pigeons caught', () => s.stats.pigeons], ['Hid from 5-0', () => s.stats.smooth], ['Busted', () => s.stats.busted], ['Mixes found', () => s.found.length], ['Secret recipes', () => `${s.secrets.length}/${RECIPES.length}`], ['Gear found', () => `${Object.keys(s.gear).length}/${GEAR.length}`], ['Towns skipped', () => s.stats.prestiges], ['Price bonus', () => 'x' + fmt(game.priceMult())], ['Tap power', () => fmt(game.tapPower())], ['Crew speed', () => fmt(game.crewRate()) + '/s'], ['Grow speed', () => fmt(game.prodRate()) + '/s']];
  const stN = sKeys.map(([k, f]) => { const n = el('stt', `<span>${k}</span><b></b>`); n._v = f; n._b = q(n, 'b'); stats.append(n); return n; });

  function update() {
    seg.set(view); show(home, view === 'home'); show(perks, view === 'perks'); show(goals, view === 'goals'); show(stats, view === 'stats'); seg.dot('perks', perkDot()); seg.dot('home', homeDot());
    if (view === 'home') {
      const h = HIDEOUTS[s.hideout + 1], cur = HIDEOUTS[s.hideout], k = String(s.hideout);
      if (k !== hKey) { hKey = k; html(pic, scenery((h || cur).id)); text(nm, h ? h.name : cur.name); text(q(card, '.up'), h ? 'NEXT HIDEOUT' : 'TOP OF THE WORLD'); html(gain, h ? `${h.pots > cur.pots ? `<i>${svg('ic_grow')}+1 pot</i>` : ''}<i>${svg('ic_cash')}Prices x${T.hideoutPrice}</i>${s.hideout === 0 ? `<i>${svg('ic_market')}Market</i>` : s.hideout === 1 ? `<i>${svg('ic_lab')}Lab</i>` : ''}` : `<i>${cur.blurb}</i>`); lad.forEach((n, i) => { cls(n, 'got', i <= s.hideout); cls(n, 'cur', i === s.hideout); cls(n, 'next', i === s.hideout + 1); }); }
      show(mv, !!h); if (h) { const ok = s.block >= h.block; html(req, `<i class="${ok ? 'ok' : ''}">${svg(ok ? 'ic_check' : 'ic_lock')}Block ${h.block}</i>`); text(mvC, money(h.cost)); cls(mv, 'can', ok && s.cash >= h.cost); cls(mv, 'glow', ok && s.cash >= h.cost); } else html(req, '');
      const can = game.canPrestige(), g = game.prestigeGain(); show(skip, s.stats.bestBlock >= 10 || s.credTotal > 0); text(skT, can ? `Start over with +${g * 10}% prices, forever.` : `Reach Block ${T.prestigeBlock} to restart richer.`); fill(skBar, s.block / T.prestigeBlock); show(skBar.parentNode, !can); text(skS, can ? 'GAIN' : 'BLOCK'); html(skC, can ? `${svg('ic_cred')}${fmt(g)}` : `${s.block}/${T.prestigeBlock}`); cls(skB, 'can', can); cls(skB, 'glow', can && g >= Math.max(8, s.credTotal * .5));
    } else if (view === 'perks') {
      text(cN, `${fmt(s.cred)} STREET CRED`); text(cT, s.credTotal ? `Lifetime ${fmt(s.credTotal)}: all prices +${fmt(s.credTotal * 10)}%` : 'Earned by skipping town. Never lost.');
      for (const n of pN) { const p = n._d, lv = s.perks[p.id] || 0, c = game.perkCost(p.id), max = lv >= p.max; text(n._lv, lv ? `${lv}` : ''); show(n._lv, lv > 0); html(n._c, max ? 'MAX' : `${svg('ic_cred')}${fmt(c)}`); cls(n._b, 'can', !max && s.cred >= c); cls(n._b, 'maxed', max); }
    } else if (view === 'goals') {
      const got = Object.values(s.ach).reduce((a, b) => a + b, 0); text(q(gHead, 'b'), `${got}/${sumMax} TROPHIES`); text(q(gHead, 'span'), `+${got * 2}% prices`);
      for (const n of aN) { const a = n._a, t = s.ach[a.id] || 0, v = game.value(a.stat), goal = a.tiers[Math.min(t, a.tiers.length - 1)], f = a.money ? money : fmt; text(n._s, t >= a.tiers.length ? 'All done. Legend.' : `${a.text}: ${f(v)} / ${f(goal)}`); fill(n._bar, v / goal); n._st.forEach((x, i) => cls(x, 'on', i < t)); cls(n, 'fin', t >= a.tiers.length); }
    } else for (const n of stN) text(n._b, String(n._v()));
  }
  const perkDot = () => s.cred > 0 && PERKS.some(p => s.cred >= game.perkCost(p.id)), homeDot = () => game.canBuy('hideout') || (game.canPrestige() && s.stats.prestiges === 0);
  return { id: 'empire', head, body, update, dot: () => perkDot() || homeDot(), target: st => st === 'hideout' ? mv : st === 'prestiges' ? skB : null, setView: v => { view = v; body.scrollTop = 0; update(); } };
}
