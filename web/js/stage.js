// The stage: everything on the canvas (street + pots) and its pointer input. Reads game.s, listens to engine events, never mutates state directly.
import { PRODUCTS, HIDEOUTS, CREW } from './data.js';
import { fmt } from './engine.js';
import { createGfx, Spring, INK, clamp, lerp, rand, pick, outBack, outCubic } from './stage/gfx.js';
import { createFx } from './stage/fx.js';
import { createGarden } from './stage/garden.js';

const TAU = Math.PI * 2, BPM = 86, KINDS = 12, BASE_H = 260;
const PID = PRODUCTS.map((p, i) => ({ bag: 'bag_' + p.id, pot: 'pot_' + p.id, time: p.time, i }));
const HAPPY = Object.fromEntries([...Array(KINDS)].map((_, i) => ['k' + (i + 1), `k${i + 1}_happy`]).concat([['vip', 'vip_happy']]));
// Crew standing spots: x as a fraction of width, y lift and scale relative to Jay's height. Drawn far to near.
const SPOTS = [[.485, .035, .56], [.05, .03, .56], [.435, .25, .52], [.555, .27, .52], [.11, .27, .5], [.495, .47, .48], [.0, .24, .5], [.06, .5, .46]];
const SPOT_ORDER = [...SPOTS.keys()].sort((a, b) => SPOTS[b][1] - SPOTS[a][1]);
const WORDS = [[15, 'NICE!', 'cash'], [40, 'SMOOTH!', 'cyan'], [80, 'ON FIRE!', 'gold'], [150, 'UNSTOPPABLE!', 'pink'], [250, 'LEGENDARY!', 'violet'], [400, 'TOUCH GRASS!', 'cash']];

export function createStage(canvas, game, host) {
  const s = game.s, G = createGfx(canvas), F = createFx(G), ctx = G.ctx, audio = host.audio, native = host.native;
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const stage = { ui: null, resize, frame, burst, stats: { lite: false } };
  let L = null, W = 1, SH = 1, H = 1, PT = 0, PH = 1, ground = 1, CH = 1, cs = 1, colX = 0, colW = 1, bgS = 1, hud = 96, JX = 0, CX = 0, hx = 0, hy = 0;
  const E = { L: null, T: 0, beat: 0, hud: 96, small: false, lite: false, calmFx: false, shake: 0, tx: 0, ty: 0, idle: 0 }; // shared with the garden
  let now = 0, T = 0, beat = 0, booted = false, rectX = 0, rectY = 0;

  // ---- sound and haptics ------------------------------------------------------------------------
  const sfx = (n, o) => audio?.sfx?.(n, o), gates = {};
  const every = (key, sec) => { if (now < (gates[key] || 0)) return false; gates[key] = now + sec; return true; };
  const buzz = (k, gap = .045) => { if (every('hap' + k, gap)) native?.haptic?.(k); };

  // ---- layout -----------------------------------------------------------------------------------
  function resize(l) {
    const dpr = Math.min(stage.stats.lite ? 1.5 : 2, window.devicePixelRatio || 1), same = L && L.w === l.w && L.canvasH === l.canvasH && L.stageH === l.stageH && L.potsTop === l.potsTop && L.insets?.top === l.insets?.top && G.dpr === dpr;
    E.L = L = l; E.small = small(); const r = canvas.getBoundingClientRect(); rectX = r.left; rectY = r.top;
    if (same) { readHud(); return; }
    W = l.w; H = l.canvasH; SH = l.streetH; PT = l.potsTop; PH = l.potsH;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; canvas.style.touchAction = 'none'; canvas.style.display = 'block';
    G.dpr = dpr; G.res = Math.min(2, window.devicePixelRatio || 1); G.W = W; G.H = H; G.flush(); garden.flush(); outfits.clear(); for (const k in held) delete held[k]; F.clear();
    readHud(); F.k = clamp(SH / 428, .55, 1.1); bgS = Math.max(W / 480, SH / 520) * 1.03; const g0 = SH - 80 * bgS / 1.03, hb = hudEst(); // short screens: slide the street down so heads clear the HUD
    ground = Math.round(Math.max(g0, Math.min(hb + 22 + SH * .455, SH - (small() ? 20 : 30), 436 * bgS))); CH = Math.min(ground + 6 - hb - 28, SH * .455); if (CH < SH * .38) CH = clamp(ground + 6 - hb - 4, SH * .3, SH * .42);
    colX = (JX = W * .265) + (W * .44 + CH * .01) / 2; colW = W * .44 - CH * .55; cs = CH / BASE_H; JX = W * .265; CX = W * .705; hx = JX + 62 * cs; hy = ground - 118 * cs;
    garden.layout(); garden.slow(); seatBar(); lurk.block = -1;
    for (const a of people) if (a !== cur) a.tx = Math.max(a.tx, CX);
    if (cur) { cur.x = cur.tx = CX; } seatQueue();
    warm();
  }
  function readHud() { const h = stage.ui?.hudBottom?.() || host.ui?.hudBottom?.(); E.hud = hud = h > 20 && h < SH * .75 ? h : hudEst(); readCash(); }
  const small = () => L.h < 680 || L.w < 350, hudEst = fight => (L.insets?.top || 0) + (fight ? (small() ? 122 : 134) : small() ? 130 : 152);
  const cash = { x: 60, y: 24 };
  function readCash() { let c = null; try { c = host.ui?.cashTarget?.(); } catch { /* not ready */ } if (c && Number.isFinite(c.x)) { cash.x = c.x - rectX; cash.y = c.y - rectY; } else { cash.x = 56; cash.y = (L?.insets?.top || 0) + 26; } }
  function warm() {
    G.warm(['jay_idle', 'jay_sell', 'jay_blink', 'jay_cheer', 'jay_hide', 'jay_shock', 'jay_idle_nohat', 'jay_sell_nohat', 'k1', 'k2', 'k3', 'k1_happy', 'k2_happy', 'k3_happy', 'cop', 'cop_look'], cs);
    G.warm(['bag_p1', 'fx_bill', 'fx_coin', 'fx_heart', 'fx_leaf'], .36);
    garden.warm();
  }
  // Scenery entry for the current hideout; keeps showing the old place until the new one has decoded, then frees it.
  const held = {};
  function scene(kind, scale) { const id = place(kind), e = G.spr(id, scale), h = held[kind]; if (!e?.res) return h?.e || e; if (h && h.id !== id) { G.forget(h.id); G.drop('fv' + h.id); } if (!h || h.id !== id || h.e !== e) held[kind] = { id, e }; return e; }
  function place(kind) { for (let i = s.hideout; i >= 0; i--) { const id = kind + HIDEOUTS[i].id; if (G.has(id)) return id; } return kind + 'box'; }

  // ---- Jay --------------------------------------------------------------------------------------
  const outfits = new Map(); let outfitKey = '';
  const jay = { sell: 0, alt: 1, cheer: 0, shock: 0, sad: 0, sq: new Spring(520, 17), lean: new Spring(420, 19), blink: 2, box: new Spring(300, 9), wasHid: false, hideT: 0, glow: 0 };
  function wear(pose) { // composite of pose + gear, cached per outfit
    const eq = s.equip, any = eq.head || eq.face || eq.neck || eq.fit || eq.feet, dressed = pose === 'jay_idle' || pose === 'jay_blink' || pose === 'jay_sell' || pose === 'jay_cheer';
    if (!any || !dressed) return G.spr(pose, cs);
    const old = outfits.get(pose); if (old && old.key === outfitKey) return old;
    const bald = eq.head && G.has(pose + '_nohat') ? pose + '_nohat' : pose, base = G.spr(bald, cs); if (!base || base.res === undefined) return old || base;
    const suffix = pose === 'jay_sell' ? '_sell' : pose === 'jay_cheer' ? '_cheer' : '', layers = [base];
    for (const slot of ['feet', 'fit', 'neck', 'face', 'head']) {
      if (!eq[slot]) continue; let id = 'gear_' + eq[slot]; if (suffix && G.has(id + suffix)) id += suffix; if (!G.has(id)) continue;
      const e = G.spr(id, cs); if (!e?.res) return old || base; layers.push(e);
    }
    const c = document.createElement('canvas'); c.width = base.bmp.width; c.height = base.bmp.height; const k = c.getContext('2d'); for (const e of layers) k.drawImage(e.bmp, 0, 0, c.width, c.height);
    const e = { key: outfitKey, w: base.w, h: base.h, bmp: c }; outfits.set(pose, e); return e;
  }
  const POSES = ['jay_idle', 'jay_sell', 'jay_blink', 'jay_cheer'];
  function drawJay(dt) {
    const hid = s.hidden; if (hid !== jay.wasHid) { jay.wasHid = hid; jay.hideT = 0; if (hid) { sfx('hide'); buzz('medium'); F.puffs(JX, ground, 6, 90, .45); } else F.puffs(JX, ground - CH * .3, 5, 110, .45); }
    jay.hideT += dt; jay.sell -= dt; jay.cheer -= dt; jay.shock -= dt; jay.sad -= dt; jay.sq.step(dt); jay.lean.step(dt); jay.box.step(dt); jay.blink -= dt; if (jay.blink < -.13) jay.blink = rand(1.6, 4.5);
    const fever = s.fever > 0, bob = Math.abs(Math.sin(beat * Math.PI)); let y = ground + 6, sy = 1 + .014 * Math.sin(T * 2.8), sx = 2 - sy, rot = jay.lean.x, pose;
    if (hid) {
      const k = clamp(jay.hideT / .22, 0, 1), dy = (1 - outBack(k)) * -CH * .7, near = s.cop?.phase === 'look' ? 1 : .25;
      shadow(JX, 1.15); G.put(G.spr('jay_hide', cs), JX, y + dy, .5, .962, sx * cs, sy * cs * (k < 1 ? 1 : 1 + jay.box.x * .4), Math.sin(T * 31) * .012 * near + jay.box.x * .5, 1); return;
    }
    if (jay.shock > 0) { pose = G.has('jay_shock') ? 'jay_shock' : 'jay_idle'; rot += Math.sin(T * 60) * .02; }
    else if (jay.sad > 0 && G.has('jay_sad')) pose = 'jay_sad';
    else if (jay.cheer > 0) { pose = 'jay_cheer'; const j = Math.abs(Math.sin(T * 8.5)); y -= j * CH * .1; sy *= .95 + j * .08; }
    else if (jay.sell > 0) pose = 'jay_sell'; else if (duel > .02) { pose = jay.blink < 0 ? 'jay_blink' : 'jay_idle'; rot += .13 * duel + Math.sin(T * 3.2) * .02 * duel; sx *= 1 + .07 * duel; sy *= 1 - .03 * duel + .02 * Math.abs(Math.sin(T * 6.4)) * duel; } else pose = jay.blink < 0 ? 'jay_blink' : 'jay_idle';
    if (fever) { y -= bob * CH * .07; sy *= .97 + bob * .06; rot += Math.sin(beat * Math.PI) * .05; }
    sy *= clamp(1 + jay.sq.x, .7, 1.35); sx *= clamp(1 - jay.sq.x * .8, .7, 1.35);
    shadow(JX, 1 - (ground + 6 - y) / CH);
    if (s.buffs.length || fever) { G.add(true); const a = .3 + .12 * Math.sin(T * 5); G.put(G.glow(fever ? '#ff3d9a' : '#ffc21a'), JX, y - CH * .45, .5, .5, CH / 100, CH / 95, 0, a); G.add(false); }
    const e = wear(pose); G.put(e, JX, y, .5, .962, sx * unit(e), sy * unit(e), rot, 1);
    if (jay.glow > 0) { jay.glow -= dt; G.add(true); G.put(e, JX, y, .5, .962, sx * unit(e), sy * unit(e), rot, jay.glow * 2); G.add(false); }
  }
  const unit = e => e ? cs : 1;
  const shadow = (x, k, y = ground + 5) => G.put(G.t('shadow'), x, y, .5, .5, CH / 150 * k, CH / 170 * k, 0, .85);

  // ---- customers --------------------------------------------------------------------------------
  // One actor per visible person. `cur` mirrors s.cust; the rest are the queue and people leaving.
  let dark = 0, duel = 0; // fight intro mood, 0..1
  let cur = null, nextSwap = 0; const people = [], queue = [], hit = { x: 0, y: 0 };
  function actor(k, x) { return { k, ref: null, x, y: 0, tx: x, sc: 1, tsc: 1, lift: 0, tlift: 0, ph: rand(9), walk: 0, sq: new Spring(560, 15), kn: new Spring(380, 17), flash: 0, state: 'wait', t: 0, fill: 1, lag: 1, lagT: 0, hop: 0, vip: false, txt: '', txtN: -1, run: 1, bub: 0 }; }
  // The visible queue mirrors s.line. Anyone the engine served between frames walks off happy.
  function seatQueue() {
    const want = game.isBossBlock() ? 0 : 2; while (queue.length > want) leave(queue.pop(), false);
    for (let i = 0; i < want; i++) {
      const k = s.line[i]; if (!k || queue[i]?.k === k) continue;
      const j = queue.findIndex((a, n) => n > i && a.k === k); if (j > 0) { for (const a of queue.splice(i, j - i)) leave(a, true); continue; }
      const a = actor(k, Math.max(W + CH * .3, (queue.at(-1)?.x || 0) + CH * .35)); a.vip = k === 'vip'; queue.splice(i, 0, a); people.push(a); G.spr(k, cs); G.spr(HAPPY[k], cs);
    }
    while (queue.length > want) leave(queue.pop(), false);
    for (let i = 0; i < queue.length; i++) { const a = queue[i]; a.tx = W * (i ? 1.0 : .895) + (i ? 6 : 0); a.tlift = CH * (.05 + i * .05); a.tsc = .87 - i * .07; }
  }
  function promote(fast) {
    const c = s.cust, i = queue.findIndex(a => a.k === c.k); let a;
    if (i >= 0) { for (const q of queue.splice(0, i)) leave(q, true); a = queue.shift(); } else { a = actor(c.k, W + CH * .3); people.push(a); }
    a.ref = c; a.vip = c.vip; a.tx = CX; a.tlift = 0; a.tsc = 1; a.state = 'wait'; a.fill = a.lag = 1; a.run = fast ? 2.2 : 1; a.bub = 0; a.txtN = -1; cur = a; G.spr(c.k, cs); G.spr(HAPPY[c.k], cs); G.spr(PID[c.crave].bag, .36);
    if (c.vip) { sfx('customer_in', { pitch: 5 }); sfx('rare', { vol: .5 }); shout('V.I.P!', 'gold', 34, 1.3); } else if (!fast && every('cin', .6)) sfx('customer_in', { vol: .4 });
    seatQueue();
  }
  function leave(a, happy) {
    a.state = happy ? 'happy' : 'walkoff'; a.t = 0; a.ref = null; if (happy) a.sq.kick(7);
    let n = 0; for (const p of people) if (p.state === 'happy') n++; if (n > 6) { const old = people.find(p => p.state === 'happy'); if (old) people.splice(people.indexOf(old), 1); }
  }
  function syncCustomer() {
    if (boss.on && boss.state !== 'laugh' && boss.state !== 'win') return;
    if (!s.cust || cur?.ref === s.cust || now < nextSwap || (boss.on && boss.t < .55)) return;
    const quick = now - lastSwap < .7; lastSwap = now; nextSwap = now + .13; if (cur) leave(cur, true); promote(quick);
  }
  let lastSwap = 0;
  function stepPeople(dt) {
    syncCustomer(); const empty = cur && !boss.on && stockOut > 0;
    for (let i = people.length - 1; i >= 0; i--) {
      const a = people[i]; a.t += dt; a.sq.step(dt); a.kn.step(dt); if (a.flash > 0) a.flash -= dt; a.ph += dt; a.bub = Math.min(1, a.bub + dt * 4);
      if (a.state === 'happy') { if (a.t > .26) { a.x += CH * (2.1 + a.run * .5) * dt; a.walk = 1; } if (a.x > W + CH * .5) people.splice(i, 1); continue; }
      if (a.state === 'panic') { if (a.t > a.wait) { a.x += a.dir * CH * a.run * dt; a.walk = 1; if (every('dust' + a.dir, .07)) F.puffs(a.x - a.dir * 12, ground, 1, 50, .3); } if (a.x > W + CH * .5 || a.x < -CH * .5) people.splice(i, 1); continue; }
      if (a.state === 'walkoff') { a.x += CH * 1.6 * dt; a.walk = 1; if (a.x > W + CH * .5) people.splice(i, 1); continue; }
      const d = a.tx - a.x, v = clamp(d * 9, -CH * 3.4 * a.run, CH * 3.4 * a.run); a.x += Math.abs(d) < .4 ? d : v * dt; a.walk = clamp(Math.abs(v) / (CH * .6), 0, 1);
      const k = 1 - Math.exp(-dt * 10); a.lift += (a.tlift - a.lift) * k; a.sc += (a.tsc - a.sc) * k;
      if (a === cur && a.ref) {
        const f = clamp(a.ref.left / a.ref.demand, 0, 1); if (f < a.fill - .001) a.lagT = .22; a.fill = f; if ((a.lagT -= dt) < 0) a.lag = Math.max(f, a.lag - dt * 1.6);
        if (a.vip && every('vip', .12)) { const p = F.p(G.t('sparkgold'), a.x + rand(-CH * .3, CH * .3), ground - rand(CH), 0, -30, .7, .45); p.s1 = 0; p.vr = 3; }
      }
      a.tap = a === cur && empty;
    }
  }
  const NIGHT = new Set(['box', 'van', 'growhouse', 'warehouse']);
  // Soft light outline for characters whose own colours vanish at night (goth k8).
  const rim = e => G.tex('rim' + e.id, e.w, e.h, (c, w, h) => { for (let i = 0; i < 12; i++) c.drawImage(e.bmp, Math.cos(i / 12 * TAU) * 3.2, Math.sin(i / 12 * TAU) * 3.2, w, h); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#c9b6ff'; c.fillRect(-9, -9, w + 18, h + 18); }, e.res);
  function drawPerson(a) {
    const y0 = ground + 6 - a.lift + (a.state === 'happy' ? 5 : 0), w = Math.sin(a.ph * 15), k = cs * a.sc, fever = s.fever > 0; let y = y0, rot = w * .085 * a.walk, sx = 1, sy = 1 + .013 * Math.sin(a.ph * 2.6), id = a.k;
    y -= Math.abs(w) * CH * .035 * a.walk; if (fever && a.walk < .2) { const b = Math.abs(Math.sin((beat + a.ph * .02) * Math.PI)); y -= b * CH * .045; rot += Math.sin(beat * Math.PI) * .04; }
    let face = 1; if (a.state === 'happy') { id = HAPPY[a.k]; if (a.t < .26) y -= Math.sin(a.t / .26 * Math.PI) * CH * .16; else { face = -1; y -= Math.abs(Math.sin(a.t * 11)) * CH * .09; } }
    if (a.state === 'walkoff') face = -1; else if (a.state === 'panic') { if (a.t < a.wait) { y -= Math.abs(Math.sin(a.t * 26)) * CH * .07; rot += Math.sin(a.t * 50) * .05; } else { face = -a.dir; rot += a.dir * .16; y -= Math.abs(Math.sin(a.t * 17)) * CH * .1; } }
    if (a.tap) { sx = 1; rot += Math.sin(a.ph * 13) * .018; sy *= 1 + .02 * Math.sin(a.ph * 13); }
    if (s.cop?.phase === 'look') rot += Math.sin(T * 44 + a.ph) * .01;
    sy *= clamp(1 + a.sq.x, .65, 1.4); sx *= clamp(1 - a.sq.x * .75, .65, 1.4) * face;
    const e = G.spr(id, cs) || G.spr(a.k, cs); if (a.state !== 'happy' || a.t < .3) shadow(a.x, a.sc * (1 - (y0 - y) / CH), y0);
    if (a === cur && NIGHT.has(HIDEOUTS[s.hideout].id) && !fever) { // lift the customer off dark streets
      G.add(true); G.put(G.glow('#b9a4ff'), a.x, y0 - CH * .42, .5, .5, CH / 105, CH / 92, 0, .3); G.add(false);
      if (id.startsWith('k8') && e?.res) G.put(rim(e), a.x + a.kn.x, y, .5, .962, sx * k, sy * k, rot, .8);
    }
    G.put(e, a.x + a.kn.x, y, .5, .962, sx * k, sy * k, rot, 1);
    if (a.flash > 0 && !calm.matches) { G.add(true); G.put(e, a.x + a.kn.x, y, .5, .962, sx * k, sy * k, rot, a.flash * 7); G.add(false); }
  }
  // Above the head when there is room under the HUD, otherwise tucked beside it (boss banner up, or a short phone).
  let barY = 0, barSide = false; const barH = () => clamp(CH * .075, 9, 14);
  function seatBar() { barSide = ground + 6 - CH - hud < barH() + 14; barY = barSide ? hud + 11 : Math.max(hud + 11, ground - CH - barH()); }
  function drawDemand() {
    const a = cur; if (!a || !a.ref || boss.on || s.hidden || s.cop) return; const near = Math.abs(a.x - CX) < W * .16;
    const w = Math.min(clamp(CH * .56, 60, 128) * (a.vip ? 1.25 : 1), barSide ? colW + 4 : 200), h = barH(), y = barY + a.sq.x * -8, x = barSide ? Math.max(JX + CH * .3, a.x - CH * .28 - w) : clamp(a.x - w / 2, 4, W - w - 4);
    if (near) { G.world(); if (barSide) { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x + w, y - 3); ctx.lineTo(x + w + 11, y + h / 2); ctx.lineTo(x + w, y + h + 3); ctx.fill(); } ctx.fillStyle = INK; G.rr(x - 3, y - 3, w + 6, h + 6, h * .6 + 3); ctx.fill(); ctx.fillStyle = '#56407a'; G.rr(x, y, w, h, h * .6); ctx.fill();
    if (a.lag > .02) { ctx.fillStyle = '#ffffff'; G.rr(x, y, w * a.lag, h, h * .6); ctx.fill(); }
    if (a.fill > .015) { ctx.fillStyle = a.vip ? '#ffb51a' : '#ff3d9a'; G.rr(x, y, Math.max(h * .8, w * a.fill), h, h * .6); ctx.fill(); ctx.fillStyle = '#ffffff70'; G.rr(x + 4, y + 2, Math.max(2, w * a.fill - 8), h * .28, 2); ctx.fill(); }
    const n = Math.ceil(a.ref.left); if (n !== a.txtN) { a.txtN = n; a.txt = fmt(n); } G.text(a.txt, 'white', x + w / 2, y + h / 2, h * 1.28, .5); }
    const b = outBack(a.bub), bx = Math.min(W - 24, a.x + CH * .36), by = Math.max(hud + CH * .18 + 4, ground - CH * .72), bs = CH / 270 * b * (1 + .03 * Math.sin(T * 3)); if (near && a.walk < .3) { G.put(G.t('bubble'), bx, by, .5, .5, bs, bs, 0, 1); if (stockOut > 0) G.text('?', 'red', bx + 3 * bs, by - 5 * bs, 34 * bs, .5, 1, Math.sin(T * 8) * .15); else icon(PID[a.ref.crave].bag, bx + 2 * bs, by - 6 * bs, 36 * bs, Math.sin(T * 4) * .09); }
  }
  const icon = (id, x, y, px, rot = 0, a = 1, sy = 1) => { const e = G.spr(id, .36); if (e) G.put(e, x, y, .5, .5, px / 100, px / 100 * sy, rot, a); };

  // ---- crew -------------------------------------------------------------------------------------
  const crew = CREW.map(c => ({ id: c.id, sq: new Spring(420, 14), on: false, drop: 0, x: 0, y: 0 })); let crewN = 0;
  function drawCrew(dt) {
    let n = 0; for (let i = 0; i < 8; i++) if (s.crew[i] > 0) { const c = crew[i]; c.slot = n++; if (!c.on) { c.on = true; c.drop = booted ? 1 : 0; } } else crew[i].on = false; crewN = n;
    for (const o of SPOT_ORDER) for (let i = 0; i < 8; i++) {
      const c = crew[i]; if (!c.on || c.slot !== o) continue; const p = SPOTS[o]; c.sq.step(dt);
      if (c.drop > 0) { c.drop -= dt * 3; if (c.drop <= 0) { c.sq.kick(-9); F.puffs(c.x, c.y, 5, 80, .4); } }
      c.x = W * p[0]; c.y = ground - CH * p[1]; const k = cs * p[2], ph = beat * Math.PI + i * .9, b = Math.abs(Math.sin(ph)), sy = clamp(1 + c.sq.x, .7, 1.35) * (.985 + b * .03);
      shadow(c.x, p[2], c.y); G.put(G.spr(c.id, k), c.x, c.y - b * CH * .018 - Math.max(0, c.drop) * CH * 1.4, .5, .962, k * (2 - sy), k * sy, Math.sin(ph) * .03, s.hidden ? .999 : 1);
    }
  }

  // ---- boss -------------------------------------------------------------------------------------
  const boss = { on: false, state: '', id: '', mad: '', big: false, name: '', t: 0, x: 0, kn: new Spring(300, 13), sq: new Spring(420, 13), flash: 0, angry: false }, lurk = { block: -1, id: '' };
  function drawLurk() {
    if (boss.on || !game.isBossBlock()) return; if (lurk.block !== s.block) { lurk.block = s.block; const b = game.bossInfo(); lurk.id = b.sprite; lurk.big = b.big; G.spr(b.sprite, cs * 1.15); G.spr(b.sprite + '_mad', cs * 1.15); }
    const e = G.spr(lurk.id, cs * 1.15), k = cs * (lurk.big ? .78 : .84), x = W * .9 + Math.sin(T * .7) * 5, y = ground - CH * .1; shadow(x, .8, y); G.put(e, x, y, .5, .966, k, k * (1 + .02 * Math.sin(T * 2.2)), Math.sin(T * 1.3) * .03, 1);
  }
  // Fight intro (3.2s from 'bossintro' to 'boss'): the street goes dark and empties, the boss leaps in, both lean into a stare-down.
  let crowdT = 9; const crowd = [[.415, .4, .47], [.6, .42, .45], [.51, .52, .42], [.955, .2, .55], [.03, .44, .44]].map(p => ({ p, k: 'k1', z: 0, ph: rand(9) }));
  function scatter() {
    const run = (a, dir, n) => { a.state = 'panic'; a.t = 0; a.ref = null; a.dir = dir; a.wait = .28 + n * .07; a.run = rand(4.2, 5.4); a.sq.kick(9); if (!people.includes(a)) people.push(a); };
    let n = 0; if (cur) { run(cur, 1, n++); cur = null; } for (const q of queue.splice(0)) run(q, 1, n++); for (const k of s.line.slice(0, 2)) { const a = actor(k, W * (.52 + n * .1)); a.sc = a.tsc = .8; a.lift = CH * .1; run(a, n % 2 ? -1 : 1, n++); }
  }
  function stepIntro(dt) {
    const intro = boss.on && (boss.state === 'leap' || boss.state === 'in' || boss.state === 'face'), face = boss.on && boss.state === 'face'; dark = clamp(dark + (intro ? dt * 3 : -dt * 3.5), 0, 1); duel = clamp(duel + (face ? dt / 1.5 : -dt * 5), 0, 1); crowdT += dt;
    const here = boss.on && (face || boss.state === 'fight') || boss.on && boss.state === 'win'; for (const c of crowd) c.z = clamp(c.z + (here ? dt * 2.2 : -dt * 3), 0, 1); if (face && every('ember', .08)) { const p = F.p(G.t('spark'), rand(W), ground + 4, rand(-20, 20), -rand(60, 150), 1.1, rand(.15, .35)); p.s1 = 0; p.vr = 4; p.add = true; }
  }
  function drawCrowd() { for (const c of crowd) { if (c.z <= 0) continue; const k = cs * c.p[2], hot = crowdT < 1.6 ? 1 - crowdT / 1.6 : 0, j = Math.abs(Math.sin(T * (5 + hot * 7) + c.ph)) * CH * (.02 + .16 * hot), y = ground - CH * c.p[1]; shadow(W * c.p[0], c.p[2] * c.z, y); G.put(G.spr((hot || boss.state === 'win') && HAPPY[c.k] || c.k, cs), W * c.p[0], y - j + (1 - outBack(c.z)) * CH * .2, .5, .962, k, k * outBack(c.z), Math.sin(T * 6 + c.ph) * (.03 + .1 * hot), c.z); } }
  function drawDark() {
    if (dark <= 0) return; G.screen(); ctx.globalAlpha = .62 * dark; ctx.fillStyle = '#0b0420'; ctx.fillRect(0, 0, W, SH + 2); G.add(true); const k = CH / 95, a = dark * (.34 + .12 * duel); G.put(G.glow('#ffc21a'), JX, ground - CH * .4, .5, .5, k, k * 1.2, 0, a); if (boss.state !== 'leap') G.put(G.glow('#ff3545'), W * .715, ground - CH * .4, .5, .5, k * 1.15, k * 1.25, 0, a); G.add(false);
  }
  function drawBoss(dt) {
    if (!boss.on) return; boss.t += dt; boss.kn.step(dt); boss.sq.step(dt); if (boss.flash > 0) boss.flash -= dt;
    const live = s.boss, k = Math.min(cs * (boss.big ? 1.08 : 1.2), Math.max(cs * .9, (ground + 6 - hudEst(true)) / (boss.big ? 284 : 246))), bx = W * .715; let x = bx + boss.kn.x, y = ground + 8, rot = 0, sy = 1 + .018 * Math.sin(T * 3.4), sx = 1, a = 1, id = boss.id;
    if (live) { const f = live.left / live.need; if (f < .45 && !boss.angry) { boss.angry = true; boss.sq.kick(12); shake(.45); sfx('boss_in', { pitch: 4, vol: .55 }); F.puffs(x, ground - CH, 6, 120, .5); F.say(pick(['GRRR!', 'HEY!!', 'NO FAIR!']), 'red', x, ground - CH * 1.05, 34, 1, 0, -30).rot = .08; } if (boss.angry) { rot += Math.sin(T * 38) * .012; } }
    if (boss.angry) id = boss.mad;
    if (boss.state === 'leap') { const q = clamp((boss.t - .12) / .34, 0, 1), from = W * .9; x = lerp(from, bx, q); y -= outCubic(q) * SH * 1.1 - (1 - q) * CH * -.1; if (boss.t < .12) sy *= 1 - boss.t * 2.4; if (boss.t > .72) { boss.state = 'in'; boss.t = 0; y = -SH; } }
    if (boss.state === 'face') { x -= W * .03 * duel; rot -= .12 * duel - Math.sin(T * 44) * .008 * duel; sx *= 1 + .05 * duel; }
    if (boss.state === 'in') { const q = clamp(boss.t / .3, 0, 1); y -= (1 - q * q) * SH; if (q >= 1) { boss.state = 'face'; boss.t = 0; jay.shock = .3; boss.sq.kick(-14); shake(.9); sfx('boss_in'); buzz('heavy'); F.puffs(x - 30, ground, 9, 200, .8); F.puffs(x + 30, ground, 9, 200, .8); F.ring(x, ground, 20, CH * 1.1, .4); } }
    if (boss.state === 'win') { const q = boss.t; if (q > .1) { const u = q - .1; x += u * W * .5; y -= Math.sin(Math.min(1, u * .9) * Math.PI * .75) * SH * .95; rot = u * 11; sx = sy = 1 - u * .25; } if (q > 1.35) boss.on = false; }
    if (boss.state === 'laugh') { const j = Math.abs(Math.sin(boss.t * 11)); if (boss.t < 1.7) { sy *= .94 + j * .1; y -= j * CH * .05; if (every('ha', .2)) { const f = F.say('HA!', 'red', x - CH * rand(.1, .5), ground - CH * rand(.7, 1), rand(22, 34), .8, rand(-60, 10), -60); f.rot = rand(-.3, .3); } } else { x += (boss.t - 1.7) * W * .8; sx = -1; y -= Math.abs(Math.sin(boss.t * 9)) * 8; if (boss.t > 2.4) boss.on = false; } }
    sy *= clamp(1 + boss.sq.x, .6, 1.4); sx *= clamp(1 - boss.sq.x * .7, .6, 1.4);
    const e = G.spr(id, cs * 1.15) || G.spr(boss.id, cs * 1.15); if (boss.state !== 'win') shadow(x, 1.4); G.put(e, x, y, .5, boss.big ? .966 : .962, sx * k, sy * k, rot, a);
    if (boss.flash > 0 && !calm.matches) { G.add(true); G.put(e, x, y, .5, boss.big ? .966 : .962, sx * k, sy * k, rot, boss.flash * 6); G.add(false); }
  }

  // ---- cop, pigeon ------------------------------------------------------------------------------
  const cop = { on: false, x: 0, state: '', t: 0, walk: 0 };
  function drawCop(dt) {
    if (s.cop && !cop.on && (s.cop.phase === 'look' || s.cop.t < 1.45)) { cop.on = true; cop.x = W + 40; cop.state = 'in'; cop.t = 0; sfx('cop_in'); }
    if (!cop.on) return; cop.t += dt; const stop = W * .56, look = cop.state === 'look';
    if (cop.state === 'in') { cop.x = Math.max(stop, cop.x - W * .36 * dt); if (s.cop?.phase === 'look') { cop.x = Math.max(stop, cop.x - W * .5 * dt); } if (cop.x <= stop) { cop.state = 'look'; cop.t = 0; } }
    if (cop.state === 'out') { cop.x -= W * .34 * dt; if (cop.x < -CH * .4) cop.on = false; }
    const walk = look ? 0 : 1, w = Math.sin(cop.t * 11), id = look && G.has('cop_look') ? 'cop_look' : 'cop', y = ground + 12 - Math.abs(w) * 6 * walk, face = COPFACE;
    shadow(cop.x, 1.05, ground + 11);
    if (look) { G.add(true); const c = G.t('cone'), k = CH / 175; G.put(c, cop.x - CH * .2, y - CH * .42, 1, .5, k, k, -.24 + Math.sin(T * 1.7) * .13, .8); G.add(false); }
    G.put(G.spr(id, cs), cop.x, y, .5, .962, cs * face * 1.06, cs * 1.06 * (1 + .015 * Math.sin(T * 3)), w * .06 * walk, 1);
    if (look) { const q = outBack(clamp(cop.t / .25, 0, 1)); G.text(s.hidden ? '?' : '!', s.hidden ? 'gold' : 'red', cop.x, Math.max(hud + 22, y - CH * 1.1), 46 * q, .5, 1, Math.sin(T * 7) * .16); }
  }
  const COPFACE = 1;
  const pig = { on: false, t: 0, x: 0, y: 0, dir: -1 };
  function drawPigeon(dt) {
    if (!pig.on) return; pig.t += dt; const half = 5.3, u = pig.t / half, m = 60; pig.dir = u < 1 ? -1 : 1; pig.x = u < 1 ? W + m - u * (W + 2 * m) : -m + (u - 1) * (W + 2 * m); pig.y = hud + 44 + Math.sin(pig.t * 2.1) * 20 + Math.sin(pig.t * 5) * 5;
    const k = clamp(CH / 190, .62, 1) * (1 + .05 * Math.sin(T * 6)), e = G.spr(Math.sin(pig.t * 20) > 0 ? 'pablo' : 'pablo2', .9); G.add(true); G.put(G.glow('#ffc21a'), pig.x, pig.y, .5, .5, k * 1.15, k * 1.15, 0, .6 + .2 * Math.sin(T * 6)); G.add(false);
    if (e) G.put(e, pig.x, pig.y, .5, .5, k * pig.dir * PIGFACE, k, Math.sin(pig.t * 2.1 + 1) * .12, 1);
    if (every('pf', .5)) { const p = F.p(G.t('feather'), pig.x - pig.dir * 20, pig.y, -pig.dir * 10, 20, 1.2, .5); p.vr = 2; p.g = 30; }
    if (every('pcoo', 2.4)) sfx('pigeon', { vol: .25 });
    if (pig.t > half * 2) pig.on = false;
  }
  const PIGFACE = 1;

  // ---- pots -------------------------------------------------------------------------------------
  function slowTick() { // ten times a second: anything that builds strings or scans tables
    garden.slow();
    const e = s.equip; outfitKey = (e.head || '') + '|' + (e.face || '') + '|' + (e.neck || '') + '|' + (e.fit || '') + '|' + (e.feet || '');
    if (!boss.on && queue.length !== (game.isBossBlock() ? 0 : 2)) seatQueue();
    if (now > .5) for (const q of POSES) if (outfits.get(q)?.key !== outfitKey) wear(q);
    out = game.bestStock() < 0; priceUp = s.buffs.some(b => b.price > 1) || game.skillOn('party'); tapUp = s.buffs.some(b => b.tap > 1); if (!out) stockOut = Math.min(stockOut, 0);
  }
  let out = false, stockOut = 0, priceUp = false, tapUp = false;
  // ---- fever, siren, letterbox ------------------------------------------------------------------
  let feverIn = 0, feverT = 9, sirenA = 0, trauma = 0, punch = new Spring(260, 16), hold = 0, slow = 0, stampT = 9, winT = 9, combo = 0, comboT = 0;
  const shake = a => { trauma = Math.min(1, trauma + a); };
  function feverBack(e, id) { return G.tex('fv' + id, W + 24, SH + 24, (k, w, h) => { k.drawImage(e.bmp, w / 2 - 240 * bgS, ground + 12 - 440 * bgS, 480 * bgS, 520 * bgS); k.globalCompositeOperation = 'multiply'; const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a12b8'); g.addColorStop(.6, '#c02aa0'); g.addColorStop(1, '#5030d0'); k.fillStyle = g; k.fillRect(0, 0, w, h); k.globalCompositeOperation = 'source-over'; const m = k.createLinearGradient(0, h * .72, 0, h); m.addColorStop(0, '#ff3d9a00'); m.addColorStop(1, '#ff3d9a88'); k.fillStyle = m; k.fillRect(0, 0, w, h); }, 1); }
  const rays = (name, a, b) => G.tex(name, 600, 600, (k, w) => { const n = 11, r = 300; k.translate(r, r); for (let i = 0; i < n; i++) { const g = k.createRadialGradient(0, 0, 20, 0, 0, r); const c = i % 2 ? a : b; g.addColorStop(0, c + 'cc'); g.addColorStop(.7, c + '55'); g.addColorStop(1, c + '00'); k.fillStyle = g; k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, r, i / n * TAU, (i + .5) / n * TAU); k.fill(); } }, .6);
  const garden = createGarden({ G, F, E, s, game, host, calm, sfx, buzz, every, icon, scene, rays });
  const vign = () => G.tex('vig', W, SH, (k, w, h) => { const E = Math.min(w, h) * .2; for (const [x0, y0, x1, y1, c] of [[0, 0, E, 0, '#ff3d9a'], [w, 0, w - E, 0, '#35d6ff'], [0, h, 0, h - E, '#ff8a2b'], [0, 0, 0, E, '#a45bff']]) { const g = k.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c + 'dd'); g.addColorStop(.4, c + '44'); g.addColorStop(1, c + '00'); k.fillStyle = g; k.fillRect(0, 0, w, h); } }, .4);
  function drawFeverBack(e, id, dt) {
    if (feverIn <= 0) return; const fb = feverBack(e, id); if (fb) G.put(fb, -12, -12, 0, 0, 1, 1, 0, feverIn); G.add(true); const k = Math.hypot(W, SH) / 560 * (1 + .05 * pulse()); G.put(rays('raysf', '#ff3d9a', '#35d6ff'), W * .48, ground - CH * .5, .5, .5, k, k, T * .45, .75 * feverIn); G.add(false);
  }
  const pulse = () => calm.matches ? .3 : (1 - beat % 1) ** 2;
  function feverFront(dt) {
    if (feverIn <= 0) return; G.add(true); G.put(vign(), 0, 0, 0, 0, 1, 1, 0, feverIn * (.55 + .45 * pulse())); G.add(false);
    if (s.fever > 0) {
      if (every('fbill', stage.stats.lite ? .16 : .075)) { const e = G.fx('bill'), p = F.p(e, rand(W), -20, rand(-30, 30), rand(130, 260), SH / 190, G.fxScale('bill', e) * rand(.5, .95)); p.rot = rand(6); p.vr = rand(-3, 3); p.tumble = rand(4, 8); }
      if (!calm.matches && every('fline', .045)) { const a = rand(TAU), r = W * rand(.36, .5), p = F.p(G.t('streak'), W / 2 + Math.cos(a) * r, SH * .52 + Math.sin(a) * r, Math.cos(a) * 520, Math.sin(a) * 520, .28, rand(.5, 1.1)); p.rot = a; p.add = true; p.a = .7; }
    }
  }
  function feverWord() {
    if (feverT < 1.5 && feverIn > 0) { const k = feverT, z = k < .16 ? 2.6 - 1.6 * (k / .16) : 1 + .04 * Math.sin(k * 20), sz = Math.min(W * .235, 100); G.text('FEVER!', 'pink', W / 2, SH * .42, sz * z, .5, k > 1.15 ? (1.5 - k) / .35 : clamp(k * 9, 0, 1), -.07, 1, 1, .05, T * 14); G.text('x3 CASH', 'gold', W / 2, SH * .42 + sz * .72, sz * .4 * clamp((k - .15) * 7, 0, 1), .5, k > 1.15 ? (1.5 - k) / .35 : 1, -.07); }
  }
  function drawSiren() {
    if (sirenA <= .01) return; const f = calm.matches ? .5 : .5 + .5 * Math.sin(T * TAU * 1.3), k = SH / 90; G.put(G.glow('#ff2f3f'), W * -.02, SH * .35, .5, .5, k, k * 1.2, 0, sirenA * (.12 + .5 * f)); G.put(G.glow('#2f6bff'), W * 1.02, SH * .35, .5, .5, k, k * 1.2, 0, sirenA * (.62 - .5 * f));
    if (s.cop?.phase === 'warn') { const q = 3 - s.cop.t, z = outBack(clamp(q / .25, 0, 1)), ty = Math.min(hud + 78, skillTop() - 16), y = ty - 44; if (G.has('siren')) { const e = G.spr('siren', .8); G.put(e, W * .5, y, .5, .5, .62 * z, .62 * z, Math.sin(T * 12) * .1, 1); } G.text('5-0! HIDE!', f > .5 ? 'red' : 'cyan', W * .5, ty, clamp(W * .085, 24, 36) * z, .5, 1, Math.sin(T * 9) * .02); }
  }
  function drawStamp(dt) {
    if (stampT > 2) return; stampT += dt; const k = stampT, z = k < .13 ? 3.2 - 2.2 * (k / .13) : 1, a = k > 1.6 ? (2 - k) / .4 : clamp(k * 12, 0, 1), sz = Math.min(W * .2, 86);
    if (k < .5) { G.screen(); ctx.globalAlpha = (calm.matches ? .15 : .4) * (1 - k / .5); ctx.fillStyle = '#ff2030'; ctx.fillRect(0, 0, W, SH); }
    ctx.save(); const w = sz * 3.7 * z, h = sz * 1.36 * z; ctx.setTransform(G.dpr, 0, 0, G.dpr, W / 2 * G.dpr, SH * .47 * G.dpr); ctx.rotate(-.2); ctx.globalAlpha = a; ctx.lineWidth = 15 * z; ctx.strokeStyle = INK; G.rr(-w / 2, -h / 2, w, h, 14); ctx.stroke(); ctx.lineWidth = 7 * z; ctx.strokeStyle = '#ff3545'; ctx.stroke(); ctx.restore();
    G.text('BUSTED!', 'red', W / 2, SH * .47, sz * z, .5, a, -.2);
  }

  // ---- numbers ----------------------------------------------------------------------------------
  // Money ticks up a column in the gap between Jay's and the customer's heads. Same-kind amounts landing together merge into one line;
  // each new line pushes the older ones up, so nothing stacks on faces or on the demand bar.
  const lines = Array.from({ length: 6 }, () => ({ kind: '', n: 0, str: '', style: '', heat: 0, born: -9, t: 9, y: 0, side: 1 })); let lineRows = 1;
  const colTop = () => (barSide && !boss.on ? barY + barH() + 9 : hud + 12), skillTop = () => SH - (small() ? 68 : 80), colBase = () => Math.min(ground - CH * .4, skillTop() - 11), rowH = () => clamp(CH * .15, 16, 25);
  function tally(kind, n, style, heat) {
    if (!(n > 0)) return; lineRows = clamp(1 + Math.floor((colBase() - colTop()) / rowH()), 1, 4); const f = lines[0], win = lineRows > 1 ? .12 : .3;
    for (const o of lines) if (o.kind === kind && o.style === style && now - o.born < (kind === 'sale' ? win : .4) && o.t < .7) { o.n += n; o.str = label(o); o.t = Math.min(o.t, .05); o.heat = heat; return; }
    const o = lines.pop(); lines.unshift(o); o.kind = kind; o.n = n; o.style = style; o.heat = heat; o.born = now; o.t = 0; o.y = colBase(); o.side = -f.side; o.str = label(o);
  }
  const label = o => '+$' + fmt(o.n) + (o.kind === 'tip' ? ' TIP' : '');
  function drawLines(dt) {
    for (let i = lines.length - 1; i >= 0; i--) {
      const o = lines[i]; if (o.t > .95) continue; o.t += dt; if (s.cop) continue; if (i >= lineRows) o.t = Math.max(o.t, .86);
      o.y += (colBase() - i * rowH() - o.y) * (1 - Math.exp(-dt * 22)); const u = o.t / .16, z = u < 1 ? 1.5 - .5 * u : 1, base = clamp(CH * .15, 16, 27) * (o.kind === 'sale' ? 1 + o.heat * .3 : .86), size = Math.max(12, Math.min(base, (colW + 12) / (G.measure(o.str, o.style, 20) / 20))) * (1 - i * .07);
      G.text(o.str, o.style, colX + o.side * 3, o.y, size * z, .5, o.t > .72 ? (.95 - o.t) / .23 : 1, o.side * -.035);
    }
  }
  // Big words land on the torsos, below every face and above the skill buttons; short screens use the ground by Jay's feet.
  function shout(str, style, size, life, dy = 0) {
    const lo = skillTop(), hi = ground - CH * .5, wide = lo - hi > 30, room = wide ? W * .92 : (W - 8 - (small() ? 192 : 228)) * .98, sz = Math.min(size, room / (G.measure(str, style, 20) / 20), wide ? (lo - hi) * .95 : 26);
    const f = F.say(str, style, wide ? W * .5 : room / 2 + 4, (wide ? (lo + hi) / 2 + 2 : ground - CH * .22) + dy * sz, sz, life, 0, -5); f.big = true; f.pop = 1.7; f.rot = -.05; return f;
  }
  const hush = () => { F.hush(); for (const o of lines) o.t = 9; };
  function crit(n) { if (every('crit', .12)) { for (const o of lines) o.t = Math.max(o.t, .88); shout('+$' + fmt(n), 'gold', clamp(CH * .27, 30, 48), 1.1); const g = F.say('BIG SALE!', 'pink', colX, colBase() - rowH() * .4, Math.min(clamp(CH * .11, 14, 20), (colW + 16) / 5), 1, 0, -14); g.big = true; g.rot = -.05; } else tally('sale', n, 'gold', 1); }

  // ---- events -----------------------------------------------------------------------------------
  let quietTo = 0, muteTo = 0, manualAt = -9, served = null, idle = 0;
  const on = (ev, fn) => game.on(ev, p => { if (L) fn(p); });
  const target = () => { if (boss.on && (boss.state === 'fight' || boss.state === 'in')) { hit.x = W * .69; hit.y = ground - CH * .6; } else { hit.x = cur ? clamp(cur.x, W * .5, W * .8) : CX; hit.y = ground - CH * .5; } return hit; };
  function money(n, x, y, combo, wait) { for (let i = 0; i < n; i++) { if (i > 1 && !F.room()) return; const coin = Math.random() < .4, e = G.fx(coin ? 'coin' : 'bill'), p = F.arc(e, x + rand(-14, 14), y + rand(-16, 16), cash.x + rand(-10, 10), cash.y + rand(-6, 6), rand(16, 60), rand(.42, .66), G.fxScale(coin ? 'coin' : 'bill', e) * rand(.5, .72)); p.vx = rand(-160, 160); p.vr = rand(-8, 8); p.tumble = rand(5, 11); p.s1 = p.s * .55; p.wait = wait + i * .022; p.top = true; } }
  on('sell', p => {
    if (!(p.units > 0)) return; const manual = !p.auto, h = target(), heat = s.fever > 0 ? 1 : s.hype, tier = clamp(p.top, 0, 7);
    if (manual || every('autopose', .12)) { jay.sell = .15; jay.alt = -jay.alt; jay.sq.kick(manual ? -4.5 - heat * 2 : -2.4); jay.lean.kick(jay.alt * (1 + heat) + .7); }
    if (!manual && !every('autosell', .1)) return;
    const a = boss.on ? boss : served || cur; if (a) { a.flash = .085; a.sq.kick(p.crit ? -13 : -5.5 - heat * 2); a.kn.kick((p.crit ? 330 : 130) * (boss.on ? .8 : 1)); }
    const bag = G.spr(PID[tier].bag, .36); if (bag) { const b = F.arc(bag, hx, hy, h.x - 8, h.y, 22 + rand(14), .17, CH / 640, null); b.vr = 14 * jay.alt; b.rot = rand(3); }
    if (manual) manualAt = now;
    if (p.cash > 0 && now > muteTo) { if (p.crit) crit(p.cash); else tally('sale', p.cash, p.fever ? 'gold' : priceUp || tapUp ? 'pink' : 'cash', heat); }
    F.sparks(h.x - 12, h.y, p.crit ? 12 : 2 + (heat * 4 | 0), p.crit ? 330 : 190, heat > .5 ? 'sparkgold' : 'spark', .5); money(p.crit ? 12 : 1 + (heat * 3 | 0), h.x, h.y + CH * .08, heat, .1);
    if (p.crit) { shake(.42); punch.kick(.5); F.ring(h.x, h.y, 20, CH * .7, .35); F.toss('coin', h.x, h.y, 8, 300, .75); sfx('crit', { combo: s.hype }); buzz('medium'); } else if (manual) { sfx('sell', { combo: s.hype }); buzz('tick'); } else if (every('asnd', .16)) sfx('sell', { combo: s.hype, vol: .3 });
    served = null;
  });
  on('served', p => {
    const quiet = p.source !== 'tap'; if (!quiet) served = cur; if (!every('serve', quiet ? .22 : .08)) return; const x = cur ? clamp(cur.x, W * .45, W * .85) : CX, y = ground - CH * .7, e = G.fx('heart');
    if (cur) { cur.fill = 0; } for (let i = quiet ? 2 : 5; i-- > 0;) { const h = F.p(e, x + rand(-24, 24), y + rand(-10, 20), rand(-60, 60), rand(-150, -70), rand(.7, 1.1), G.fxScale('heart', e) * rand(.5, .85)); h.drag = 1.5; h.vr = rand(-1, 1); }
    if (now > muteTo && (!quiet || now - manualAt > 1)) tally('tip', p.tip, p.craved ? 'pink' : 'gold', 0);
    money(quiet ? 2 : 5, x, ground - CH * .38, 0, .12); if (!quiet) { F.confetti(x, y, 7, 260); sfx('customer_happy', { pitch: Math.min(7, combo / 20 | 0) }); buzz('light'); } else if (every('chq', .7)) sfx('customer_happy', { vol: .14 });
    if (p.cust.vip) { F.toss('coin', x, y, 14, 420, .9); F.confetti(x, y, 24, 420); if (!quiet) sfx('bignote'); jay.cheer = .8; }
    if (p.gift) { shout(p.gift === 'tooth' ? 'GOLD TOOTH!' : 'FREE CRATE!', 'gold', 30, 1.6); }
  });
  on('crewsell', p => {
    if (!crewN || s.hidden && s.cop) return; const h = target(), hired = crew.filter(c => c.on); for (let i = 0; i < Math.min(3, crewN); i++) { const c = pick(hired); c.sq.kick(-4); const best = PID[clamp(game.bestStock(), 0, 7)], e = G.spr(best.bag, .36); if (!e || !F.room()) break; const b = F.arc(e, c.x, c.y - CH * .3, h.x, h.y, 40, .32, CH / 900); b.wait = i * .13; b.vr = 8; const ce = G.fx('coin'), q = F.arc(ce, h.x, h.y, c.x, c.y - CH * .35, 46, .36, G.fxScale('coin', ce) * .45); q.wait = .3 + i * .13; q.tumble = 9; }
    if (p.cash > 0 && now > muteTo && now - manualAt > 1) tally('crew', p.cash, 'white', 0); const a = boss.on ? boss : cur; if (a) { a.sq.kick(-1.6); if (boss.on) boss.kn.kick(40); } if (every('csnd', 1.1)) sfx('sell', { vol: .07 });
  });
  on('stockout', () => { stockOut = 3; shout('SOLD OUT!', 'red', clamp(CH * .19, 22, 34), 1); F.say('GROW MORE!', 'cash', W * .27, PT - 34, clamp(CH * .13, 18, 26), 1.1, 0, -14).wave = .05; sfx('sad', { vol: .4 }); garden.eachHot((P, p) => { p.sq.kick(5); p.flash = .12; }); });
  on('block', () => { jay.cheer = 1.1; F.confetti(W * .3, ground - CH * .6, 22, 430); F.confetti(W * .75, ground - CH * .6, 22, 430); lurk.block = -1; cashAt = now + .15; seatQueue(); });
  on('bossready', b => { G.spr(b.sprite, cs * 1.15); });
  on('bossintro', b => {
    G.spr(b.sprite, cs * 1.15); G.spr(b.sprite + '_mad', cs * 1.15); hush(); Object.assign(boss, { on: true, state: 'leap', t: 0, id: b.sprite, mad: b.sprite + '_mad', big: b.big, angry: false, flash: 0 }); boss.sq.kick(6); scatter(); stampT = 9; jay.shock = .75; jay.cheer = jay.sell = 0; quietTo = now + 3.4;
    crowd.forEach((c, n) => { c.k = s.line[n % 4] === 'vip' || n > 3 ? 'k' + (1 + (n * 5 + s.block) % 6) : s.line[n]; G.spr(c.k, cs); G.spr(HAPPY[c.k], cs); }); shake(.3); sfx('whoosh', { vol: .7 }); buzz('medium');
  });
  on('boss', () => { // clock starts: hit-stop, shock ring, crowd goes wild
    boss.state = 'fight'; boss.t = 1; boss.sq.kick(-10); boss.kn.kick(260); boss.flash = .12; jay.sq.kick(-9); jay.lean.kick(-3); crowdT = 0; hold = .1; shake(.8); punch.kick(.9); const x = W * .49, y = ground - CH * .45; F.ring(x, y, 16, W * .95, .5); F.ring(x, y, 8, W * .55, .4).wait = .07; F.sparks(x, y, 18, 480, 'sparkgold', .8); F.puffs(x, ground, 8, 220, .6); F.confetti(W * .5, ground - CH * .7, 20, 460); sfx('explosion', { vol: .45 }); buzz('heavy');
  });
  on('bosswin', p => {
    const x = W * .7, y = ground - CH * .6; hush(); quietTo = now + 2.4; muteTo = now + 2; boss.state = 'win'; boss.angry = true; boss.t = 0; boss.flash = .16; hold = .11; slow = .8; winT = 0; shake(1); punch.kick(1.1); jay.cheer = 2.2; F.ring(x, y, 20, W * .9, .55); F.ring(x, y, 10, W * .5, .4).wait = .1; F.sparks(x, y, 22, 520, 'sparkgold', .8); F.puffs(x, y, 10, 260, .9);
    F.toss('bill', x, y, stage.stats.lite ? 18 : 44, 720, 1.05); F.toss('coin', x, y, stage.stats.lite ? 12 : 26, 640, .95); F.confetti(x, y, 26, 560); money(14, x, y, 1, .55);
    sfx('boss_win'); sfx('explosion', { vol: .7 }); buzz('success');
  });
  on('bosslose', p => { if (boss.state === 'leap') boss.on = false; boss.state = 'laugh'; boss.angry = false; boss.t = 0; jay.sad = 1.6; jay.shock = p.fled ? 0 : .5; sfx('boss_lose'); buzz('fail'); });
  on('fever', () => { feverT = 0; quietTo = now + 1.6; punch.kick(1); shake(.35); F.ring(JX, ground - CH * .5, 20, W * 1.1, .6); F.confetti(W * .5, ground - CH * .4, 30, 560); jay.cheer = .9; sfx('fever_start'); buzz('heavy'); });
  on('feverend', () => { sfx('fever_end'); });
  on('cop', p => { if (p.phase === 'warn') { sfx('cop_warn'); buzz('fail'); } });
  on('copend', () => { if (cop.on) { cop.state = 'out'; cop.t = 0; } });
  on('smooth', p => { jay.cheer = 1.4; F.confetti(JX, ground - CH * .5, 24, 420); shout('SMOOTH!', 'cyan', 40, 1.5); money(8, JX, ground - CH * .4, 1, .2); sfx('smooth'); buzz('success'); });
  on('busted', () => {
    hush(); quietTo = now + 2; muteTo = now + 1.8; stampT = 0; jay.shock = 2; jay.cheer = 0; shake(1); hold = .06; sfx('busted'); buzz('fail'); let n = 0; for (let i = 0; i < 8; i++) if (s.pots[i].lv) for (let j = 0; j < 4 && n < 20; j++, n++) { const e = G.spr(PID[i].bag, .36); if (!e) continue; const b = F.p(e, JX + rand(-20, 20), ground - CH * rand(.2, .6), rand(-260, 420), rand(-520, -260), 1.5, CH / 560 * rand(.7, 1.1)); b.g = 900; b.vr = rand(-12, 12); }
    F.toss('bill', JX, ground - CH * .4, 10, 480, .8); F.puffs(JX, ground - CH * .2, 8, 160, .7);
  });
  on('pigeon', () => { pig.on = true; pig.t = 0; sfx('pigeon'); G.warm(['pablo', 'pablo2'], .9); });
  on('pigeongone', () => { pig.on = false; });
  on('pigeonbuff', p => {
    pig.on = false; for (let i = 0; i < 14; i++) { const a = rand(TAU), v = rand(90, 300), q = F.p(G.t('feather'), pig.x, pig.y, Math.cos(a) * v, Math.sin(a) * v - 60, rand(.9, 1.7), rand(.5, .95)); q.g = 150; q.drag = 2.4; q.vr = rand(-7, 7); q.rot = rand(6); q.top = true; }
    hush(); shout(p.buff.name + '!', 'gold', 34, 2.1, -.7); shout(p.cash ? '+$' + fmt(p.cash) : p.buff.text, 'white', 21, 2.1, .3).wait = .12; muteTo = Math.max(muteTo, now + .8); F.sparks(pig.x, pig.y, 14, 320, 'sparkgold', .8); if (p.cash) { F.toss('bill', pig.x, pig.y, 16, 340, .8); money(8, pig.x, pig.y, 1, .3); } sfx('pigeon'); sfx('bignote', { delay: .08 }); jay.cheer = 1; shake(.2); buzz('success');
  });
  on('skill', ({ id }) => { jay.cheer = .6; punch.kick(.6); F.ring(JX, ground - CH * .5, 20, W * .8, .5); F.sparks(JX, ground - CH * .5, 16, 380, 'sparkgold', .7); if (id === 'miracle') garden.eachHot(P => F.sparks(P.x, P.y - 80 * P.d, 9, 180, 'sparkgold', .6)); });
  on('buy', p => {
    if (p.kind === 'jay') { jay.sq.kick(7); jay.glow = .18; F.ring(JX, ground - CH * .1, 10, CH * .5, .4); F.sparks(JX, ground - CH * .5, 8, 220, 'sparkgold', .6); }
    else if (p.kind === 'crew') { const c = crew[p.i]; if (!p.first) { c.sq.kick(8); F.sparks(c.x, c.y - CH * .3, 6, 160, 'sparkgold', .5); } }
    else if (p.kind === 'hideout') { homeT = 0; homeSq.kick(-9); jay.cheer = 1.6; F.puffs(W * .22, ground - CH * .3, 18, 260, 1); F.confetti(W * .5, ground - CH * .6, 40, 560); shake(.6); warm(); }
    else if (p.kind === 'up') { jay.glow = .15; F.sparks(JX, ground - CH * .6, 10, 260, 'sparkgold', .6); }
  });
  on('milestone', p => {
    jay.cheer = 1.2; shake(.25); const show = (x, y, size) => { F.ring(x, y, 10, size, .5).top = F.layer || true; F.confetti(x, y, 24, 420); F.say('x' + p.mult + ' OUTPUT!', 'gold', clamp(x, 80, W - 80), y - (F.layer ? 0 : 26), F.layer ? 20 : 26, 1.3, 0, F.layer ? -12 : -34).pop = 1.8; };
    if (p.kind === 'pot') garden.fx(p.i, P => show(P.x, P.y - 90 * P.d, 110 * P.d)); else show(p.kind === 'jay' ? JX : crew[p.i].x || JX, ground - CH * .6, CH);
  });
  on('gear', () => { jay.sq.kick(7); F.sparks(JX, ground - CH * .6, 10, 230, 'sparkgold', .6); });
  on('dump', p => { const P = garden.at(p.i); money(12, P.x, Math.min(P.y, L.stageH), 1, 0); });
  on('prestige', () => { people.length = queue.length = 0; cur = null; boss.on = cop.on = pig.on = false; F.clear(); });
  const homeSq = new Spring(260, 10); let homeT = 9;

  // ---- input ------------------------------------------------------------------------------------
  const fingers = new Map();
  function streetTap(x, y) {
    idle = 0; if (pig.on && s.pigeonGone && Math.abs(x - pig.x) < 54 && Math.abs(y - pig.y) < 48) { game.pigeonTap(); return; }
    const r = F.ring(x, y, 5, 27, .26), heat = s.fever > 0 ? 1 : s.hype; r.top = true; r.a = .6; F.sparks(x, y, 3 + (heat * 3 | 0), 130, heat > .5 ? 'sparkgold' : 'spark', .42);
    const res = game.tap();
    if (res?.ok) { combo++; comboT = 1.1; for (const w of WORDS) if (combo === w[0] && now > quietTo) { shout(w[1], w[2], clamp(CH * .2, 24, 38), 1.1).wave = .05; sfx('combo', { combo: Math.min(1, combo / 150) }); } }
    else if (res?.reason === 'intro') { jay.lean.kick(rand(-1, 1.6)); jay.sq.kick(-3); buzz('tick'); }
    else if (res?.reason === 'hidden') { jay.box.kick(rand() < .5 ? 1.6 : -1.6); if (every('shh', .5)) F.say('SHHH!', 'cream', JX + CH * .2, ground - CH * .8, 22, .7, 0, -30); sfx('tap', { vol: .5 }); buzz('tick'); }
    else if (res?.reason === 'empty') { jay.lean.kick(rand(-1.6, 1.6)); jay.sq.kick(-3); sfx('tap'); buzz('tick'); stockOut = Math.max(stockOut, 1.5); }
  }
  canvas.addEventListener('pointerdown', e => {
    if (!L || e.button > 0) return; e.preventDefault(); const x = E.tx = e.clientX - rectX, y = E.ty = e.clientY - rectY, zone = garden.zone(x, y); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    idle = 0; fingers.set(e.pointerId, zone ? { plants: garden.down(x, y, zone) } : { x, y, held: 0, acc: 0 }); if (!zone) streetTap(x, y);
  });
  canvas.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; const x = E.tx = e.clientX - rectX, y = E.ty = e.clientY - rectY; if (f.plants) garden.move(f.plants, x, y); else { f.x = x; f.y = y; } });
  const lift = (e, off) => { const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (f?.plants) { if (off) f.plants.cancel = true; garden.up(f.plants); } };
  canvas.addEventListener('pointerup', e => lift(e)); canvas.addEventListener('pointercancel', e => lift(e, true)); canvas.addEventListener('lostpointercapture', e => lift(e, true));
  canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  window.addEventListener('pointerdown', () => { idle = 0; }, true); const letGo = () => { fingers.clear(); garden.drop(); }; window.addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo);
  function holdTaps(dt) { for (const f of fingers.values()) { if (f.plants) continue; f.held += dt; if (f.held < .4 || s.cop || s.hidden) { f.acc = 0; continue; } f.acc += dt; while (f.acc >= .2) { f.acc -= .2; streetTap(f.x, f.y); } } }

  // ---- first-time hand --------------------------------------------------------------------------
  function hintTarget() {
    if (s.quest >= 6 || s.cop || boss.on || idle < 2.5 || L.panel !== 'mid') return null; const q = game.quest(); if (q.done) return null; let tip = q.tip;
    if (tip === 'grow' || tip === 'crew') { const c = q.stat === 'jay' ? game.cost('jay') : q.stat === 'crew0' ? game.cost('crew', 0) : game.cost('pot', 0); if (s.cash >= c) return null; tip = 'street'; }
    if (tip === 'street' && game.bestStock() < 0) tip = 'pot'; return tip;
  }
  let hint = null, hintA = 0;
  function drawHand(dt) {
    idle += dt; hintA = clamp(hintA + (hint ? dt * 4 : -dt * 8), 0, 1); if (hintA <= 0) return; const pot = (hint || lastHint) === 'pot'; if (hint) lastHint = hint; const b = (T * 1.6) % 1, press = b < .25 ? b / .25 : b < .45 ? 1 : 1 - (b - .45) / .55, q = garden.pos(0), x = pot ? q.x + 4 : CX - CH * .1, y = pot ? q.y - 14 : ground - CH * .42, k = clamp(CH / 190, .7, 1), o = (1 - press) * 20;
    if (b > .22 && b < .7) { G.add(true); const r = (b - .22) / .48; G.put(G.t('ring'), x, y, .5, .5, r * .75, r * .75, 0, (1 - r) * hintA); G.add(false); } G.put(G.t('hand'), x + o * .7, y + o, .36, .06, k * (1 - press * .08), k * (1 - press * .08), -.28, hintA);
    G.text(pot ? (!s.pots[0].on ? 'PLANT ME!' : s.pots[0].t >= PID[0].time ? 'HARVEST!' : 'TAP TO GROW!') : 'TAP TO SELL!', 'white', clamp(x + (pot ? 0 : -10), 70, W - 70), pot ? PT - 36 : ground - CH * .3, clamp(CH * .13, 18, 25), .5, hintA, -.04, 1, 1, .04, T * 7);
  }
  let lastHint = 'pot';

  // ---- frame ------------------------------------------------------------------------------------
  let slowAt = 0, perfT = 0, perfN = 0, cashAt = 0, warmAt = 0;
  function frame(dt, t) {
    if (!L) return; now += dt; adapt(dt); G.pump(now < 1.5 ? 99 : 1);
    if (now >= slowAt) { slowAt = now + .1; seatBar(); slowTick(); hint = hintTarget(); } if (now >= cashAt) { cashAt = now + .5; readHud(); }
    if (now > warmAt && !G.busy) { warmAt = now + .25; for (const k of s.line) { G.spr(k, cs); G.spr(HAPPY[k], cs); } }   // everyone in line is decoded before they show up
    holdTaps(dt); if (hold > 0) { hold -= dt; dt *= .03; } else if (slow > 0) { slow -= dt; dt *= .32; } const v = dt; T += v; beat += v * BPM / 60;
    if (stockOut > 0) stockOut -= v; if ((comboT -= v) < 0) combo = 0; feverT += v; winT += v; homeT += v; feverIn = clamp(feverIn + (s.fever > 0 ? v * 5 : -v * 2.5), 0, 1); sirenA = clamp(sirenA + (s.cop ? v * 3 : -v * 2), 0, 1); trauma = Math.max(0, trauma - v * 1.9); punch.step(v); homeSq.step(v);
    const q = calm.matches ? 0 : trauma * trauma * 11; G.cz = 1 + (calm.matches ? 0 : Math.max(0, punch.x) * .9) + (s.fever > 0 ? .012 * pulse() : 0) + (calm.matches ? 0 : .045 * duel * duel) + (q ? .02 : 0); G.cx = W / 2 * (1 - G.cz) + Math.sin(t * 71) * q; G.cy = SH * .6 * (1 - G.cz) + Math.sin(t * 83 + 2) * q;
    E.T = T; E.beat = beat; E.idle = idle; E.lite = stage.stats.lite; E.calmFx = calm.matches && stage.stats.lite; E.shake = Math.sin(t * 71) * q; garden.step(v); stepIntro(v); stepPeople(v); F.step(v);
    // street
    const bg = scene('bg_', bgS), id = held.bg_?.id || 'bg'; G.screen(); if (!bg) { ctx.fillStyle = '#2a1245'; ctx.fillRect(0, 0, W, H); } else { ctx.globalCompositeOperation = 'source-over'; if (feverIn < 1) G.put(bg, W / 2, ground, .5, 440 / 520, bgS, bgS, 0, 1); drawFeverBack(bg, id, v); }
    if (winT < 1.6) { G.add(true); const k = Math.hypot(W, SH) / 480; G.put(rays('raysg', '#ffd23a', '#ff8a2b'), W * .6, ground - CH * .5, .5, .5, k, k, T * .7, clamp((1.6 - winT) * 1.4, 0, .9)); G.add(false); }
    const hs = CH / 220 * 1.03, pop = homeT < .3 ? outBack(homeT / .3) : 1; G.put(scene('home_', hs), W * .2, ground + 1, .5, 214 / 220, hs * pop * (1 - homeSq.x * .5), hs * pop * (1 + homeSq.x + (s.fever > 0 ? .02 * pulse() : 0)), 0, 1);
    drawLurk(); drawCrowd(); drawCrew(v); drawDark();
    for (let i = queue.length - 1; i >= 0; i--) drawPerson(queue[i]);
    for (let i = 0; i < people.length; i++) { const a = people[i]; if (a !== cur && a.state !== 'wait') drawPerson(a); }
    if (cur) drawPerson(cur); drawBoss(v); drawJay(v); drawDemand(); drawCop(v); drawPigeon(v);
    if (priceUp && every('pup', .14)) { const p = F.p(G.t('sparkgold'), JX + rand(-CH * .3, CH * .3), ground, 0, -rand(90, 170), .8, .5); p.s1 = .1; p.vr = 3; }
    F.draw(false); feverFront(v); drawSiren();
    garden.hint = hint === 'pot'; garden.drawRoom(); garden.drawBar(v); F.draw(true); drawLines(v); F.drawText(false); F.drawText(true); feverWord(); drawStamp(v); drawHand(v); booted = now > 1;
  }
  function adapt(dt) { // one-way downgrade when a phone can't keep up
    if (now < 4 || dt > .2 || stage.stats.lite) return; perfT += dt; perfN++; if (perfT < 2) return; const avg = perfT / perfN; perfT = perfN = 0; if (avg > .022) { stage.stats.lite = true; F.limit = 130; const d = Math.min(1.5, G.dpr); if (d < G.dpr) { G.dpr = d; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); garden.flush(); } }
  }

  // Extra bursts for the UI. kind: cash coins confetti stars hearts leaves smoke
  function burst(kind, x, y, o = {}) {
    if (!L) return; const n = o.n || 14, sp = o.speed || 360;
    if (kind === 'cash') { F.toss('bill', x, y, n, sp, .8); F.toss('coin', x, y, n >> 1, sp, .8); if (o.fly !== false) money(Math.min(10, n), x, y, 1, .2); } else if (kind === 'coins') F.toss('coin', x, y, n, sp, .8); else if (kind === 'hearts') F.toss('heart', x, y, n, sp, .7); else if (kind === 'leaves') F.toss('leaf', x, y, n, sp, .8);
    else if (kind === 'smoke') F.puffs(x, y, n, sp * .5, .7); else if (kind === 'stars') F.sparks(x, y, n, sp, 'sparkgold', .8); else F.confetti(x, y, n * 2, sp * 1.2);
  }

  G.setFont('"StageLilita","Lilita One",Impact,sans-serif');
  try { new FontFace('StageLilita', `url(${new URL('../fonts/lilita-one-latin-400-normal.woff2', import.meta.url)})`).load().then(f => { document.fonts.add(f); G.setFont('"StageLilita","Lilita One",Impact,sans-serif'); }).catch(() => {}); } catch { /* old WebView */ }
  stage.G = G; stage.F = F; stage.probe = () => pig; stage.garden = garden; stage.potPos = garden.pos; stage.roomPos = garden.roomPos; stage.cuePos = garden.cuePos;
  return stage;
}
