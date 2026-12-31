// GROW and CREW tabs.
import { el, q, text, html, cls, show, svg, button, press, pressing, anim } from './dom.js';
import { fmt, money } from '../engine.js';
import { PRODUCTS, CREW, HIDEOUTS, UPGRADES, RIGS } from '../data.js';
import { packet } from './plants.js';

export function createGrow(ui, kit) {
  const { game, s } = ui, head = kit.shopHead('ic_grow', 'growing', () => fmt(game.prodNow()) + '/s', 'grow'), body = el('list mlist'), rows = [], gear = svg('ic_auto', 'inl'), drop = RIGS.map(r => svg(r.icon, 'inl'));
  PRODUCTS.forEach((d, i) => {
    const r = kit.levelRow('pot', i, { icon: 'bag_' + d.id, name: d.name, detail(more) {
      const f = kit.facts(['Grows', 'Sells for', 'Stash', 'Doubles at']), acts = el('macts'); more.append(el('mblurb', d.blurb), f, acts); r._facts = f;
      r._auto = button('wide-b', `${svg('ic_auto')}<span>AUTO-GROWER</span><b></b>`, { sfx: false, tap: () => { if (kit.purchase(r._auto, r, 'auto', i, 1, 'AUTO!')) ui.toast({ icon: 'ic_auto', title: 'GROWER HIRED', text: `${d.name} runs itself now.`, kind: 'good' }); else kit.deny(r._auto); } }); r._ac = q(r._auto, 'b');
      r._swap = button('wide-b cyan', `${svg('ic_heat')}<span>PUT IN HOTBAR</span>`, { sfx: false, tap: () => ui.plants.pick(i) }); acts.append(r._auto, r._swap);
    }, fresh() {
      const p = s.pots[i], k = game.potInfo(i), c = game.cost('auto', i); r._facts.set(`${fmt(k.yield / k.time)}/s`, money(k.price), p.lv ? `${fmt(Math.floor(k.stock))} / ${fmt(k.cap)}` : 'Empty', r.next());
      show(r._auto, ui.open('auto') && p.lv > 0 && !p.auto); text(r._ac, money(c)); cls(r._auto, 'can', s.cash >= c); show(r._swap, p.lv > 0 && !game.isHot(i));
    } });
    r._hot = el('mhot', svg('ic_heat')); r._offer = el('moffer', svg('ic_auto')); r._ic.append(r._hot, r._offer); if (i) { r._pkt = el('mpkt', packet(i)); r._ic.append(r._pkt); }
    r.hidden = true; rows.push(r); body.append(r);
  });
  // One row for the next step towards plants that run themselves: drip bottle, egg timer, then a grower.
  const help = kit.row({ icon: RIGS[0].icon, name: '', c: 'helper', tap: () => { get(); } }), hbuy = kit.buyBtn('', { tap: () => get() }); help._zone.after(hbuy); help._buy = hbuy; help.hidden = true; body.append(help); let hKey = '';
  function get() { const o = game.helperOffer(); if (!o || !kit.purchase(hbuy, help, o.kind, o.i, 1, o.def ? 'GOT IT!' : 'HIRED!')) return kit.deny(hbuy); if (o.kind === 'auto') ui.toast({ icon: 'ic_auto', title: 'GROWER HIRED', text: `${PRODUCTS[o.i].name} runs itself now.`, kind: 'good' }); }
  const next = el(''); body.append(next); let tKey = '';
  function update() {
    head.refresh(); const slots = game.potSlots(), seeds = ui.open('seeds'), plants = s.pots.filter(p => p.lv).length; let last = -1, unowned = false;
    for (let i = 0; i < 8; i++) {
      const p = s.pots[i], vis = i === 0 || (i < slots && (p.lv > 0 || (seeds && s.pots[i - 1].lv > 0))), r = rows[i]; show(r, vis); if (!vis) continue; last = i; unowned ||= !p.lv;
      const k = game.potInfo(i); r.refresh(p.lv); html(r._st, `${p.auto ? gear : p.rig ? drop[p.rig - 1] : ''}${money(k.yield / k.time * k.price * game.boost(i))}/s`);
      show(r._hot, plants > 2 && p.lv > 0 && game.isHot(i)); show(r._offer, false); if (r._pkt) { show(r._pkt, !p.lv); cls(r, 'seeds', !p.lv); }
    }
    const o = game.helperOffer(); show(help, !!o && ui.open(o.kind));
    if (o) { const k = o.kind + o.i + (o.def?.id || ''); if (k !== hKey) { hKey = k; html(help._ic, svg(o.def?.icon || 'ic_auto')); text(help._nm, o.def?.name || 'Hire a Grower'); text(help._st, `${o.def?.text || 'Full auto'}: ${PRODUCTS[o.i].name}`); } hbuy.set(money(o.cost), s.cash >= o.cost); }
    const nx = last + 1, key = nx > 7 || unowned || !seeds || nx < slots || !ui.open('home') ? '' : String(nx);
    if (key !== tKey && !pressing()) {
      tKey = key; next.replaceChildren();
      if (key) { const need = HIDEOUTS.find(h => h.pots > nx); next.append(kit.teaser('bag_' + PRODUCTS[nx].id, 'Next plant', `Needs room: ${need.name}`, () => { ui.openTab('empire', 'home'); })); }
    }
  }
  const dot = () => { for (let i = 0; i < game.potSlots(); i++) if ((!s.pots[i].lv && game.canBuy('pot', i)) || game.canBuy('auto', i) || game.canBuy('rig', i) && !s.pots[i].rig) return true; return false; };
  return { id: 'grow', head, body, update, dot, rows, help, target: st => st === 'autos' ? hbuy : st.startsWith('pot') ? rows[+st.slice(3)]._buy : null };
}

export function createCrew(ui, kit) {
  const { game, s, sfx, hap } = ui, head = kit.shopHead('ic_crew', 'selling', () => fmt(game.crewRate()) + '/s', 'crew'), body = el('list mlist');
  // One-off cash upgrades: a strip of icons with prices. Tap one to see what it does, then buy it there.
  const wrap = el('upw'), strip = el('upstrip'), pop = el('uppop', '<i class="notch"></i><div class="mi"><div class="mn"><span></span></div><div class="ms1"></div></div>'), tiles = new Map(); wrap.append(strip, pop); body.append(wrap);
  wrap._more = pop; pop.hidden = true; pop._v = false; let cur = null; const pn = q(pop, '.mn span'), pt = q(pop, '.ms1'), notch = q(pop, '.notch');
  wrap._closed = () => { cls(tiles.get(cur) || wrap, 'sel', false); cur = null; };
  const buy = kit.buyBtn('', { tap: () => { const u = UPGRADES.find(x => x.id === cur); if (!u) return; if (kit.purchase(buy, wrap, 'up', u.id, 1, u.text)) kit.close(); else kit.deny(buy); } }); pop.append(buy);
  function pick(u, n) {
    const same = cur === u.id; if (cur) kit.close(); sfx('click'); hap('tick'); if (same) return; cur = u.id; text(pn, u.name); text(pt, u.text); cls(n, 'sel', true);
    notch.style.left = Math.max(12, Math.min(strip.clientWidth - 24, n.offsetLeft - strip.scrollLeft + n.offsetWidth / 2)) + 'px'; kit.expand(wrap); update();
  }
  strip.addEventListener('scroll', () => { if (cur) kit.close(); }, { passive: true });
  body.addEventListener('pointerdown', e => { if (cur && !wrap.contains(e.target)) kit.close(); });
  const tile = u => { const n = press(el('upt', `${svg(u.icon)}<b>${money(u.cost)}</b>`), { sfx: false, tap: () => pick(u, n) }); n._u = u; return n; };
  const jay = kit.levelRow('jay', 0, { icon: 'jay_head', name: 'Jay', c: 'jayr', detail(more) { jay._facts = kit.facts(['Each tap', 'BIG SALE chance', 'BIG SALE pays', 'Doubles at']); more.append(el('mblurb', 'You. Every tap on the street is one Jay sale.'), jay._facts); }, fresh() { const m = game.mults(); jay._facts.set('Sells ' + fmt(game.tapPower()), `${Math.round(m.crit * 100)}%`, 'x' + fmt(m.critMult), jay.next()); } }); body.append(jay);
  const rows = CREW.map((d, i) => {
    const r = kit.levelRow('crew', i, { icon: d.id + '_head', name: d.name, detail(more) { r._facts = kit.facts(['Sells', 'Share of crew', 'Doubles at']); more.append(el('mblurb', d.blurb), r._facts); }, fresh() { const v = game.crewSell(i), t = game.crewRate(); r._facts.set(`${fmt(v)}/s`, t ? `${Math.round(Math.min(1, v / t) * 100)}%` : '0%', r.next()); } });
    r.hidden = true; body.append(r); return r;
  });
  const met = s.settings.met ||= []; // people get an entrance the first time you see them
  function update() {
    head.refresh();
    const ups = game.upgrades(), ids = new Set(ups.map(u => u.id));
    for (const [id, n] of tiles) if (!ids.has(id)) { tiles.delete(id); if (cur === id) kit.close(); n.remove(); }
    for (const u of ups) { let n = tiles.get(u.id); if (!n) { n = tile(u); const after = [...tiles.values()].filter(x => x._u.cost > u.cost).sort((a, b) => a._u.cost - b._u.cost)[0]; tiles.set(u.id, n); strip.insertBefore(n, after || null); anim(n, [{ transform: 'scale(.3)' }, { transform: 'none' }], 260); } cls(n, 'can', s.cash >= u.cost); }
    show(wrap, ups.length > 0); if (cur) { const c = game.cost('up', cur); buy.set(money(c), s.cash >= c); }
    jay.refresh(s.jay); text(jay._st, `${fmt(game.tapPower())} per tap`);
    CREW.forEach((d, i) => { const v = game.crewVisible(i), r = rows[i]; show(r, v); if (!v) return; r.refresh(s.crew[i]); text(r._st, s.crew[i] ? `${fmt(game.crewSell(i))}/s` : d.blurb); if (!s.crew[i] && !met.includes(d.id)) { met.push(d.id); r._new = true; cls(r, 'newp', true); r.scrollIntoView({ block: 'nearest' }); } else if (r._new && s.crew[i]) { r._new = false; cls(r, 'newp', false); } });
  }
  const dot = () => game.upgrades().some(u => s.cash >= u.cost) || CREW.some((_, i) => !s.crew[i] && game.canBuy('crew', i));
  return { id: 'crew', head, body, update, dot, rows, jay, target: st => st === 'jay' ? jay._buy : st === 'crewKinds' ? rows.find((r, i) => !s.crew[i])?._buy : st.startsWith('crew') ? rows[+st.slice(4)]._buy : null };
}
