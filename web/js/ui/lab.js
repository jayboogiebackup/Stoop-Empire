// LAB tab: pick a product, throw nonsense in the pot, stir, discover.
import { el, q, text, html, cls, show, fill, svg, button, press, segments, bump, shake, confetti, RAYS } from './dom.js';
import { money } from '../engine.js';
import { PRODUCTS, INGREDIENTS, RECIPES } from '../data.js';

const INK = '#1d1030';
const CAULDRON = `<svg viewBox="0 0 300 250"><g stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">
<path d="M78 226l-14 18M222 226l14 18" stroke-width="16"/><path d="M22 84h-8a12 12 0 0 0-12 12v18a22 22 0 0 0 22 22h10M278 84h8a12 12 0 0 1 12 12v18a22 22 0 0 1-22 22h-10" fill="none" stroke-width="14"/>
<path d="M20 74c-8 96 40 162 130 162s138-66 130-162z" fill="#4b4766"/><path d="M196 226c58-24 88-80 84-152h-34c4 66-14 118-50 152z" fill="#322e4b" stroke="none"/><path d="M42 112c2 40 16 70 38 90" fill="none" stroke="#8d88b3" stroke-width="10"/>
<ellipse cx="150" cy="74" rx="138" ry="52" fill="#6a658c"/><ellipse class="liq" cx="150" cy="76" rx="116" ry="39"/></g></svg>`;
const SPOON = `<svg viewBox="0 0 60 190"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M22 8h16v118H22z" fill="#c98a4b"/><path d="M31 12h7v110h-7z" fill="#a0652d" stroke="none"/><ellipse cx="30" cy="150" rx="25" ry="32" fill="#c98a4b"/><path d="M22 8h16v118H22z" fill="none"/></g></svg>`;

export function createLab(ui, kit) {
  const { game, s, sfx, hap } = ui; let view = 'cook', prod = 0, picked = [], stirring = null, bookProd = 0;
  const head = el('ph'), seg = segments([['cook', 'COOK'], ['book', 'RECIPES']], v => { view = v; sync(); }); head.append(seg);
  const slots = el('slots'); head.append(slots);
  const body = el('list lab'), cook = el('cookv'), book = el('bookv'); body.append(cook, book);
  // cook view
  const shelfP = el('hs prods'), pBtns = PRODUCTS.map((d, i) => { const n = press(el('pb', `${svg('bag_' + d.id)}<b></b>`), { tap: () => { prod = i; sync(); } }); n.style.setProperty('--ac', d.color); n._m = q(n, 'b'); shelfP.append(n); return n; });
  const grid = el('ings'), iBtns = INGREDIENTS.map(d => { const n = press(el('ing', `<div>${svg('ing_' + d.id)}</div><small>${({ gummies: 'Gummies', pickle: 'Pickles', moonrock: 'Moon Rock', bubblegum: 'Gum' }[d.id] || d.name.split(' ').pop())}</small><em>${svg('ic_lock')}<span>BLOCK ${d.block}</span></em>`), { sfx: false, tap: () => pick(d, n) }); grid.append(n); return n; });
  const go = el('cookbar', `<div class="pv"><b></b><span></span></div>`), pvN = q(go, 'b'), pvT = q(go, 'span'), cookB = button('cook magenta', '<small>COOK!</small><span class="ct"></span>', { sfx: false, tap: startCook }), cookC = q(cookB, '.ct'); go.append(cookB);
  cook.append(shelfP, grid, go);
  const slotN = [0, 1, 2].map(i => { const n = press(el('slot'), { sfx: false, tap: () => {
    if (i < s.lab) { if (picked[i]) { picked.splice(i, 1); sfx('pop'); sync(); } return; }
    if (i === s.lab) { if (kit.purchase(n, go, 'lab', 0, 1, 'NEW SLOT!')) ui.toast({ icon: 'ic_lab', title: 'BIGGER POT!', text: `Mix ${s.lab} ingredients at once.`, kind: 'good' }); else kit.deny(n, { icon: 'ic_lab', title: 'ANOTHER SLOT', text: `Costs ${money(game.cost('lab'))}. Unlocks bigger recipes.` }); }
  } }); slots.append(n); return n; });
  function pick(d, n) {
    if (!game.ingUnlocked(d.id)) { sfx('nocash'); shake(n); return; } const k = picked.indexOf(d.id);
    if (k >= 0) { picked.splice(k, 1); sfx('pop'); } else { if (picked.length >= s.lab) { if (s.lab === 1) picked = []; else { sfx('nocash'); shake(slots); return; } } picked.push(d.id); sfx('mix_drop'); hap('light'); bump(n, 1.15); }
    sync();
  }
  // recipe book
  const secrets = el('secrets'), foundT = el('sect', '<b>DISCOVERED</b><span></span>'), bookP = el('hs prods small'), foundL = el('found');
  book.append(el('sect', '<b>SECRET MENU</b><span class="sc"></span>'), secrets, foundT, bookP, foundL);
  const secN = RECIPES.map(r => { const n = press(el('sec', `<div class="si">${r.ing.map(x => svg('ing_' + x)).join('')}</div><b>? ? ?</b><small></small>`), { tap: () => { if (s.secrets.includes(r.id)) load(null, r.ing); else ui.toast({ icon: 'ic_info', title: 'SECRET RECIPE', text: r.ing.length > s.lab ? `Needs ${r.ing.length} slots in the pot.` : 'Three ingredients. Keep experimenting.' }); } }); secrets.append(n); return n; });
  const bBtns = PRODUCTS.map((d, i) => { const n = press(el('pb', svg('bag_' + d.id)), { tap: () => { bookProd = i; bKey = ''; sync(); } }); bookP.append(n); return n; }); let bKey = '';
  function load(p, ing) { if (p != null) prod = p; if (ing.length > s.lab || !ing.every(game.ingUnlocked)) { ui.toast({ icon: 'ic_lab', title: 'POT TOO SMALL', text: 'Buy another slot first.' }); return; } picked = [...ing]; view = 'cook'; body.scrollTop = 0; sync(); }
  function sync() {
    seg.set(view); show(cook, view === 'cook'); show(book, view === 'book'); show(slots, view === 'cook'); if (!s.pots[prod].lv) prod = 0; picked = picked.slice(0, s.lab);
    if (view === 'cook') {
      pBtns.forEach((n, i) => { show(n, s.pots[i].lv > 0); cls(n, 'on', i === prod); text(n._m, s.mix[i] ? 'x' + s.mix[i].mult.toFixed(2) : 'PLAIN'); cls(n._m, 'has', !!s.mix[i]); });
      iBtns.forEach((n, i) => { const id = INGREDIENTS[i].id; cls(n, 'locked', !game.ingUnlocked(id)); cls(n, 'on', picked.includes(id)); });
      slotN.forEach((n, i) => { const k = i < s.lab ? (picked[i] ? 'f' + picked[i] : 'e') : i === s.lab ? 'buy' + money(game.cost('lab')) : 'x'; html(n, k[0] === 'f' ? svg('ing_' + picked[i]) : k === 'e' ? '<i>+</i>' : k === 'x' ? svg('ic_lock') : `${svg('ic_lock')}<b>${money(game.cost('lab'))}</b>`); cls(n, 'full', k[0] === 'f'); cls(n, 'shop', k.startsWith('buy')); cls(n, 'can', k.startsWith('buy') && s.cash >= game.cost('lab')); });
      const cost = game.cookCost(prod); text(cookC, money(cost)); cls(cookB, 'can', picked.length > 0 && s.cash >= cost);
      if (!picked.length) { text(pvN, PRODUCTS[prod].name); text(pvT, s.mix[prod] ? `Now: ${s.mix[prod].name} x${s.mix[prod].mult.toFixed(2)}` : 'Pick an ingredient'); cls(go, 'known', false); }
      else { const m = game.previewMix(prod, picked), old = s.mix[prod]?.mult || 1; text(pvN, m.known ? m.name : '? ? ?'); text(pvT, m.known ? `Price x${m.mult.toFixed(2)} ${m.mult > old ? 'or better' : '(you have better)'}` : 'Never tried this one!'); cls(go, 'known', m.known); }
    } else {
      text(q(book, '.sc'), `${s.secrets.length}/${RECIPES.length}`); secN.forEach((n, i) => { const r = RECIPES[i], has = s.secrets.includes(r.id); cls(n, 'got', has); text(q(n, 'b'), has ? r.name : '? ? ?'); text(q(n, 'small'), has ? `+${Math.round(r.bonus * 100)}%` : '3 items'); });
      if (!s.pots[bookProd].lv) bookProd = 0; bBtns.forEach((n, i) => { show(n, s.pots[i].lv > 0); cls(n, 'on', i === bookProd); }); text(q(foundT, 'span'), `${s.found.length} mixes · +${s.found.length}% prices`);
      const k = bookProd + ':' + s.found.length + ':' + s.lab; if (k !== bKey) {
        bKey = k; const mine = s.found.filter(f => +f.split(':')[0] === bookProd).map(f => { const ing = f.split(':')[1].split('+'); return { ing, ...game.previewMix(bookProd, ing) }; }).sort((a, b) => b.mult - a.mult).slice(0, 40);
        foundL.replaceChildren(...(mine.length ? mine.map(m => press(el('fnd' + (m.recipe ? ' rec' : ''), `<div>${m.ing.map(x => svg('ing_' + x)).join('')}</div><b>${m.name}</b><em>x${m.mult.toFixed(2)}</em>`), { tap: () => load(bookProd, m.ing) })) : [el('foot', `No ${PRODUCTS[bookProd].name} mixes yet. Go make a mess.`)]));
      }
    }
  }
  function startCook() {
    const cost = game.cookCost(prod);
    if (!picked.length) return kit.deny(cookB, { icon: 'ic_lab', title: 'EMPTY POT', text: 'Pick something from the shelf.' });
    if (s.cash < cost) return kit.deny(cookB); sfx('mix_drop'); hap('medium'); stirGame(prod, [...picked]);
  }
  // --- stir mini-game: circle the pot at a steady pace for ~4 seconds of actual stirring
  function stirGame(p, ing) {
    const c = el('stir', `<div class="ribbon"><span>STIR IT!</span></div><p class="say">Drag circles in the pot</p><div class="kettle"><div class="fall">${ing.map((x, i) => `<i style="--i:${i}">${svg('ing_' + x)}</i>`).join('')}</div>${CAULDRON}<div class="swirl"><i></i><i></i><i></i><i></i><i></i></div><div class="spoon">${SPOON}</div><div class="guide">${svg('ic_tap')}</div></div><div class="speed"><i></i><b></b><span>SLOW</span><span>PERFECT</span><span>FAST</span></div><div class="bar cookbarp"><i></i></div>`);
    c.style.setProperty('--ac', PRODUCTS[p].color);
    const ket = q(c, '.kettle'), spoon = q(c, '.spoon'), swirl = q(c, '.swirl'), needle = q(c, '.speed b'), say = q(c, '.say'), pb = q(c, '.cookbarp i'), guide = q(c, '.guide');
    let box = null, ang = null, mv = 0, spd = 0, t = 0, qual = 0, held = false, rot = 0, snd = 0, done = false, px = 0, py = 0;
    const at = e => { px = e.clientX - box.left - box.width / 2; py = (e.clientY - box.top - box.height * .4) * 1.9; const a = Math.atan2(py, px); if (ang !== null) { let d = a - ang; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; mv += d; } ang = a; };
    ket.addEventListener('pointerdown', e => { box = ket.getBoundingClientRect(); held = true; ang = null; try { ket.setPointerCapture(e.pointerId); } catch { /* gone */ } at(e); show(guide, false); });
    ket.addEventListener('pointermove', e => { if (held) at(e); }); for (const ev of ['pointerup', 'pointercancel']) ket.addEventListener(ev, () => { held = false; ang = null; });
    const m = ui.modal(c, { cls: 'cookm', closable: true, onClose: () => { stirring = null; } });
    stirring = { frame(dt) {
      if (done) return; const v = Math.abs(mv) / Math.max(dt, .001); mv = 0; spd += (v - spd) * Math.min(1, dt * 7);
      const pos = Math.min(1, spd / 18); needle.style.transform = `translateX(${(pos * 100 - 100).toFixed(1)}%)`;
      const good = spd > 4.8 && spd < 12.6 ? 1 : spd <= 4.8 ? spd / 4.8 * .7 : Math.max(.25, 1 - (spd - 12.6) / 9);
      const L = Math.min(1, Math.hypot(px, py) / (ket._w ||= box ? box.width * .36 : 100)), A = Math.atan2(py, px), R = L * 74; spoon.style.transform = `translate(${(Math.cos(A) * R).toFixed(1)}px,${(Math.sin(A) * R * .34).toFixed(1)}px) rotate(${(Math.cos(A) * 12).toFixed(1)}deg)`;
      rot += spd * dt * 40; swirl.style.transform = `translate(-50%,-50%) scaleY(.36) rotate(${rot.toFixed(0)}deg)`;
      if (held && spd > .8) { const k = dt / 4; t += k; qual += good * k; if ((snd -= dt) < 0) { snd = .26; sfx('mix_stir', { speed: pos }); hap('tick'); } }
      text(say, !held && t === 0 ? 'Drag circles in the pot' : !held ? 'Keep stirring!' : spd < 4.8 ? 'Faster!' : spd > 12.6 ? 'Easy, easy!' : 'PERFECT!'); cls(c, 'perf', held && spd >= 4.8 && spd <= 12.6); fill(pb, t);
      if (t >= 1) { done = true; stirring = null; m.close(true); finish(p, ing, Math.min(1, qual / t)); }
    } };
    sfx('mix_drop');
  }
  function finish(p, ing, qlt) {
    const had = s.mix[p]?.mult || 1, r = game.cook(p, ing, qlt); if (!r) { ui.toast({ icon: 'ic_lab', title: 'IT FIZZLED', text: 'Not enough cash for that batch.' }); return; }
    picked = []; sfx(r.isNew || r.secret ? 'discover' : 'mix_done'); hap(r.secret ? 'heavy' : 'success'); bKey = '';
    const grade = qlt > .85 ? 'PERFECT STIR' : qlt > .6 ? 'SOLID STIR' : 'LAZY STIR';
    const c = el('result' + (r.secret ? ' secret' : ''), `${RAYS}<div class="ribbon ${r.secret ? 'gold' : r.isNew ? 'magenta' : ''}"><span>${r.secret ? 'SECRET RECIPE!' : r.isNew ? 'NEW MIX!' : r.better ? 'EVEN BETTER!' : 'SAME OLD MIX'}</span></div><div class="bigbag">${svg('bag_' + PRODUCTS[p].id)}<div class="bi">${ing.map(x => svg('ing_' + x)).join('')}</div></div><h2>${r.name}</h2><div class="multi">PRICE <b>x1.00</b></div><div class="tags"><i class="${qlt > .85 ? 'g' : ''}">${grade} +${Math.round(20 * qlt)}%</i>${r.affinity ? '<i class="m">PERFECT MATCH +40%</i>' : ''}${r.secret ? `<i class="y">${svg('ic_tooth')}+5</i>` : ''}${r.isNew ? '<i class="c">ALL PRICES +1%</i>' : ''}</div><p>${r.better ? (had > 1 ? `Up from x${had.toFixed(2)}. Now on sale.` : `Your ${PRODUCTS[p].name} just got pricier.`) : `Your old x${had.toFixed(2)} mix is stronger, so you kept it.`}</p>`);
    let m; c.append(button('big green', '<span>NICE!</span>', { tap: () => m.close() })); m = ui.modal(c, { cls: 'cookm', closable: true }); confetti(c, r.secret ? 44 : 24);
    const b = q(c, '.multi b'), t0 = performance.now(); m.frame = () => { const k = Math.min(1, (performance.now() - t0) / 700); text(b, 'x' + (1 + (r.mult - 1) * k * (2 - k)).toFixed(2)); if (k === 1) m.frame = null; }; sync();
  }
  const seen = () => s.stats.cooks > 0;
  return { id: 'lab', head, body, update: sync, dot: () => game.labOpen() && ((!seen() && s.cash >= game.cookCost(0)) || (s.lab < 3 && s.cash >= game.cost('lab')) || s.pots.some((p, i) => p.lv && !s.mix[i] && s.cash >= game.cookCost(i) * 3)), target: () => picked.length ? cookB : iBtns[0], frame: dt => stirring?.frame(dt), cooking: () => !!stirring, debug: { stirGame, finish, pick: a => { picked = a; }, view: v => { view = v; sync(); } } };
}
