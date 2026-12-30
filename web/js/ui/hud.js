// What floats over the street, and as little of it as possible: a money line, one progress line (which turns into the boss),
// a goal chip and phone chip on the left, skills on the right, a hype hairline, and the 5-0 overlay. Nothing shows before its feature opens.
import { el, q, text, html, cls, show, prop, fill, bar, svg, button, press, bump, shake, anim, swipe, floater, memo, PHONE_ICON } from './dom.js';
import { fmt, money, BLOCK_SIZE, T } from '../engine.js';
import { SKILLS, CRATES } from '../data.js';

export const rewardHtml = r => [r.cashValue ? `<b class="rw">${svg('ic_cash')}${money(r.cashValue)}</b>` : '', r.cash && r.cashValue == null ? `<b class="rw">${svg('ic_cash')}${money(r.cash)}</b>` : '', r.tooth ? `<b class="rw">${svg('ic_tooth')}${r.tooth}</b>` : '', r.crate ? `<b class="rw">${svg('crate_' + r.crate)}${CRATES[r.crate].name}</b>` : ''].join('');
const BUFF_ICON = { frenzy: 'ic_cash', click: 'ic_tap', grow: 'ic_grow', smooth: 'jay_hide' };

const SURE = 1.15; // the odds assume you keep harvesting; only promise a win with some room to spare
export function createHud(ui) {
  const { game, s, sfx, hap } = ui, root = el('hud');
  // --- line 1: money
  const top = el('hud-top'), cash = press(el('cashbox', `<i>${svg('ic_cash')}</i><span class="num">$0</span><small></small>`), { tap: () => ui.open('trophies') && ui.openTab('empire', 'stats') });
  const teeth = press(el('teeth', `<i>${svg('ic_tooth')}</i><span class="num">0</span>`), { tap: () => ui.openTab('drip', 'shop') });
  const gear = press(el('gear', svg('ic_settings')), { tap: () => ui.settings() }); gear.setAttribute('role', 'button'); gear.setAttribute('aria-label', 'Settings'); gear.dataset.act = 'settings';
  top.append(cash, teeth, gear); const cashNum = q(cash, '.num'), cashRate = q(cash, 'small'), teethNum = q(teeth, '.num');

  // --- line 2: block strip / boss
  const plate = el('plate'), blk = el('blk', `<b></b><div class="pips">${'<i></i>'.repeat(BLOCK_SIZE)}</div><em>${svg('ic_skull')}</em>`), bName = q(blk, 'b'), pips = [...blk.querySelectorAll('.pips i')], skull = q(blk, 'em');
  const ready = el('bready', `<div class="face"></div><div class="mid"><div class="nm"><span></span><em></em></div><div class="odds">${bar('ready')}<div class="rp"></div><span></span></div></div>`), fight = button('fight magenta', '<span>FIGHT</span>', { sfx: false, tap: () => s.rematch > 0 ? (sfx('nocash'), shake(ready)) : ui.battle.ask(fight) }); ready.append(fight);
  const boss = el('bfight', `<div class="face"></div><div class="mid"><div class="top"><div class="nm"></div><div class="tm">${svg('ic_clock')}<span></span></div></div><div class="hp"><i class="lag"></i><i class="cur"></i><u></u><span></span></div></div><div class="bmsg" hidden></div>`), flee = button('flee dark', '<span>RUN</span>', { tap: () => game.flee() }); boss.append(flee);
  plate.append(blk, ready, boss); root.append(top, plate);
  const rNm = q(ready, '.nm span'), rTag = q(ready, '.nm em'), rBar = q(ready, '.bar'), rFill = q(rBar, 'i'), rTxt = q(ready, '.odds > span'), rPips = q(ready, '.rp'), hp = q(boss, '.hp'), hpCur = q(boss, '.cur'), hpLag = q(boss, '.lag'), hpTxt = q(boss, '.hp span'), bNm = q(boss, '.nm'), bTime = q(boss, '.tm span'), bMsg = q(boss, '.bmsg'); bMsg._v = false;
  let rmMax = 0, msgT = 0, held = '';
  // One bold word over the boss's name line; `hold` keeps it until replaced.
  function say(t, c = '', ms = 900) { clearTimeout(msgT); text(bMsg, t); bMsg.className = 'bmsg ' + c; bMsg._c = {}; show(bMsg, true); anim(bMsg, [{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 160, { easing: 'ease-out' }); held = ms ? '' : t; if (ms) msgT = setTimeout(() => show(bMsg, false), ms); }
  const hush = () => { clearTimeout(msgT); held = ''; show(bMsg, false); };
  const jolt = c => { boss.classList.remove(c); void boss.offsetWidth; boss.classList.add(c); };
  game.on('bossmove', m => { say(m.name, 'warn', 0); sfx('sting', { vol: .6 }); hap('medium'); jolt('jolt'); });
  game.on('bosscounter', () => { say('SHUT DOWN!', 'good', 800); hap('heavy'); jolt('jolt'); });
  game.on('bosshit', ({ move }) => { hap('fail'); jolt('ouch'); if (move.id === 'stun') say(`SPEECHLESS ${T.stun}s`, 'bad', 0); else { say(move.id === 'poach' ? `POACHED +${Math.round(T.poach * 100)}%` : `-${Math.round(T.swipe * 100)}% STASH`, 'bad', 1200); if (move.id === 'poach') jolt('heal'); } });
  game.on('bossrage', () => { cls(boss, 'rage', true); if (!s.boss?.move) say('BIG MAD!', 'warn', 1000); jolt('jolt'); hap('heavy'); });
  game.on('bossintro', () => { cls(boss, 'rage', false); hush(); });
  game.on('bosslose', () => { rmMax = s.rematch; hush(); });
  game.on('rematchready', () => { rmMax = 0; hap('heavy'); sfx('boss_in', { vol: .4, pitch: 3 }); anim(ready, [{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(.97)' }, { transform: 'none' }], 420, { easing: 'ease-out' }); });

  // --- left column: goal chip (owned by notes.js), phone, running buffs
  const left = el('lcol'), phone = press(el('rc phonec', `<div>${PHONE_ICON}</div><em hidden></em>`), { tap: () => ui.phone.open() }), phN = q(phone, 'em'); phN._v = false; phone.setAttribute('aria-label', 'Phone');
  const chips = el('buffs'), chipMap = new Map(); left.append(phone, chips);

  // --- hype hairline
  const hype = el('hype', `<b></b><div><i></i></div>`), hTxt = q(hype, 'b'), hFill = q(hype, 'i');

  // --- skills: a slim column on the right edge. Swipe right to tuck it away, tap the tab to bring it back.
  const skills = el('skills'), tab = press(el('sktab', `<div>${svg('ic_down')}</div>`), { tap: () => stow(false) }); tab.setAttribute('aria-label', 'Show skills');
  const sk = SKILLS.slice().sort((a, b) => a.block - b.block).map(d => { const n = press(el('sk', `<div class="sf">${svg('sk_' + d.id)}<i class="cd"></i><span></span></div>`), { sfx: false, tap: () => useSkill(d.id) }); n._id = d.id; n._cd = q(n, '.cd'); n._tx = q(n, 'span'); n._v = false; n.hidden = true; n.setAttribute('aria-label', d.name); skills.append(n); return n; });
  let stowed = memo.get('skills', false), called = false, wasReady = 0, skN = 0;
  function stow(on) { stowed = on; called = false; memo.set('skills', on); if (!on) anim(skills, [{ translate: '110% 0' }, { translate: '0 0' }], 220, { easing: 'cubic-bezier(.2,.9,.3,1)' }); skillsUpdate(); }
  swipe(skills, 'r', () => stow(true)); swipe(tab, '', () => {});
  function useSkill(id) {
    const k = game.skillInfo(id), n = sk.find(x => x._id === id); if (!game.skill(id)) { sfx('nocash'); shake(n); return; }
    sfx('party' === id ? 'fever_start' : 'whoosh'); hap('medium'); bump(n, 1.3); floater(n, k.name + '!', 'skf'); ui.used('skills'); update();
  }
  function skillsUpdate() {
    const on = ui.open('skills') && ui.host.panel !== 'up' && !ui.clean(); let n = 0, rdy = 0;
    for (const x of sk) { const d = game.skillInfo(x._id); show(x, d.unlocked); if (!d.unlocked) continue; n++; if (!d.wait && !(d.active > 0)) rdy++;
      cls(x, 'active', d.active > 0); cls(x, 'ready', !d.wait); prop(x._cd, '--p', (d.active > 0 ? 0 : Math.round(d.wait / d.cd * 200) / 2) + '%'); show(x._cd, d.wait > 0 && !d.active); text(x._tx, d.active > 0 ? Math.ceil(d.active) + '' : d.wait > 0 ? (d.wait > 99 ? Math.ceil(d.wait / 60) + 'm' : Math.ceil(d.wait) + '') : ''); }
    if (n !== skN) { skN = n; place(); }
    if (s.boss && !(s.boss.intro > 0)) { if (stowed && !called && rdy > wasReady && on) { called = true; anim(skills, [{ translate: '110% 0', scale: 1 }, { translate: '0 0', scale: 1.15, offset: .6 }, { translate: '0 0', scale: 1 }], 420, { easing: 'ease-out' }); } wasReady = rdy; } else { called = false; wasReady = 0; }
    const out = stowed && !called; show(skills, on && n > 0 && !out); show(tab, on && n > 0 && out);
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

  // --- layout: every line has a fixed height, so the bottom of the HUD is known without measuring
  let mode = '', bottom = 0, small = false; const LINE = { block: [22, 18], ready: [46, 42], fight: [54, 48], none: [0, 0] };
  function place() {
    const L = ui.layout; if (!L) return; small = L.h < 680 || L.w < 350; const k = small ? 1 : 0, line = LINE[mode || 'none'][k]; bottom = 4 + (cash.hidden ? 0 : [38, 32][k]) + (line ? [4, 3][k] + line : 0) + 2;
    const st = root.parentNode.style, inT = L.insets.top || 0, room = L.potsTop - inT - bottom - 14, n = Math.max(1, skN); st.setProperty('--hudB', bottom + 'px'); st.setProperty('--skp', Math.max(36, Math.min(46, Math.floor(room / n))) + 'px');
    st.setProperty('--slotY', (inT + (small && mode === 'block' ? bottom - line - 2 : bottom + 4)) + 'px');
  }
  let shown = s.cash, bossKey = '', lag = 1, lastTeeth = s.teeth, lastPip = -1, place0 = '', cheer = 0, dist = -1;
  function update() {
    const now = performance.now(), op = ui.open, c0 = op('cash'); if (cash.hidden === c0) { show(cash, c0); show(gear, c0); place(); }
    const rate = game.recent(); text(cashRate, op('jay') && rate > 0 ? `${money(rate)}/s` : ''); text(teethNum, fmt(s.teeth)); if (s.teeth > lastTeeth) bump(teeth, 1.25); lastTeeth = s.teeth; show(teeth, op('drip'));
    // block strip / boss
    const m = !op('blocks') ? 'none' : s.boss && !(s.boss.intro > 0) ? 'fight' : game.isBossBlock() ? 'ready' : 'block';
    if (m !== mode) { const was = mode; mode = m; show(blk, m === 'block'); show(ready, m === 'ready'); show(boss, m === 'fight'); root.dataset.mode = m; place(); lag = 1; if (was) anim(plate, m === 'fight' ? [{ transform: 'translateY(-130px)' }, { transform: 'translateY(8px)', offset: .7 }, { transform: 'none' }] : [{ transform: 'scale(.94)', opacity: .4 }, { transform: 'none', opacity: 1 }], m === 'fight' ? 420 : 220, { easing: 'ease-out' }); }
    if (m === 'block') {
      const d = Math.floor((s.block - 1) / 10); if (d !== dist) { if (dist >= 0 || s.block % 10 === 1) cheer = now + 2600; dist = d; } // the district only says its name on arrival
      text(bName, now < cheer ? game.district().name : 'BLOCK ' + s.block);
      if (lastPip !== s.served) { pips.forEach((p, i) => { cls(p, 'on', i < s.served); cls(p, 'cur', i === s.served); }); if (s.served > 0 && lastPip >= 0) bump(pips[s.served - 1], 1.7); lastPip = s.served; }
      cls(skull, 'next', s.block % 5 === 4);
    } else if (m !== 'none') {
      const b = s.boss || game.bossInfo(), k = b.sprite + b.name + s.block; if (k !== bossKey) { bossKey = k; for (const n of [ready, boss]) html(q(n, '.face'), svg(b.sprite)); text(rNm, b.name); text(bNm, b.name); }
      if (m === 'ready') {
        const wait = s.rematch > 0, r = game.readiness().ratio, g = game.grudge?.() || 0; cls(ready, 'wait', wait); show(rBar, !wait); show(rPips, wait); show(rTag, g > 0 && !small); text(rTag, `GRUDGE +${Math.round(g * 100)}%`);
        if (wait) { rmMax = Math.max(rmMax, s.rematch); if (rPips.childElementCount !== rmMax) rPips.innerHTML = '<i></i>'.repeat(rmMax); [...rPips.children].forEach((p, i) => cls(p, 'on', i < rmMax - s.rematch)); text(rTxt, `LAUGHING AT YOU · SERVE ${s.rematch} MORE`); }
        else { prop(ready, '--rc', r >= SURE ? '#5fd43a' : r >= .75 ? '#ffc21a' : '#ff4545'); fill(rFill, r); const pc = Math.floor(r * 100); text(rTxt, r >= SURE ? 'YOU GOT THIS' : r >= .75 ? `CLOSE ${pc}%` : `LOOKS ROUGH ${pc}%`); }
        cls(fight, 'ready', !wait && r >= 1); cls(fight, 'weak', wait || r < .5);
      } else {
        const B = s.boss; text(bTime, String(Math.max(0, Math.ceil(B.t)))); cls(boss, 'late', B.t < 8); text(hpTxt, fmt(Math.ceil(B.left)));
        if (held && !B.move && !(B.stun > 0)) hush(); else if (B.stun > 0) { held = 'x'; text(bMsg, `SPEECHLESS ${Math.ceil(B.stun)}s`); }
      }
    }
    // left column
    const up = ui.host.panel === 'up'; show(left, !up && !s.boss && !ui.clean()); show(phone, op('phone')); const un = ui.phone.unread(); show(phN, un > 0); text(phN, un);
    for (const [id, n] of chipMap) if (!s.buffs.some(b => b.id === id)) { n.remove(); chipMap.delete(id); }
    for (const b of s.buffs) { let n = chipMap.get(b.id); if (!n) { n = el('rc buff', `<div>${svg(BUFF_ICON[b.id] || 'ic_star')}</div><b></b>`); n._b = q(n, 'b'); chipMap.set(b.id, n); chips.append(n); anim(n, [{ transform: 'scale(0)' }, { transform: 'none' }], 260); } const l = b.until - s.clock; text(n._b, Math.ceil(l) + 's'); prop(n, '--p', Math.round(l / b.dur * 100) + '%'); }
    skillsUpdate();
    const fv = s.fever > 0, lit = fv || s.hype > .02; cls(hype, 'fever', fv); cls(hype, 'lit', lit); text(hTxt, fv ? `FEVER x3 · ${Math.ceil(s.fever)}s` : s.hype >= .75 ? 'KEEP TAPPING!' : ''); show(hype, op('hype'));
    copUpdate();
  }
  function frame(dt) {
    if (Math.abs(shown - s.cash) > .001) { const d = s.cash - shown; shown = d < 0 || Math.abs(d) < s.cash * 1e-4 ? s.cash : shown + d * Math.min(1, dt * 9); }
    text(cashNum, money(shown));
    if (!hype.hidden) fill(hFill, s.hype);
    if (s.boss) { const v = s.boss.left / s.boss.need; fill(hpCur, v); lag += (v - lag) * Math.min(1, dt * 3); fill(hpLag, Math.max(v, lag)); }
  }
  for (const n of [cash, gear, teeth, blk, ready, boss, hype, skills, tab, left, phone]) { n.hidden = true; n._v = false; }
  game.on('served', () => { if (mode === 'ready' && s.rematch > 0) bump(rPips, 1.12); });
  return { place, bottom: () => bottom, root, left, hype, skills, tab, cop, update, frame, cash, blk, phone, gear, get mode() { return mode; } };
}
