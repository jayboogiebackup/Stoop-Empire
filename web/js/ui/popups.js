// Modal stack, celebration queue and the standard popups.
import { el, q, text, cls, svg, button, press, anim, confetti, swipe, RAYS, has } from './dom.js';
import { fmt, money, time, VERSION } from '../engine.js';
import { DAILY, CRATES } from '../data.js';
import { rewardHtml } from './hud.js';

export function createPopups(ui, layer) {
  const { game, s, host, sfx, hap } = ui, stack = [], queue = [];
  // o: cls, closable, pause (default true), onClose, tapAnywhere(e)
  function modal(content, o = {}) {
    const n = el('modal ' + (o.cls || '')), m = { n, o, open: true, born: performance.now(), close(silent) { if (!m.open) return; m.open = false; stack.splice(stack.indexOf(m), 1); n.classList.add('bye'); setTimeout(() => n.remove(), 170); o.onClose?.(silent); } };
    n.append(content); press(n, { sfx: false, tap: () => { if (performance.now() - m.born < 350) return; if (o.tapAnywhere) o.tapAnywhere(); else if (o.closable && o.outside !== false) { sfx('click'); m.close(); } } });
    if (!o.tapAnywhere) content.addEventListener('pointerdown', e => { if (!e.target.closest('[data-b]') || e.target.closest('[data-b]') === n) e.stopPropagation(); });
    layer.append(n); stack.push(m); anim(content, o.slide ? [{ transform: 'translateY(100%)' }, { transform: 'none' }] : [{ transform: 'scale(.8) translateY(20px)', opacity: 0 }, { transform: 'none', opacity: 1 }], o.slide ? 260 : 200, { easing: 'cubic-bezier(.2,.9,.3,1)' }); return m;
  }
  const later = f => { queue.push(f); };
  const pump = () => { if (!stack.length && !cele && !(ui.busy?.()) && !s.cop && !s.boss && queue.length) queue.shift()(); };
  const cardEl = (title, body, c = '', rib = '') => el('card ' + c, `<div class="ribbon ${rib}"><span>${title}</span></div>${body}`);
  const closeX = m => button('x', svg('ic_close'), { tap: () => m().close() });

  // --- celebrations: a card over the street that never blocks for long
  let cele = null;
  function celebrate(o) { (o.now ? f => queue.unshift(f) : later)(() => {
    const n = el('cele ' + (o.kind || ''), `${RAYS}<div class="cart">${o.html || o.art}</div><div class="ctx"><small>${o.small}</small><b>${o.title}</b><span>${o.text}</span></div>`);
    let t; const done = () => { if (!cele) return; cele = null; clearTimeout(t); n.classList.add('bye'); setTimeout(() => n.remove(), 180); o.after?.(n); }; const born = performance.now();
    press(n, { sfx: false, tap: () => { if (performance.now() - born < (o.hold || 300)) return; done(); o.go?.(); } }); swipe(n, 'lru', () => { if (cele?.done === done) { cele = null; clearTimeout(t); } n.remove(); o.after?.(n); }); cele = { done }; layer.append(n); t = setTimeout(done, o.ms || 3200); sfx(o.sfx || 'unlock'); hap('success'); confetti(n, 26); anim(n, [{ transform: 'translateX(-50%) scale(.5)', opacity: 0 }, { transform: 'translateX(-50%) scale(1.05)', opacity: 1, offset: .7 }, { transform: 'translateX(-50%)', opacity: 1 }], 340, { easing: 'ease-out' });
  }); }
  function bossWin(e) { const b = e.boss; celebrate({ kind: 'win', art: svg(has(b.sprite + '_mad') ? b.sprite + '_mad' : b.sprite), small: 'TURF TAKEN', title: `${b.name} is out!`, text: rewardHtml({ cashValue: e.cash, tooth: e.tooth, crate: e.crate }), ms: 2400, sfx: 'cash_big', now: true }); }

  function offline() {
    const o = game.offline; if (!o) return; if (o.seconds < 300) { const c = game.collectOffline(1); ui.toast({ icon: 'ic_cash', title: '+' + money(c), text: 'Sold while you were out', kind: 'good' }); return; } // a quick look away is not worth a card
    later(() => {
      if (!game.offline) return; const c = cardEl('WHILE YOU WERE OUT', `<div class="offart">${RAYS}${svg('jay_cheer')}</div><p>Your crew kept hustling for <b>${time(o.seconds)}</b>${o.seconds > o.counted ? ` <i>(paid for ${time(o.counted)})</i>` : ''}</p><div class="bigcash">${svg('ic_cash')}<b>$0</b></div>`, 'offc');
      let m; const take = () => { const v = game.collectOffline(1); if (v) { sfx('cash_big'); hap('success'); ui.rain(); } m.close(); };
      c.append(button('big green', '<span>COLLECT</span>', { sfx: false, tap: take })); m = modal(c, { closable: true, outside: false, onClose: () => { if (game.offline) { game.collectOffline(1); sfx('cash_big'); } } });
      const b = q(c, '.bigcash b'), t0 = performance.now(); m.frame = () => { const k = Math.min(1, (performance.now() - t0) / 900); text(b, money(o.cash * k * (2 - k))); if (k === 1) m.frame = null; };
    });
  }
  const dailyReady = () => ui.open('map') && game.dailyInfo().ready;
  function daily() {
    if (!dailyReady()) return; later(() => {
      const i = game.dailyInfo(); if (!i.ready) return; const c = cardEl('DAILY DROP', `<p>Come back every day. The pile gets bigger.</p><div class="days">${DAILY.map((r, k) => `<div class="day ${k < i.index ? 'got' : k === i.index ? 'now' : ''} ${k === 6 ? 'last' : ''}"><small>DAY ${k + 1}</small><div>${r.crate ? svg('crate_' + r.crate) : ''}${r.tooth ? svg('ic_tooth') : ''}</div><b>${r.crate && r.tooth ? `${CRATES[r.crate].name} + ${r.tooth}` : r.crate ? CRATES[r.crate].name : 'x' + r.tooth}</b>${k < i.index ? `<em>${svg('ic_check')}</em>` : ''}</div>`).join('')}</div>`, 'dailyc', 'magenta');
      let m; const take = () => { const r = game.claimDaily(); if (r) { sfx('quest'); hap('success'); ui.flyRewards(r); } m.close(); }; c.append(button('big green', '<span>GRAB IT</span>', { sfx: false, tap: take }), closeX(() => m)); m = modal(c, { closable: true });
    });
  }
  function confirmSkip() {
    const g = game.prestigeGain(), c = cardEl('SKIP TOWN?', `<div class="skipart">${RAYS}${svg('jay_idle')}<div class="credgain">${svg('ic_cred')}<b>+${fmt(g)}</b></div></div><p>Vanish tonight. New city, same box, <b>bigger name</b>.</p><div class="kl"><div class="keep"><b>YOU KEEP</b><i>Street Cred &amp; perks</i><i>+${fmt(g * 10)}% prices forever</i><i>Drip &amp; gold teeth</i><i>Recipes &amp; trophies</i></div><div class="lose"><b>YOU LOSE</b><i>Cash &amp; stash</i><i>Pots, crew, upgrades</i><i>Hideout &amp; blocks</i>${s.perks.memory ? '' : '<i>Mixes on sale</i>'}</div></div>`, 'skipc', 'magenta');
    let m; const bs = el('btns'); bs.append(button('big dark', '<span>NOT YET</span>', { tap: () => m.close() }), button('big magenta', '<span>SKIP TOWN</span>', { sfx: false, tap: () => { m.close(); sfx('prestige'); hap('heavy'); ui.collapse(); Promise.resolve(host.skipTown()).then(n => { ui.update(); celebrate({ kind: 'gold', art: svg('ic_cred'), small: 'NEW CITY, WHO DIS', title: `+${fmt(n || g)} STREET CRED`, text: 'Spend it on perks that never leave you.', ms: 4000, sfx: 'legend', go: () => ui.openTab('empire', 'perks') }); ui.openTab('empire', 'perks'); }); } }));
    c.append(bs); m = modal(c, { closable: true });
  }
  function settings() {
    const c = cardEl('SETTINGS', '<div class="opts"></div>', 'setc'), box = q(c, '.opts'); let m; c.append(closeX(() => m));
    const tog = (icon, name, sub, key) => { const n = press(el('opt', `<div class="oi">${svg(icon)}</div><div><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</div><div class="sw"><i></i></div>`), { tap: () => { s.settings[key] = !s.settings[key]; host.applySettings?.(); cls(n, 'on', s.settings[key]); hap('light'); ui.update(); } }); cls(n, 'on', s.settings[key]); box.append(n); };
    tog('ic_sound', 'Sound', '', 'sound'); tog('ic_music', 'Music', '', 'music'); tog('ic_tap', 'Vibration', '', 'haptics'); tog('ic_hideout', 'Clean screen', 'Hide goal, skills and messages', 'clean'); if (s.stats.bestBlock > 20) tog('ic_skull', 'Auto-boss', 'Crew starts fights they can win', 'autoBoss');
    const g = el('sgrid'); g.append(button('cyan', '<span>REPLAY INTRO</span>', { tap: () => { m.close(); host.replayIntro?.(); } }), button('cyan', '<span>BACK UP SAVE</span>', { tap: exportSave }), button('cyan', '<span>LOAD SAVE</span>', { tap: importSave }), button('red', '<span>START OVER</span>', { tap: () => wipe(0) }));
    c.append(g, el('ver', `Stoop Empire ${VERSION}.0 · plays offline · it is all a cartoon`)); m = modal(c, { closable: true });
  }
  // Saves from before the story existed get one honest choice.
  function legacy() {
    const c = cardEl('NEW STORY', `<div class="offart small">${svg('jay_idle')}</div><p>The game now starts from <b>nothing</b>: one tin can, one street, and a story that opens up as you play.</p><p class="warn2">Starting fresh <b>deletes this save</b>: Block ${s.block}, ${money(s.cash)}, cred and drip.</p>`, 'wipec', 'magenta'); let m;
    const b = el('btns'), keep = button('big green', '<span>KEEP MY SAVE</span>', { tap: () => { m.close(); host.save(); } }), fresh = button('big dark', '<span>START FRESH</span>', { tap: () => { if (fresh._sure) return host.reset(); fresh._sure = true; text(q(fresh, 'span'), 'SURE? TAP AGAIN'); cls(fresh, 'red', true); cls(fresh, 'dark', false); } });
    b.append(fresh, keep); c.append(b); m = modal(c, { closable: true, outside: false });
  }
  const enc = x => 'STOOP3:' + btoa(unescape(encodeURIComponent(x))), dec = x => { x = x.trim(); if (!x.startsWith('STOOP3:')) return x; try { return decodeURIComponent(escape(atob(x.slice(7)))); } catch { return ''; } };
  function exportSave() {
    const c = cardEl('BACK UP SAVE', '<p>Copy this somewhere safe. Paste it back any time.</p><textarea readonly rows="5"></textarea>', 'savec'), t = q(c, 'textarea'); t.value = enc(game.serialize()); t.dataset.b = ''; let m;
    c.append(button('big green', '<span>COPY</span>', { tap: () => { const ok = () => ui.toast({ icon: 'ic_check', title: 'COPIED', text: 'Guard it with your life.', kind: 'good' }); const old = () => { t.focus(); t.select(); try { document.execCommand('copy'); } catch { /* manual copy */ } ok(); }; if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t.value).then(ok, old); else old(); } }), closeX(() => m)); m = modal(c, { closable: true });
  }
  function importSave() {
    const c = cardEl('LOAD SAVE', '<p>Paste a backup. It <b>replaces</b> your current game.</p><textarea rows="5" placeholder="STOOP3:..." spellcheck="false"></textarea><p class="err" hidden>That does not look like a Stoop Empire save.</p>', 'savec'), t = q(c, 'textarea'); let m;
    c.append(button('big magenta', '<span>LOAD IT</span>', { sfx: false, tap: (e, b) => { if (!t.value.trim() || !host.importSave(dec(t.value))) { q(c, '.err').hidden = false; sfx('nocash'); hap('fail'); anim(b, [{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 200); } } }), closeX(() => m)); m = modal(c, { closable: true, outside: false });
  }
  function wipe(step) {
    const c = cardEl(step ? 'LAST CHANCE' : 'START OVER?', `<div class="offart small">${svg(step ? 'jay_sad' : 'jay_shock')}</div><p>${step ? 'No undo. No backup. Back to the box, forever.' : 'This deletes <b>everything</b>: cash, cred, drip, recipes.'}</p>`, 'wipec', 'red'); let m;
    const b = el('btns'); b.append(button('big green', '<span>KEEP PLAYING</span>', { tap: () => m.close() }), button('big red', `<span>${step ? 'DELETE IT ALL' : 'START OVER'}</span>`, { tap: () => { m.close(); if (step) host.reset(); else wipe(1); } })); if (step) b.append(b.firstChild); c.append(b); m = modal(c, { closable: true });
  }
  const top = () => stack[stack.length - 1];
  return { modal, legacy, celebrate, bossWin, offline, daily, dailyReady, confirmSkip, settings, wipe, exportSave, pump, top, stack, queue, cele: () => cele, back() { const m = top(); if (m) { if (m.o.closable) m.close(); return true; } if (cele) { cele.done(); return true; } return false; }, frame() { top()?.frame?.(); } };
}
