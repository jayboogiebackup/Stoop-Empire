// Getting into a boss fight: the "are you sure" card, the FIGHT slam and the VS splash that covers the boss intro.
import { el, q, text, cls, svg, button, anim } from './dom.js';
import { fmt, money } from '../engine.js';
import { PRODUCTS, CREW } from '../data.js';
import { wear } from './drip.js';

export function createBattle(ui, layer) {
  const { game, s, sfx, hap } = ui; let vs = null, going = 0, warned = 0, lossT = 0;

  // --- pressing FIGHT
  function ask(btn) {
    if (going || s.boss || s.cop || s.rematch > 0) return; const r = game.readiness(); if (r.ratio >= .5 || warned === s.block) return slam(btn); warned = s.block;
    const low = r.supply < r.power, pct = Math.max(0, Math.min(99, Math.floor(r.ratio * 100))), b = game.bossInfo(); sfx('nocash'); hap('medium');
    const c = el('card notready', `<div class="ribbon red"><span>YOU'RE NOT READY</span></div><div class="nrw"><div class="nrb">${svg(b.sprite)}</div><div class="nrt"><b>${pct}%</b><span>${low ? 'of the stock you need' : 'of the selling speed you need'}</span></div></div><div class="nrm"><div class="bar"><i style="transform:translateX(${pct - 100}%)"></i></div></div><p>${low ? `${b.name} wants <b>${fmt(b.need)} bags</b> sold in <b>${b.time}s</b>. Grow more first.` : `Sell <b>${fmt(b.need)} bags</b> in <b>${b.time}s</b>? Level up Jay and the crew first.`}</p>`);
    let m; const row = el('btns'); row.append(button('big dark', '<span>FIGHT ANYWAY</span>', { sfx: false, tap: () => { m.close(); setTimeout(() => slam(btn), 120); } }), button('big green', `<span>${low ? 'STOCK UP' : 'LEVEL UP'}</span>`, { tap: () => { m.close(); ui.openTab(low ? 'grow' : 'crew'); } }));
    c.append(row); m = ui.modal(c, { closable: true });
  }
  function slam(btn) {
    if (going || s.boss) return; going = setTimeout(() => { going = 0; if (!game.challenge()) sfx('nocash'); }, 260); hap('heavy'); sfx('explosion', { vol: .5, pitch: 5 });
    anim(btn, [{ transform: 'scale(1)' }, { transform: 'scale(1.35) rotate(-4deg)', offset: .35 }, { transform: 'scale(.78)', offset: .6 }, { transform: 'scale(1.05)', offset: .85 }, { transform: 'scale(1)' }], 300, { easing: 'ease-in' });
    const f = el('flash'); layer.append(f); anim(f, [{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: .85, offset: .55 }, { opacity: 0 }], 420, { easing: 'linear' }); setTimeout(() => f.remove(), 430);
  }

  // --- the loss screen: laugh, tell them exactly what was missing, let them fix it right there
  const GLOAT = ['HA. Come back when you own a table.', 'My grandma outsells you. She is asleep.', 'You call that a hustle?', 'I will be telling people about this.', 'Did you even try the good stuff?', 'Adorable. Truly.'];
  const icon = t => t.kind === 'pot' ? 'bag_' + PRODUCTS[t.i].id : t.kind === 'crew' ? CREW[t.i].id + '_head' : 'jay_head', level = t => t.kind === 'pot' ? s.pots[t.i].lv : t.kind === 'crew' ? s.crew[t.i] : s.jay;
  function lost(e) {
    if (s.boss || s.cop) return; if (ui.modalOpen() || ui.busy()) { lossT = setTimeout(() => lost(e), 400); return; }
    const pct = Math.floor(e.sold * 100), x = e.times >= 10 ? Math.round(e.times) : e.times.toFixed(1), g = Math.round((game.grudge?.() || 0) * 100), what = e.short === 'stock' ? 'STOCK' : 'SALES POWER';
    const c = el('card lossc' + (e.fled ? ' fled' : ''), `<div class="ribbon ${e.fled ? 'cyan' : 'red'}"><span>${e.fled ? 'YOU RAN. SMART.' : 'OUT-HUSTLED'}</span></div>
      ${e.fled ? '' : `<div class="lh"><div class="lb">${svg(e.boss.sprite)}</div><div class="lq">${GLOAT[(s.losses + s.block) % GLOAT.length]}</div></div><div class="lbar"><i style="transform:translateX(${pct - 100}%)"></i><span>YOU SOLD ${pct}%</span></div>`}
      <div class="lneed">You need <b>x${x}</b> more <b>${what}</b></div>${g ? `<div class="lgr">${svg('ic_hype')}GRUDGE +${g}% against ${e.boss.name}</div>` : ''}<div class="tips"></div>`);
    const box = q(c, '.tips'); let m;
    const draw = () => { box.replaceChildren(); const list = game.bossTips(e.fled ? 2 : 3); if (list.length) box.append(el('tiph', `<span>BUY THIS</span><b>ODDS ${Math.min(999, Math.floor(game.readiness().ratio * 100))}%</b>`)); for (const t of list) {
      const n = el('tipr', `<i>${svg(icon(t))}</i><div><b>${t.name}</b><small>${level(t) ? 'LV ' + level(t) : 'NEW'}</small></div>`), b = button('tipb ' + (t.ok ? 'green' : 'dark'), `<span>${money(t.cost)}</span>`, { sfx: false, tap: () => { if (!game.buy(t.kind, t.i, 1)) { sfx('nocash'); hap('fail'); anim(b, [{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 180); return; } sfx('buy'); hap('light'); draw(); anim(q(box, '.tiph b'), [{ transform: 'scale(1.35)' }, { transform: 'none' }], 260); } });
      b.dataset.act = 'tip'; cls(n, 'poor', !t.ok); n.append(b); box.append(n); } };
    draw(); c.append(button('big green', '<span>BACK TO THE GRIND</span>', { tap: () => m.close() })); m = ui.modal(c, { closable: true });
  }
  game.on('bosslose', e => { clearTimeout(lossT); lossT = setTimeout(() => lost(e), e.fled ? 700 : 1500); });
  game.on('bossintro', () => clearTimeout(lossT));

  // --- the splash
  function open(b) {
    close(); if (going) { clearTimeout(going); going = 0; } const n = el('vs ' + (b.big ? 'bigb' : 'midb')), total = b.intro || 3;
    n.innerHTML = `<div class="half you"><i class="ln2"></i></div><div class="half them"><i class="ln2"></i></div><div class="slash"></div>
      <div class="who wj">${wear(s, 'jay_idle')}</div><div class="who wb">${svg(b.sprite)}</div>
      <div class="plt pj"><b>JAY</b></div><div class="plt pbx"><b>${b.name}</b>${b.big ? '<small>DISTRICT BOSS</small>' : '<small>BLOCK ' + s.block + '</small>'}</div>
      <div class="vsm"><b>VS</b></div><div class="say2">“${b.taunt}”</div><div class="need">SELL <b>${fmt(b.need)}</b> IN <b>${Math.round(b.time)}s</b></div>`;
    layer.append(n); vs = { n, mid: q(n, '.vsm'), tx: q(n, '.vsm b'), total, step: 4, b }; sfx('sting'); hap('heavy');
    setTimeout(() => { if (vs?.n !== n) return; hap('heavy'); if (b.big) { sfx('explosion', { vol: .6 }); jolt(n, 9); } else jolt(n, 4); }, 430);
  }
  const jolt = (n, k) => anim(n, [0, -k, k, -k * .7, k * .5, 0].map((x, i) => ({ transform: `translate(${x}px,${i % 2 ? k * .5 : -k * .4}px)` })), 260, { easing: 'linear' });
  // Driven by the engine's own countdown, so pausing the app pauses the splash.
  function frame() {
    if (!vs) return; const b = s.boss; if (!b || vs.out) { if (!vs.out) close(); return; }
    const beat = vs.total * .22, k = b.intro > beat * 3 ? 4 : Math.max(1, Math.ceil(b.intro / beat));
    if (k !== vs.step) { vs.step = k; text(vs.tx, String(k)); cls(vs.mid, 'cnt3', true); sfx('pop', { pitch: (3 - k) * 3 }); hap('medium'); anim(vs.mid, [{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(.9)', opacity: 1, offset: .45 }, { transform: 'scale(1)', opacity: 1 }], 330, { easing: 'ease-out' }); if (vs.b.big) jolt(vs.n, 4); }
  }
  function fight() {
    if (!vs) return; const v = vs; v.out = true; text(v.tx, 'FIGHT!'); cls(v.mid, 'go', true); cls(v.n, 'open', true); hap('heavy'); sfx('boss_in', { vol: .8 }); anim(v.mid, [{ transform: 'scale(3)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: .3 }, { transform: 'scale(1.05)', opacity: 1, offset: .75 }, { transform: 'scale(1.6)', opacity: 0 }], 760, { easing: 'ease-out' });
    setTimeout(() => { v.n.remove(); if (vs === v) vs = null; }, 740);
  }
  function close() { if (vs) { vs.n.remove(); vs = null; } }
  game.on('bossintro', open); game.on('boss', fight); game.on('bosslose', close); game.on('bosswin', close);
  return { ask, frame, close, lost, get on() { return !!vs && !vs.out; } };
}
