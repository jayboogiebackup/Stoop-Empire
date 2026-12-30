// Plant moments: opening a packet of new seeds, and choosing what goes in the two-pot hotbar.
import { el, q, svg, press, confetti, RAYS } from './dom.js';
import { money } from '../engine.js';
import { PRODUCTS } from '../data.js';

export const plantArt = i => `<div class="plant"><div class="pl">${svg(PRODUCTS[i].id + '_4')}</div><div class="po">${svg('pot_' + PRODUCTS[i].id)}</div></div>`;
export const packet = i => `<div class="pkt" style="--ac:${PRODUCTS[i].color}"><i></i><div>${svg(PRODUCTS[i].id + '_4')}</div><b>SEEDS</b></div>`;

export function createPlants(ui, layer) {
  const { game, s, sfx, hap } = ui; let live = null;
  const rate = i => { const k = game.potInfo(i); return money(k.yield / k.time * k.price) + '/s'; };

  // Packet pops in, tears, plant springs out. Tap skips; it never lasts longer than 2.5s.
  function seeds(i) {
    const d = PRODUCTS[i]; if (live) live(); if (s.boss || s.cop) { sfx('unlock'); return ui.toast({ icon: 'bag_' + d.id, title: d.name, text: 'Now in your hotbar', kind: 'good' }); }
    const n = press(el('seedc', `<div class="stagebox">${RAYS}<div class="reveal">${plantArt(i)}</div><div class="torn t1">${packet(i)}</div><div class="torn t2">${packet(i)}</div></div><div class="sinfo"><small>NEW PLANT</small><b>${d.name}</b><span>${d.blurb}</span><u>${money(game.price(i))} a bag · ${rate(i)}</u><em>${svg('ic_heat')}NOW IN YOUR HOTBAR</em></div>`), { sfx: false, tap: () => { if (performance.now() - born > 350) done(); } });
    n.style.setProperty('--ac', d.color); const born = performance.now(), T = [], done = live = () => { if (live !== done) return; live = null; T.forEach(clearTimeout); n.classList.add('bye'); setTimeout(() => n.remove(), 170); };
    layer.append(n); sfx('crate_shake'); T.push(setTimeout(() => { sfx('rare'); hap('success'); n.classList.add('torn2'); confetti(q(n, '.stagebox'), 24); }, 520), setTimeout(done, 2480));
  }

  // "Put this plant in your hotbar": tap the one it should replace.
  function pick(i) {
    const d = PRODUCTS[i]; if (!d || ui.modalOpen()) return; if (!s.pots[i].lv) { ui.openTab('grow'); return; }
    if (i >= game.potSlots()) return; if (game.isHot(i)) { sfx('click'); return ui.toast({ icon: 'ic_heat', title: d.name, text: 'Already in your hotbar', ms: 1200 }); }
    const swap = (slot, m) => { const old = s.hot[slot]; m?.close(); if (!game.setHot(slot, i)) return sfx('nocash'); sfx('milestone'); hap('success'); ui.toast({ icon: 'bag_' + d.id, title: d.name, text: s.pots[old]?.lv ? `took ${PRODUCTS[old].name}'s spot` : 'is in your hotbar', kind: 'good', ms: 1500 }); ui.update(); };
    const empty = [0, 1].find(k => !s.pots[s.hot[k]]?.lv || s.hot[k] >= game.potSlots()); if (empty !== undefined) return swap(empty);
    const c = el('card pickc', `<div class="ribbon"><span>HOTBAR SWAP</span></div><div class="pnew">${plantArt(i)}<div><small>PUT</small><b>${d.name}</b><span>${rate(i)}</span><small>IN YOUR HOTBAR</small></div></div><p>Tap the plant it replaces</p><div class="prow"></div>`); let m;
    s.hot.forEach((h, k) => q(c, '.prow').append(press(el('pslot', `${plantArt(h)}<b>${PRODUCTS[h].name}</b><span>${rate(h)}</span><em>${svg('ic_auto')}SWAP</em>`), { sfx: false, tap: () => swap(k, m) })));
    m = ui.modal(c, { closable: true });
  }
  return { seeds, pick, skip: () => { if (live) { live(); return true; } return false; }, get on() { return !!live; } };
}
