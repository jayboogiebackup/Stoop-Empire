// GROW and CREW tabs.
import { el, q, text, html, cls, show, svg, button, press, segments, pressing } from './dom.js';
import { fmt, money } from '../engine.js';
import { PRODUCTS, CREW, HIDEOUTS, UPGRADES } from '../data.js';
import { packet } from './plants.js';

// Shared header: who is the bottleneck + buy amount.
function flowHead(ui) {
  const { s } = ui, head = el('ph flowhead');
  const hint = press(el('hint', `<div class="hx"><b></b><span></span></div>`), { tap: () => ui.openTab(hint._to || 'grow') }), hb = q(hint, 'b'), hs = q(hint, 'span');
  const seg = segments([[1, 'x1'], [10, 'x10'], [100, 'x100'], [0, 'MAX']], v => { s.settings.buyN = v; ui.update(); }, 'amt');
  head.append(hint, seg);
  head.refresh = () => {
    seg.set([0, 1, 10, 100].includes(s.settings.buyN) ? s.settings.buyN : 1);
    const f = ui.balance(); hint._to = f.to; text(hb, f.title); html(hs, f.sub); cls(hint, 'warn', f.state !== 'ok'); cls(hint, 'gr', f.state === 'grow'); cls(hint, 'cr', f.state === 'crew');
  };
  return head;
}

export function createGrow(ui, kit) {
  const { game, s } = ui, head = flowHead(ui), body = el('list'), rows = [];
  PRODUCTS.forEach((d, i) => {
    const r = kit.levelRow('pot', i, { icon: 'bag_' + d.id, name: d.name }); r.style.setProperty('--ac', d.color);
    r._auto = button('auto', `${svg('ic_auto')}<span class="ct"></span>`, { sfx: false, tap: () => { if (kit.purchase(r._auto, r, 'auto', i, 1, 'AUTO!')) ui.toast({ icon: 'ic_auto', title: 'GROWER HIRED', text: `${d.name} runs itself now.`, kind: 'good' }); else kit.deny(r._auto, { icon: 'ic_auto', title: 'AUTO-GROWER', text: 'Plants and harvests this pot for you.' }); } });
    r._ac = q(r._auto, '.ct'); r.insertBefore(r._auto, r._buy); r._on = el('badge', svg('ic_auto')); const ic = press(q(r, '.ico'), { sfx: false, tap: () => { if (s.pots[i].lv) ui.plants.pick(i); } }); r._hot = el('hott', svg('ic_heat')); r._swp = el('swpt', 'SWAP'); ic.append(r._on, r._hot, r._swp); if (i) { r._pkt = el('pkw', packet(i)); ic.append(r._pkt); } r.hidden = true; rows.push(r); body.append(r);
  });
  const tease = el(''); body.append(tease); let tKey = '';
  function update() {
    head.refresh(); const slots = game.potSlots(); let last = -1;
    for (let i = 0; i < 8; i++) {
      const p = s.pots[i], vis = i < slots && (i === 0 || s.pots[i - 1].lv > 0 || p.lv > 0), r = rows[i]; show(r, vis); if (!vis) continue; last = i;
      r.refresh(p.lv); const k = game.potInfo(i); html(r._st, p.lv ? `<u class="up">${fmt(k.yield / k.time)}/s</u><u class="pr">${money(k.price)} each</u>` : `<u class="fl">${PRODUCTS[i].blurb}</u>`);
      const c = game.cost('auto', i), av = p.lv > 0 && !p.auto && (s.cash >= c * .2 || p.lv >= 8 || i > 0); show(r._auto, av); if (av) { text(r._ac, money(c)); cls(r._auto, 'can', s.cash >= c); } show(r._on, p.auto); const hot = p.lv > 0 && game.isHot(i); show(r._hot, hot); show(r._swp, p.lv > 0 && !hot); cls(r, 'swappable', p.lv > 0 && !hot); if (r._pkt) { show(r._pkt, !p.lv); cls(r, 'seeds', !p.lv); } cls(r, 'hasauto', av);
    }
    const nx = last + 1, key = nx > 7 ? '' : nx + ':' + (nx < slots) + ':' + s.hideout;
    if (key !== tKey && !pressing()) {
      tKey = key; tease.replaceChildren();
      if (nx < 8) { const need = HIDEOUTS.find(h => h.pots > nx); tease.append(nx < slots ? kit.teaser('bag_' + PRODUCTS[nx].id, '? ? ?', `Grow ${PRODUCTS[last].name} first`) : kit.teaser('bag_' + PRODUCTS[nx].id, '? ? ?', `Needs more room: ${need.name}`, 'MOVE', () => ui.openTab('empire', 'home'))); }
    }
  }
  const dot = () => { for (let i = 0; i < game.potSlots(); i++) if ((!s.pots[i].lv && game.canBuy('pot', i)) || game.canBuy('auto', i)) return true; return false; };
  return { id: 'grow', head, body, update, dot, rows, target: st => st === 'autos' ? rows[0]._auto : st.startsWith('pot') ? rows[+st.slice(3)]._buy : null };
}

export function createCrew(ui, kit) {
  const { game, s } = ui, head = flowHead(ui), body = el('list');
  const strip = el('ups'), cards = new Map(); body.append(strip);
  const upCard = u => {
    const n = el('upc', `<div class="ico">${svg(u.icon)}</div><div class="inf"><div class="nm">${u.name}</div><div class="st">${u.text}</div></div>`);
    n._b = button('buy', `<span class="ct">${money(u.cost)}</span>`, { sfx: false, tap: () => { if (kit.purchase(n._b, n, 'up', u.id, 1, 'YES!')) { ui.toast({ icon: u.icon, title: u.name, text: u.text, kind: 'good' }); } else kit.deny(n._b); } });
    n.append(n._b); return n;
  };
  const jay = kit.levelRow('jay', 0, { icon: 'jay_head', name: 'Jay <em>(you)</em>' }); jay.classList.add('jay'); body.append(jay);
  const rows = CREW.map((d, i) => { const r = kit.levelRow('crew', i, { icon: d.id + '_head', name: d.name }); r.hidden = true; body.append(r); return r; });
  const tease = el(''); body.append(tease); let tKey = '';
  function update() {
    head.refresh();
    const ups = game.upgrades().slice(0, 12), ids = new Set(ups.map(u => u.id));
    for (const [id, n] of cards) if (!ids.has(id)) { cards.delete(id); n.remove(); }
    for (const u of ups) { let n = cards.get(u.id); if (!n) { n = upCard(u); cards.set(u.id, n); const after = [...cards.keys()].map(k => UPGRADES.find(x => x.id === k)).filter(x => x.cost > u.cost).sort((a, b) => a.cost - b.cost)[0]; strip.insertBefore(n, after ? cards.get(after.id) : null); } cls(n._b, 'can', s.cash >= u.cost); }
    show(strip, ups.length > 0);
    jay.refresh(s.jay); html(jay._st, `<u class="tp">Each tap sells <b>${fmt(game.tapPower())}</b></u>`);
    let last = -1;
    CREW.forEach((d, i) => { const v = game.crewVisible(i), r = rows[i]; show(r, v); if (!v) return; last = i; r.refresh(s.crew[i]); html(r._st, s.crew[i] ? `<u class="sl">Sells ${fmt(game.crewSell(i))}/s</u>` : `<u class="fl">${d.blurb}</u>`); });
    const nx = last + 1, key = String(nx); if (key !== tKey && !pressing()) { tKey = key; tease.replaceChildren(); if (nx < 8) tease.append(kit.teaser(CREW[nx].id + '_head', '? ? ?', `Hire ${CREW[last].name} first`)); }
  }
  const dot = () => game.upgrades().some(u => s.cash >= u.cost) || CREW.some((_, i) => !s.crew[i] && game.canBuy('crew', i));
  return { id: 'crew', head, body, update, dot, rows, jay, target: st => st === 'jay' ? jay._buy : st === 'crewKinds' ? rows.find((r, i) => !s.crew[i])?._buy : st.startsWith('crew') ? rows[+st.slice(4)]._buy : null };
}
