// DRIP tab: wearables, crates, tooth shop.
import { el, q, text, html, cls, show, svg, has, button, press, segments, bump, anim, confetti, RAYS } from './dom.js';
import { fmt, money } from '../engine.js';
import { GEAR, SLOTS, RARITY, STAT_NAMES, CRATES, TOOTH_SHOP } from '../data.js';

const ORDER = ['legend', 'epic', 'rare', 'common'], TYPES = ['common', 'rare', 'epic', 'legend'];
const LAYER = ['fit', 'feet', 'neck', 'face', 'head'];
export const wear = (s, pose = 'jay_idle') => `<div class="doll">${svg(pose)}${LAYER.filter(k => s.equip[k] && has('gear_' + s.equip[k])).map(k => svg('gear_' + s.equip[k])).join('')}</div>`;
const pct = v => `+${v * 100 < 10 ? +(v * 100).toFixed(1) : Math.round(v * 100)}%`;

export function createDrip(ui, kit) {
  const { game, s, sfx, hap } = ui; let view = 'fit', sel = null, dKey = '', busy = false;
  const head = el('ph'), seg = segments([['fit', 'OUTFIT'], ['crates', 'CRATES'], ['shop', 'TOOTH SHOP']], v => { view = v; body.scrollTop = 0; update(); }); head.append(seg);
  const body = el('list drip');
  // outfit
  const fit = el('fitv'), left = el('mirror', `<div class="dollw"></div><div class="slotc"></div>`), dollW = q(left, '.dollw'), slotC = q(left, '.slotc'), right = el('wardrobe'), info = el('ginfo'), grid = el('ggrid'); right.append(info, grid); fit.append(left, right);
  const slotN = SLOTS.map(([id, name]) => { const n = press(el('gs'), { tap: () => { const e = s.equip[id]; if (e) { sel = e; update(); } else ui.toast({ icon: 'ic_drip', title: name + ' SLOT', text: 'Open crates to find something for it.' }); } }); n._id = id; n._n = name; slotC.append(n); return n; });
  const gN = [...GEAR].sort((a, b) => ORDER.indexOf(a.rarity) - ORDER.indexOf(b.rarity)).map(g => { const n = press(el('gi r-' + g.rarity, `${svg('icon_gear_' + g.id)}<b></b><em>${svg('ic_check')}</em>`), { sfx: false, tap: () => {
    if (!s.gear[g.id]) { sfx('click'); sel = g.id; update(); return; }
    if (sel === g.id || s.equip[g.slot] !== g.id) { game.equip(g.id); sfx('pop'); hap('light'); anim(dollW, [{ transform: 'scale(1.08,.94)' }, { transform: 'none' }], 300); } else sfx('click'); sel = g.id; bump(n, 1.12); update();
  } }); n._g = g; n._l = q(n, 'b'); grid.append(n); return n; });
  // crates
  const cr = el('cratev'), daily = el('row dailyr', `<div class="ico">${svg('ic_gift')}</div><div class="inf"><div class="nm">Daily drop</div><div class="st">Free loot is waiting</div></div>`); daily.append(button('buy can', '<span class="ct">OPEN</span>', { tap: () => ui.daily() }));
  const cN = TYPES.map(t => { const c = CRATES[t], n = el('cratec r-' + t, `<div class="art">${svg('crate_' + t)}<b class="cnt"></b></div><div class="nm">${c.name}</div><small>${c.items} item${c.items > 1 ? 's' : ''} · ${t === 'legend' ? '20%' : (c.odds.legend * 100).toFixed(1) + '%'} legendary</small>`); n._b = button('buy', '<span class="ct">OPEN</span>', { sfx: false, tap: () => { if (s.crates[t] > 0) openCrate(t); else { kit.deny(n._b, { icon: 'crate_' + t, title: `NO ${c.name.toUpperCase()}`, text: t === 'common' ? 'Beat rivals and serve VIPs to earn one.' : 'Beat bosses or buy one in the Tooth Shop.' }); } } }); n.append(n._b); n._c = q(n, '.cnt'); cr.append(n); return n; });
  cr.prepend(daily);
  // tooth shop
  const shop = el('shopv'), sN = TOOTH_SHOP.map(x => { const n = el('row shopr', `<div class="ico">${svg(x.crate ? 'crate_' + x.crate : x.warp ? 'ic_clock' : 'ic_cash')}</div><div class="inf"><div class="nm">${x.name}</div><div class="st"></div></div>`); n._s = q(n, '.st'); n._b = button('buy tooth', `<span class="ct">${svg('ic_tooth')}${x.cost}</span>`, { sfx: false, tap: () => {
    const gain = x.warp ? game.flow() * x.warp : 0; if (!game.shop(x.id)) return kit.deny(n._b, { icon: 'ic_tooth', title: 'NOT ENOUGH TEETH', text: 'Bosses, quests and trophies drop them.' });
    hap('medium'); sfx(x.warp ? 'cash_big' : 'buy_big'); bump(n._b); if (x.crate) openCrate(x.crate); else ui.toast({ icon: x.warp ? 'ic_cash' : 'ic_check', title: x.warp ? '+' + money(gain) : 'ALL CLEAR', text: x.warp ? 'Two hours, just like that.' : 'Skills ready. 5-0 looked the other way.', kind: 'good' }); update();
  } }); n.append(n._b); n._x = x; shop.append(n); return n; });
  body.append(fit, cr, shop);

  function update() {
    seg.set(view); show(fit, view === 'fit'); show(cr, view === 'crates'); show(shop, view === 'shop'); seg.dot('crates', TYPES.some(t => s.crates[t] > 0) || ui.dailyReady());
    if (view === 'fit') {
      const k = JSON.stringify([s.equip]); if (k !== dKey) { dKey = k; html(dollW, wear(s)); }
      for (const n of slotN) { const e = s.equip[n._id], g = e && GEAR.find(x => x.id === e); html(n, g ? svg('icon_gear_' + e) : `<small>${n._n}</small>`); n.className = 'gs' + (g ? ' r-' + g.rarity : ''); }
      for (const n of gN) { const g = n._g, lv = game.gearLevel(g.id); cls(n, 'none', !lv); text(n._l, lv ? 'LV ' + lv : ''); cls(n, 'worn', s.equip[g.slot] === g.id); cls(n, 'sel', sel === g.id); }
      const g = GEAR.find(x => x.id === sel) || GEAR.find(x => s.equip[x.slot] === x.id), own = Object.keys(s.gear).length;
      if (!g) html(info, `<b>${own}/${GEAR.length} COLLECTED</b><span>Open crates. Get dressed. Look dangerous.</span>`);
      else { const lv = game.gearLevel(g.id), n = s.gear[g.id] || 0; html(info, lv ? `<b style="color:${RARITY[g.rarity].color}">${g.name}</b><span>${pct(g.val * lv)} ${STAT_NAMES[g.stat]} · ${n}/${2 ** lv} to LV ${lv + 1}</span>` : `<b style="color:${RARITY[g.rarity].color}">${g.name}</b><span>${RARITY[g.rarity].name}. Not found yet. ${pct(g.val)} ${STAT_NAMES[g.stat]}</span>`); }
    } else if (view === 'crates') { show(daily, ui.dailyReady()); cN.forEach((n, i) => { const c = s.crates[TYPES[i]]; text(n._c, 'x' + c); cls(n, 'none', !c); cls(n._b, 'can', c > 0); cls(n._b, 'glow', c > 0); }); }
    else sN.forEach(n => { cls(n._b, 'can', s.teeth >= n._x.cost); text(n._s, n._x.warp ? `${n._x.text} (${money(game.flow() * n._x.warp)})` : n._x.text); });
  }
  // --- the opening ceremony
  function openCrate(type) {
    if (busy) return; busy = true; const items = game.openCrate(type); if (!items) { busy = false; return; }
    const best = items.reduce((a, b) => ORDER.indexOf(b.item.rarity) < ORDER.indexOf(a) ? b.item.rarity : a, 'common');
    const c = el('opening', `${RAYS}<div class="ribbon"><span>${CRATES[type].name.toUpperCase()}</span></div><div class="box">${svg('crate_' + type)}</div><div class="cards n${items.length}"></div><p class="tapto">Tap to bust it open</p>`), boxN = q(c, '.box'), cards = q(c, '.cards'), tapto = q(c, '.tapto');
    let step = 0, timers = [], idx = 0; const later = (f, ms) => timers.push(setTimeout(f, ms));
    const m = ui.modal(c, { cls: 'full', closable: true, onClose: () => { timers.forEach(clearTimeout); busy = false; ui.update(); }, tapAnywhere: advance });
    const shk = () => { if (step) return; sfx('crate_shake'); hap('light'); anim(boxN, [0, -9, 8, -10, 9, -5, 0].map((r, i) => ({ transform: `rotate(${r}deg) scale(${1 + i * .012})` })), 420, { easing: 'linear' }); };
    shk(); later(shk, 620); later(shk, 1240); later(burst, 1800);
    function burst() {
      if (step) return; step = 1; timers.forEach(clearTimeout); timers = []; sfx('crate_open'); hap('heavy'); html(boxN, svg(`crate_${type}_open`)); c.classList.add('open', 'b-' + best); anim(boxN, [{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 420); confetti(c, best === 'legend' ? 46 : 22);
      for (const it of items) { const g = it.item, n = el('gcard r-' + g.rarity, `<div class="in"><div class="bk">${svg('ic_drip')}</div><div class="fr"><i>${RARITY[g.rarity].name}</i>${svg('icon_gear_' + g.id)}<b>${g.name}</b><small>${pct(g.val * it.lv)} ${STAT_NAMES[g.stat]}</small><em class="${it.isNew ? 'new' : ''}">${it.isNew ? 'NEW!' : it.up ? 'LEVEL ' + it.lv + '!' : '+1 COPY'}</em></div></div>`); cards.append(n); anim(n, [{ transform: 'translateY(120px) scale(.2)' }, { transform: 'none' }], 380, { delay: cards.children.length * 70, fill: 'backwards' }); }
      text(tapto, 'Tap to reveal'); later(flip, 650);
    }
    function flip() {
      if (idx >= items.length) return finish(); const it = items[idx], n = cards.children[idx++]; n.classList.add('up'); const r = it.item.rarity;
      sfx(r === 'legend' ? 'legend' : r === 'epic' || r === 'rare' ? 'rare' : 'pop'); hap(r === 'legend' ? 'heavy' : 'light'); if (r === 'legend' || r === 'epic') confetti(n, r === 'legend' ? 40 : 18); if (idx < items.length) later(flip, r === 'legend' ? 1000 : 600); else later(finish, 450);
    }
    function finish() {
      if (step === 2) return; step = 2; timers.forEach(clearTimeout); show(tapto, false); const f = el('btns'); f.append(button('big green', '<span>SWEET!</span>', { tap: () => m.close() }));
      if (s.crates[type] > 0) f.append(button('big magenta', `<span>OPEN NEXT (${s.crates[type]})</span>`, { tap: () => { m.close(); openCrate(type); } })); c.append(f); anim(f, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260);
    }
    function advance() { if (!step) burst(); else if (step === 1) { timers.forEach(clearTimeout); timers = []; while (idx < items.length) cards.children[idx++].classList.add('up'); if (best === 'legend') sfx('legend'); else sfx('pop'); finish(); } }
  }
  return { id: 'drip', head, body, update, dot: () => TYPES.some(t => s.crates[t] > 0) || ui.dailyReady(), target: () => null, setView: v => { view = v; update(); }, openCrate };
}
