// DOM UI over the street canvas. See DESIGN.md. Pieces live in ./ui/*.js
// Everything on screen goes through ui.open(id): the engine's has(id), minus features still waiting for their unlock card.
import { el, q, cls, show, prop, svg, press, bump, anim, shake, installPress, setPressHooks, memo, MAP_ICON } from './ui/dom.js';
import { fileUrl } from './sprites.js';
import { fmt, money } from './engine.js';
import { HIDEOUTS, CREW, PERKS, PRODUCTS } from './data.js';
import { createHud, rewardHtml } from './ui/hud.js';
import { createNotes } from './ui/notes.js';
import { createPhone } from './ui/phone.js';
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
import { createMap } from './ui/map.js';

const compact = l => l.h < 680 || l.w < 350;
// tab, label, the feature that opens it
const TABS = [['grow', 'GROW', 'grow'], ['crew', 'CREW', 'jay'], ['market', 'MARKET', 'market'], ['lab', 'LAB', 'lab'], ['drip', 'DRIP', 'drip'], ['empire', 'HOME', 'home'], ['map', 'MAP', 'map']];
const NEED = Object.fromEntries(TABS.map(t => [t[0], t[2]]));

export function createUI(app, game, host) {
  const s = game.s, root = app.querySelector('#ui'); root.replaceChildren(); let L = null, tab = 'grow', map = null;
  const sfx = (n, o) => { try { host.audio?.sfx(n, o); } catch { /* audio is optional */ } }, hap = k => { try { host.native?.haptic(k); } catch { /* optional */ } };
  setPressHooks({ click: () => { sfx('click'); hap('tick'); } }); installPress(root);
  root.style.setProperty('--hand', `url("${fileUrl('ic_tap')}")`);

  const waiting = new Set(), cards = []; let touched = performance.now();
  const ui = { game, s, host, sfx, hap, tapAt: -1e4, get layout() { return L; }, open: id => game.has(id) && !waiting.has(id), clean: () => !!s.settings.clean, compact: () => !!L && compact(L), openTab, locked, goTip, balance, flyRewards, rain, used, collapse: () => expand(false), update: () => update(), afterClaim };
  window.addEventListener('pointerdown', () => { touched = performance.now(); }, true);
  window.addEventListener('pointerup', e => { if (e.target.closest?.('#ui [data-b]')) ui.tapAt = performance.now(); }, true);
  const idle = () => (performance.now() - touched) / 1000;

  const popLayer = el('pops'), pops = createPopups(ui, popLayer), onMap = () => !!map?.on;
  Object.assign(ui, { modal: pops.modal, settings: pops.settings, confirmSkip: pops.confirmSkip, daily: pops.daily, dailyReady: pops.dailyReady, modalOpen: () => pops.stack.length > 0 || onMap(), busy: () => plants.on || battle.on || !!pops.cele(), toast: t => notes.toast(t) });
  const phone = ui.phone = createPhone(ui, popLayer), hud = createHud(ui), notes = createNotes(ui); hud.left.prepend(notes.chip); ui.ping = () => anim(hud.phone, [0, -14, 12, -9, 6, 0].map(r => ({ transform: `rotate(${r}deg)` })), 480, { easing: 'linear' });
  const kit = createKit(ui), grow = createGrow(ui, kit), crew = createCrew(ui, kit), market = createMarket(ui, kit), lab = createLab(ui, kit), drip = createDrip(ui, kit), empire = createEmpire(ui, kit), P = { grow, crew, market, lab, drip, empire };

  // --- panel
  const pan = createPanel(ui, root), { heads, bodies } = pan, plants = ui.plants = createPlants(ui, popLayer), battle = ui.battle = createBattle(ui, popLayer);
  for (const id in P) { heads.append(P[id].head); bodies.append(P[id].body); P[id].head.hidden = P[id].body.hidden = true; }
  const expand = on => { if (L && (on ? pan.mode !== 'up' : pan.mode === 'up')) pan.go(on ? 'up' : 'mid'); };
  ui.moved = m => { if (m === 'down') { sawRoom(); used('room'); } if (m !== 'up') autoTall = false; look(); update(); };
  // A hand that pulls the list down once, for players who have not found the grow room and are doing nothing.
  const coach = el('coach', svg('ic_tap')); coach.hidden = true; coach._v = false; pan.node.append(coach);
  let roomSeen = !!memo.get('room', 0); const sawRoom = () => { if (!roomSeen) { roomSeen = true; memo.set('room', 1); } };

  // --- nav: a tab exists once its feature is open
  const nav = el('nav'), navB = {};
  for (const [id, name] of TABS) { const n = press(el('nb n-' + id, `<div class="ni">${id === 'map' ? MAP_ICON : svg('ic_' + id)}<em class="dot" hidden></em></div><span>${name}</span>`), { sfx: false, tap: () => tapTab(id) }); n._d = q(n, '.dot'); n._d._v = false; n.hidden = true; n._v = false; navB[id] = n; nav.append(n); }
  function locked(id) { return !NEED[id] || !ui.open(NEED[id]); }
  function tapTab(id) {
    if (id === 'map') { used('map'); return openMap(); }
    if (pan.mode === 'down') { sfx('tab'); hap('tick'); openTab(id); return; }
    if (id === tab) { if (P[id].body.scrollTop > 4) P[id].body.scrollTo({ top: 0, behavior: 'smooth' }); else expand(pan.mode !== 'up'); return; } sfx('tab'); hap('tick'); openTab(id);
  }
  const TALL = { lab: 1, drip: 1, empire: 1 }; let autoTall = false; const small = () => L && L.basePanelH < 210;
  function openTab(id, view) {
    if (id === 'map') { openMap(); return true; } if (!P[id] || locked(id)) return false; if (view) P[id].setView?.(view);
    if (L && pan.mode === 'down' && !(small() && TALL[id])) pan.go('mid');
    if (id !== tab || P[id].body.hidden) { show(P[tab].head, false); show(P[tab].body, false); tab = id; show(P[id].head, true); show(P[id].body, true); anim(P[id].body, [{ transform: 'translateY(12px)', opacity: .2 }, { transform: 'none', opacity: 1 }], 160, { easing: 'ease-out' }); for (const k in navB) cls(navB[k], 'on', k === id); root.dataset.tab = id; }
    // Short phones: management tabs need the room, so they open tall and fold back when you return to the shop.
    if (small()) { if (TALL[id] && pan.mode !== 'up') { pan.go('up', true); autoTall = true; } else if (!TALL[id] && autoTall) { autoTall = false; if (pan.mode === 'up') pan.go('mid', true); } }
    look(); update(); return true;
  }
  function openMap() {
    if (onMap() || s.boss || s.cop || ui.modalOpen() || !ui.open('map')) return;
    if (!map) { map = createMap(ui); root.insertBefore(map.node, popLayer); } map.open(); look();
  }
  const closeMap = () => { if (onMap()) map.close(); };

  // --- dots: something affordable that was not there the last time you looked
  const seen = memo.get('dots', {});
  const WANT = {
    grow: () => PRODUCTS.flatMap((p, i) => i >= game.potSlots() ? [] : [!s.pots[i].lv && game.canBuy('pot', i) && 'p' + i, s.pots[i].lv && game.canBuy('auto', i) && 'a' + i, s.pots[i].lv && !s.pots[i].rig && game.canBuy('rig', i) && 'r' + i]),
    crew: () => [...CREW.map((_, i) => !s.crew[i] && game.canBuy('crew', i) && 'c' + i), ...game.upgrades().map(u => s.cash >= u.cost && u.id)],
    market: () => { const n = s.news; return [n && n.up && s.market[n.i].until > s.clock && s.stock[n.i] > 1 && 'n' + Math.round(n.at)]; },
    lab: () => [!s.stats.cooks && s.cash >= game.cookCost(0) && 'cook', s.lab < 3 && s.cash >= game.cost('lab') && 'pot' + s.lab],
    drip: () => Object.entries(s.crates).map(([k, n]) => n > 0 && k + n),
    empire: () => [game.canBuy('hideout') && 'h' + s.hideout, game.canPrestige() && 'skip' + s.stats.prestiges, ...PERKS.map(p => s.cred >= game.perkCost(p.id) && p.id + (s.perks[p.id] || 0))],
    map: () => map ? [map.dot() && 'x' + Math.floor(s.clock / 3600)] : [game.corners().some(c => c.fill >= .5) && 'x' + Math.floor(s.clock / 3600)]
  };
  const fresh = id => { const old = seen[id] || []; return WANT[id]().some(k => k && !old.includes(k)); };
  function look() { const id = onMap() ? 'map' : pan.mode === 'down' ? '' : tab; if (!id || locked(id)) return; const old = seen[id] || [], add = WANT[id]().filter(k => k && !old.includes(k)); if (add.length) { seen[id] = [...old, ...add].slice(-60); memo.set('dots', seen); } }

  // --- bottleneck advice
  let balState = 'ok', balSince = 0;
  function balance() {
    const p = game.prodRate(), c = game.crewRate() + (s.stats.taps > 30 ? game.tapPower() * 1.5 : 0), units = game.units(); let cap = 0; s.pots.forEach((x, i) => { if (x.lv && i < game.potSlots()) cap += game.stashCap(i); }); const full = units / Math.max(1, cap);
    let st = !ui.open('crew') ? 'ok' : full > .72 ? 'crew' : full < .06 && c > p * 1.1 && s.stats.served > 1 ? 'grow' : 'ok'; if (st !== balState && s.clock - balSince < 3) st = balState; else if (st !== balState) { balState = st; balSince = s.clock; }
    const sub = `<u>${svg('ic_grow')}${fmt(p)}/s</u><u>${svg('ic_crew')}${fmt(game.crewRate())}/s</u>`;
    return st === 'crew' ? { state: st, to: 'crew', title: 'STASH IS FULL', sub: tab === 'crew' ? 'Sell faster!' : 'Go to CREW', full } : st === 'grow' ? { state: st, to: 'grow', title: 'SOLD OUT', sub: tab === 'grow' ? 'Grow more!' : 'Go to GROW', full } : { state: st, to: tab === 'grow' ? 'crew' : 'grow', title: 'BUSINESS GOOD', sub, full };
  }

  // --- guidance: one ring, only for a player who has stopped, only for things never done before
  let ring = null;
  const setRing = n => { if (ring === n) return; ring?.classList.remove('tip'); ring = n; ring?.classList.add('tip'); };
  const DID = { jay: () => s.jay > 1, autos: () => s.pots.some(p => p.auto), hideout: () => s.stats.bestHideout > 0, cooks: () => s.stats.cooks > 0, dumps: () => s.stats.dumps > 0, prestiges: () => s.stats.prestiges > 0, corners: () => s.stats.corners > 0, orders: () => s.stats.orders > 0, gearKinds: () => Object.keys(s.gear).length > 0, crewKinds: () => s.crew.some(Boolean) };
  const did = st => s.stats.prestiges > 0 || (DID[st] ? DID[st]() : /^pot/.test(st) ? (+st.slice(3) ? s.pots[+st.slice(3)].lv > 0 : s.pots[0].lv > 1) : /^crew/.test(st) ? s.crew.some(Boolean) : true);
  function affordable(Q) { const st = Q.stat; if (st === 'autos') return game.canBuy('auto', 0); if (st === 'jay') return game.canBuy('jay'); if (/^pot\d/.test(st)) return game.canBuy('pot', +st.slice(3)); if (st === 'crewKinds') return s.crew.some((c, i) => !c && game.canBuy('crew', i)); if (/^crew\d/.test(st)) return game.canBuy('crew', +st.slice(4)); if (st === 'hideout') return game.canBuy('hideout'); if (st === 'cooks') return s.cash >= game.cookCost(0); if (st === 'prestiges') return game.canPrestige(); if (st === 'dumps') return game.units() >= 1; return true; }
  function guide() {
    let t = null; const Q = ui.open('goals') && idle() > 6 && !s.boss && !s.cop && !ui.modalOpen() && !ui.busy() && !notes.on ? game.quest() : null;
    if (Q && !Q.done && Q.main && navB[Q.tip] && !locked(Q.tip) && !did(Q.stat) && affordable(Q)) t = Q.tip !== 'map' && tab === Q.tip && pan.mode !== 'down' ? P[Q.tip].target(Q.stat) || null : navB[Q.tip];
    if (Q && !t && Q.tip === 'phone' && ui.open('phone') && !did('orders') && s.orders.length) t = hud.phone; setRing(t);
    show(coach, !!L && idle() > 6 && !t && !roomSeen && ui.open('room') && pan.mode === 'mid' && !pan.busy && !s.boss && !s.cop && !ui.modalOpen() && !ui.busy());
  }
  function goTip(Q) { if (Q.tip === 'phone') return ui.phone.open(); if (!navB[Q.tip] || locked(Q.tip)) return; if (Q.tip === 'map') return openMap(); openTab(Q.tip, Q.stat === 'hideout' ? 'home' : undefined); const n = P[Q.tip].target?.(Q.stat); n?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); if (n) bump(n, 1.15); }
  function afterClaim() { if (pops.dailyReady()) setTimeout(pops.daily, 1200); }

  // --- features: a card says what opened, then the thing flies to its place and pulses until it is used
  const pulses = new Map(); let cardWait = 0;
  const anchor = id => ({ cash: hud.cash, grow: pan.node, jay: navB.crew, crew: navB.crew, ups: navB.crew, goals: notes.chip, blocks: hud.blk, hype: hud.hype, seeds: navB.grow, auto: navB.grow, rig: grow.help, skills: hud.skills, home: navB.empire, trophies: navB.empire, skip: navB.empire, map: navB.map, drip: navB.drip, market: navB.market, lab: navB.lab, room: pan.grip, phone: hud.phone })[id];
  const PASSIVE = { cash: 0, goals: 5, blocks: 5, hype: 6 };
  function used(id) { const p = pulses.get(id); if (!p) return; pulses.delete(id); clearTimeout(p.t); p.n.removeEventListener('pointerdown', p.f, true); if (![...pulses.values()].some(x => x.n === p.n)) p.n.classList.remove('pulse'); }
  function pulse(id, n) { if (!n) return; const f = () => used(id); for (const k of [...pulses.keys()]) used(k); if (n === navB[tab]) return; // one glow at a time, the newest
    n.classList.add('pulse'); n.addEventListener('pointerdown', f, true); pulses.set(id, { n, f, t: setTimeout(f, (PASSIVE[id] ?? 60) * 1000) }); }
  function reveal(id, card) {
    const a = card?.isConnected ? q(card, '.cart').getBoundingClientRect() : null, art = a && q(card, '.cart').innerHTML; waiting.delete(id); host.relayout?.(); update(); const n = anchor(id); if (!n) return;
    if (id === 'grow') { sfx('whoosh'); hap('medium'); anim(n, [{ translate: '0 105%' }, { translate: '0 -8px', offset: .75 }, { translate: '0 0' }], 460, { easing: 'cubic-bezier(.2,.9,.3,1)' }); }
    else if (id === 'jay') { sfx('whoosh'); hap('medium'); anim(nav, [{ translate: '0 105%' }, { translate: '0 0' }], 360, { easing: 'cubic-bezier(.2,.9,.3,1)' }); }
    else if (id === 'cash' || id === 'blocks') anim(n, [{ translate: '0 -70px', opacity: 0 }, { translate: '0 0', opacity: 1 }], 380, { easing: 'cubic-bezier(.2,1.3,.4,1)' });
    else if (id !== 'goals') setTimeout(() => anim(n, [{ scale: .6 }, { scale: 1.18 }, { scale: 1 }], 320, { easing: 'ease-out' }), a ? 380 : 0);
    if (PASSIVE[id] !== 0) pulse(id, id === 'grow' ? grow.rows[0]._buy : n);
    if (a) requestAnimationFrame(() => { const b = n.getBoundingClientRect(), r = root.getBoundingClientRect(); if (!b.width) return; const f = el('flyic', art); f.style.left = a.left - r.left + 'px'; f.style.top = a.top - r.top + 'px'; root.append(f); const tx = b.left + b.width / 2 - a.left - a.width / 2, ty = b.top + Math.min(b.height / 2, 30) - a.top - a.height / 2; anim(f, [{ transform: 'none' }, { transform: `translate(${tx * .4}px,${ty * .4 - 50}px) scale(.9)`, offset: .4 }, { transform: `translate(${tx}px,${ty}px) scale(.35)`, opacity: .9 }], 420, { easing: 'ease-in' }).finished.catch(() => {}).then(() => { f.remove(); hap('light'); }); });
    if (id === 'map' && pops.dailyReady()) setTimeout(pops.daily, 6000);
  }
  function cardTick() {
    if (!cards.length || s.boss || s.cop || s.fever > 0 || ui.modalOpen() || ui.busy()) { cardWait = 0; return; } const now = performance.now(); cardWait ||= now;
    if (game.storyReady?.() && now - cardWait < 8000) return; const f = cards.shift(); cardWait = 0; // a story scene goes first, it introduces the thing
    pops.celebrate({ now: true, kind: 'feat', art: svg(f.icon === 'ic_info' ? 'ic_quest' : f.icon), html: f.id === 'phone' ? hudPhone : f.id === 'map' ? MAP_ICON : '', small: 'NEW', title: f.say[0], text: f.say[1], hold: 700, ms: 4200, after: n => reveal(f.id, n) });
  }
  const hudPhone = q(hud.phone, 'div').innerHTML;
  game.on('feature', ({ f }) => { if (f.say) { waiting.add(f.id); cards.push(f); } else if (anchor(f.id)) reveal(f.id); });
  host.shape = () => ({ panel: ui.open('grow'), nav: ui.open('jay'), slots: ui.open('seeds') ? 2 : 1, rows: ui.open('home') ? 0 : ui.open('seeds') ? 3 : 2 });

  // --- little rewards
  function flyRewards(r) { const n = el('fly', rewardHtml(r)); if (n.innerHTML) { root.append(n); setTimeout(() => n.remove(), 1300); } }
  function rain() { const n = el('rain'); for (let i = 0; i < 22; i++) n.append(Object.assign(el('', svg(i % 3 ? 'fx_bill' : 'fx_coin'), 'i'), { style: `left:${(i * 37) % 96}%;animation-delay:${(i * .053).toFixed(2)}s;--r:${(i * 67) % 360}deg` })); root.append(n); setTimeout(() => n.remove(), 2600); }

  root.append(hud.hype, hud.left, hud.skills, hud.tab, hud.root, pan.node, nav, hud.cop, notes.slot, popLayer);

  // --- events
  const row = e => e.kind === 'pot' ? grow.rows[e.i] : e.kind === 'crew' ? crew.rows[e.i] : e.kind === 'jay' ? crew.jay : null;
  game.on('milestone', e => { sfx('milestone'); hap('success'); kit.flash(row(e), `x${e.mult} OUTPUT!`); });
  game.on('buy', e => { if (e.kind === 'hideout') { expand(false); setTimeout(() => { if (tab === 'empire') openTab('grow'); }, 700); } }); // the new pot is waiting there
  game.on('unlock', e => {
    if (e.kind === 'hideout') { const h = e.hideout; if (s.seen.includes(h.id)) pops.celebrate({ kind: 'move', art: scenery(h.id), small: 'MOVING DAY', title: h.name, text: h.blurb, ms: 3000 }); } // the first time, the story scene says it better
    if (e.kind === 'skill' && s.open.includes('skills')) pops.celebrate({ kind: 'feat', art: svg('sk_' + e.skill.id), small: 'NEW SKILL', title: e.skill.name, text: e.skill.text, ms: 2600 });
    if (e.kind === 'ingredient' && ui.open('lab')) notes.toast({ icon: 'ing_' + e.ings[0].id, title: e.ings.length > 1 ? `${e.ings.length} NEW INGREDIENTS` : 'NEW INGREDIENT', text: e.ings.map(x => x.name).join(', '), go: () => openTab('lab') });
  });
  game.on('bosswin', pops.bossWin);
  game.on('buy', e => { if (e.kind === 'pot' && e.first) plants.seeds(e.i); });
  game.on('bossintro', () => { plants.skip(); pops.cele()?.done(); notes.drop(true); closeMap(); expand(false); });
  game.on('cop', () => { plants.skip(); notes.drop(true); closeMap(); expand(false); });
  game.on('busted', e => notes.toast({ icon: 'cop_look', title: 'BUSTED!', text: `Fined ${money(e.fine)}. Half the stash is gone.`, kind: 'bad' }));
  game.on('achieve', e => { if (ui.open('trophies')) notes.trophy(e.a); });
  game.on('quest', () => { sfx('unlock'); });
  game.on('news', n => { if (!ui.open('market')) return; sfx(n.up ? 'market_up' : 'sad'); notes.toast({ icon: 'bag_' + PRODUCTS[n.i].id, title: `${PRODUCTS[n.i].name} ${n.up ? 'UP' : 'DOWN'}`, text: n.up ? 'Dump it while it is hot' : 'Hold on to it for a bit', kind: n.up ? 'good' : '', pri: 0, go: () => openTab('market') }); });
  game.on('prestige', () => { for (const k in seen) delete seen[k]; memo.set('dots', seen); });

  let tick = 0;
  function update() {
    if (!L) return; hud.update(); notes.update(); phone.update(); if (onMap()) map.update(); if (ui.open(NEED[tab])) P[tab].update();
    if (tick++ % 4 === 0) { for (const [id] of TABS) { const lk = locked(id); show(navB[id], !lk); show(navB[id]._d, !lk && id !== tab && fresh(id)); } if (tick % 20 === 1) look(); }
    guide(); cardTick(); pops.pump();
  }
  function resize(l) {
    L = l; const S = root.style, set = (k, v) => S.setProperty(k, v + 'px'), h = l.shape || { panel: true, nav: true };
    set('--navH', l.navH); set('--potsTop', l.potsTop); set('--baseH', l.basePanelH || Math.round(l.h * .3)); set('--stageH', l.stageH); root.classList.toggle('compact', compact(l)); root.classList.toggle('wide', l.w >= 400); root.classList.toggle('nopanel', !h.panel); root.classList.toggle('nonav', !h.nav);
    pan.allow(h.nav, ui.open('room')); pan.resize(l); tick = 0; hud.place(); update();
  }
  show(P.grow.head, true); show(P.grow.body, true); cls(navB.grow, 'on', true); root.dataset.tab = 'grow'; for (const id in P) if (id !== 'grow') P[id].head._v = P[id].body._v = false;
  return {
    resize, update, open: ui.open, openTab, openMap, layer: root, toast: notes.toast, busy: ui.busy, modalOpen: ui.modalOpen, covered: onMap,
    frame(dt) { if (!L) return; hud.frame(dt); lab.frame(dt); pops.frame(); battle.frame(); },
    start() { if (game.legacy && s.stats.served > 20) pops.legacy(); pops.offline(); if (ui.open('map')) pops.daily(); update(); },
    back() { if (pops.stack.length) return pops.back(); if (onMap()) { map.back(); return true; } if (battle.on || plants.skip()) return true; if (pops.back()) return true; if (L && pan.mode !== 'mid') { pan.go('mid'); return true; } return false; },
    storyDone() { update(); }, showOffline: () => pops.offline(),
    pickHotbar: i => plants.pick(i),
    hudBottom: () => (L?.insets.top || 0) + Math.max(20, hud.bottom()),
    cashTarget: () => ({ x: 26, y: (L?.insets.top || 0) + (L && compact(L) ? 19 : 23) }),
    scene: () => lab.cooking() ? 'lab' : '',
    paused: () => pops.stack.some(m => m.o.pause !== false),
    debug: { pan, plants, battle, pops, lab, drip, empire, hud, notes, phone, expand, reveal, ui }
  };
}
