// Everything that floats over the street: money, block progress, boss, quest, hype, buffs, skills, cop.
import { el, q, text, html, cls, show, prop, fill, bar, svg, button, press, bump, shake, anim, esc } from './dom.js';
import { fmt, money, BLOCK_SIZE } from '../engine.js';
import { SKILLS, CRATES, HIDEOUTS } from '../data.js';

const HINT = { planted: 'Tap the tin can', harvests: 'Keep tapping till it glows, then grab it', fevers: 'Tap the street like a maniac', pigeons: 'Fat bird over the street. Tap it!', smooth: '5-0 shows up? Hold HIDE', dumps: 'Hit DUMP in the MARKET tab', cooks: 'Pick a snack in the LAB tab', autos: 'Look for the gear button in GROW', prestiges: 'Reach Block 36, then EMPIRE tab', pot: 'Tap your pots', street: 'Tap the street', grow: 'Unlock it in the GROW tab', crew: 'Hire in the CREW tab', empire: 'Look in the EMPIRE tab', lab: 'Look in the LAB tab' };
export const rewardHtml = r => [r.cashValue ? `<b class="rw">${svg('ic_cash')}${money(r.cashValue)}</b>` : '', r.cash && r.cashValue == null ? `<b class="rw">${svg('ic_cash')}${money(r.cash)}</b>` : '', r.tooth ? `<b class="rw">${svg('ic_tooth')}${r.tooth}</b>` : '', r.crate ? `<b class="rw">${svg('crate_' + r.crate)}${CRATES[r.crate].name}</b>` : ''].join('');

export function createHud(ui) {
  const { game, s, sfx, hap } = ui, root = el('hud');
  // --- money row
  const top = el('hud-top'), cash = press(el('cashbox', `<div class="ci">${svg('ic_cash')}</div><div class="cv"><span class="num">$0</span><small>$0/s</small></div>`), { tap: () => ui.openTab('empire', 'stats') });
  const teeth = press(el('pill teeth', `${svg('ic_tooth')}<span class="num">0</span>`), { tap: () => ui.locked('drip') ? ui.toast({ icon: 'ic_tooth', title: 'GOLD TEETH', text: 'Spend them on loot after Block 5.' }) : ui.openTab('drip', 'shop') });
  const gear = button('sq purple', svg('ic_settings'), { tap: () => ui.settings() });
  gear.setAttribute('aria-label', 'Settings');
  top.append(cash, teeth, gear);
  const cashNum = q(cash, '.num'), cashRate = q(cash, 'small'), teethNum = q(teeth, '.num');

  // --- block plate / boss card
  const plate = el('plate');
  const blk = el('blk', `<div class="where"><b></b><span></span></div><div class="pips">${'<i></i>'.repeat(BLOCK_SIZE)}<em>${svg('ic_skull')}</em></div>`);
  const dName = q(blk, '.where b'), dBlock = q(blk, '.where span'), pips = [...blk.querySelectorAll('.pips i')], skull = q(blk, '.pips em');
  const ready = el('bready', `<div class="face"></div><div class="mid"><div class="nm"></div><div class="meter">${bar('ready')}<span></span></div></div>`);
  const fight = button('fight magenta', '<span>FIGHT!</span>', { sfx: false, tap: () => ui.battle.ask(fight) }); ready.append(fight);
  const boss = el('bfight', `<div class="face"></div><div class="mid"><div class="top"><div class="nm"></div><div class="tm">${svg('ic_clock')}<span></span></div></div><div class="hp"><i class="lag"></i><i class="cur"></i><span></span></div></div>`);
  const flee = button('flee dark', '<span>RUN</span>', { tap: () => game.flee() }); boss.append(flee);
  plate.append(blk, ready, boss);
  const rBar = q(ready, '.bar i'), rTxt = q(ready, '.meter span'), hpCur = q(boss, '.cur'), hpLag = q(boss, '.lag'), hpTxt = q(boss, '.hp span'), bTime = q(boss, '.tm span');

  // --- quest banner
  const quest = press(el('quest', `<div class="qi">${svg('ic_quest')}</div><div class="qb"><div class="qt"></div><div class="qp">${bar('gold')}<span></span><em></em></div></div><div class="qr"></div><div class="qc"><span>CLAIM</span></div>`), { sfx: false, tap: questTap });
  quest.dataset.act = 'quest';
  const qT = q(quest, '.qt'), qBar = q(quest, '.bar i'), qN = q(quest, '.qp span'), qH = q(quest, '.qp em'), qR = q(quest, '.qr');
  let curQ = null, qKey = '';
  function questTap() {
    const r = game.quest();
    if (r.done) { const got = game.claimQuest(); if (got) { sfx('quest'); hap('success'); ui.flyRewards(got, quest); anim(quest, [{ transform: 'scale(1.08)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], 380); update(); ui.afterClaim(got); } return; }
    sfx('click');
    if (!r.tip || r.tip === 'pot' || r.tip === 'street') return shake(quest);
    ui.goTip(r);
  }

  // --- buffs + ticker
  const chips = el('chips'), chipMap = new Map();
  const ticker = press(el('ticker', `<div class="tk"><b>NEWS</b><div class="tw"><span></span></div>${svg('ic_market')}</div>`), { tap: () => ui.openTab('market') }), tickTxt = q(ticker, '.tw span');
  let newsKey = 0;
  root.append(top, plate, quest, ticker, chips);

  // --- hype bar + skills hug the bottom of the street
  const hype = el('hype', `<div class="hi">${svg('ic_hype')}</div>${bar('hy')}<span class="ht"></span>`), hBar = q(hype, '.bar i'), hTxt = q(hype, '.ht');
  const skills = el('skills'), sk = SKILLS.slice().sort((a, b) => a.block - b.block).map(d => {
    const n = press(el('sk', `<div class="sf">${svg('sk_' + d.id)}<i class="cd"></i><span class="st"></span><span class="lk">${svg('ic_lock')}<small>BLOCK ${d.block}</small></span></div>`), { sfx: false, tap: () => useSkill(d.id) });
    n._id = d.id; n._cd = q(n, '.cd'); n._tx = q(n, '.st'); skills.append(n); return n;
  });
  function useSkill(id) {
    const k = game.skillInfo(id), n = sk.find(x => x._id === id);
    if (!k.unlocked) { sfx('nocash'); shake(n); ui.toast({ icon: 'sk_' + id, title: k.name, text: `Reach Block ${k.block} to unlock.` }); return; }
    if (!game.skill(id)) { sfx('nocash'); shake(n); return; }
    sfx('party' === id ? 'fever_start' : 'whoosh'); hap('medium'); bump(n, 1.3); ui.toast({ icon: 'sk_' + id, title: k.name + '!', text: k.text, kind: 'good', ms: 1300 }); update();
  }

  // --- cop overlay: covers the panel so the button is huge and under the thumb
  const cop = el('cop'); cop.hidden = true;
  cop.innerHTML = `<div class="copt"><b></b><span></span></div>${bar('copbar')}`;
  const hideBtn = el('hidebtn', `<div class="hb">${svg('jay_hide')}<div><b>HOLD TO HIDE</b><small>Keep holding till they leave</small></div></div>`); cop.append(hideBtn);
  const cT = q(cop, '.copt b'), cS = q(cop, '.copt span'), cBar = q(cop, '.bar i'), hT = q(hideBtn, 'b'), hS = q(hideBtn, 'small');
  let holdId = null;
  const release = e => { if (holdId === null || (e && e.pointerId !== holdId)) return; holdId = null; cls(hideBtn, 'held', false); game.hide(false); copUpdate(); };
  hideBtn.addEventListener('pointerdown', e => { if (!s.cop) return; e.preventDefault(); holdId = e.pointerId; try { hideBtn.setPointerCapture(e.pointerId); } catch { /* gone */ } cls(hideBtn, 'held', true); game.hide(true); hap('medium'); copUpdate(); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) hideBtn.addEventListener(ev, release);
  function copUpdate() {
    const c = s.cop; show(cop, !!c); if (!c) { if (holdId !== null) { holdId = null; cls(hideBtn, 'held', false); if (s.hidden) game.hide(false); } return; }
    const look = c.phase === 'look', hid = s.hidden;
    text(cT, look ? (hid ? 'STAY DOWN…' : 'THEY SEE YOU!') : '5-0 INCOMING!'); text(cS, look ? (hid ? `${Math.ceil(c.t)}s left` : 'Do NOT tap the street!') : 'Get in the box!');
    cls(cop, 'look', look); cls(cop, 'safe', hid); fill(cBar, look ? c.t / c.dur : c.t / 3);
    text(hT, hid ? 'YOU ARE A BOX' : 'HOLD TO HIDE'); text(hS, hid ? 'Do not let go' : 'Keep holding till they leave');
  }

  // --- toasts
  const toasts = el('toasts'), tq = []; let tBusy = false;
  function toast(t) { if (tq.some(x => x.title === t.title && x.text === t.text)) return; if (tq.length > 3) tq.shift(); tq.push(t); if (!tBusy) nextToast(); }
  function nextToast() {
    if (s.boss && tq.length) { tBusy = true; setTimeout(nextToast, 500); return; } // keep fights readable
    const t = tq.shift(); if (!t) { tBusy = false; return; } tBusy = true;
    const n = el('toast ' + (t.kind || ''), `${t.icon ? `<div class="ti">${svg(t.icon)}</div>` : ''}<div><b>${esc(t.title)}</b>${t.text ? `<span>${esc(t.text)}</span>` : ''}</div>`); toasts.append(n);
    const ms = tq.length ? 1000 : t.ms || 1800; setTimeout(() => n.classList.add('out'), ms); setTimeout(() => { n.remove(); nextToast(); }, ms + 180);
  }

  let bottom = 124; const hudB = () => { const c = ui.layout.h < 680 || ui.layout.w < 350; bottom = { block: c ? 108 : 126, ready: c ? (quest.hidden ? 94 : 131) : 154, fight: c ? 94 : 112 }[mode] || 126; root.parentNode.style.setProperty('--hudB', bottom + 'px'); };
  let shown = s.cash, mode = '', bossKey = '', lag = 1, lastTeeth = s.teeth, lastPip = -1;
  function update() {
    text(cashRate, `${money(game.recent())}/s`); text(teethNum, fmt(s.teeth)); if (s.teeth > lastTeeth) bump(teeth, 1.25); lastTeeth = s.teeth;
    show(teeth, s.teeth > 0 || s.quest > 6 || s.stats.bestBlock > 3);
    // block / boss plate
    const isBoss = game.isBossBlock(), m = s.boss && !(s.boss.intro > 0) ? 'fight' : isBoss ? 'ready' : 'block';
    if (m !== mode) { mode = m; show(blk, m === 'block'); show(ready, m === 'ready'); show(boss, m === 'fight'); root.dataset.mode = m; hudB(); lag = 1; anim(plate, m === 'fight' ? [{ transform: 'translateY(-130px)' }, { transform: 'translateY(8px)', offset: .7 }, { transform: 'none' }] : [{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], m === 'fight' ? 420 : 300, { easing: 'ease-out' }); }
    if (m === 'block') {
      text(dName, game.district().name); text(dBlock, 'BLOCK ' + s.block);
      if (lastPip !== s.served) { pips.forEach((p, i) => { cls(p, 'on', i < s.served); cls(p, 'cur', i === s.served); }); if (s.served > 0 && lastPip >= 0) bump(pips[s.served - 1], 1.7); lastPip = s.served; }
      cls(skull, 'next', s.block % 5 === 4);
    } else {
      const b = s.boss || game.bossInfo(), k = b.sprite + b.name + s.block;
      if (k !== bossKey) { bossKey = k; for (const n of [ready, boss]) { html(q(n, '.face'), svg(b.sprite)); html(q(n, '.nm'), n === ready ? `${b.name}<em>BLOCK ${s.block}</em>` : b.name); } }
      if (m === 'ready') {
        const r = game.readiness(), c = r.ratio >= 1 ? 'g' : r.ratio >= .65 ? 'y' : 'r'; prop(ready, '--rc', { g: '#5fd43a', y: '#ffc21a', r: '#ff4545' }[c]); fill(rBar, r.ratio);
        text(rTxt, r.ratio >= 1 ? 'YOU GOT THIS!' : r.supply <= r.power ? 'STOCK UP FIRST' : 'NEED MORE SELLERS'); cls(fight, 'ready', r.ratio >= 1); cls(fight, 'weak', r.ratio < .65);
      } else { text(bTime, String(Math.max(0, Math.ceil(s.boss.t)))); cls(boss, 'late', s.boss.t < 8); text(hpTxt, `${fmt(Math.ceil(s.boss.left))} LEFT TO SELL`); }
    }
    // quest
    const Q = curQ = game.quest(), k = s.quest + Q.text;
    if (k !== qKey) { if (qKey) anim(quest, [{ transform: 'translateX(-30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320); qKey = k; text(qT, Q.text); html(qR, rewardHtml({ ...Q, cashValue: 0, cash: 0 }) || rewardHtml({ cashValue: Q.cashValue })); }
    const move = Q.stat === 'hideout' && !Q.done && HIDEOUTS[s.hideout + 1], one = Q.n === 1 && !move; show(qBar.parentNode, !one); show(qN, !one); show(qH, one); if (one) text(qH, HINT[Q.stat] || HINT[Q.tip] || 'Keep hustling'); fill(qBar, move ? Math.min(s.cash / move.cost, 1) : Q.have / Q.n); text(qN, move ? (s.block < move.block ? `Reach Block ${move.block}` : `${money(Math.min(s.cash, move.cost))}/${money(move.cost)}`) : `${fmt(Q.have)}/${fmt(Q.n)}`); cls(quest, 'done', Q.done); const qv = !s.boss && !(m === 'ready' && !Q.done && ui.layout.basePanelH < 210); if (quest.hidden === qv) { show(quest, qv); hudB(); }
    // market ticker while a story is live
    const nw = s.news, live = game.marketOpen() && nw && s.market[nw.i].until > s.clock && !s.boss; show(ticker, live);
    if (live && newsKey !== nw.at) { newsKey = nw.at; text(tickTxt, nw.text); cls(ticker, 'up', nw.up); tickTxt.style.animation = 'none'; void tickTxt.offsetWidth; tickTxt.style.animation = ''; }
    // buff chips
    const list = s.buffs.map(b => ({ id: b.id, name: b.name, left: b.until - s.clock, dur: b.dur, icon: { frenzy: 'ic_cash', click: 'ic_tap', grow: 'ic_grow', smooth: 'jay_hide' }[b.id] || 'ic_star' }));
    for (const [id, n] of chipMap) if (!list.some(b => b.id === id)) { n.remove(); chipMap.delete(id); }
    for (const b of list) { let n = chipMap.get(b.id); if (!n) { n = el('chip', `${svg(b.icon)}<span>${b.name}</span><b></b><i></i>`); n._b = q(n, 'b'); n._i = q(n, 'i'); chipMap.set(b.id, n); chips.append(n); } text(n._b, Math.ceil(b.left) + 's'); n._i.style.transform = `scaleX(${(b.left / b.dur).toFixed(3)})`; }
    // skills: appear with the first unlock, then only ever tease the next one
    const best = s.stats.bestBlock, any = best >= SKILLS[0].block; show(skills, any && ui.host.panel !== 'up'); let teased = false;
    if (any) for (const n of sk) {
      const d = game.skillInfo(n._id), see = d.unlocked || !teased; if (!d.unlocked) teased = true; show(n, see); if (!see) continue;
      cls(n, 'locked', !d.unlocked); cls(n, 'active', d.active > 0); cls(n, 'ready', d.unlocked && !d.wait);
      const p = d.active > 0 ? 0 : d.wait / d.cd; prop(n._cd, '--p', (Math.round(p * 200) / 2) + '%'); show(n._cd, d.unlocked && d.wait > 0 && !d.active); text(n._tx, d.active > 0 ? Math.ceil(d.active) + '' : d.wait > 0 ? (d.wait > 99 ? Math.ceil(d.wait / 60) + 'm' : Math.ceil(d.wait) + '') : '');
    }
    const fv = s.fever > 0; cls(hype, 'fever', fv); text(hTxt, fv ? `FEVER x3 · ${s.fever.toFixed(1)}s` : s.hype > .75 ? 'KEEP TAPPING!' : 'HYPE'); show(hype, s.stats.served > 0);
    copUpdate();
  }
  function frame(dt) {
    if (Math.abs(shown - s.cash) > .001) { const d = s.cash - shown; shown = d < 0 || Math.abs(d) < s.cash * 1e-4 ? s.cash : shown + d * Math.min(1, dt * 9); }
    text(cashNum, money(shown));
    if (!hype.hidden) fill(hBar, s.hype);
    if (s.boss) { const v = s.boss.left / s.boss.need; fill(hpCur, v); lag += (v - lag) * Math.min(1, dt * 3); fill(hpLag, Math.max(v, lag)); }
  }
  game.on('served', () => bump(plate, 1.02));
  return { hudB, bottom: () => bottom, root, hype, skills, cop, toasts, toast, update, frame, quest, cash, get q() { return curQ; } };
}
