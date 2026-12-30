// The stage: everything on the canvas (street + pots) and its pointer input. Reads game.s, listens to engine events, never mutates state directly.
// Rule of the house: one thing to look at. Jay and ONE customer are big and clean, everyone else is small, dark and further back.
import { PRODUCTS, HIDEOUTS, CREW } from './data.js';
import { fmt } from './engine.js';
import { createGfx, Spring, INK, clamp, lerp, rand, pick, outBack, outCubic } from './stage/gfx.js';
import { createFx } from './stage/fx.js';
import { createGarden } from './stage/garden.js';
import { createMoves } from './stage/moves.js';

const TAU = Math.PI * 2, BPM = 86, KINDS = 12, BASE_H = 260;
const PID = PRODUCTS.map((p, i) => ({ bag: 'bag_' + p.id, pot: 'pot_' + p.id, time: p.time, i }));
const HAPPY = Object.fromEntries([...Array(KINDS)].map((_, i) => ['k' + (i + 1), `k${i + 1}_happy`]).concat([['vip', 'vip_happy']]));
// Jay's rig, from the feet line, in sprite units (heroes.js): where a bag leaves his hand.
const HAND = { sell: { x: 72, y: 118 } };
// The two places crew may stand: left of Jay, and across the street between him and the customer. [x of width, lift, scale] of Jay's height.
const SPOTS = [[.05, .03, .47], [.455, .36, .42]], LOUNGE = [.455, .33, .55];
const QUEUE = [[.885, .17, .62], [1.0, .23, .54]];
const WORDS = [[40, 'SMOOTH!', 'cyan'], [100, 'ON FIRE!', 'gold'], [200, 'UNSTOPPABLE!', 'pink'], [400, 'TOUCH GRASS!', 'cash']];
// One slow, sparse bit of life per home, behind everyone. [seconds between, spawn(F, G, W, ground, CH)]
const mote = (F, G, color, x, y, vx, vy, life, s, a = .7) => { const p = F.p(G.glow(color), x, y, vx, vy, life, s); p.add = true; p.a = a; p.back = true; p.s1 = s * .5; return p; };
const AMBIENT = {
  box: [1.6, (F, G, W, g, H) => { const p = F.p(G.t('puff'), W * rand(.4, .6), g - H * .2, rand(-6, 6), -26, 2.4, .4); p.s1 = 1.1; p.a = .16; p.back = true; }],
  bench: [1.3, (F, G, W, g, H) => { const e = G.fx('leaf'), p = F.p(e, rand(W * .1, W), g - H * 1.25, rand(-26, -8), 30, 4, G.fxScale('leaf', e) * .5); p.vr = rand(-2, 2); p.tumble = 2.4; p.a = .8; p.back = true; }],
  motel: [.9, (F, G, W, g, H) => mote(F, G, Math.random() < .5 ? '#ff3d9a' : '#35d6ff', W * rand(.3, .9), g - H * rand(.9, 1.3), 0, 0, rand(.15, .5), rand(.7, 1.3), .4)],
  apartment: [1.4, (F, G, W, g, H) => mote(F, G, '#ffd98a', rand(W), g - H * rand(.3, .9), rand(-8, 8), -10, 3, .16)],
  trap: [1.1, (F, G, W, g, H) => { const p = F.p(G.t('puff'), W * rand(.1, .3), g - H * .75, 12, -30, 2.2, .3); p.s1 = .9; p.a = .22; p.back = true; }],
  growhouse: [.7, (F, G, W, g, H) => mote(F, G, '#d08bff', rand(W), g - H * rand(.1, .5), rand(-6, 6), -24, 2.6, .2)],
  warehouse: [1.2, (F, G, W, g, H) => mote(F, G, '#9fc4ff', rand(W), g - H * rand(.4, 1.1), 14, -4, 3, .14)],
  mansion: [.9, (F, G, W, g, H) => { const p = F.p(G.t('sparkgold'), rand(W), g - H * rand(.3, 1.2), 0, -8, 1.3, .4); p.s1 = 0; p.vr = 2; p.back = true; }],
  island: [.8, (F, G, W, g, H) => mote(F, G, '#ffb36b', W * rand(.6, 1), g - H * rand(.2, .7), rand(-12, 0), -30, 2.6, .17)]
};

export function createStage(canvas, game, host) {
  const s = game.s, G = createGfx(canvas), F = createFx(G), ctx = G.ctx, audio = host.audio, native = host.native;
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const stage = { ui: null, resize, frame, burst, stats: { lite: false } };
  let L = null, W = 1, SH = 1, H = 1, PT = 0, PH = 1, ground = 1, CH = 1, cs = 1, colX = 0, colW = 1, bgS = 1, hud = 96, fitHud = 96, JX = 0, CX = 0, hx = 0, hy = 0;
  const E = { L: null, T: 0, beat: 0, hud: 96, small: false, lite: false, calmFx: false, shake: 0, tx: 0, ty: 0, idle: 0 }; // shared with the garden
  let now = 0, T = 0, beat = 0, booted = false, rectX = 0, rectY = 0;

  // ---- sound and haptics ------------------------------------------------------------------------
  const sfx = (n, o) => audio?.sfx?.(n, o), gates = {};
  const every = (key, sec) => { if (now < (gates[key] || 0)) return false; gates[key] = now + sec; return true; };
  const buzz = (k, gap = .045) => { if (every('hap' + k, gap)) native?.haptic?.(k); };

  // ---- layout -----------------------------------------------------------------------------------
  let shapeKey = '';
  function resize(l) {
    const dpr = Math.min(stage.stats.lite ? 1.5 : 2, window.devicePixelRatio || 1), key = [l.w, l.canvasH, l.stageH, l.potsTop, l.slots, l.insets?.top, l.insets?.bottom, dpr].join(), same = key === shapeKey, sameW = L && L.w === l.w && G.dpr === dpr, sized = sameW && L.canvasH === l.canvasH; shapeKey = key;
    E.L = L = l; E.small = small(); const r = canvas.getBoundingClientRect(); rectX = r.left; rectY = r.top;
    if (same) { readHud(); return; }
    W = l.w; H = l.canvasH; SH = l.streetH; PT = l.potsTop; PH = l.potsH;
    if (!sized) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; canvas.style.touchAction = 'none'; canvas.style.display = 'block'; }
    G.dpr = dpr; G.res = Math.min(2, window.devicePixelRatio || 1); G.W = W; G.H = H; 
    if (!sameW) { G.flush(); garden.flush(); outfits.clear(); for (const k in held) delete held[k]; F.clear(); } else for (const k of ['bk', 'bkf', 'vig', 'edge']) G.drop(k); // regions moved: keep every decoded sprite so nothing blinks
   
    readHud(); fit(); garden.layout(); garden.slow(); warm();
  }
  // Size and place the cast in whatever the HUD leaves free, with a strip on top for the message slot when the screen is tall enough.
  function fit(glide) {
    F.k = clamp(SH / 428, .55, 1.1); bgS = Math.max(W / 480, SH / 520) * 1.03; fitHud = Math.max(hud, (L.insets?.top || 0) + 8); const g0 = SH - 80 * bgS / 1.03, was = CH, g1 = ground; // short screens: slide the street down so heads clear the HUD
    const wide = L.shape && !L.shape.panel ? .6 : .54; toG = Math.round(clamp(fitHud + 62 + Math.min(SH * .5, W * wide), Math.min(g0, SH - 44), Math.min(436 * bgS, SH - (small() ? 26 : 34)))); toH = clamp(toG + 6 - fitHud - (small() ? 30 : 58), SH * .3, Math.min(SH * .5, W * wide));
    JX = W * .235; CX = W * .665; if (glide && was > 1) { fromG = g1; fromH = was; fitK = 0; } else { fitK = 1; stand(toG, toH); }
    for (const a of people) if (a !== cur) a.tx = Math.max(a.tx, CX); if (cur && !cur.peek) cur.x = cur.tx = CX;
  }
  let toG = 1, toH = 1, fromG = 1, fromH = 1, fitK = 1;
  function stand(g, h) { ground = g; CH = h; cs = CH / BASE_H; colX = (JX + CX) / 2 + 4; colW = CX - JX - 92 * cs; hx = JX + HAND.sell.x * cs; hy = ground + 6 - HAND.sell.y * cs; seatQueue(); }
  let hudOff = 0, refitTo = 0;
  function readHud() {
    const h = stage.ui?.hudBottom?.() || host.ui?.hudBottom?.(); E.hud = hud = h >= 0 && h < SH * .6 ? h : hudEst(); readCash();
    if ((now < refitTo || !boss.on && !s.boss) && booted && Math.abs(hud - fitHud) > 8) { if (++hudOff > (now < refitTo ? 0 : hud > fitHud ? 1 : 4)) { hudOff = 0; fit(true); } } else hudOff = 0;
  }
  const small = () => L.h < 680 || L.w < 350, hudEst = () => (L.insets?.top || 0) + (small() ? 92 : 104);
  const right = () => W - (game.has('skills') ? 52 : 4);   // the skill column lives on the right edge
  const cash = { x: 60, y: 24 };
  function readCash() { let c = null; try { c = host.ui?.cashTarget?.(); } catch { /* not ready */ } if (c && Number.isFinite(c.x)) { cash.x = c.x - rectX; cash.y = c.y - rectY; } else { cash.x = 56; cash.y = (L?.insets?.top || 0) + 26; } }
  function warm() {
    G.warm(['jay_idle', 'jay_sell', 'jay_blink', 'jay_cheer', 'jay_hide', 'jay_shock', 'jay_idle_nohat', 'jay_sell_nohat', 'k1', 'k2', 'k3', 'k1_happy', 'k2_happy', 'k3_happy', 'cop', 'cop_look'], cs);
    G.warm(['bag_p1', 'fx_bill', 'fx_coin', 'fx_heart', 'fx_leaf'], .36);
    garden.warm();
  }
  // Scenery entry for the current hideout; keeps showing the old place until the new one has decoded, then frees it.
  const held = {};
  function scene(kind, scale) { const id = place(kind), e = G.spr(id, scale), h = held[kind]; if (!e?.res) return h?.e || e; if (h && h.id !== id) G.forget(h.id); if (!h || h.id !== id || h.e !== e) { held[kind] = { id, e }; if (kind === 'bg_') { G.drop('bk'); G.drop('bkf'); } else if (kind === 'home_') G.drop('hm'); } return e; }
  function place(kind) { for (let i = s.hideout; i >= 0; i--) { const id = kind + HIDEOUTS[i].id; if (G.has(id)) return id; } return kind + 'box'; }
  // The street is baked once per home: a touch darker and greyer than the cast, so the cast pops. `night` = streets dark enough to lose a goth in.
  let night = false;
  function backdrop(e) {
    return G.tex('bk', 480 * bgS, 520 * bgS, (k, w, h) => {
      k.drawImage(e.bmp, 0, 0, w, h); const floor = 440 * bgS;
      k.globalCompositeOperation = 'saturation'; k.globalAlpha = .26; k.fillStyle = '#808080'; k.fillRect(0, 0, w, h); k.globalAlpha = 1;
      k.globalCompositeOperation = 'multiply'; const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#cbbfe4'); g.addColorStop(.55, '#b3a5d2'); g.addColorStop(1, '#a596c8'); k.fillStyle = g; k.fillRect(0, 0, w, h); k.globalCompositeOperation = 'source-over';
      const c = document.createElement('canvas'); c.width = c.height = 6; const q = c.getContext('2d', { willReadFrequently: true }), r = k.canvas.width / w; q.drawImage(k.canvas, (w / 2 - W / 2 + CX - CH * .3) * r, (floor - CH) * r, CH * .6 * r, CH * r, 0, 0, 6, 6); const d = q.getImageData(0, 0, 6, 6).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; night = sum / 36 < 78;
    });
  }
  const homeTex = e => !e?.res ? e : G.tex('hm', e.w, e.h, (k, w, h) => { k.drawImage(e.bmp, 0, 0, w, h); k.globalCompositeOperation = 'source-atop'; k.fillStyle = '#2a145038'; k.fillRect(0, 0, w, h); }, e.res);

  // ---- Jay --------------------------------------------------------------------------------------
  const outfits = new Map(); let outfitKey = '';
  const jay = { sell: 0, alt: 1, cheer: 0, shock: 0, sad: 0, sq: new Spring(520, 17), lean: new Spring(420, 19), blink: 2, box: new Spring(300, 9), wasHid: false, hideT: 0, glow: 0 };
  function wear(pose) { // composite of pose + gear, cached per outfit
    const eq = s.equip, any = eq.head || eq.face || eq.neck || eq.fit || eq.feet, dressed = pose !== 'jay_hide';
    if (!any || !dressed) return G.spr(pose, cs);
    const old = outfits.get(pose); if (old && old.key === outfitKey) return old;
    const bald = eq.head && G.has(pose + '_nohat') ? pose + '_nohat' : pose, base = G.spr(bald, cs); if (!base || base.res === undefined) return old || base;
    const suffix = pose === 'jay_sell' ? '_sell' : pose === 'jay_cheer' || pose === 'jay_shock' ? '_cheer' : pose === 'jay_sad' ? '_down' : '', layers = [base]; // shock shares the raised arms, sad hangs both
    for (const slot of ['feet', 'fit', 'neck', 'face', 'head']) {
      if (!eq[slot]) continue; let id = 'gear_' + eq[slot]; if (suffix && G.has(id + suffix)) id += suffix; else if (pose === 'jay_sad' && (slot === 'fit' || slot === 'face')) continue; if (!G.has(id)) continue;
      const e = G.spr(id, cs); if (!e?.res) return old || base; layers.push(e);
    }
    const c = document.createElement('canvas'); c.width = base.bmp.width; c.height = base.bmp.height; const k = c.getContext('2d'); for (const e of layers) k.drawImage(e.bmp, 0, 0, c.width, c.height);
    const e = { key: outfitKey, w: base.w, h: base.h, bmp: c }; outfits.set(pose, e); return e;
  }
  const POSES = ['jay_idle', 'jay_sell', 'jay_blink', 'jay_cheer'];
  function drawJay(dt) {
    const hid = s.hidden; if (hid !== jay.wasHid) { jay.wasHid = hid; jay.hideT = 0; if (hid) { sfx('hide'); buzz('medium'); F.puffs(JX, ground, 4, 90, .45); } else F.puffs(JX, ground - CH * .3, 5, 110, .45); }
    jay.hideT += dt; jay.sell -= dt; jay.cheer -= dt; jay.shock -= dt; jay.sad -= dt; jay.sq.step(dt); jay.lean.step(dt); jay.box.step(dt); jay.blink -= dt; if (jay.blink < -.13) jay.blink = rand(1.6, 4.5);
    const fever = s.fever > 0, bob = Math.abs(Math.sin(beat * Math.PI)); let y = ground + 6, sy = 1 + .014 * Math.sin(T * 2.8), sx = 2 - sy, rot = jay.lean.x, pose;
    if (hid) {
      const k = clamp(jay.hideT / .22, 0, 1), dy = (1 - outBack(k)) * -CH * .7, near = s.cop?.phase === 'look' ? 1 : .25;
      shadow(JX, 1.15); G.put(G.spr('jay_hide', cs), JX, y + dy, .5, .962, sx * cs, sy * cs * (k < 1 ? 1 : 1 + jay.box.x * .4), Math.sin(T * 31) * .012 * near + jay.box.x * .5, 1); return;
    }
    if (jay.shock > 0) { pose = G.has('jay_shock') ? 'jay_shock' : 'jay_idle'; rot += Math.sin(T * 60) * .02; }
    else if (s.boss?.stun > 0 && !(s.boss.intro > 0)) { pose = 'jay_shock'; rot += Math.sin(T * 9) * .05; }
    else if (jay.sad > 0) { pose = 'jay_sad'; sy *= .97; rot += .03; }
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
  let dark = 0, duel = 0, rageK = 0, fear = 0; // fight moods, 0..1
  let cur = null, nextSwap = 0; const people = [], queue = [], hit = { x: 0, y: 0 };
  function actor(k, x) { return { k, ref: null, x, y: 0, tx: x, sc: 1, tsc: 1, lift: 0, tlift: 0, ph: rand(9), walk: 0, sq: new Spring(560, 15), kn: new Spring(380, 17), flash: 0, state: 'wait', t: 0, fill: 1, lag: 1, lagT: 0, hop: 0, vip: false, txt: '', txtN: -1, run: 1, bub: 0, peek: 0 }; }
  // Nobody queues on the first day; one waits once Jay can pitch, two once there are blocks to clear.
  const wantQueue = () => boss.on ? 0 : game.has('blocks') ? 2 : game.has('jay') ? 1 : 0;
  // The visible queue mirrors s.line. Anyone the engine served between frames walks off happy.
  function seatQueue() {
    const want = wantQueue(); while (queue.length > want) leave(queue.pop(), false);
    for (let i = 0; i < want; i++) {
      const k = s.line[i]; if (!k || queue[i]?.k === k) continue;
      const j = queue.findIndex((a, n) => n > i && a.k === k); if (j > 0) { for (const a of queue.splice(i, j - i)) leave(a, true); continue; }
      const a = actor(k, Math.max(W + CH * .3, (queue.at(-1)?.x || 0) + CH * .3)); a.sc = QUEUE[1][2]; a.lift = CH * QUEUE[1][1]; a.vip = k === 'vip'; queue.splice(i, 0, a); people.push(a); G.spr(k, cs); G.spr(HAPPY[k], cs);
    }
    while (queue.length > want) leave(queue.pop(), false);
    for (let i = 0; i < queue.length; i++) { const a = queue[i], q = QUEUE[i]; a.tx = W * q[0]; a.tlift = CH * q[1]; a.tsc = q[2]; }
  }
  function promote(fast) {
    const c = s.cust, i = queue.findIndex(a => a.k === c.k); let a;
    if (i >= 0) { for (const q of queue.splice(0, i)) leave(q, true); a = queue.shift(); } else { a = actor(c.k, W + CH * .3); people.push(a); }
    a.ref = c; a.vip = c.vip; a.tx = CX; a.tlift = 0; a.tsc = 1; a.state = 'wait'; a.fill = a.lag = 1; a.run = fast ? 2.2 : 1; a.bub = 0; a.txtN = -1; cur = a; G.spr(c.k, cs); G.spr(HAPPY[c.k], cs); G.spr(PID[c.crave].bag, .36);
    if (!s.stats.served && !s.lifetime) { a.peek = 2.2; sfx('pop'); } // the very first one is not sure about this
    else if (c.vip) { sfx('customer_in', { pitch: 5 }); sfx('rare', { vol: .5 }); shout('V.I.P!', 'gold', 30, 1.1); } else if (!fast && every('cin', .6)) sfx('customer_in', { vol: .4 });
    seatQueue();
  }
  function leave(a, happy) {
    a.state = happy ? 'happy' : 'walkoff'; a.t = 0; a.ref = null; if (happy) a.sq.kick(7);
    let n = 0; for (const p of people) if (p.state === 'happy') n++; if (n > 1) { const old = people.find(p => p.state === 'happy'); if (old) people.splice(people.indexOf(old), 1); }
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
      if (a.state === 'happy') { if (a.t > .7) { people.splice(i, 1); continue; } if (a.t > .22) { a.x += CH * (2.1 + a.run * .5) * dt; a.walk = 1; } if (a.x > W + CH * .5) people.splice(i, 1); continue; }
      if (a.state === 'panic') { if (a.t > a.wait) { a.x += a.dir * CH * a.run * dt; a.walk = 1; if (every('dust' + a.dir, .07)) F.puffs(a.x - a.dir * 12, ground, 1, 50, .3); } if (a.x > W + CH * .5 || a.x < -CH * .5) people.splice(i, 1); continue; }
      if (a.state === 'walkoff') { a.x += CH * 1.6 * dt; a.walk = 1; if (a.x > W + CH * .5) people.splice(i, 1); continue; }
      if (a.peek > 0) { const was = a.peek; a.peek -= dt; if (was > 1.7 && a.peek <= 1.7) { sfx('customer_in', { vol: .7 }); F.say('PSST...', 'white', W - CH * .42, ground - CH * .95, clamp(CH * .12, 17, 24), 1.2, 0, -8).rot = -.08; } }
      const d = (a.peek > 0 ? W - CH * .02 : a.tx) - a.x, v = clamp(d * 9, -CH * 3.4 * a.run, CH * 3.4 * a.run); a.x += Math.abs(d) < .4 ? d : v * dt; a.walk = clamp(Math.abs(v) / (CH * .6), 0, 1);
      const k = 1 - Math.exp(-dt * 10); a.lift += (a.tlift - a.lift) * k; a.sc += (a.tsc - a.sc) * k;
      if (a === cur && a.ref) {
        const f = clamp(a.ref.left / a.ref.demand, 0, 1); if (f < a.fill - .001) a.lagT = .22; a.fill = f; if ((a.lagT -= dt) < 0) a.lag = Math.max(f, a.lag - dt * 1.6);
        if (a.vip && every('vip', .3)) { const p = F.p(G.t('sparkgold'), a.x + rand(-CH * .3, CH * .3), ground - rand(CH), 0, -30, .7, .45); p.s1 = 0; p.vr = 3; }
      }
      a.tap = a === cur && empty;
    }
  }
  // Soft light outline for characters whose own colours vanish at night (goth k8).
  const rim = e => G.tex('rim' + e.id, e.w, e.h, (c, w, h) => { for (let i = 0; i < 12; i++) c.drawImage(e.bmp, Math.cos(i / 12 * TAU) * 3.2, Math.sin(i / 12 * TAU) * 3.2, w, h); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#c9b6ff'; c.fillRect(-9, -9, w + 18, h + 18); }, e.res);
  function drawPerson(a) {
    const y0 = ground + 6 - a.lift + (a.state === 'happy' ? 5 : 0), w = Math.sin(a.ph * 15), k = cs * a.sc, fever = s.fever > 0; let y = y0, rot = w * .085 * a.walk, sx = 1, sy = 1 + .013 * Math.sin(a.ph * 2.6), id = a.k; if (a.peek > 0) rot -= .16 * clamp((2 - a.peek) * 4, 0, 1);
    y -= Math.abs(w) * CH * .035 * a.walk; if (fever && a.walk < .2) { const b = Math.abs(Math.sin((beat + a.ph * .02) * Math.PI)); y -= b * CH * .045; rot += Math.sin(beat * Math.PI) * .04; }
    let face = 1; if (a.state === 'happy') { id = HAPPY[a.k]; if (a.t < .26) y -= Math.sin(a.t / .26 * Math.PI) * CH * .16; else { face = -1; y -= Math.abs(Math.sin(a.t * 11)) * CH * .09; } }
    if (a.state === 'walkoff') face = -1; else if (a.state === 'panic') { if (a.t < a.wait) { y -= Math.abs(Math.sin(a.t * 26)) * CH * .07; rot += Math.sin(a.t * 50) * .05; } else { face = -a.dir; rot += a.dir * .16; y -= Math.abs(Math.sin(a.t * 17)) * CH * .1; } }
    if (a.tap) { sx = 1; rot += Math.sin(a.ph * 13) * .018; sy *= 1 + .02 * Math.sin(a.ph * 13); }
    if (s.cop?.phase === 'look') rot += Math.sin(T * 44 + a.ph) * .01;
    sy *= clamp(1 + a.sq.x, .65, 1.4); sx *= clamp(1 - a.sq.x * .75, .65, 1.4) * face;
    const e = G.spr(id, cs) || G.spr(a.k, cs); const vis = a.state === 'happy' ? clamp((.7 - a.t) * 3.2, 0, 1) : 1; if (a.state !== 'happy' || a.t < .3) shadow(a.x, a.sc * (1 - (y0 - y) / CH), y0);
    if (a === cur && night && !fever) { // lift the customer off dark streets
      G.add(true); G.put(G.glow('#b9a4ff'), a.x, y0 - CH * .42, .5, .5, CH / 105, CH / 92, 0, .3); G.add(false);
      if (id.startsWith('k8') && e?.res) G.put(rim(e), a.x + a.kn.x, y, .5, .962, sx * k, sy * k, rot, .8);
    }
    const far = a === cur || a.state !== 'wait' ? 0 : clamp((1 - a.sc) * 3.2, 0, 1); if (far < 1) G.put(e, a.x + a.kn.x, y, .5, .962, sx * k, sy * k, rot, vis); if (far > 0) G.put(G.back(e), a.x + a.kn.x, y, .5, .962, sx * k, sy * k, rot, far);
    if (a.flash > 0 && !calm.matches) { G.add(true); G.put(e, a.x + a.kn.x, y, .5, .962, sx * k, sy * k, rot, a.flash * 7); G.add(false); }
  }
  // Small background extra: luring victims in boss fights.
  const extra = (k, x, y, sx, sy, rot, happy) => G.put(G.back(G.spr(happy && HAPPY[k] || k, cs)), x, y, .5, .962, sx, sy, rot, 1);
  // One bar, right above the head it belongs to.
  const headY = (id, k, y = ground + 6) => y - (250 - G.box(id).top) * k, barH = () => clamp(CH * .05, 9, 12);
  function drawDemand() {
    const a = cur; if (!a || !a.ref || a.peek > 0 || boss.on || s.hidden || s.cop) return; const near = Math.abs(a.x - CX) < W * .16; if (!near) return;
    const w = clamp(CH * .5, 62, 112) * (a.vip ? 1.2 : 1), h = barH(), y = Math.max(hud + 9, headY(a.k, cs) - h - 11), x = clamp(a.x - w / 2, 4, right() - w - 4); a.by = y;
    G.world(); ctx.fillStyle = INK; G.rr(x - 3, y - 3, w + 6, h + 6, 5); ctx.fill(); ctx.fillStyle = '#56407a'; G.rr(x, y, w, h, 3); ctx.fill();
    if (a.lag > .02) { ctx.fillStyle = '#ffffff'; G.rr(x, y, w * a.lag, h, 3); ctx.fill(); }
    if (a.fill > .015) { ctx.fillStyle = a.vip ? '#ffb51a' : '#ff3d9a'; G.rr(x, y, Math.max(4, w * a.fill), h, 3); ctx.fill(); }
    if (game.has('blocks')) { const n = Math.ceil(a.ref.left); if (n !== a.txtN) { a.txtN = n; a.txt = fmt(n); } G.text(a.txt, 'white', x + w / 2, y + h / 2, h * 1.35, .5); }
    const empty = stockOut > 0; if ((empty || game.has('seeds')) && a.walk < .3) { const b = outBack(a.bub), bs = CH / 400 * b, bx = x + w + 14 * bs + 3, by = y + 3; G.put(G.t('bubble'), bx, by, .5, .5, bs, bs, 0, 1); if (empty) G.text('?', 'red', bx + 3 * bs, by - 5 * bs, 38 * bs, .5, 1, Math.sin(T * 8) * .15); else icon(PID[a.ref.crave].bag, bx + 2 * bs, by - 6 * bs, 40 * bs); }
  }
  const icon = (id, x, y, px, rot = 0, a = 1, sy = 1) => { const e = G.spr(id, .36); if (e) G.put(e, x, y, .5, .5, px / 100, px / 100 * sy, rot, a); };

  // ---- crew -------------------------------------------------------------------------------------
  // At most two on the street, taking turns. A new hire gets the middle of it for a moment first.
  const crew = CREW.map(c => ({ id: c.id, name: c.name.split(' ')[0].toUpperCase(), sq: new Spring(420, 14), on: false, spot: -1, z: 0, hero: 9, x: 0, y: 0 })); let crewN = 0, turnAt = 0, turn = 0, seenCrew = false;
  function castCrew() { // ten times a second
    let n = 0; const back = lounge.z > .01 || boss.on; for (let i = 0; i < 8; i++) { const c = crew[i], own = s.crew[i] > 0; if (own && !c.on && seenCrew) { c.hero = 0; c.z = 1; c.spot = back ? 0 : 1; for (const o of crew) if (o !== c && o.spot === c.spot) o.spot = -1; turnAt = now + 14; sfx('customer_happy'); F.puffs(colX, ground, 6, 130, .5); } c.on = own; if (own) { n++; G.spr(c.id, cs); } else c.spot = -1; }
    crewN = n; seenCrew = true; if (back) for (const c of crew) if (c.spot === 1) c.spot = -1; const rota = now > turnAt && n > 2;
    if (rota) { turnAt = now + 11; const old = crew.find(c => c.spot === turn); if (old) old.spot = -1; turn = 1 - turn; }
    for (let k = 0; k < (back ? 1 : 2); k++) if (!crew.some(c => c.spot === k)) for (let j = 1; j <= 8; j++) { const c = crew[(lastUp + j) % 8]; if (c.on && c.spot < 0 && c.z <= 0) { c.spot = k; c.at = k; lastUp = crew.indexOf(c); break; } }
  }
  let lastUp = 7;
  function drawCrew(dt, heroes) {
    for (const c of crew) {
      if (heroes !== c.hero < 2.2) continue; if (!heroes || c.hero >= 1.9) c.z = clamp(c.z + (c.spot >= 0 ? dt * 3 : -dt * 4), 0, 1); if (c.spot >= 0) c.at = c.spot; if (c.z <= 0 && c.hero > 2) continue;
      const p = SPOTS[c.at ?? 0]; let x = W * p[0], y = ground - CH * p[1], k = cs * p[2], b = Math.abs(Math.sin(beat * Math.PI + (c.at || 0))) * .02, sy = clamp(1 + c.sq.x, .7, 1.35) * (.985 + b); c.sq.step(dt);
      if (heroes) { const u = c.hero += dt, q = clamp((u - 1.7) / .45, 0, 1), e = q * q * (3 - 2 * q); b = u < 1.7 ? Math.abs(Math.sin(u * 8)) * .09 : Math.sin(e * Math.PI) * .3; const f = cs * .78 * outBack(clamp(u / .22, 0, 1)); if (u < 1.7) { G.add(true); G.put(rays('raysg', '#ffd23a', '#ff8a2b'), colX, ground - CH * .4, .5, .5, CH / 420, CH / 420, T * .6, .7); G.add(false); } x = lerp(colX, x, e); y = lerp(ground + 8, y, e); k = lerp(f, k, e); if (u < 1.7) G.text(c.name + '!', 'gold', clamp(colX, 80, W - 80), ground - CH * .9, clamp(CH * .16, 22, 34) * clamp(u * 6, 0, 1), .5, clamp((1.7 - u) * 5, 0, 1), -.05); }
      c.x = x; c.y = y; const z = heroes ? 1 : outBack(c.z), id = G.spr(c.id, cs); shadow(x, k / cs * c.z, y); G.put(heroes && c.hero < 1.9 ? id : G.back(id), x, y - b * CH, .5, .962, k * (2 - sy) * z, k * sy * z, Math.sin(beat * Math.PI + (c.at || 0)) * .03, 1);
    }
  }

  // ---- boss -------------------------------------------------------------------------------------
  const boss = { on: false, state: '', id: '', mad: '', big: false, name: '', t: 0, x: 0, kn: new Spring(300, 13), sq: new Spring(420, 13), flash: 0, angry: false }, lounge = { block: -1, id: '', big: false, z: 0, sq: new Spring(320, 12), say: 0 };
  // Between rounds the boss makes himself at home across the street until somebody beats him.
  const LINES = ['HA!', 'STILL HERE!', 'YAWN.', 'NICE BOX!', 'MY CORNER!', 'KEEP TRYING!'], DARES = ['COME ON!', 'ROUND TWO?', 'SCARED?'];
  function drawLounge(dt) {
    const here = !boss.on && game.isBossBlock() && game.has('boss'); if (here && lounge.block !== s.block) { lounge.block = s.block; const b = game.bossInfo(); lounge.id = b.sprite; lounge.big = b.big; lounge.say = now + 3; G.spr(b.sprite, cs); }
    lounge.z = clamp(lounge.z + (here ? dt * 4 : -dt * 9), 0, 1); lounge.sq.step(dt); if (lounge.z <= 0 || !lounge.id) return;
    const ready = !s.rematch, u = T % 2.2, hop = ready && u < .5 ? Math.sin(u / .5 * Math.PI) * CH * .06 : 0, k = cs * LOUNGE[2] * (lounge.big ? .88 : 1), x = W * LOUNGE[0], y = ground - CH * LOUNGE[1], sy = (1 + .02 * Math.sin(T * 2.2)) * clamp(1 + lounge.sq.x, .75, 1.3), e = G.spr(lounge.id, cs), z = outBack(lounge.z);
    if (ready) { G.add(true); G.put(G.glow('#ff3545'), x, y - CH * .28, .5, .5, CH / 150, CH / 130, 0, .4 + .2 * Math.sin(T * 5)); G.add(false); } shadow(x, .6, y);
    G.put(ready ? e : G.back(e), x, y - hop, .5, lounge.big ? .966 : .962, k * z, k * sy * z, (ready ? 0 : .07) + Math.sin(T * 1.3) * .03, 1);
    if (now > lounge.say && !s.cop) { lounge.say = now + rand(9, 14); const f = F.say(pick(ready ? DARES : LINES), ready ? 'red' : 'white', x, y - (250 - G.box(lounge.id).top) * k - 10, clamp(CH * .085, 14, 19), 1.5, 0, -5); f.pop = 1.4; lounge.sq.kick(3); }
  }
  // Fight intro (3.2s from 'bossintro' to 'boss'): the street goes dark and empties, the boss leaps in, both lean into a stare-down.
    function scatter() {
    const run = (a, dir, n) => { a.state = 'panic'; a.t = 0; a.ref = null; a.dir = dir; a.wait = .28 + n * .07; a.run = rand(4.2, 5.4); a.sq.kick(9); if (!people.includes(a)) people.push(a); };
    let n = 0; if (cur) { run(cur, 1, n++); cur = null; } for (const q of queue.splice(0)) run(q, 1, n++); for (const k of s.line.slice(0, 2)) { const a = actor(k, W * (.52 + n * .1)); a.sc = a.tsc = .8; a.lift = CH * .1; run(a, n % 2 ? -1 : 1, n++); }
  }
  function stepIntro(dt) {
    const intro = boss.on && (boss.state === 'leap' || boss.state === 'in' || boss.state === 'face'), face = boss.on && boss.state === 'face', live = s.boss && !(s.boss.intro > 0); dark = clamp(dark + (intro ? dt * 3 : -dt * 3.5), 0, 1); duel = clamp(duel + (face ? dt / 1.5 : -dt * 5), 0, 1);
    rageK = clamp(rageK + (live && s.boss.rage ? dt * 2.5 : -dt * 4), 0, 1); fear = clamp(fear + (live && s.boss.t < 8 ? dt * 2 : -dt * 4), 0, 1);
    if (live && s.boss.t < 8) { const n = Math.ceil(s.boss.t); if (n !== lastBeat) { lastBeat = n; thump = 1; if (!calm.matches) punch.kick(.22); sfx('tap', { pitch: -9, vol: .9 }); sfx('tap', { pitch: -12, vol: .6, delay: .17 }); buzz('light'); } } else lastBeat = -1; thump = Math.max(0, thump - dt * 1.8);
  }
  let lastBeat = -1, thump = 0;
  function drawDark() {
    if (dark <= 0) return; G.screen(); ctx.globalAlpha = .62 * dark; ctx.fillStyle = '#0b0420'; ctx.fillRect(0, 0, W, SH + 2); G.add(true); const k = CH / 95, a = dark * (.34 + .12 * duel); G.put(G.glow('#ffc21a'), JX, ground - CH * .4, .5, .5, k, k * 1.2, 0, a); if (boss.state !== 'leap') G.put(G.glow('#ff3545'), CX, ground - CH * .4, .5, .5, k * 1.15, k * 1.25, 0, a); G.add(false);
  }
  // Red light behind the fighters while he is mad, red edges while the clock runs out.
  const edge = () => G.tex('edge', W, SH, (k, w, h) => { const r = Math.hypot(w, h) / 2; k.translate(w / 2, h / 2); k.scale(w / r / 1.5, h / r / 1.5); const g = k.createRadialGradient(0, 0, r * .52, 0, 0, r); g.addColorStop(0, '#ff102000'); g.addColorStop(1, '#ff1020e0'); k.fillStyle = g; k.fillRect(-r, -r, r * 2, r * 2); }, .35);
  function drawRage() { if (rageK <= 0) return; G.screen(); ctx.globalAlpha = rageK * .3; ctx.fillStyle = '#7a0a2a'; ctx.fillRect(0, 0, W, SH + 2); G.add(true); G.put(G.glow('#ff3030'), CX, ground - CH * .5, .5, .5, CH / 72, CH / 66, 0, rageK * (.5 + .15 * Math.sin(T * 9))); G.add(false); }
  function drawFear() { if (fear <= 0) return; const a = fear * (.3 + .55 * thump); G.put(edge(), W / 2, SH / 2, .5, .5, 1.03, 1.03, 0, a); }
  function drawBoss(dt) {
    if (!boss.on) return; boss.t += dt; boss.kn.step(dt); boss.sq.step(dt); if (boss.flash > 0) boss.flash -= dt;
    const live = s.boss, k = Math.min(cs * (boss.big ? 1.08 : 1.2), Math.max(cs * .9, (ground + 6 - hud) / (boss.big ? 284 : 246))), bx = CX + 4; let x = bx + boss.kn.x, y = ground + 8, rot = 0, sy = 1 + .018 * Math.sin(T * 3.4), sx = 1, a = 1, id = boss.id;
    boss.k = k; if (boss.angry) { const q = Math.abs(Math.sin(T * 5.2)); rot += Math.sin(T * 38) * .01 + Math.sin(T * 5.2) * .035; y -= q * CH * .025; sy *= .985 + q * .035; }
    if (s.boss?.move) rot -= .07 * clamp((s.boss.move.dur - s.boss.move.t) * 5, 0, 1);
    if (boss.angry) id = boss.mad;
    if (boss.state === 'leap') { const q = clamp((boss.t - .12) / .34, 0, 1), from = W * .9; x = lerp(from, bx, q); y -= outCubic(q) * SH * 1.1 - (1 - q) * CH * -.1; if (boss.t < .12) sy *= 1 - boss.t * 2.4; if (boss.t > .72) { boss.state = 'in'; boss.t = 0; y = -SH; } }
    if (boss.state === 'face') { x -= W * .03 * duel; rot -= .12 * duel - Math.sin(T * 44) * .008 * duel; sx *= 1 + .05 * duel; }
    if (boss.state === 'in') { const q = clamp(boss.t / .3, 0, 1); y -= (1 - q * q) * SH; if (q >= 1) { boss.state = 'face'; boss.t = 0; jay.shock = .3; boss.sq.kick(-14); shake(.9); sfx('boss_in'); buzz('heavy'); F.puffs(x - 30, ground, 9, 200, .8); F.puffs(x + 30, ground, 9, 200, .8); F.ring(x, ground, 20, CH * 1.1, .4); } }
    if (boss.state === 'win') { // launched over the rooftops, ends as a twinkle
      const u = clamp((boss.t - .16) / .85, 0, 1); if (boss.t < .16) { sx *= 1.12; sy *= .86; rot += Math.sin(boss.t * 90) * .05; } else { x = lerp(bx, W * .8, u); y = lerp(ground + 8, hud + 46, outCubic(u)); rot = u * 13; sx = sy = lerp(1, .1, u); if (every('trail', .05)) { const p = F.p(G.t('puff'), x, y - CH * .3 * sx, 0, 0, .5, .7 * sx + .15); p.s1 = p.s * 1.6; p.a = .8; } }
      if (u >= 1) { boss.on = false; const p = F.p(G.t('spark'), W * .8, hud + 40, 0, 0, .55, 2.6); p.s1 = 0; p.vr = 5; p.add = true; p.top = true; F.ring(W * .8, hud + 40, 4, 46, .4); sfx('sting', { vol: .5, pitch: 7 }); return; }
    }
    if (boss.state === 'laugh') { // gloats, then strolls off to lounge across the street
      const j = Math.abs(Math.sin(boss.t * 11)), q = clamp((boss.t - 1.7) / .7, 0, 1), e = q * q * (3 - 2 * q), z = lerp(k, cs * LOUNGE[2] * (boss.big ? .88 : 1), e) / k; if (boss.t < 1.7) { sy *= .94 + j * .1; y -= j * CH * .05; if (every('ha', .32)) { const f = F.say('HA!', 'red', x - CH * rand(.1, .5), ground - CH * rand(.8, 1), rand(20, 30), .8, rand(-60, 10), -60); f.rot = rand(-.3, .3); } }
      x = lerp(x, W * LOUNGE[0], e); y = lerp(y, ground - CH * LOUNGE[1], e) - Math.abs(Math.sin(q * 12)) * 5 * (q < 1); sx *= z; sy *= z; if (q >= 1) { boss.on = false; lounge.z = 1; lounge.say = now + 2; lounge.block = s.block; lounge.id = boss.id; lounge.big = boss.big; seatQueue(); }
    }
    sy *= clamp(1 + boss.sq.x, .6, 1.4); sx *= clamp(1 - boss.sq.x * .7, .6, 1.4);
    const e = G.spr(id, cs * 1.15) || G.spr(boss.id, cs * 1.15); if (boss.state !== 'win') shadow(x, 1.4); G.put(e, x, y, .5, boss.big ? .966 : .962, sx * k, sy * k, rot, a);
    if (boss.flash > 0 && !calm.matches) { G.add(true); G.put(e, x, y, .5, boss.big ? .966 : .962, sx * k, sy * k, rot, boss.flash * 6); G.add(false); }
  }
  // ---- cop, pigeon ------------------------------------------------------------------------------
  const cop = { on: false, x: 0, state: '', t: 0, walk: 0 };
  function drawCop(dt) {
    if (s.cop && !cop.on && (s.cop.phase === 'look' || s.cop.t < 1.45)) { cop.on = true; cop.x = W + 40; cop.state = 'in'; cop.t = 0; sfx('cop_in'); }
    if (!cop.on) return; cop.t += dt; const stop = W * .6, look = cop.state === 'look';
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

  // ---- fight moves ------------------------------------------------------------------------------
  const spot = {}; const geo = () => Object.assign(spot, { W, SH, JX, BX: CX + 4, ground, CH, cs, hud, right: right(), head: headY('jay_idle', cs), bag: garden.bagAt(Math.max(0, game.bestStock())) });
  function impact(kind) {
    if (kind === 'counter') { hold = .09; shake(.5); punch.kick(.6); boss.flash = .14; boss.sq.kick(-13); boss.kn.kick(620); F.sparks(CX - CH * .1, ground - CH * .6, 8, 360, 'sparkgold', .7); F.toss('bill', CX, ground - CH * .55, 6, 380, .8); jay.cheer = .45; jay.sq.kick(7); }
    else { shake(.45); boss.sq.kick(9); if (kind === 'stun') { jay.shock = .3; jay.kick = 1; jay.sq.kick(-10); } else jay.shock = .5; }
  }
  const moves = createMoves({ G, F, ctx, s, game, geo, sfx, buzz, every, impact, person: extra, shadow });

  // ---- pots -------------------------------------------------------------------------------------
  function slowTick() { // ten times a second: anything that builds strings or scans tables
    garden.slow();
    const e = s.equip; outfitKey = (e.head || '') + '|' + (e.face || '') + '|' + (e.neck || '') + '|' + (e.fit || '') + '|' + (e.feet || '');
    if (queue.length !== wantQueue()) seatQueue(); castCrew();
    if (now > .5) for (const q of POSES) if (outfits.get(q)?.key !== outfitKey) wear(q);
    out = game.bestStock() < 0; priceUp = s.buffs.some(b => b.price > 1) || game.skillOn('party'); tapUp = s.buffs.some(b => b.tap > 1); if (!out) stockOut = Math.min(stockOut, 0);
  }
  let out = false, stockOut = 0, priceUp = false, tapUp = false;
  // ---- fever, siren, letterbox ------------------------------------------------------------------
  let feverIn = 0, feverT = 9, sirenA = 0, trauma = 0, punch = new Spring(260, 16), hold = 0, slow = 0, stampT = 9, winT = 9, combo = 0, comboT = 0;
  const shake = a => { trauma = Math.min(1, trauma + a); };
  function feverBack(e, id) { return G.tex('bkf', 480 * bgS, 520 * bgS, (k, w, h) => { k.drawImage(e.bmp, 0, 0, w, h); k.globalCompositeOperation = 'multiply'; const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a12b8'); g.addColorStop(.6, '#c02aa0'); g.addColorStop(1, '#5030d0'); k.fillStyle = g; k.fillRect(0, 0, w, h); k.globalCompositeOperation = 'source-over'; const m = k.createLinearGradient(0, h * .72, 0, h); m.addColorStop(0, '#ff3d9a00'); m.addColorStop(1, '#ff3d9a88'); k.fillStyle = m; k.fillRect(0, 0, w, h); }, 1); }
  const rays = (name, a, b) => G.tex(name, 600, 600, (k, w) => { const n = 11, r = 300; k.translate(r, r); for (let i = 0; i < n; i++) { const g = k.createRadialGradient(0, 0, 20, 0, 0, r); const c = i % 2 ? a : b; g.addColorStop(0, c + 'cc'); g.addColorStop(.7, c + '55'); g.addColorStop(1, c + '00'); k.fillStyle = g; k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, r, i / n * TAU, (i + .5) / n * TAU); k.fill(); } }, .6);
  const garden = createGarden({ G, F, E, s, game, host, calm, sfx, buzz, every, icon, scene, rays });
  const vign = () => G.tex('vig', W, SH, (k, w, h) => { const E = Math.min(w, h) * .2; for (const [x0, y0, x1, y1, c] of [[0, 0, E, 0, '#ff3d9a'], [w, 0, w - E, 0, '#35d6ff'], [0, h, 0, h - E, '#ff8a2b'], [0, 0, 0, E, '#a45bff']]) { const g = k.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c + 'dd'); g.addColorStop(.4, c + '44'); g.addColorStop(1, c + '00'); k.fillStyle = g; k.fillRect(0, 0, w, h); } }, .4);
  function drawFeverBack(e, id, dt) {
    if (feverIn <= 0) return; const fb = feverBack(e, id); if (fb) G.put(fb, W / 2, ground, .5, 440 / 520, 1, 1, 0, feverIn); G.add(true); const k = Math.hypot(W, SH) / 560 * (1 + .05 * pulse()); G.put(rays('raysf', '#ff3d9a', '#35d6ff'), W * .48, ground - CH * .5, .5, .5, k, k, T * .45, .75 * feverIn); G.add(false);
  }
  const pulse = () => calm.matches ? .3 : (1 - beat % 1) ** 2;
  function feverFront(dt) {
    if (feverIn <= 0) return; G.add(true); G.put(vign(), 0, 0, 0, 0, 1, 1, 0, feverIn * (.4 + .4 * pulse())); G.add(false);
    if (s.fever > 0) {
      if (every('fbill', stage.stats.lite ? .2 : .13)) { const e = G.fx('bill'), p = F.p(e, rand(W), -20, rand(-30, 30), rand(130, 260), SH / 190, G.fxScale('bill', e) * rand(.5, .95)); p.rot = rand(6); p.vr = rand(-3, 3); p.tumble = rand(4, 8); }
      if (!calm.matches && every('fline', .1)) { const a = rand(TAU), r = W * rand(.36, .5), p = F.p(G.t('streak'), W / 2 + Math.cos(a) * r, SH * .52 + Math.sin(a) * r, Math.cos(a) * 520, Math.sin(a) * 520, .28, rand(.5, 1.1)); p.rot = a; p.add = true; p.a = .7; }
    }
  }
  function feverWord() { // up in the sky, so the faces stay in the show
    if (feverT >= 1.3 || feverIn <= 0) return; const k = feverT, z = k < .16 ? 2.2 - 1.2 * (k / .16) : 1 + .04 * Math.sin(k * 20), sz = Math.min(W * .15, 62, SH * .16), a = k > 1 ? (1.3 - k) / .3 : clamp(k * 9, 0, 1), y = Math.max(hud + sz * .55, ground - CH - sz * .55);
    G.text('FEVER!', 'pink', W / 2, y, sz * z, .5, a, -.05, 1, 1, .05, T * 14);
  }
  function drawSiren() {
    if (sirenA <= .01) return; const f = calm.matches ? .5 : .5 + .5 * Math.sin(T * TAU * 1.3), k = SH / 90; G.put(G.glow('#ff2f3f'), W * -.02, SH * .35, .5, .5, k, k * 1.2, 0, sirenA * (.12 + .5 * f)); G.put(G.glow('#2f6bff'), W * 1.02, SH * .35, .5, .5, k, k * 1.2, 0, sirenA * (.62 - .5 * f));
    if (s.cop?.phase === 'warn') { const q = 3 - s.cop.t, z = outBack(clamp(q / .25, 0, 1)), ty = Math.min(hud + 78, SH - 70), y = ty - 44; if (G.has('siren')) { const e = G.spr('siren', .8); G.put(e, W * .5, y, .5, .5, .62 * z, .62 * z, Math.sin(T * 12) * .1, 1); } G.text('5-0! HIDE!', f > .5 ? 'red' : 'cyan', W * .5, ty, clamp(W * .085, 24, 36) * z, .5, 1, Math.sin(T * 9) * .02); }
  }
  function drawStamp(dt) {
    if (stampT > 2) return; stampT += dt; const k = stampT, z = k < .13 ? 3.2 - 2.2 * (k / .13) : 1, a = k > 1.6 ? (2 - k) / .4 : clamp(k * 12, 0, 1), sz = Math.min(W * .2, 86);
    if (k < .5) { G.screen(); ctx.globalAlpha = (calm.matches ? .15 : .4) * (1 - k / .5); ctx.fillStyle = '#ff2030'; ctx.fillRect(0, 0, W, SH); }
    ctx.save(); const w = sz * 3.7 * z, h = sz * 1.36 * z; ctx.setTransform(G.dpr, 0, 0, G.dpr, W / 2 * G.dpr, SH * .47 * G.dpr); ctx.rotate(-.2); ctx.globalAlpha = a; ctx.lineWidth = 15 * z; ctx.strokeStyle = INK; G.rr(-w / 2, -h / 2, w, h, 14); ctx.stroke(); ctx.lineWidth = 7 * z; ctx.strokeStyle = '#ff3545'; ctx.stroke(); ctx.restore();
    G.text('BUSTED!', 'red', W / 2, SH * .47, sz * z, .5, a, -.2);
  }

  // ---- numbers ----------------------------------------------------------------------------------
  // Money is ONE running number in the gap where the bag changes hands. Everything earned within a third of a second adds to it; then it
  // floats up a step and the next one starts, so there are never more than two.
  const lines = Array.from({ length: 2 }, () => ({ n: 0, str: '', style: '', heat: 0, born: -9, t: 9, y: 0 })), RANK = { white: 0, cash: 1, pink: 2, gold: 3 };
  const skillTop = () => SH - 34, colBase = () => ground - CH * .36, rowH = () => clamp(CH * .13, 17, 26);
  function tally(n, style, heat) {
    if (!(n > 0)) return; const f = lines[0], big = heat > 1;
    if (now - f.born < .35 && f.t < .7) { f.n += n; f.str = '+$' + fmt(f.n); f.t = Math.min(f.t, .1); if (RANK[style] > RANK[f.style]) f.style = style; if (big && f.heat <= 1) f.t = 0; f.heat = Math.max(f.heat, heat); return; }
    lines.reverse(); const o = lines[0]; o.n = n; o.style = style; o.heat = heat; o.born = now; o.t = 0; o.y = colBase(); o.str = '+$' + fmt(n);
  }
  function drawLines(dt) {
    for (let i = 1; i >= 0; i--) {
      const o = lines[i]; if (o.t > .9) continue; o.t += dt * (i ? 1.7 : 1); if (s.cop) continue;
      o.y += (colBase() - i * rowH() - o.y) * (1 - Math.exp(-dt * 20)); const u = o.t / .16, z = u < 1 ? 1.35 - .35 * u : 1, base = clamp(CH * .13, 17, 27) * (o.heat > 1 ? 1.65 : 1 + o.heat * .25), room = o.heat > 1 ? W * .42 : colW + 26, size = Math.max(13, Math.min(base, room / (G.measure(o.str, o.style, 20) / 20)));
      G.text(o.str, o.style, colX, o.y, size * z, .5, (o.t > .65 ? (.9 - o.t) / .25 : 1) * (i ? .8 : 1), -.03);
    }
  }
  // One word at a time, low on the street, below every face.
  function shout(str, style, size, life, dy = 0) {
    const y = ground - CH * .14 + dy * size, sz = Math.min(size, (right() - 24) * .8 / (G.measure(str, style, 20) / 20)), f = F.say(str, style, right() / 2, Math.min(y, SH - 34 - sz * .5), sz, life, 0, -5); f.big = true; f.pop = 1.6; f.rot = -.04; return f;
  }
  const hush = () => { F.hush(); for (const o of lines) o.t = 9; };
  function crit(n) { tally(n, 'gold', 1.5); if (every('critsay', 2.5)) shout('BIG SALE!', 'pink', clamp(CH * .13, 18, 26), .8); }

  // ---- events -----------------------------------------------------------------------------------
  let quietTo = 0, muteTo = 0, manualAt = -9, served = null, idle = 0;
  const on = (ev, fn) => game.on(ev, p => { if (L) fn(p); });
  const target = () => { if (boss.on && (boss.state === 'fight' || boss.state === 'in')) { hit.x = CX - 4; hit.y = ground - CH * .6; } else { hit.x = cur ? clamp(cur.x, W * .5, W * .8) : CX; hit.y = ground - CH * .5; } return hit; };
  function money(n, x, y, combo, wait) { for (let i = 0; i < n; i++) { if (i > 1 && !F.room()) return; const coin = Math.random() < .4, e = G.fx(coin ? 'coin' : 'bill'), p = F.arc(e, x + rand(-14, 14), y + rand(-16, 16), cash.x + rand(-10, 10), cash.y + rand(-6, 6), rand(16, 60), rand(.42, .66), G.fxScale(coin ? 'coin' : 'bill', e) * rand(.5, .72)); p.vx = rand(-160, 160); p.vr = rand(-8, 8); p.tumble = rand(5, 11); p.s1 = p.s * .55; p.wait = wait + i * .022; p.top = true; } }
  on('sell', p => {
    if (!(p.units > 0)) return; const manual = !p.auto, h = target(), fever = s.fever > 0, heat = fever ? 1 : s.hype, tier = clamp(p.top, 0, 7);
    if (cur?.peek > 0) cur.peek = 0;
    if (manual || every('autopose', .12)) { jay.sell = .15; jay.alt = -jay.alt; jay.sq.kick(manual ? -4.5 - heat * 2 : -2.4); jay.lean.kick(jay.alt * (1 + heat) + .7); }
    if (p.cash > 0 && now > muteTo) { if (p.crit) crit(p.cash); else tally(p.cash, fever ? 'gold' : priceUp || tapUp ? 'pink' : 'cash', fever ? 1 : heat * .5); }
    if (!manual && !every('autosell', .16)) return;
    const a = boss.on ? boss : served || cur; if (a) { a.flash = .085; a.sq.kick(p.crit ? -13 : -5.5 - heat * 2); a.kn.kick((p.crit ? 330 : 130) * (boss.on ? .8 : 1)); }
    const bag = G.spr(PID[tier].bag, .36); if (bag && every('bag', fever ? .05 : .09)) { const b = F.arc(bag, hx, hy, h.x - 8, h.y, 22 + rand(14), .17, CH / 640, null); b.vr = 14 * jay.alt; b.rot = rand(3); }
    if (manual) manualAt = now;
    if (fever || every('sp', .12)) F.sparks(h.x - 12, h.y, p.crit ? 8 : fever ? 4 : 2, p.crit ? 330 : 180, heat > .5 ? 'sparkgold' : 'spark', .5);
    if (p.crit) money(6, h.x, h.y, 1, .1); else if (every('mny', fever ? .06 : .2)) money(fever ? 2 : 1, h.x, h.y + CH * .08, heat, .1);
    if (p.crit) { shake(.35); punch.kick(.4); F.ring(h.x, h.y, 20, CH * .6, .3); sfx('crit', { combo: s.hype }); buzz('medium'); } else if (manual) { sfx('sell', { combo: s.hype }); buzz('tick'); } else if (every('asnd', .16)) sfx('sell', { combo: s.hype, vol: .3 });
    served = null;
  });
  on('served', p => {
    const quiet = p.source !== 'tap'; if (!quiet) served = cur; if (now > muteTo && !s.boss) tally(p.tip, p.craved ? 'pink' : 'cash', 0); if (lounge.z > 0) lounge.sq.kick(-3); if (!every('serve', quiet ? .5 : .12)) return; const x = cur ? clamp(cur.x, W * .45, W * .85) : CX, y = ground - CH * .7, e = G.fx('heart');
    if (cur) { cur.fill = 0; } for (let i = p.cust.vip ? 5 : quiet ? 1 : 2; i-- > 0;) { const h = F.p(e, x + rand(-24, 24), y + rand(-10, 20), rand(-60, 60), rand(-150, -70), rand(.6, .9), G.fxScale('heart', e) * rand(.5, .8)); h.drag = 1.5; h.vr = rand(-1, 1); }
    if (!quiet) { money(2, x, ground - CH * .38, 0, .12); sfx('customer_happy', { pitch: Math.min(7, combo / 20 | 0) }); buzz('light'); } else if (every('chq', .9)) sfx('customer_happy', { vol: .12 });
    if (p.cust.vip) { F.toss('coin', x, y, 9, 420, .9); F.confetti(x, y, 10, 380); if (!quiet) sfx('bignote'); jay.cheer = .8; }
    if (p.gift) shout(p.gift === 'tooth' ? 'GOLD TOOTH!' : 'FREE CRATE!', 'gold', 28, 1.5);
  });
  on('crewsell', p => {
    if (!crewN || s.hidden && s.cop) return; const h = target(), out = crew.filter(c => c.spot >= 0 && c.z > .5), c = out.length && pick(out);
    if (c && every('crewbag', .8)) { c.sq.kick(-4); const e = G.spr(PID[clamp(game.bestStock(), 0, 7)].bag, .36); if (e && F.room()) { const b = F.arc(e, c.x, c.y - CH * .2, h.x, h.y, 34, .34, CH / 1000); b.vr = 8; } }
    if (p.cash > 0 && !boss.on && now > muteTo && now - manualAt > 1 && every('crewnum', 1)) tally(p.cash, 'white', 0); const a = boss.on ? boss : cur; if (a) { a.sq.kick(-1.4); if (boss.on) boss.kn.kick(30); } if (every('csnd', 1.1)) sfx('sell', { vol: .07 });
  });
  on('stockout', () => { stockOut = 3; if (every('sold', 5) && s.stats.served > 2) shout('SOLD OUT!', 'red', clamp(CH * .15, 20, 28), .9); sfx('sad', { vol: .4 }); garden.eachHot((P, p) => { p.sq.kick(5); p.flash = .12; }); });
  on('block', () => { jay.cheer = 1; if (now > quietTo) { F.confetti(W * .3, ground - CH * .6, 8, 380); F.confetti(W * .7, ground - CH * .6, 8, 380); } lounge.block = -1; cashAt = now + .15; seatQueue(); });
  on('bossready', b => { G.spr(b.sprite, cs); });
  on('bossintro', b => {
    G.spr(b.sprite, cs * 1.15); G.spr(b.sprite + '_mad', cs * 1.15); hush(); moves.clear(); Object.assign(boss, { on: true, state: 'leap', t: 0, id: b.sprite, mad: b.sprite + '_mad', big: b.big, angry: false, flash: 0 }); boss.sq.kick(6); scatter(); stampT = 9; jay.shock = .75; jay.cheer = jay.sell = jay.sad = 0; quietTo = now + 3.4; shake(.3); sfx('whoosh', { vol: .7 }); buzz('medium');
  });
  on('boss', () => { // clock starts: hit-stop, shock ring
    refitTo = now + .7; cashAt = now + .12;    boss.state = 'fight'; boss.t = 1; boss.sq.kick(-10); boss.kn.kick(260); boss.flash = .12; jay.sq.kick(-9); jay.lean.kick(-3); hold = .1; shake(.8); punch.kick(.9); const x = W * .46, y = ground - CH * .45; F.ring(x, y, 16, W * .95, .5); F.ring(x, y, 8, W * .55, .4).wait = .07; F.sparks(x, y, 14, 480, 'sparkgold', .8); F.puffs(x, ground, 6, 220, .6); sfx('explosion', { vol: .45 }); buzz('heavy');
  });
  on('bossmove', mv => moves.start(mv)); on('bosscounter', () => moves.countered()); on('bosshit', p => moves.hit(p.move, p.lost));
  on('bossrage', () => { boss.angry = true; boss.sq.kick(12); shake(.5); punch.kick(.5); sfx('boss_in', { pitch: 4, vol: .6 }); buzz('heavy'); F.puffs(CX, ground - CH, 5, 120, .5); F.ring(CX, ground - CH * .5, 20, CH * 1.1, .4); shout(pick(['NOW IT IS ON!', 'SOMEBODY IS MAD!']), 'red', clamp(CH * .15, 20, 30), 1.1); });
  on('bosswin', () => {
    const x = CX, y = ground - CH * .6; hush(); moves.clear(); quietTo = now + 2.4; muteTo = now + 2; Object.assign(boss, { on: true, state: 'win', angry: true, t: 0, flash: .2 }); hold = .16; slow = .7; winT = 0; shake(1); punch.kick(1.3); jay.cheer = 2.4; F.ring(x, y, 20, W * .9, .55); F.ring(x, y, 10, W * .5, .4).wait = .1; F.sparks(x, y, 18, 520, 'sparkgold', .8); F.puffs(x, y, 8, 260, .9);
    F.toss('bill', x, y, stage.stats.lite ? 12 : 26, 700, 1); F.toss('coin', x, y, stage.stats.lite ? 8 : 14, 620, .9); money(10, x, y, 1, .55); sfx('boss_win'); sfx('explosion', { vol: .7 }); buzz('success');
  });
  on('bosslose', p => { hush(); moves.clear(); quietTo = now + 1.6; if (boss.state === 'leap') boss.on = false; boss.state = 'laugh'; boss.angry = false; boss.t = 0; jay.sad = 2.6; jay.shock = p.fled ? 0 : .4; sfx('boss_lose'); buzz('fail'); });
  on('rematchready', () => { lounge.say = now; lounge.sq.kick(8); sfx('cop_warn', { vol: .3, pitch: 5 }); buzz('light'); });
  on('fever', () => { feverT = 0; quietTo = now + 1.6; punch.kick(1); shake(.3); F.ring(JX, ground - CH * .5, 20, W * 1.1, .6); jay.cheer = .9; sfx('fever_start'); buzz('heavy'); });
  on('feverend', () => { sfx('fever_end'); });
  on('cop', p => { if (p.phase === 'warn') { sfx('cop_warn'); buzz('fail'); } });
  on('copend', () => { if (cop.on) { cop.state = 'out'; cop.t = 0; } });
  on('smooth', () => { jay.cheer = 1.4; F.confetti(JX, ground - CH * .5, 10, 380); shout('SMOOTH!', 'cyan', 34, 1.4); money(6, JX, ground - CH * .4, 1, .2); sfx('smooth'); buzz('success'); });
  on('busted', () => {
    hush(); quietTo = now + 2; muteTo = now + 1.8; stampT = 0; jay.shock = 2; jay.cheer = 0; shake(1); hold = .06; sfx('busted'); buzz('fail'); let n = 0; for (let i = 0; i < 8; i++) if (s.pots[i].lv) for (let j = 0; j < 4 && n < 10; j++, n++) { const e = G.spr(PID[i].bag, .36); if (!e) continue; const b = F.p(e, JX + rand(-20, 20), ground - CH * rand(.2, .6), rand(-260, 420), rand(-520, -260), 1.5, CH / 560 * rand(.7, 1.1)); b.g = 900; b.vr = rand(-12, 12); }
    F.toss('bill', JX, ground - CH * .4, 6, 480, .8); F.puffs(JX, ground - CH * .2, 8, 160, .7);
  });
  on('pigeon', () => { pig.on = true; pig.t = 0; sfx('pigeon'); G.warm(['pablo', 'pablo2'], .9); });
  on('pigeongone', () => { pig.on = false; });
  on('pigeonbuff', p => {
    pig.on = false; for (let i = 0; i < 9; i++) { const a = rand(TAU), v = rand(90, 300), q = F.p(G.t('feather'), pig.x, pig.y, Math.cos(a) * v, Math.sin(a) * v - 60, rand(.9, 1.7), rand(.5, .95)); q.g = 150; q.drag = 2.4; q.vr = rand(-7, 7); q.rot = rand(6); q.top = true; }
    hush(); shout(p.buff.name + '!', 'gold', 28, 1.9, -.9); shout(p.cash ? '+$' + fmt(p.cash) : p.buff.text, 'white', 19, 1.9, .3).wait = .12; muteTo = Math.max(muteTo, now + .8); F.sparks(pig.x, pig.y, 8, 320, 'sparkgold', .8); if (p.cash) { F.toss('bill', pig.x, pig.y, 8, 340, .8); money(8, pig.x, pig.y, 1, .3); } sfx('pigeon'); sfx('bignote', { delay: .08 }); jay.cheer = 1; shake(.2); buzz('success');
  });
  on('skill', ({ id }) => { jay.cheer = .6; punch.kick(.6); F.ring(JX, ground - CH * .5, 20, W * .8, .5); F.sparks(JX, ground - CH * .5, 10, 380, 'sparkgold', .7); if (id === 'miracle') garden.eachHot(P => F.sparks(P.x, P.y - 80 * P.d, 6, 180, 'sparkgold', .6)); });
  on('buy', p => {
    if (p.kind === 'jay') { jay.sq.kick(7); jay.glow = .18; if (every('jayup', .15)) F.sparks(JX, ground - CH * .5, 5, 220, 'sparkgold', .6); }
    else if (p.kind === 'crew') { const c = crew[p.i]; if (!p.first && c.z > .5) { c.sq.kick(8); F.sparks(c.x, c.y - CH * .2, 4, 140, 'sparkgold', .5); } }
    else if (p.kind === 'hideout') { homeT = 0; jay.cheer = 1.2; F.clear(); lounge.block = -1; warm(); scene('bg_', bgS); } // the cutscene does the talking
    else if (p.kind === 'up') { jay.glow = .15; F.sparks(JX, ground - CH * .6, 6, 260, 'sparkgold', .6); }
  });
  on('milestone', p => {
    jay.cheer = .9; const show = (x, y, size) => { F.ring(x, y, 10, size, .4).top = F.layer || true; const f = F.say('x' + p.mult, 'gold', clamp(x, 40, W - 40), y, 26, .9, 0, -24); f.pop = 1.8; f.big = F.layer || true; };
    if (p.kind === 'pot') garden.fx(p.i, P => show(P.x, P.y - 90 * P.d, 90 * P.d)); else if (p.kind === 'jay') show(JX, ground - CH * .6, CH * .7); else if (crew[p.i].z > .5) show(crew[p.i].x, crew[p.i].y - CH * .25, CH * .4);
  });
  on('gear', () => { jay.sq.kick(7); F.sparks(JX, ground - CH * .6, 10, 230, 'sparkgold', .6); });
  on('dump', p => { const P = garden.at(p.i); money(12, P.x, Math.min(P.y, L.stageH), 1, 0); });
  on('prestige', () => { people.length = queue.length = 0; cur = null; moves.clear(); lounge.z = 0; boss.on = cop.on = pig.on = false; F.clear(); });
  on('feature', ({ f }) => { if (f.id === 'seeds' || f.id === 'room') garden.opened(f.id); });
  let homeT = 9;

  // ---- input ------------------------------------------------------------------------------------
  const fingers = new Map();
  function streetTap(x, y, held) {
    idle = 0; if (moves.live && (held ? Math.hypot(x - moves.pos.x, y - moves.pos.y) < moves.pos.R + 12 : moves.tap(x, y))) return; // a resting finger never blocks by luck
    if (pig.on && s.pigeonGone && Math.abs(x - pig.x) < 54 && Math.abs(y - pig.y) < 48) { game.pigeonTap(); return; }
    const r = F.ring(x, y, 5, 27, .26), heat = s.fever > 0 ? 1 : s.hype; r.top = true; r.a = .5; if (heat > .5) F.sparks(x, y, 2, 130, 'sparkgold', .42);
    const res = game.tap();
    if (res?.ok) { combo++; comboT = 1.1; for (const w of WORDS) if (combo === w[0] && now > quietTo && game.has('hype')) { shout(w[1], w[2], clamp(CH * .15, 20, 30), .9).wave = .05; sfx('combo', { combo: Math.min(1, combo / 150) }); } }
    else if (res?.reason === 'intro') { jay.lean.kick(rand(-1, 1.6)); jay.sq.kick(-3); buzz('tick'); }
    else if (res?.reason === 'stun') { r.a = .25; F.puffs(x, y, 1, 30, .3); jay.lean.kick(rand(-1, 1)); if (every('uh', .45)) F.say(pick(['UH...', 'UM...', '...']), 'dim', JX + CH * .3, ground - CH * .75, 19, .6, 20, -24); sfx('tap', { vol: .35, pitch: -6 }); buzz('tick'); }
    else if (res?.reason === 'locked') { jay.sq.kick(-2); garden.nudge(); }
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
  function holdTaps(dt) { for (const f of fingers.values()) { if (f.plants) continue; f.held += dt; if (f.held < .4 || s.cop || s.hidden) { f.acc = 0; continue; } f.acc += dt; while (f.acc >= .2) { f.acc -= .2; streetTap(f.x, f.y, true); } } }

  // ---- first-time hand --------------------------------------------------------------------------
  // Only for the first few sales: point at the can, or at the customer.
  function hintTarget() {
    if (s.stats.served >= 3 || s.cop || boss.on || L.panel !== 'mid') return null; const first = !s.stats.harvests; if (idle < (first ? .8 : 2.2)) return null;
    return game.bestStock() < 0 ? 'pot' : s.cust && cur && Math.abs(cur.x - CX) < 20 ? 'street' : null;
  }
  let hint = null, hintA = 0;
  function drawHand(dt) {
    idle += dt; hintA = clamp(hintA + (hint ? dt * 4 : -dt * 8), 0, 1); if (hintA <= 0) return; const pot = (hint || lastHint) === 'pot'; if (hint) lastHint = hint; const b = (T * 1.6) % 1, press = b < .25 ? b / .25 : b < .45 ? 1 : 1 - (b - .45) / .55, q = garden.pos(0), x = pot ? q.x + 4 : CX - CH * .1, y = pot ? q.y - 14 : ground - CH * .42, k = clamp(CH / 190, .7, 1), o = (1 - press) * 20;
    if (b > .22 && b < .7) { G.add(true); const r = (b - .22) / .48; G.put(G.t('ring'), x, y, .5, .5, r * .75, r * .75, 0, (1 - r) * hintA); G.add(false); } G.put(G.t('hand'), x + o * .7, y + o, .36, .06, k * (1 - press * .08), k * (1 - press * .08), -.28, hintA);
    G.text(pot ? (!s.pots[0].on ? 'PLANT ME!' : s.pots[0].t >= PID[0].time ? 'GRAB IT!' : 'TAP IT!') : 'TAP TO SELL!', 'white', pot ? q.x : clamp(x - 10, 70, W - 70), pot ? PT - 18 : ground - CH * .22, clamp(CH * .13, 20, 28), .5, hintA, -.04, 1, 1, .04, T * 7);
  }
  let lastHint = 'pot';

  // ---- frame ------------------------------------------------------------------------------------
  let slowAt = 0, perfT = 0, perfN = 0, cashAt = 0, warmAt = 0;
  function frame(dt, t) {
    if (!L) return; now += dt; adapt(dt); dt = Math.min(dt, .1); if (fitK < 1) { fitK = Math.min(1, fitK + dt / .3); const e = outCubic(fitK); stand(lerp(fromG, toG, e), lerp(fromH, toH, e)); } G.pump(now < 1.5 ? 99 : 1);
    if (now >= slowAt) { slowAt = now + .1; slowTick(); hint = hintTarget(); } if (now >= cashAt) { cashAt = now + .4; readHud(); }
    if (now > warmAt && !G.busy) { warmAt = now + .25; for (const k of s.line) { G.spr(k, cs); G.spr(HAPPY[k], cs); } }   // everyone in line is decoded before they show up
    holdTaps(dt); if (hold > 0) { hold -= dt; dt *= .03; } else if (slow > 0) { slow -= dt; dt *= .32; } const v = dt; T += v; beat += v * BPM / 60;
    if (stockOut > 0) stockOut -= v; if ((comboT -= v) < 0) combo = 0; feverT += v; winT += v; homeT += v; feverIn = clamp(feverIn + (s.fever > 0 ? v * 5 : -v * 2.5), 0, 1); sirenA = clamp(sirenA + (s.cop ? v * 3 : -v * 2), 0, 1); trauma = Math.max(0, trauma - v * 1.9); punch.step(v); 
    const q = calm.matches ? 0 : trauma * trauma * 11; G.cz = 1 + (calm.matches ? 0 : Math.max(0, punch.x) * .9) + (s.fever > 0 ? .012 * pulse() : 0) + (calm.matches ? 0 : .045 * duel * duel) + (q ? .02 : 0); G.cx = W / 2 * (1 - G.cz) + Math.sin(t * 71) * q; G.cy = SH * .6 * (1 - G.cz) + Math.sin(t * 83 + 2) * q;
    E.T = T; E.beat = beat; E.idle = idle; E.lite = stage.stats.lite; E.calmFx = calm.matches && stage.stats.lite; E.shake = Math.sin(t * 71) * q; garden.step(v); stepIntro(v); stepPeople(v); F.step(v);
    // street
    const bg = scene('bg_', bgS), am = AMBIENT[HIDEOUTS[s.hideout].id]; G.screen(); if (!bg) { ctx.fillStyle = '#2a1245'; ctx.fillRect(0, 0, W, H); } else { if (feverIn < 1) { if (bg.res) G.put(backdrop(bg), W / 2, ground, .5, 440 / 520, 1, 1, 0, 1); else G.put(bg, W / 2, ground, .5, 440 / 520, bgS, bgS, 0, 1); } if (bg.res) drawFeverBack(bg, '', v); }
    if (am && !stage.stats.lite && !s.fever && !boss.on && every('amb', am[0])) am[1](F, G, W, ground, CH);
    if (winT < 1.6) { G.add(true); const k = Math.hypot(W, SH) / 480; G.put(rays('raysg', '#ffd23a', '#ff8a2b'), W * .6, ground - CH * .5, .5, .5, k, k, T * .7, clamp((1.6 - winT) * 1.4, 0, .9)); G.add(false); }
    const hs = CH / 220 * 1.03, pop = homeT < .3 ? outBack(homeT / .3) : 1, home = scene('home_', hs); G.put(homeTex(home), W * .18, ground + 1, .5, 214 / 220, hs * pop, hs * pop * (1 + (s.fever > 0 ? .02 * pulse() : 0)), 0, 1);
    F.drawBack(); drawRage(); drawLounge(v); drawCrew(v, false); drawDark(); moves.step(v); moves.drawBack();
    for (let i = queue.length - 1; i >= 0; i--) drawPerson(queue[i]);
    for (let i = 0; i < people.length; i++) { const a = people[i]; if (a !== cur && a.state !== 'wait') drawPerson(a); }
    const strolls = boss.state === 'laugh' && boss.t > 1.7; if (strolls) drawBoss(v); if (cur) drawPerson(cur); if (!strolls) drawBoss(v); drawJay(v); drawCrew(v, true); drawDemand(); drawCop(v); drawPigeon(v);
    if (priceUp && every('pup', .35)) { const p = F.p(G.t('sparkgold'), JX + rand(-CH * .3, CH * .3), ground, 0, -rand(90, 170), .8, .5); p.s1 = .1; p.vr = 3; }
    F.draw(false); feverFront(v); drawFear(); drawSiren();
    garden.hint = hint === 'pot'; garden.drawRoom(); garden.drawBar(v); F.draw(true); drawLines(v); moves.draw(); moves.drawTop(T); F.drawText(false); F.drawText(true); feverWord(); drawStamp(v); drawHand(v); booted = now > 1;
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
  stage.G = G; stage.F = F; stage.probe = () => pig; stage.garden = garden; stage.potPos = garden.pos; stage.roomPos = garden.roomPos; stage.cuePos = garden.cuePos; stage.movePos = () => moves.pos;
  return stage;
}
