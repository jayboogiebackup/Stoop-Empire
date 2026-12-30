// MARKET tab: a burner-phone trading terminal.
import { el, q, text, cls, show, svg, button, anim, floater } from './dom.js';
import { fmt, money } from '../engine.js';
import { PRODUCTS } from '../data.js';

const IDLE = ['Prices move every few seconds. So should you.', 'Big spikes come with news. Watch the wire.', 'Dumping floods the market. Let it recover.', 'Buy low? You do not buy. You GROW.'];
export function createMarket(ui, kit) {
  const { game, s, sfx, hap } = ui, head = el('ph mkhead', `<div class="led"><i></i><div class="tw"><span></span></div></div>`), led = q(head, 'span'), body = el('list mk'); let ledKey = '';
  const rows = PRODUCTS.map((d, i) => {
    const r = el('row mkr', `<div class="ico">${svg('bag_' + d.id)}</div><div class="inf"><div class="nm"><span>${d.name}</span><em></em></div><div class="scr"><svg viewBox="0 0 120 34" preserveAspectRatio="none"><line x1="0" x2="120" y1="22" y2="22"/><path class="ar"/><path class="ln"/></svg><b class="mx"></b><i class="ar2">${svg('ic_up')}</i></div></div>`);
    r.style.setProperty('--ac', d.color); r._mx = q(r, '.mx'); r._ln = q(r, '.ln'); r._ar = q(r, '.ar'); r._line = q(r, 'line'); r._tag = q(r, '.nm em'); r._arrow = q(r, '.ar2');
    const b = button('buy dump', '<small></small><span class="ct"></span>', { sfx: false, tap: () => {
      const m = s.market[i].m, v = game.dump(i); if (!v) { kit.deny(b, { icon: 'ic_stash', title: 'NOTHING TO DUMP', text: `Grow more ${d.name} first.` }); return; }
      sfx('market_dump'); if (m > 1.6) sfx('cash_big'); hap(m > 1.6 ? 'heavy' : 'medium'); floater(r, '+' + money(v), 'cashf'); anim(r, [{ transform: 'scale(1.04)' }, { transform: 'none' }], 300); ui.update();
    } });
    r._b = b; r._s = q(b, 'small'); r._c = q(b, '.ct'); r.append(b); r.hidden = true; body.append(r); return r;
  });
  body.append(el('foot', 'x1.0 is street price. Dump on spikes, hold on dips.'));
  const best = () => { let k = -1; for (let i = 0; i < 8; i++) if (s.pots[i].lv && s.market[i].m > 1.6 && s.stock[i] > game.stashCap(i) * .25 && (k < 0 || game.dumpValue(i) > game.dumpValue(k))) k = i; return k; };
  function update() {
    const n = s.news, live = n && s.market[n.i].until > s.clock, k = live ? 'n' + n.at : 'i' + Math.floor(s.clock / 14) % IDLE.length;
    if (k !== ledKey) { ledKey = k; text(led, live ? 'BREAKING: ' + n.text : IDLE[+k.slice(1)]); cls(head, 'up', live && n.up); cls(head, 'dn', live && !n.up); led.style.animation = 'none'; void led.offsetWidth; led.style.animation = ''; }
    rows.forEach((r, i) => {
      const v = s.pots[i].lv > 0; show(r, v); if (!v) return; const m = s.market[i], h = m.hist, hk = h.length + ':' + h[h.length - 1] + ':' + h[0];
      if (r._k !== hk) {
        r._k = hk; const pts = h.length > 1 ? h.slice(-30) : [m.m, m.m], hi = Math.max(1.5, ...pts) * 1.06, Y = x => (32 - x / hi * 30).toFixed(1), X = x => (x * 120 / (pts.length - 1)).toFixed(1);
        const dstr = pts.map((p, x) => (x ? 'L' : 'M') + X(x) + ' ' + Y(p)).join(''); r._ln.setAttribute('d', dstr); r._ar.setAttribute('d', dstr + 'L120 34L0 34Z'); r._line.setAttribute('y1', Y(1)); r._line.setAttribute('y2', Y(1));
        const a = pts[pts.length - 1], b = pts[Math.max(0, pts.length - 4)]; cls(r._arrow, 'dn', a < b);
      }
      text(r._mx, 'x' + m.m.toFixed(m.m >= 10 ? 1 : 2)); cls(r, 'hot', m.m >= 1.5); cls(r, 'ok', m.m >= 1 && m.m < 1.5); cls(r, 'bad', m.m < .5);
      const ev = m.until > s.clock; text(r._tag, ev ? (m.base > 1 ? 'SPIKE!' : 'CRASH') : m.m >= 1.5 ? 'HOT' : m.m < .5 ? 'TRASH' : 'HOLD'); cls(r._tag, 'up', m.m >= 1.5); cls(r._tag, 'dn', m.m < .5);
      const u = Math.floor(s.stock[i]); text(r._s, u ? `DUMP ${fmt(u)}` : 'EMPTY'); text(r._c, u ? money(game.dumpValue(i)) : '$0'); cls(r._b, 'can', u > 0); cls(r._b, 'glow', u > 0 && m.m >= 1.5);
    });
  }
  return { id: 'market', head, body, update, dot: () => best() >= 0, target: () => { let k = best(); if (k < 0) { k = 0; for (let i = 1; i < 8; i++) if (game.dumpValue(i) > game.dumpValue(k)) k = i; } return game.dumpValue(k) > 0 ? rows[k]._b : null; } };
}
