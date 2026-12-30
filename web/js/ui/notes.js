// The one message slot under the HUD. It shows either a short note or the goal banner, never both, and never during a fight.
// Notes queue by priority, trophies earned together merge, and everything can be flicked away.
import { el, q, text, html, cls, show, prop, fill, svg, press, swipe, shake, anim, esc, bump } from './dom.js';
import { fmt, money } from '../engine.js';
import { HIDEOUTS } from '../data.js';
import { rewardHtml } from './hud.js';

const HINT = { fevers: 'Tap the street like a maniac', pigeons: 'Fat bird over the street. Tap it!', smooth: '5-0 shows up? Hold HIDE', block: 'Keep selling. Ten customers a block.', served: 'Tap the street to sell', harvests: 'Tap your plants', crits: 'Every tap is a chance', taps: 'You know what to do' };

export function createNotes(ui) {
  const { game, s, sfx, hap } = ui, slot = el('slot0');
  // --- notes
  const queue = []; let cur = null, waitFrom = 0;
  const calm = () => !s.boss && !s.cop && !ui.busy() && !ui.modalOpen();
  function toast(t) {
    if (!t?.title) return; t = { pri: t.kind === 'bad' ? 3 : 1, ...t };
    if (performance.now() - ui.tapAt < 180) { if (s.boss) return; queue.unshift(t); drop(true); return next(true); } // an answer to a tap cannot wait in line
    if (ui.clean() && t.pri < 3) return; if (queue.some(x => x.title === t.title) || cur?.t.title === t.title) return;
    queue.push(t); queue.sort((a, b) => b.pri - a.pri); if (queue.length > 4) queue.length = 4;
  }
  function trophy(a) { const o = queue.find(x => x.trophies); if (o) { o.trophies++; o.title = `${o.trophies} TROPHIES`; o.text = `+${o.trophies * 2}% prices`; } else toast({ icon: 'ic_trophy', title: a.name, text: '+2% prices', kind: 'gold', trophies: 1, hold: performance.now() + 900 }); }
  function drop(fast) { if (!cur) return; const c = cur; cur = null; clearTimeout(c.timer); if (fast) c.n.remove(); else { c.n.classList.add('out'); setTimeout(() => c.n.remove(), 170); } }
  function next(direct) {
    if (cur || !queue.length || (!direct && !calm())) return; const now = performance.now(), i = queue.findIndex(x => !(x.hold > now)); if (i < 0) return; const t = queue.splice(i, 1)[0]; if (t.trophies && !t.quiet) sfx('quest');
    const n = press(el('note ' + (t.kind || ''), `${t.icon ? `<i>${svg(t.icon)}</i>` : t.art ? `<i>${t.art}</i>` : ''}<div><b>${esc(t.title)}</b>${t.text ? `<span>${esc(t.text)}</span>` : ''}</div>`), { sfx: false, tap: () => { drop(); t.go?.(); } });
    const c = cur = { n, t, timer: 0 }; swipe(n, 'lru', () => { if (cur === c) { cur = null; clearTimeout(c.timer); } n.remove(); }); slot.append(n); show(ban, false);
    c.timer = setTimeout(() => { if (cur === c) drop(); }, queue.length ? 1300 : Math.min(2000, t.ms || 1900)); waitFrom = 0;
  }

  // --- goal: a chip with a ring; opens as a one-line banner when new, or for as long as there is something to claim
  const chip = press(el('rc goalc', `<div>${svg('ic_quest')}</div>`), { tap: () => { if (s.quest > 1 && game.quest().done) return act(); stowed = false; openTo = performance.now() + 5000; update(); } }); chip.dataset.act = 'goal'; chip.setAttribute('aria-label', 'Goal');
  const ban = press(el('goalb', `<i>${svg('ic_quest')}</i><b></b><span></span><div class="gr"></div><em>CLAIM</em><u></u>`), { sfx: false, tap: act }); ban.dataset.act = 'quest'; ban.hidden = true; ban._v = false; slot.append(ban);
  const bT = q(ban, 'b'), bN = q(ban, 'span'), bR = q(ban, '.gr'), bC = q(ban, 'em'), bP = q(ban, 'u'); let key = '', openTo = 0, stowed = false, was = false, doneAt = 0; bC._v = false; bC.hidden = true;
  swipe(ban, 'lru', () => { stowed = true; openTo = 0; sfx('whoosh', { vol: .3 }); update(); bump(chip, 1.2); });
  function act() {
    const r = game.quest(); if (r.done) { const got = game.claimQuest(); if (got) { sfx('quest'); hap('success'); ui.flyRewards(got); ui.used('goals'); update(); ui.afterClaim(got); } return; }
    sfx('click'); openTo = 0; if (r.tip && r.tip !== 'pot' && r.tip !== 'street') return ui.goTip(r); ui.tapAt = performance.now(); if (HINT[r.stat]) toast({ icon: 'ic_quest', title: HINT[r.stat], ms: 2000 }); else shake(ban);
  }
  function update() {
    const now = performance.now(), on = ui.open('goals');
    if (on) {
      const Q = game.quest(), k = s.quest + Q.text, move = Q.stat === 'hideout' && !Q.done && HIDEOUTS[s.hideout + 1];
      if (k !== key) { if (key || s.quest < 2) openTo = Math.max(openTo, now + 4000); key = k; stowed = was = false; text(bT, Q.text); html(bR, rewardHtml({ ...Q, cashValue: 0, cash: 0 }) || rewardHtml({ cashValue: Q.cashValue })); }
      const v = Q.done ? 1 : move ? Math.min(s.cash / move.cost, 1) : Q.have / Q.n; prop(chip, '--p', Math.round(v * 100) + '%'); fill(bP, v); cls(chip, 'done', Q.done); cls(ban, 'done', Q.done);
      text(bN, Q.done || (Q.n === 1 && !move) ? '' : move ? (s.block < move.block ? `Block ${move.block}` : `${money(Math.min(s.cash, move.cost))}/${money(move.cost)}`) : `${fmt(Q.have)}/${fmt(Q.n)}`); show(bC, Q.done);
      if (Q.done && !was) { stowed = false; doneAt = now; } was = Q.done; if (was && s.quest > 0 && now - doneAt > 5000) stowed = true; // back to a gold chip, one tap claims it
      const want = !stowed && (Q.done || now < openTo) && !ui.clean() && calm() && !s.fever, ambient = queue.some(x => !(x.hold > now)); if (want && ambient) waitFrom ||= now; else waitFrom = 0;
      if (openTo && !calm() && now < openTo) openTo = Math.max(openTo, now + 1500); // do not burn its time behind a card
      const vis = want && !cur && !(waitFrom && now - waitFrom > (Q.done ? 6000 : 0) && now - waitFrom < 1e9 && Q.done);
      if (vis === ban.hidden) { show(ban, vis); if (vis) anim(ban, [{ transform: 'translateX(-60%) scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240, { easing: 'cubic-bezier(.2,1.2,.4,1)' }); }
      show(chip, !ui.clean() || Q.done); cls(chip, 'away', vis && !ui.compact()); if (!vis || !Q.done) next();
    } else { show(ban, false); show(chip, false); next(); }
  }
  return { slot, chip, ban, toast, trophy, update, drop, get on() { return !!cur; } };
}
