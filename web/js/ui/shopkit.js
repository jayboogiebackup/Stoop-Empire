// The one menu row every tab uses, and shared buying behaviour.
// Row = icon + name + level + ONE stat + ONE button. Tap the row to open its details in place; one open at a time.
import { el, q, text, html, cls, show, fill, svg, button, press, shake, bump, anim, floater } from './dom.js';
import { fmt, money, nextMilestone } from '../engine.js';
import { MILESTONES } from '../data.js';

const AMOUNTS = [1, 10, 100, 0];
export const TRI = '<svg class="tri" viewBox="0 0 14 12"><path d="M7 1.5 12.6 10.5H1.4z"/></svg>';

export function createKit(ui) {
  const { game, s, sfx, hap } = ui;
  // How many levels the current setting buys for this track (new things are always bought one at a time).
  const amount = (kind, i, lv) => lv === 0 ? 1 : s.settings.buyN === 0 ? Math.max(1, game.maxBuy(kind, i)) : s.settings.buyN;
  const deny = (btn, why) => { sfx('nocash'); hap('fail'); shake(btn); if (why) ui.toast(why); };
  let burst = 0;
  function purchase(btn, row, kind, i, n, label) {
    const cost = game.cost(kind, i, n), lv0 = kind === 'pot' ? s.pots[i].lv : kind === 'crew' ? s.crew[i] : 1;
    if (!game.buy(kind, i, n)) return false;
    const big = n >= 10 || lv0 === 0 || kind === 'auto' || kind === 'rig' || kind === 'up' || kind === 'lab', now = performance.now();
    if (now - burst > 45) { burst = now; sfx(big ? 'buy_big' : 'buy'); hap(big ? 'medium' : 'light'); }
    floater(row, label || `+${fmt(n)}`, 'lvl'); const ic = q(row, '.mi-ic'); if (ic) bump(ic, 1.18); ui.spent?.(cost); ui.update(); return true;
  }

  // --- one open thing at a time (row details and upgrade popovers share this)
  let open = null;
  function close() { const n = open; if (!n) return; open = null; cls(n, 'open', false); show(n._more, false); n._closed?.(); }
  function expand(n) {
    if (open === n) { close(); return; } close(); open = n; if (n._build) { n._build(n._more); n._build = null; }
    cls(n, 'open', true); show(n._more, true); n._fresh?.(); anim(n._more, [{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 150, { easing: 'ease-out' });
    requestAnimationFrame(() => { if (open === n) (n._view || n).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  }

  // icon, name: what it is. detail(more): builds the fold-out once. fresh(): keeps it current while open.
  function row({ icon, name, c = '', detail, fresh, tap }) {
    const n = el('mr ' + c, `<div class="mz"><div class="mi-ic">${svg(icon)}</div><div class="mi"><div class="mn"><span>${name}</span><b class="ml"></b></div><div class="ms1"></div></div></div>`);
    n._zone = q(n, '.mz'); n._ic = q(n, '.mi-ic'); n._nm = q(n, '.mn span'); n._lv = q(n, '.ml'); n._st = q(n, '.ms1');
    if (detail) { n._more = el('mmore'); n._more.hidden = true; n._more._v = false; n.append(n._more); n._build = detail; n._fresh = fresh; }
    if (detail || tap) press(n._zone, { sfx: false, tap: () => { sfx('click'); hap('tick'); if (tap && tap() !== false) return; if (detail) expand(n); } });
    n.isOpen = () => open === n; return n;
  }
  // The buy button. set(cost, can, note): the note (+10, HIRE…) only appears when it says something.
  function buyBtn(c, opts) {
    const b = button('bt ' + c, '<small hidden></small><span class="ct"></span>', { sfx: false, ...opts }); b.dataset.act = 'buy'; const sm = q(b, 'small'), ct = q(b, '.ct'); sm._v = false;
    b.set = (label, can, note = '') => { html(ct, label); show(sm, !!note); if (note) text(sm, note); cls(b, 'can', can); cls(b, 'no', !can); }; return b;
  }
  // A levelled row (pot, crew member or Jay): adds the milestone line on the bottom edge.
  function levelRow(kind, i, o) {
    const n = row(o), line = el('mline', '<i></i>'), bar = line.firstChild; n.append(line);
    const lvl = () => kind === 'pot' ? s.pots[i].lv : kind === 'crew' ? s.crew[i] : s.jay;
    const go = () => { const lv = lvl(); if (purchase(buy, n, kind, i, amount(kind, i, lv))) return lv > 0; deny(buy); return false; }; // a brand new thing stops hold-to-repeat
    const buy = buyBtn('', { tap: go, hold: go }); n._buy = buy; n._zone.after(buy);
    n.next = () => { const x = nextMilestone(lvl()); return x ? 'LV ' + x : 'Maxed'; };
    n.refresh = lv => {
      const k = amount(kind, i, lv), next = nextMilestone(lv), prev = MILESTONES.filter(x => x <= lv).pop() || 0, c = game.cost(kind, i, k), can = s.cash >= c;
      text(n._lv, lv ? 'LV ' + lv : ''); show(line, lv > 0); fill(bar, next ? (lv - prev) / (next - prev) : 1); cls(n, 'near', !!next && next - lv <= 3);
      buy.set(money(c), can, lv === 0 ? (kind === 'crew' ? 'HIRE' : 'GROW') : k > 1 ? '+' + fmt(k) : ''); cls(n, 'fresh', lv === 0 && can); cls(n, 'later', lv === 0 && !can);
      if (open === n) n._fresh?.();
    };
    return n;
  }
  // Small label/value grid for fold-outs.
  function facts(labels) { const n = el('mfacts', labels.map(l => `<div><small>${l}</small><b></b></div>`).join('')), v = [...n.querySelectorAll('b')]; n.set = (...x) => x.forEach((t, k) => text(v[k], String(t))); return n; }

  // Header of a shop tab: the tab's one number (or the one problem to act on) and the buy-amount button.
  function shopHead(icon, label, value, tab) {
    const n = el('mhead'), k = press(el('mkey', `<i>${svg(icon)}</i><b></b><span></span>`), { sfx: false, tap: () => { if (k._to && k._to !== tab) { sfx('tab'); ui.openTab(k._to); } } }), kb = q(k, 'b'), ks = q(k, 'span');
    const amt = button('amtb', '<span></span>', { tap: () => { s.settings.buyN = AMOUNTS[(AMOUNTS.indexOf(s.settings.buyN) + 1) % 4]; bump(amt, 1.12); ui.update(); } }), at = q(amt, 'span'); amt.setAttribute('aria-label', 'Buy amount'); n.append(k, amt);
    n.refresh = () => {
      const f = ui.open('crew') && ui.balance?.(), bad = f && f.state !== 'ok', here = bad && f.to === tab; k._to = bad ? f.to : null; show(k, bad || (ui.open('crew') && !value().startsWith('0'))); // one number, and only once there are two sides to balance
      cls(k, 'bad', bad && !here); text(kb, bad ? f.title : value()); text(ks, bad ? (here ? '' : '›') : label);
      if (!AMOUNTS.includes(s.settings.buyN)) s.settings.buyN = 1; const v = s.settings.buyN;
if (!s.settings.multi && (v !== 1 || canTen())) s.settings.multi = true; show(amt, !!s.settings.multi); cls(n, 'bare', !s.settings.multi && k.hidden); text(at, v ? 'x' + v : 'MAX'); cls(amt, 'on', v !== 1);
    };
    return n;
  }
  const canTen = () => (ui.open('grow') && s.cash >= game.cost('pot', 0, 10)) || (ui.open('jay') && s.cash >= game.cost('jay', 0, 10));
  const flash = (r, msg) => { if (!r) return; anim(r, [{ transform: 'scale(1.04)', filter: 'brightness(1.8)' }, { transform: 'scale(1)', filter: 'none' }], 500); floater(r, msg, 'mil'); };
  // The single "what comes next" row.
  function teaser(icon, title, sub, tap) { const n = row({ icon, name: title, c: 'tease', tap }); text(n._st, sub); n._ic.append(el('mlock', svg('ic_lock'))); return n; }
  return { amount, deny, purchase, row, buyBtn, levelRow, facts, shopHead, expand, close, isOpen: n => open === n, flash, teaser };
}
