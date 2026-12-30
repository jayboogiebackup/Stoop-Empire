// LAB tab: pick a product, throw nonsense in the pot, stir, discover.
import { el, q, text, html, cls, show, fill, svg, button, press, segments, bump, shake, anim, confetti, RAYS } from './dom.js';
import { money } from '../engine.js';
import { PRODUCTS, INGREDIENTS, RECIPES } from '../data.js';

const INK = '#1d1030';
const CAULDRON = `<svg viewBox="0 0 300 250"><g stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">
<path d="M78 226l-14 18M222 226l14 18" stroke-width="16"/><path d="M22 84h-8a12 12 0 0 0-12 12v18a22 22 0 0 0 22 22h10M278 84h8a12 12 0 0 1 12 12v18a22 22 0 0 1-22 22h-10" fill="none" stroke-width="14"/>
<path d="M20 74c-8 96 40 162 130 162s138-66 130-162z" fill="#4b4766"/><path d="M196 226c58-24 88-80 84-152h-34c4 66-14 118-50 152z" fill="#322e4b" stroke="none"/><path d="M42 112c2 40 16 70 38 90" fill="none" stroke="#8d88b3" stroke-width="10"/>
<ellipse cx="150" cy="74" rx="138" ry="52" fill="#6a658c"/><ellipse class="liq" cx="150" cy="76" rx="116" ry="39"/></g></svg>`;
const SPOON = `<svg viewBox="0 0 60 190"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M22 8h16v118H22z" fill="#c98a4b"/><path d="M31 12h7v110h-7z" fill="#a0652d" stroke="none"/><ellipse cx="30" cy="150" rx="25" ry="32" fill="#c98a4b"/><path d="M22 8h16v118H22z" fill="none"/></g></svg>`;

export function createLab(ui, kit) {
  const { game, s, sfx, hap } = ui; let view = 'cook', prod = -1, choosing = true, picked = [], stirring = null, bookProd = -1;
  const head = el('mhead under'), seg = segments([['cook', 'COOK'], ['book', 'RECIPES']], v => { view = v; if (v === 'book') bookProd = prod; body.scrollTop = 0; sync(); }, 'mseg'); head.append(seg);
  const body = el('list mlist lbx'), cook = el('lb-cook'), book = el('lb-book'); body.append(cook, book);
  // Step 1: which plant. Step 2: what goes in. The bar at the bottom always reads plant + stuff = COOK.
  const plants = el('lb-grid lbp'), pBtns = PRODUCTS.map((d, i) => { const n = press(el('lb-t', `${svg('bag_' + d.id)}<span>${d.name}</span><b></b>`), { tap: () => { prod = i; choosing = false; body.scrollTop = 0; sync(); anim(shelf, [{ transform: 'translateX(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 180, { easing: 'ease-out' }); } }); n._m = q(n, 'b'); plants.append(n); return n; });
  const shelf = el('lb-grid'), iBtns = INGREDIENTS.map(d => { const n = press(el('lb-t ing2', `${svg('ing_' + d.id)}<b>${({ gummies: 'Gummies', pickle: 'Pickles', moonrock: 'Moon Rock', bubblegum: 'Gum' }[d.id] || d.name.split(' ').pop())}</b><em>${svg('ic_check')}</em>`), { sfx: false, tap: () => pick(d, n) }); n._b = q(n, 'b'); n._name = n._b.textContent; shelf.append(n); return n; });
  const bar = el('lb-bar', '<div class="lb-say"><b></b><span></span></div><div class="lb-eq"></div>'), sayB = q(bar, '.lb-say b'), sayT = q(bar, '.lb-say span'), eq = q(bar, '.lb-eq');
  const chip = press(el('lb-s pl', '<div></div>'), { tap: () => { if (s.pots[1].lv) { choosing = true; body.scrollTop = 0; sync(); } } }), chipIn = q(chip, 'div'); eq.append(chip, el('lb-op', '+'));
  const slotN = [0, 1, 2].map(i => { const n = press(el('lb-s', '<div></div>'), { sfx: false, tap: () => {
    if (i < s.lab) { if (picked[i]) { picked.splice(i, 1); sfx('pop'); sync(); } return; }
    if (i !== s.lab) return; const c = game.cost('lab');
    if (armed !== i && s.cash >= c) { armed = i; sfx('click'); sync(); clearTimeout(armT); armT = setTimeout(() => { armed = -1; }, 2600); return; } armed = -1; // a second tap confirms the spend
    if (kit.purchase(n, bar, 'lab', 0, 1, 'NEW SLOT!')) ui.toast({ icon: 'ic_lab', title: 'BIGGER POT!', text: `Mix ${s.lab} ingredients at once.`, kind: 'good' }); else kit.deny(n, { icon: 'ic_lab', title: 'ANOTHER SLOT', text: `Costs ${money(c)}. Unlocks bigger recipes.` });
  } }); n._in = q(n, 'div'); eq.append(n); return n; }); let armed = -1, armT = 0;
  const cookB = button('bt cookb', '<small>COOK</small><span class="ct"></span>', { sfx: false, tap: startCook }), cookC = q(cookB, '.ct'); eq.append(cookB); const ask = el('lb-ask', 'Which plant gets the treatment?'); cook.append(ask, plants, shelf, bar);
  function pick(d, n) {
    if (!game.ingUnlocked(d.id)) { sfx('nocash'); shake(n); ui.toast({ icon: 'ing_' + d.id, title: d.name.toUpperCase(), text: `Sold on Block ${d.block}.` }); return; } const k = picked.indexOf(d.id);
    if (k >= 0) { picked.splice(k, 1); sfx('pop'); } else { if (picked.length >= s.lab) { if (s.lab === 1) picked = []; else { sfx('nocash'); shake(eq); return; } } picked.push(d.id); sfx('mix_drop'); hap('light'); bump(n, 1.1); }
    sync();
  }
  // Recipes: what you found, plus one hint.
  const secrets = el(''), secT = el('sect', '<b>SECRET MENU</b><span></span>'), foundT = el('sect', '<b>YOUR MIXES</b><span></span>'), bookP = el('lb-strip'), foundL = el('');
  book.append(secT, secrets, foundT, bookP, foundL); let bKey = '', sKey = '';
  const bBtns = PRODUCTS.map((d, i) => { const n = press(el('lb-t mini', svg('bag_' + d.id)), { tap: () => { bookProd = i; bKey = ''; sync(); } }); bookP.append(n); return n; });
  function load(p, ing) { if (p != null) prod = p; if (ing.length > s.lab || !ing.every(game.ingUnlocked)) { ui.toast({ icon: 'ic_lab', title: 'POT TOO SMALL', text: 'Buy another slot first.' }); return; } picked = [...ing]; choosing = prod < 0; view = 'cook'; body.scrollTop = 0; sync(); }
  const recipe = (ing, name, val, c, tap) => press(el('lb-r ' + c, `<div>${ing.map(x => svg('ing_' + x)).join('')}</div><b>${name}</b><em>${val}</em>`), { tap });
  const owned = i => s.pots[i].lv > 0;
  function sync() {
    seg.set(view); show(cook, view === 'cook'); show(book, view === 'book'); picked = picked.slice(0, s.lab);
    const n = PRODUCTS.filter((_, i) => owned(i)).length; if (prod >= 0 && !owned(prod)) prod = -1; if (prod < 0) { choosing = true; if (n === 1) { prod = 0; choosing = false; } }
    if (view === 'cook') {
      show(ask, choosing); show(plants, choosing); show(shelf, !choosing); show(bar, !choosing); const lock = INGREDIENTS.findIndex(d => !game.ingUnlocked(d.id));
      if (choosing) pBtns.forEach((b, i) => { show(b, owned(i)); cls(b, 'on', i === prod); text(b._m, s.mix[i] ? 'x' + s.mix[i].mult.toFixed(2) : 'Plain'); cls(b._m, 'has', !!s.mix[i]); });
      else iBtns.forEach((b, i) => { const locked = lock >= 0 && i >= lock; show(b, !locked || i === lock); cls(b, 'locked', locked); text(b._b, locked ? 'BLOCK ' + INGREDIENTS[i].block : b._name); cls(b, 'on', picked.includes(INGREDIENTS[i].id)); });
      cls(shelf, 'lbf', lock >= 0 && lock < 8); if (choosing) return; html(chipIn, svg('bag_' + PRODUCTS[prod].id) + (n > 1 ? '<u></u>' : ''));
      const lc = game.cost('lab'); slotN.forEach((b, i) => { show(b, i <= s.lab); const own = i < s.lab; html(b._in, own ? (picked[i] ? svg('ing_' + picked[i]) : '<i>?</i>') : `<b>${armed === i ? 'BUY?' : 'SLOT'}</b><small>${money(lc)}</small>`); cls(b, 'shop', !own); cls(b, 'can', !own && s.cash >= lc); cls(b, 'full', own && !!picked[i]); });
      const cost = game.cookCost(prod), old = s.mix[prod]; text(cookC, money(cost)); cls(cookB, 'can', picked.length > 0 && s.cash >= cost);
      if (!picked.length) { text(sayB, 'Throw something in'); text(sayT, old ? `now x${old.mult.toFixed(2)}` : ''); }
      else { const m = game.previewMix(prod, picked); text(sayB, m.known ? m.name : '? ? ?'); text(sayT, m.known ? `x${m.mult.toFixed(2)}${old ? ` (now x${old.mult.toFixed(2)})` : ''}` : 'never tried'); }
    } else {
      const sk = s.secrets.join() + s.stats.bestBlock; text(q(secT, 'span'), `${s.secrets.length}/${RECIPES.length}`);
      if (sk !== sKey) { sKey = sk; const hint = RECIPES.find(r => !s.secrets.includes(r.id)); secrets.replaceChildren(...RECIPES.filter(r => s.secrets.includes(r.id)).map(r => recipe(r.ing, r.name, `+${Math.round(r.bonus * 100)}%`, 'rec', () => load(null, r.ing))), ...(hint ? [recipe(hint.ing, 'Next secret', '3 items', 'hint', () => ui.toast({ icon: 'ic_info', title: 'SECRET RECIPE', text: 'Those three shapes, all in one pot.' }))] : [])); }
      if (bookProd < 0 || !owned(bookProd)) bookProd = 0; show(bookP, n > 1); bBtns.forEach((b, i) => { show(b, owned(i)); cls(b, 'on', i === bookProd); }); text(q(foundT, 'span'), `${s.found.length} found, +${s.found.length}% prices`);
      const k = bookProd + ':' + s.found.length + ':' + s.lab; if (k !== bKey) {
        bKey = k; const mine = s.found.filter(f => +f.split(':')[0] === bookProd).map(f => { const ing = f.split(':')[1].split('+'); return { ing, ...game.previewMix(bookProd, ing) }; }).sort((a, b) => b.mult - a.mult).slice(0, 40);
        foundL.replaceChildren(...(mine.length ? mine.map(m => recipe(m.ing, m.name, `x${m.mult.toFixed(2)}`, m.recipe ? 'rec' : '', () => load(bookProd, m.ing))) : [el('foot', `No ${PRODUCTS[bookProd].name} mixes yet. Go make a mess.`)]));
      }
    }
  }
  function startCook() {
    if (!picked.length) { sfx('nocash'); hap('fail'); shake(shelf); return; } const cost = game.cookCost(prod);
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
  return { id: 'lab', head, body, update: sync, dot: () => game.labOpen() && ((!seen() && s.cash >= game.cookCost(0)) || (s.lab < 3 && s.cash >= game.cost('lab')) || s.pots.some((p, i) => p.lv && !s.mix[i] && s.cash >= game.cookCost(i) * 3)), target: () => view !== 'cook' ? seg.item('cook') : prod < 0 || choosing ? pBtns[0] : picked.length ? cookB : iBtns[0], frame: dt => stirring?.frame(dt), cooking: () => !!stirring, debug: { stirGame, finish, pick: a => { picked = a; if (prod < 0) prod = 0; choosing = false; sync(); }, view: v => { view = v; sync(); } } };
}
