// MARKET tab: one line of news, one slim row per product, hot prices on top.
import { el, q, text, cls, show, svg, anim, floater, pressing } from './dom.js';
import { fmt, money } from '../engine.js';
import { PRODUCTS } from '../data.js';
import { TRI } from './shopkit.js';

const CHART = '<svg class="spark" viewBox="0 0 120 34" preserveAspectRatio="none"><line x1="0" x2="120" y1="22" y2="22"/><path class="ar"/><path class="ln"/></svg>';
export function createMarket(ui, kit) {
  const { game, s, sfx, hap } = ui, head = el('mhead under', '<div class="wire"><i></i><div><span></span></div></div>'), wire = q(head, '.wire'), led = q(wire, 'span'), body = el('list mlist mkt'); let ledKey = '', slide = null, touched = -1e9;
  const paint = (n, pts, hi) => { const Y = x => (32 - x / hi * 30).toFixed(1), X = x => (x * 120 / (pts.length - 1)).toFixed(1), d = pts.map((p, x) => (x ? 'L' : 'M') + X(x) + ' ' + Y(p)).join(''), l = q(n, 'line'); q(n, '.ln').setAttribute('d', d); q(n, '.ar').setAttribute('d', d + 'L120 34L0 34Z'); l.setAttribute('y1', Y(1)); l.setAttribute('y2', Y(1)); };
  const rows = PRODUCTS.map((d, i) => {
    const r = kit.row({ icon: 'bag_' + d.id, name: d.name, c: 'mkr2', detail(more) { r._big = el('bigchart', CHART); r._facts = kit.facts(['Price now', 'Street price', 'Best lately']); more.append(r._big, r._facts); r._k = ''; }, fresh() { const m = s.market[i], p = game.price(i); r._facts.set(money(p * m.m), money(p), 'x' + Math.max(m.m, ...m.hist).toFixed(2)); } });
    r._chart = el('chartw', CHART); r._mx = el('mxv', `<b></b>${TRI}`); r._mb = q(r._mx, 'b'); r._zone.append(r._chart, r._mx);
    const b = kit.buyBtn('dumpb', { tap: () => {
      const m = s.market[i].m, v = game.dump(i); if (!v) { kit.deny(b, { icon: 'ic_stash', title: 'NOTHING TO DUMP', text: `Grow more ${d.name} first.` }); return; }
      sfx('market_dump'); if (m > 1.6) sfx('cash_big'); hap(m > 1.6 ? 'heavy' : 'medium'); floater(r, '+' + money(v), 'cashf'); anim(r, [{ transform: 'scale(1.03)' }, { transform: 'none' }], 300); ui.update();
    } }); r._b = b; r._zone.after(b); r.hidden = true; body.append(r); return r;
  });
  for (const ev of ['pointerdown', 'pointermove', 'scroll']) body.addEventListener(ev, () => { touched = performance.now(); }, { passive: true });
  const best = () => { let k = -1; for (let i = 0; i < 8; i++) if (s.pots[i].lv && s.market[i].m > 1.6 && s.stock[i] > game.stashCap(i) * .25 && (k < 0 || game.dumpValue(i) > game.dumpValue(k))) k = i; return k; };
  // Long headlines slide once their start has been readable for a moment. Measured once per headline.
  function headline(t) {
    text(led, t); slide?.cancel(); slide = null;
    requestAnimationFrame(() => { const over = led.scrollWidth - led.parentNode.clientWidth; if (over > 4 && led.animate) slide = led.animate([{ transform: 'none' }, { transform: 'none', offset: .2 }, { transform: `translateX(${-over}px)`, offset: .8 }, { transform: `translateX(${-over}px)` }], { duration: 3000 + over * 26, iterations: Infinity, direction: 'alternate' }); });
  }
  const tier = i => (s.stock[i] < game.stashCap(i) * .03 ? 3 : 0) + (s.market[i].m >= 1.5 ? 0 : s.market[i].m >= 1 ? 1 : 2); let sorted = -1e9;
  function update() {
    const n = s.news, live = n && s.market[n.i].until > s.clock; let worth = 0; for (let i = 0; i < 8; i++) if (s.pots[i].lv) worth += game.dumpValue(i);
    cls(wire, 'live', live); cls(wire, 'dn', live && !n.up); const k = live ? 'n' + n.at : 'w'; if (k !== ledKey) { ledKey = k; if (live) headline(n.text); else { slide?.cancel(); slide = null; } } if (!live) text(led, `Whole stash: ${money(worth)}`);
    const own = [];
    rows.forEach((r, i) => {
      const v = s.pots[i].lv > 0; show(r, v); if (!v) return; own.push(i); const m = s.market[i], h = m.hist, hk = h.length + ':' + h[h.length - 1] + ':' + h[0] + ':' + r.isOpen();
      if (r._k !== hk) {
        r._k = hk; const pts = h.length > 1 ? h.slice(-30) : [m.m, m.m], hi = Math.max(1.5, ...pts) * 1.06; paint(r._chart, pts.slice(-16).length > 1 ? pts.slice(-16) : pts, hi); if (r.isOpen()) paint(r._big, pts, hi);
        cls(r._mx, 'dn', pts[pts.length - 1] < pts[Math.max(0, pts.length - 4)]);
      }
      text(r._mb, 'x' + m.m.toFixed(m.m >= 10 ? 0 : m.m >= 9.95 ? 1 : 2)); cls(r, 'hot', m.m >= 1.5); cls(r, 'ok', m.m >= 1 && m.m < 1.5); cls(r, 'bad', m.m < .5);
      const u = Math.floor(s.stock[i]); text(r._st, `${fmt(u)} bags`); r._b.set(u ? money(game.dumpValue(i)) : 'EMPTY', u > 0, u ? 'DUMP' : ''); cls(r._b, 'glow', u > 0 && m.m >= 1.5); if (r.isOpen()) r._fresh();
    });
    // Hot first, then above street price, then the rest, empty ones last; best product first inside each. Holds still while a finger is around.
    if (!pressing() && performance.now() - touched > 1500 && performance.now() - sorted > 3000) { sorted = performance.now(); [...own].sort((a, b) => tier(a) - tier(b) || b - a).forEach((i, k) => { if (rows[i]._o !== k) { const was = rows[i]._o; rows[i]._o = k; rows[i].style.order = k; if (was !== undefined) anim(rows[i], [{ transform: `translateY(${(was - k) * 30}px)`, opacity: .5 }, { transform: 'none', opacity: 1 }], 220, { easing: 'ease-out' }); } }); }
  }
  return { id: 'market', head, body, update, dot: () => best() >= 0, target: () => { let k = best(); if (k < 0) { k = 0; for (let i = 1; i < 8; i++) if (game.dumpValue(i) > game.dumpValue(k)) k = i; } return game.dumpValue(k) > 0 ? rows[k]._b : null; } };
}
