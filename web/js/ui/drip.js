// DRIP tab: wearables, crates, tooth shop.
import { el, q, text, html, cls, show, svg, has, button, press, segments, bump, anim, confetti, RAYS } from './dom.js';
import { money } from '../engine.js';
import { GEAR, SLOTS, RARITY, STAT_NAMES, CRATES, TOOTH_SHOP } from '../data.js';

const ORDER = ['legend', 'epic', 'rare', 'common'], TYPES = ['common', 'rare', 'epic', 'legend'];
const LAYER = ['fit', 'feet', 'neck', 'face', 'head'];
export const wear = (s, pose = 'jay_idle') => `<div class="doll">${svg(pose)}${LAYER.filter(k => s.equip[k] && has('gear_' + s.equip[k])).map(k => svg('gear_' + s.equip[k])).join('')}</div>`;
const pct = v => `+${v * 100 < 10 ? +(v * 100).toFixed(1) : Math.round(v * 100)}%`;

export function createDrip(ui, kit) {
  const { game, s, sfx, hap } = ui; let view = 'fit', slot = null, sel = null, dKey = '', busy = false;
  const head = el('mhead under'), seg = segments([['fit', 'OUTFIT'], ['crates', 'CRATES']], v => { view = v; body.scrollTop = 0; update(); }, 'mseg'); head.append(seg);
  const body = el('list mlist drip2');
  // outfit: Jay, five slots, and only what you own for the chosen one
  const fit = el('dr-fit'), dollW = el('dr-doll'), right = el('dr-r'), slots = el('dr-slots'), info = el('dr-info', '<b></b><span></span>'), inB = q(info, 'b'), inT = q(info, 'span'), items = el('dr-items'), none = press(el('dr-none', 'Nothing for this spot yet. Go bust open a crate.'), { tap: () => { view = 'crates'; update(); } }); right.append(slots, info, items, none); fit.append(dollW, right);
  const GHOST = { head: 'cap', face: 'shades', neck: 'goldchain', fit: 'puffer', feet: 'kicks' };
  const sN = SLOTS.map(([id]) => { const n = press(el('dr-s'), { tap: () => { slot = id; sel = s.equip[id] || null; update(); } }); n._id = id; slots.append(n); return n; });
  const gN = [...GEAR].sort((a, b) => ORDER.indexOf(a.rarity) - ORDER.indexOf(b.rarity)).map(g => { const n = press(el('dr-i r-' + g.rarity, `${svg('icon_gear_' + g.id)}<b></b><em>${svg('ic_check')}</em>`), { sfx: false, tap: () => {
    game.equip(g.id); sfx('pop'); hap('light'); anim(dollW, [{ transform: 'scale(1.06,.95)' }, { transform: 'none' }], 300); sel = g.id; bump(n, 1.1); update();
  } }); n._g = g; n._l = q(n, 'b'); items.append(n); return n; });
  // crates and the tooth shop are the same shelf: open what you have, buy what you don't
  const cr = el('dr-crates'), daily = kit.row({ icon: 'ic_gift', name: 'Daily drop', c: 'dailyr2' }), dB = kit.buyBtn('', { tap: () => ui.daily() }); text(daily._st, 'Free loot is waiting'); dB.set('OPEN', true); daily._zone.after(dB); cr.append(daily);
  const cell = (c, icon, name, tap) => { const n = el('dr-c ' + c, `<div class="art">${svg(icon)}<b class="cnt2" hidden></b></div><div class="mn"><span>${name}</span></div><small></small>`); n._b = kit.buyBtn('', { tap: () => tap(n) }); n.append(n._b); n._c = q(n, '.cnt2'); n._c._v = false; n._t = q(n, 'small'); cr.append(n); return n; };
  const tooth = x => `${svg('ic_tooth')}${x.cost}`, broke = n => kit.deny(n._b, { icon: 'ic_tooth', title: 'NOT ENOUGH TEETH', text: 'Bosses, goals and trophies drop them.' }); let openedAt = -1e9;
  const cN = TYPES.map(t => { const x = TOOTH_SHOP.find(y => y.crate === t), n = cell('r-' + t, 'crate_' + t, CRATES[t].name, n => {
    if (s.crates[t] > 0) return openCrate(t); if (performance.now() - openedAt < 900) return; // the button just turned from OPEN into a price
    if (!x) return kit.deny(n._b, { icon: 'crate_' + t, title: 'NO ' + CRATES[t].name.toUpperCase(), text: 'Beat rivals and serve VIPs to earn one.' }); if (!game.shop(x.id)) return broke(n); hap('medium'); sfx('buy_big'); openCrate(t);
  }); n._x = x; n._k = t; text(n._t, `${CRATES[t].items} item${CRATES[t].items > 1 ? 's' : ''}`); return n; });
  const xN = TOOTH_SHOP.filter(x => !x.crate).map(x => { const n = cell('r-shop', x.warp ? 'ic_clock' : 'ic_cash', x.name, n => { const gain = x.warp ? game.flow() * x.warp : 0; if (!game.shop(x.id)) return broke(n); hap('medium'); sfx(x.warp ? 'cash_big' : 'buy_big'); bump(n._b); ui.toast({ icon: x.warp ? 'ic_cash' : 'ic_check', title: x.warp ? '+' + money(gain) : 'ALL CLEAR', text: x.warp ? 'Two hours, just like that.' : 'Skills ready. 5-0 looked the other way.', kind: 'good' }); update(); }); n._x = x; return n; });
  body.append(fit, cr);

  function update() {
    const crateDot = TYPES.some(t => s.crates[t] > 0) || ui.dailyReady(); seg.set(view); show(fit, view === 'fit'); show(cr, view === 'crates'); seg.dot('crates', crateDot);
    if (view === 'fit') {
      const k = JSON.stringify(s.equip); if (k !== dKey) { dKey = k; html(dollW, wear(s)); }
      if (!slot) slot = SLOTS.find(([id]) => s.equip[id])?.[0] || SLOTS.find(([id]) => GEAR.some(g => g.slot === id && s.gear[g.id]))?.[0] || 'head';
      const mine = id => GEAR.filter(g => g.slot === id && s.gear[g.id]).length;
      for (const n of sN) { const w = s.equip[n._id]; html(n, svg('icon_gear_' + (w || GHOST[n._id]))); cls(n, 'empty', !w); cls(n, 'sel', slot === n._id); const r = w ? GEAR.find(g => g.id === w).rarity : ''; if (n._r !== r) { n._r = r; n.className = n.className.replace(/ r-\w+/, '') + (r ? ' r-' + r : ''); } }
      const have = mine(slot), all = GEAR.filter(g => g.slot === slot).length, name = SLOTS.find(x => x[0] === slot)[1].toUpperCase();
      for (const n of gN) { const g = n._g, lv = game.gearLevel(g.id); show(n, g.slot === slot && lv > 0); if (g.slot !== slot || !lv) continue; text(n._l, 'LV ' + lv); cls(n, 'worn', s.equip[slot] === g.id); }
      show(items, have > 0); show(none, !have); const g = GEAR.find(x => x.id === sel && x.slot === slot && s.gear[x.id]) || GEAR.find(x => x.id === s.equip[slot]);
      if (g) { const lv = game.gearLevel(g.id); text(inB, g.name); inB.style.color = RARITY[g.rarity].color; text(inT, `${pct(g.val * lv)} ${STAT_NAMES[g.stat]} · ${s.gear[g.id]}/${2 ** lv} to LV ${lv + 1}`); } else { text(inB, name); inB.style.color = ''; text(inT, `${have}/${all} found`); }
    } else {
      show(daily, ui.dailyReady()); cN.forEach(n => { const c = s.crates[n._k]; show(n, c > 0 || !!n._x); text(n._c, 'x' + c); show(n._c, c > 0); if (c > 0) n._b.set('OPEN', true); else if (n._x) n._b.set(tooth(n._x), s.teeth >= n._x.cost); cls(n._b, 'tooth2', !c); cls(n._b, 'glow', c > 0); });
      xN.forEach(n => { n._b.set(tooth(n._x), s.teeth >= n._x.cost); cls(n._b, 'tooth2', true); text(n._t, n._x.warp ? `2h: ${money(game.flow() * n._x.warp)}` : 'Skills ready'); });
    }
  }
  // --- the opening ceremony
  function openCrate(type) {
    if (busy) return; busy = true; const items = game.openCrate(type); if (!items) { busy = false; return; }
    const best = items.reduce((a, b) => ORDER.indexOf(b.item.rarity) < ORDER.indexOf(a) ? b.item.rarity : a, 'common');
    const c = el('opening', `${RAYS}<div class="ribbon"><span>${CRATES[type].name.toUpperCase()}</span></div><div class="box">${svg('crate_' + type)}</div><div class="cards n${items.length}"></div><p class="tapto">Tap to bust it open</p>`), boxN = q(c, '.box'), cards = q(c, '.cards'), tapto = q(c, '.tapto');
    let step = 0, timers = [], idx = 0; const later = (f, ms) => timers.push(setTimeout(f, ms));
    const m = ui.modal(c, { cls: 'full', closable: true, onClose: () => { timers.forEach(clearTimeout); busy = false; openedAt = performance.now(); ui.update(); }, tapAnywhere: advance });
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
      if (s.crates[type] > 0) f.append(button('big magenta', `<span>NEXT (${s.crates[type]})</span>`, { tap: () => { m.close(); openCrate(type); } })); c.append(f); anim(f, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260);
    }
    function advance() { if (!step) burst(); else if (step === 1) { timers.forEach(clearTimeout); timers = []; while (idx < items.length) cards.children[idx++].classList.add('up'); if (best === 'legend') sfx('legend'); else sfx('pop'); finish(); } }
  }
  return { id: 'drip', head, body, update, dot: () => TYPES.some(t => s.crates[t] > 0) || ui.dailyReady(), target: () => null, setView: v => { view = v === 'shop' ? 'crates' : v; body.scrollTop = 0; update(); }, openCrate };
}
