// Shared buying behaviour: affordable state, hold-to-repeat, instant feedback.
import { el, q, text, cls, fill, bar, svg, button, shake, bump, anim, floater } from './dom.js';
import { fmt, money, nextMilestone } from '../engine.js';
import { MILESTONES } from '../data.js';

export function createKit(ui) {
  const { game, s, sfx, hap } = ui;
  // How many levels the current toggle buys for this track (new things are always bought one at a time).
  const amount = (kind, i, lv) => lv === 0 ? 1 : s.settings.buyN === 0 ? Math.max(1, game.maxBuy(kind, i)) : s.settings.buyN;
  const deny = (btn, why) => { sfx('nocash'); hap('fail'); shake(btn); if (why) ui.toast(why); };
  let burst = 0;
  function purchase(btn, row, kind, i, n, label) {
    const cost = game.cost(kind, i, n), lv0 = kind === 'pot' ? s.pots[i].lv : kind === 'crew' ? s.crew[i] : 1;
    if (!game.buy(kind, i, n)) return false;
    const big = n >= 10 || lv0 === 0 || kind === 'auto' || kind === 'up' || kind === 'lab', now = performance.now();
    if (now - burst > 45) { burst = now; sfx(big ? 'buy_big' : 'buy'); hap(big ? 'medium' : 'light'); }
    floater(row, label || `+${fmt(n)}`, 'lvl'); const ic = q(row, '.ico'); if (ic) bump(ic, 1.18); ui.spent?.(cost); ui.update(); return true;
  }
  // A levelled row (pot, crew member or Jay).
  function levelRow(kind, i, { icon, name, iconCls = '' }) {
    const row = el('row', `<div class="ico ${iconCls}">${svg(icon)}<b class="lv"></b></div><div class="inf"><div class="nm">${name}</div><div class="st"></div><div class="ms">${bar('mile')}<span></span></div></div>`);
    row._st = q(row, '.st'); row._lv = q(row, '.lv'); row._bar = q(row, '.ms .bar i'); row._ms = q(row, '.ms span');
    const go = () => {
      const lv = kind === 'pot' ? s.pots[i].lv : kind === 'crew' ? s.crew[i] : s.jay;
      if (purchase(buy, row, kind, i, amount(kind, i, lv))) return lv > 0; // a brand new thing stops hold-to-repeat
      deny(buy); return false;
    };
    const buy = button('buy', `<small></small><span class="ct"></span>`, { sfx: false, tap: go, hold: go });
    buy.dataset.act = 'buy'; row._buy = buy; row._bn = q(buy, 'small'); row._bc = q(buy, '.ct'); row.append(buy);
    row.refresh = lv => {
      const n = amount(kind, i, lv), next = nextMilestone(lv), prev = MILESTONES.filter(x => x <= lv).pop() || 0;
      text(row._lv, lv ? String(lv) : 'NEW'); fill(row._bar, next ? (lv - prev) / (next - prev) : 1); text(row._ms, next ? `x2 at ${next}` : 'MAXED');
      text(row._bn, lv === 0 ? (kind === 'crew' ? 'HIRE' : 'BUY SEEDS') : `BUY ${fmt(n)}`); const c = game.cost(kind, i, n); text(row._bc, money(c)); cls(buy, 'can', s.cash >= c); cls(buy, 'no', s.cash < c); cls(row, 'fresh', lv === 0 && s.cash >= c); cls(row, 'near', !!next && next - lv <= 3);
    };
    return row;
  }
  const flash = (row, msg) => { if (!row) return; anim(row, [{ transform: 'scale(1.05)', filter: 'brightness(1.8)' }, { transform: 'scale(1)', filter: 'none' }], 500); floater(row, msg, 'mil'); };
  const teaser = (icon, title, sub, label, tap) => { const n = el('row tease', `<div class="ico dark">${svg(icon)}<b class="lk">${svg('ic_lock')}</b></div><div class="inf"><div class="nm">${title}</div><div class="st">${sub}</div></div>`); if (label) n.append(button('gob cyan', `<span>${label}</span>`, { tap })); return n; };
  return { amount, deny, purchase, levelRow, flash, teaser };
}
