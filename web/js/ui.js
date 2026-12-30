// DOM UI over the street canvas. See DESIGN.md. Pieces live in ./ui/*.js
import { el, q, cls, show, prop, svg, dataUri, press, bump, anim, shake, installPress, setPressHooks } from './ui/dom.js';
import { fmt, money } from './engine.js';
import { HIDEOUTS } from './data.js';
import { createHud, rewardHtml } from './ui/hud.js';
import { createKit } from './ui/shopkit.js';
import { createGrow, createCrew } from './ui/grow.js';
import { createMarket } from './ui/market.js';
import { createLab } from './ui/lab.js';
import { createDrip } from './ui/drip.js';
import { createEmpire, scenery } from './ui/empire.js';
import { createPopups } from './ui/popups.js';
import { createPanel } from './ui/panel.js';
import { createPlants } from './ui/plants.js';
import { createBattle } from './ui/battle.js';

const compact = l => l.h < 680 || l.w < 350;
const TABS = [['grow', 'GROW'], ['crew', 'CREW'], ['market', 'MARKET'], ['lab', 'LAB'], ['drip', 'DRIP'], ['empire', 'EMPIRE']];

export function createUI(app, game, host) {
  const s = game.s, root = app.querySelector('#ui'); root.replaceChildren(); let L = null, tab = 'grow';
  const sfx = (n, o) => { try { host.audio?.sfx(n, o); } catch { /* audio is optional */ } }, hap = k => { try { host.native?.haptic(k); } catch { /* optional */ } };
  setPressHooks({ click: () => { sfx('click'); hap('tick'); } }); installPress(root);
  root.style.setProperty('--hand', `url("${dataUri('ic_tap')}")`);

  const ui = { game, s, host, sfx, hap, get layout() { return L; }, openTab, locked, goTip, balance, flyRewards, rain, collapse: () => expand(false), update: () => update(), afterClaim };
  const hud = createHud(ui); ui.toast = hud.toast;
  const popLayer = el('pops'), pops = createPopups(ui, popLayer);
  Object.assign(ui, { modal: pops.modal, settings: pops.settings, confirmSkip: pops.confirmSkip, daily: pops.daily, dailyReady: pops.dailyReady });
  const kit = createKit(ui), grow = createGrow(ui, kit), crew = createCrew(ui, kit), market = createMarket(ui, kit), lab = createLab(ui, kit), drip = createDrip(ui, kit), empire = createEmpire(ui, kit), T = { grow, crew, market, lab, drip, empire };

  // --- panel
  const pan = createPanel(ui, root), { heads, bodies } = pan, plants = createPlants(ui, popLayer), battle = createBattle(ui, popLayer);
  for (const [id] of TABS) { heads.append(T[id].head); bodies.append(T[id].body); T[id].head.hidden = T[id].body.hidden = true; }
  const expand = on => { if (L && (on ? pan.mode !== 'up' : pan.mode === 'up')) pan.go(on ? 'up' : 'mid'); };
  Object.assign(ui, { battle, plants, modalOpen: () => pops.stack.length > 0, busy: () => plants.on || battle.on, moved: m => { if (m === 'down') sawRoom(); if (m !== 'up') autoTall = false; update(); } });
  // One-time nudge once there is a second plant to look at.
  const coach = el('coach', `<b>SWIPE DOWN:<br>YOUR GROW ROOM</b><i>${svg('ic_tap')}</i>`); coach.hidden = true; pan.node.append(coach);
  let roomSeen = false, coachT = 0; try { roomSeen = localStorage.getItem('stoop_room') === '1'; } catch { /* storage is optional */ }
  function sawRoom() { if (roomSeen) return; roomSeen = true; try { localStorage.setItem('stoop_room', '1'); } catch { /* optional */ } }
  function roomHints() {
    const own = s.pots.filter((p, i) => p.lv && i < game.potSlots()).length, waiting = s.pots.some((p, i) => p.lv && i < game.potSlots() && !game.isHot(i) && !p.auto && (!p.on || (game.potInfo(i).ripe && s.stock[i] < game.stashCap(i) - 1)));
    show(pan.room, own > 1 || roomSeen); show(pan.room._d ||= q(pan.room, '.dot'), waiting && pan.mode !== 'down');
    const want = !roomSeen && own > 1 && pan.mode === 'mid' && !pan.busy && !s.boss && !s.cop && !pops.stack.length && !pops.cele() && !ui.busy(); if (!want) { coachT = Math.min(coachT, 0); show(coach, false); return; }
    coachT++; show(coach, coachT > 0 && coachT < 90); if (coachT > 340) coachT = 0; // 9 seconds on, then a break
  }

  // --- nav
  const nav = el('nav'), navB = {};
  for (const [id, name] of TABS) { const n = press(el('nb n-' + id, `<div class="ni">${svg('ic_' + id)}<i class="lk">${svg('ic_lock')}</i><em class="dot" hidden></em></div><span>${name}</span>`), { sfx: false, tap: () => tapTab(id) }); n._d = q(n, '.dot'); navB[id] = n; nav.append(n); }
  const LOCKS = { market: () => !game.marketOpen(), lab: () => !game.labOpen(), drip: () => s.stats.bestBlock < 6 && !Object.keys(s.gear).length && !Object.values(s.crates).some(Boolean) };
  const WHY = { market: ['THE MARKET', 'Move into the tent to trade.'], lab: ['THE LAB', 'You need the van for that smell.'], drip: ['DRIP', 'Beat the Block 5 rival for your first crate.'] };
  function locked(id) { return !!LOCKS[id]?.(); }
  function tapTab(id) {
    if (locked(id)) { sfx('nocash'); shake(navB[id]); hud.toast({ icon: 'ic_lock', title: WHY[id][0], text: WHY[id][1] }); return; }
    if (pan.mode === 'down') { sfx('tab'); hap('tick'); openTab(id); return; }
    if (id === tab) { if (T[id].body.scrollTop > 4) T[id].body.scrollTo({ top: 0, behavior: 'smooth' }); else expand(pan.mode !== 'up'); return; } sfx('tab'); hap('tick'); openTab(id);
  }
  const TALL = { lab: 1, drip: 1, empire: 1 }; let autoTall = false; const small = () => L && L.basePanelH < 210;
  function openTab(id, view) {
    if (!T[id] || locked(id)) return false; if (view) T[id].setView?.(view);
    if (L && pan.mode === 'down' && !(small() && TALL[id])) pan.go('mid');
    if (id !== tab || T[id].body.hidden) { show(T[tab].head, false); show(T[tab].body, false); tab = id; show(T[id].head, true); show(T[id].body, true); anim(T[id].body, [{ transform: 'translateY(16px)', opacity: .2 }, { transform: 'none', opacity: 1 }], 200, { easing: 'ease-out' }); for (const k in navB) cls(navB[k], 'on', k === id); root.dataset.tab = id; }
    // Short phones: management tabs need the room, so they open tall and fold back when you return to the shop.
    if (small()) { if (TALL[id] && pan.mode !== 'up') { pan.go('up', true); autoTall = true; } else if (!TALL[id] && autoTall) { autoTall = false; if (pan.mode === 'up') pan.go('mid', true); } }
    update(); return true;
  }

  // --- bottleneck advice
  let balState = 'ok', balSince = 0;
  function balance() {
    const p = game.prodRate(), c = game.crewRate() + (s.stats.taps > 30 ? game.tapPower() * 1.5 : 0), units = game.units(); let cap = 0; s.pots.forEach((x, i) => { if (x.lv && i < game.potSlots()) cap += game.stashCap(i); }); const full = units / Math.max(1, cap);
    let st = full > .72 ? 'crew' : full < .06 && c > p * 1.1 && s.stats.served > 1 ? 'grow' : 'ok'; if (st !== balState && s.clock - balSince < 3) st = balState; else if (st !== balState) { balState = st; balSince = s.clock; }
    const sub = `<u>${svg('ic_grow')}${fmt(p)}/s</u><u>${svg('ic_crew')}${fmt(game.crewRate())}/s</u>`;
    return st === 'crew' ? { state: st, to: 'crew', title: 'STASH IS FULL', sub: tab === 'crew' ? 'Sell faster!' : 'Go to CREW', full } : st === 'grow' ? { state: st, to: 'grow', title: 'SOLD OUT', sub: tab === 'grow' ? 'Grow more!' : 'Go to GROW', full } : { state: st, to: tab === 'grow' ? 'crew' : 'grow', title: s.stats.harvests ? 'BUSINESS GOOD' : 'TAP THE CAN', sub, full };
  }

  // --- guidance: the quest tip gets a pulsing ring (nav tab first, then the exact button)
  let ring = null;
  const setRing = n => { if (ring === n) return; ring?.classList.remove('tip'); ring = n; ring?.classList.add('tip'); };
  const hand = el('hand'); hand.innerHTML = svg('ic_tap');
  function affordable(Q) { const st = Q.stat; if (st === 'autos') return game.canBuy('auto', 0); if (st === 'jay') return game.canBuy('jay'); if (/^pot\d/.test(st)) return game.canBuy('pot', +st.slice(3)); if (st === 'crewKinds') return s.crew.some((c, i) => !c && game.canBuy('crew', i)); if (/^crew\d/.test(st)) return game.canBuy('crew', +st.slice(4)); if (st === 'hideout') return game.canBuy('hideout'); if (st === 'cooks') return s.cash >= game.cookCost(0); if (st === 'prestiges') return game.canPrestige(); if (st === 'dumps') return game.units() >= 1; return true; }
  function guide() {
    const Q = game.quest(); let t = null, h = ''; const quiet = s.boss || s.cop || pops.stack.length || ui.busy();
    if (!quiet && !Q.done && Q.main) {
      if (T[Q.tip] && !locked(Q.tip) && affordable(Q)) t = tab === Q.tip && pan.mode !== 'down' ? T[Q.tip].target(Q.stat) || null : navB[Q.tip];
      else if (host.stage) h = ''; /* the stage points at its own targets */ else if (Q.tip === 'pot' && s.quest < 2) h = 'pot'; else if (s.quest < 8 && (Q.tip === 'street' || !affordable(Q) || !Q.tip)) h = game.bestStock() >= 0 ? (s.stats.taps < 60 ? 'street' : '') : 'pot';
    }
    setRing(t);
    if (h) { const p = h === 'pot' ? host.stage?.potPos?.(0) || { x: L.w / game.potSlots() / 2, y: L.potsTop + L.potsH * .6 } : { x: L.w * .5, y: L.potsTop - L.streetH * .22 }; prop(hand, 'left', Math.round(p.x) + 'px'); prop(hand, 'top', Math.round(p.y) + 'px'); } show(hand, !!h);
  }
  function goTip(Q) { const map = { hideout: 'home', dumps: null }; if (locked(Q.tip)) return tapTab(Q.tip); openTab(Q.tip, map[Q.stat] || undefined); const n = T[Q.tip].target?.(Q.stat); n?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); guide(); if (n) bump(n, 1.15); }
  function afterClaim() { if (s.quest === 8 && pops.dailyReady()) setTimeout(pops.daily, 900); const Q = game.quest(); if (T[Q.tip] && !locked(Q.tip) && s.quest < 12) openTab(Q.tip, Q.stat === 'hideout' ? 'home' : undefined); }

  // --- little rewards
  function flyRewards(r) { const n = el('fly', rewardHtml(r)); if (n.innerHTML) { root.append(n); setTimeout(() => n.remove(), 1300); } }
  function rain() { const n = el('rain'); for (let i = 0; i < 22; i++) n.append(Object.assign(el('', svg(i % 3 ? 'fx_bill' : 'fx_coin'), 'i'), { style: `left:${(i * 37) % 96}%;animation-delay:${(i * .053).toFixed(2)}s;--r:${(i * 67) % 360}deg` })); root.append(n); setTimeout(() => n.remove(), 2600); }

  root.append(hand, hud.hype, hud.skills, hud.root, pan.node, nav, hud.cop, hud.toasts, popLayer);

  // --- events
  const row = e => e.kind === 'pot' ? grow.rows[e.i] : e.kind === 'crew' ? crew.rows[e.i] : e.kind === 'jay' ? crew.jay : null;
  game.on('milestone', e => { sfx('milestone'); hap('success'); kit.flash(row(e), `x${e.mult} OUTPUT!`); });
  game.on('buy', e => { if (e.kind === 'hideout') { expand(false); setTimeout(() => { if (tab === 'empire') openTab('grow'); }, 700); } }); // the new pot is waiting there
  game.on('unlock', e => {
    if (e.kind === 'hideout') { const h = e.hideout; pops.celebrate({ kind: 'move', art: scenery(h.id), small: 'MOVING DAY', title: h.name, text: h.blurb, ms: 3600 }); const i = HIDEOUTS.indexOf(h); if (i === 1 && s.stats.prestiges === 0) pops.celebrate({ art: svg('ic_market'), small: 'NEW TAB', title: 'The Market', text: 'Dump your stash when prices spike.', go: () => openTab('market') }); if (i === 2 && s.stats.prestiges === 0) pops.celebrate({ art: svg('ic_lab'), small: 'NEW TAB', title: 'The Lab', text: 'Mix dumb things into your product.', go: () => openTab('lab') }); }
    if (e.kind === 'skill') pops.celebrate({ art: svg('sk_' + e.skill.id), small: 'NEW SKILL', title: e.skill.name, text: e.skill.text });
    if (e.kind === 'ingredient') pops.celebrate({ art: e.ings.map(x => svg('ing_' + x.id)).join(''), small: e.ings.length > 1 ? 'NEW INGREDIENTS' : 'NEW INGREDIENT', title: e.ings.map(x => x.name).join(', '), text: 'Waiting on the lab shelf.', ms: 2400, go: () => openTab('lab') });
    if (e.kind === 'prestige') pops.celebrate({ kind: 'gold', art: svg('ic_cred'), small: 'YOU ARE A LEGEND', title: 'Skip Town unlocked', text: 'Start over with permanent Street Cred.', ms: 4500, go: () => openTab('empire', 'home') });
  });
  game.on('bosswin', pops.bossWin);
  game.on('buy', e => { if (e.kind === 'pot' && e.first) plants.seeds(e.i); });
  game.on('bossintro', () => { plants.skip(); pops.cele()?.done(); expand(false); });
  game.on('cop', () => { plants.skip(); expand(false); });
  game.on('bosslose', e => { const r = game.readiness(); hud.toast({ icon: 'ic_skull', title: e.fled ? 'YOU RAN. SMART.' : `${e.boss.name} out-hustled you`, text: r.supply <= r.power ? 'Fill the stash, then go again.' : 'Upgrade Jay and the crew first.', kind: 'bad', ms: 3000 }); });
  game.on('busted', e => hud.toast({ icon: 'cop_look', title: 'BUSTED!', text: `Fined ${money(e.fine)} and lost half the stash.`, kind: 'bad', ms: 2600 }));
  game.on('achieve', e => { sfx('quest'); hud.toast({ icon: 'ic_trophy', title: e.a.name, text: '+2% prices', kind: 'gold', ms: 1400 }); });
  game.on('quest', () => { sfx('unlock'); bump(hud.quest, 1.07); });
  game.on('news', n => { sfx(n.up ? 'market_up' : 'sad'); });

  let tick = 0;
  function update() {
    if (!L) return; hud.update(); T[tab].update();
    if (tick++ % 4 === 0) for (const [id] of TABS) { const lk = locked(id); cls(navB[id], 'locked', lk); show(navB[id]._d, !lk && id !== tab && T[id].dot()); }
    guide(); roomHints(); if (!ui.busy()) pops.pump();
  }
  function resize(l) {
    L = l; const S = root.style, set = (k, v) => S.setProperty(k, v + 'px');
    set('--navH', l.navH); set('--potsTop', l.potsTop); set('--baseH', l.basePanelH); set('--stageH', l.stageH); root.classList.toggle('compact', compact(l)); root.classList.toggle('wide', l.w >= 400); pan.resize(l);
    hud.hudB(); update();
  }
  openTabInit(); function openTabInit() { show(T.grow.head, true); show(T.grow.body, true); cls(navB.grow, 'on', true); root.dataset.tab = 'grow'; for (const [id] of TABS) if (id !== 'grow') { T[id].head._v = T[id].body._v = false; } }
  return {
    resize, update, openTab, layer: root, toast: hud.toast,
    frame(dt) { if (!L) return; hud.frame(dt); lab.frame(dt); pops.frame(); battle.frame(); },
    start() { pops.offline(); if (s.quest > 8) pops.daily(); update(); },
    back() { if (pops.stack.length) return pops.back(); if (battle.on || plants.skip()) return true; if (pops.back()) return true; if (L && pan.mode !== 'mid') { pan.go('mid'); return true; } return false; },
    showOffline: () => pops.offline(),
    pickHotbar: i => plants.pick(i),
    hudBottom: () => (L?.insets.top || 0) + hud.bottom(),
    cashTarget: () => ({ x: 34, y: (L?.insets.top || 0) + (L && compact(L) ? 23 : 28) }),
    scene: () => lab.cooking() ? 'lab' : '',
    paused: () => pops.stack.some(m => m.o.pause !== false),
    debug: { pan, plants, battle, pops, lab, drip, empire, hud, expand }
  };
}
