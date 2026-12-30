// The stage: everything on the canvas (street + pots) and its pointer input. Reads game.s, listens to engine events, never mutates state directly.
import { PRODUCTS, HIDEOUTS, CREW } from './data.js';
import { fmt } from './engine.js';
import { createGfx, Spring, INK, clamp, lerp, rand, pick, outBack, outCubic } from './stage/gfx.js';
import { createFx } from './stage/fx.js';

const TAU = Math.PI * 2, BPM = 86, KINDS = 12, BASE_H = 260;
const PID = PRODUCTS.map((p, i) => ({ bag: 'bag_' + p.id, pot: 'pot_' + p.id, st: [1, 2, 3, 4].map(k => `${p.id}_${k}`), time: p.time, i }));
const HAPPY = Object.fromEntries([...Array(KINDS)].map((_, i) => ['k' + (i + 1), `k${i + 1}_happy`]).concat([['vip', 'vip_happy']]));
// Crew standing spots: x as a fraction of width, y lift and scale relative to Jay's height. Drawn far to near.
const SPOTS = [[.485, .035, .56], [.05, .03, .56], [.435, .25, .52], [.555, .27, .52], [.11, .27, .5], [.495, .47, .48], [.0, .24, .5], [.06, .5, .46]];
const SPOT_ORDER = [...SPOTS.keys()].sort((a, b) => SPOTS[b][1] - SPOTS[a][1]);
const WORDS = [[15, 'NICE!', 'cash'], [40, 'SMOOTH!', 'cyan'], [80, 'ON FIRE!', 'gold'], [150, 'UNSTOPPABLE!', 'pink'], [250, 'LEGENDARY!', 'violet'], [400, 'TOUCH GRASS!', 'cash']];

export function createStage(canvas, game, host) {
  const s = game.s, G = createGfx(canvas), F = createFx(G), ctx = G.ctx, audio = host.audio, native = host.native;
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const stage = { ui: null, resize, frame, burst, stats: { lite: false } };
  let L = null, W = 1, SH = 1, H = 1, PT = 0, PH = 1, ground = 1, CH = 1, cs = 1, bgS = 1, hud = 96, JX = 0, CX = 0, hx = 0, hy = 0;
  let now = 0, T = 0, beat = 0, booted = false, rectX = 0, rectY = 0;

  // ---- sound and haptics ------------------------------------------------------------------------
  const sfx = (n, o) => audio?.sfx?.(n, o), gates = {};
  const every = (key, sec) => { if (now < (gates[key] || 0)) return false; gates[key] = now + sec; return true; };
  const buzz = (k, gap = .045) => { if (every('hap' + k, gap)) native?.haptic?.(k); };

  // ---- layout -----------------------------------------------------------------------------------
  function resize(l) {
    const dpr = Math.min(stage.stats.lite ? 1.5 : 2, window.devicePixelRatio || 1), same = L && L.w === l.w && L.stageH === l.stageH && L.potsTop === l.potsTop && G.dpr === dpr;
    L = l; const r = canvas.getBoundingClientRect(); rectX = r.left; rectY = r.top;
    if (same) { readHud(); return; }
    W = l.w; H = l.stageH; SH = l.streetH; PT = l.potsTop; PH = l.potsH;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; canvas.style.touchAction = 'none'; canvas.style.display = 'block';
    G.dpr = dpr; G.res = Math.min(2, window.devicePixelRatio || 1); G.W = W; G.H = H; G.flush(); outfits.clear(); F.clear();
    readHud(); F.k = clamp(SH / 428, .55, 1.1); bgS = Math.max(W / 480, SH / 520) * 1.03; ground = Math.round(SH - 80 * bgS / 1.03);
    CH = clamp(SH * .455, SH * .36, Math.max(SH * .36, ground + 6 - hud - 20)); cs = CH / BASE_H; JX = W * .265; CX = W * .705; hx = JX + 62 * cs; hy = ground - 118 * cs;
    layoutPots(); lurk.block = -1;
    for (const a of people) if (a !== cur) a.tx = Math.max(a.tx, CX);
    if (cur) { cur.x = cur.tx = CX; } seatQueue();
    warm();
  }
  function readHud() { const h = stage.ui?.hudBottom?.() || host.ui?.hudBottom?.(); hud = h > 20 && h < SH * .5 ? h : (L.insets?.top || 0) + (SH < 300 ? 78 : 96); readCash(); }
  const cash = { x: 60, y: 24 };
  function readCash() { let c = null; try { c = host.ui?.cashTarget?.(); } catch { /* not ready */ } if (c && Number.isFinite(c.x)) { cash.x = c.x - rectX; cash.y = c.y - rectY; } else { cash.x = 56; cash.y = (L?.insets?.top || 0) + 26; } }
  function warm() {
    G.warm(['jay_idle', 'jay_sell', 'jay_blink', 'jay_cheer', 'jay_hide', 'jay_shock', 'jay_idle_nohat', 'jay_sell_nohat', 'k1', 'k2', 'k3', 'k1_happy', 'k2_happy', 'k3_happy', 'cop', 'cop_look'], cs);
    G.warm(['bag_p1', 'fx_bill', 'fx_coin', 'fx_heart', 'fx_leaf'], .36);
    for (let i = 0; i < Math.min(8, game.potSlots()); i++) if (s.pots[i].lv) { G.warm(PID[i].st, potS); G.spr(PID[i].pot, potS); G.spr(PID[i].bag, .36); }
  }
  const hideId = () => HIDEOUTS[s.hideout].id;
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
    else if (jay.sell > 0) pose = 'jay_sell'; else pose = jay.blink < 0 ? 'jay_blink' : 'jay_idle';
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
  let cur = null, nextSwap = 0; const people = [], queue = [], hit = { x: 0, y: 0 };
  function actor(k, x) { return { k, ref: null, x, y: 0, tx: x, sc: 1, tsc: 1, lift: 0, tlift: 0, ph: rand(9), walk: 0, sq: new Spring(560, 15), kn: new Spring(380, 17), flash: 0, flip: 1, flipT: 1, swap: '', state: 'wait', t: 0, fill: 1, lag: 1, lagT: 0, hop: 0, vip: false, txt: '', txtN: -1, run: 1, bub: 0 }; }
  const kindsNow = () => Math.min(KINDS, 3 + Math.floor(s.stats.bestBlock / 2));
  function newKind() { let k, n = 0; do k = 'k' + (1 + Math.floor(Math.random() * kindsNow())); while (n++ < 12 && (cur?.k === k || queue.some(q => q.k === k))); return k; }
  function seatQueue() {
    const want = game.isBossBlock() ? 0 : 2; while (queue.length > want) leave(queue.pop(), false);
    while (queue.length < want) { const a = actor(newKind(), W + 50 + queue.length * 50); a.ph = rand(9); queue.push(a); people.push(a); G.spr(a.k, cs); }
    for (let i = 0; i < queue.length; i++) { const a = queue[i]; a.tx = W * (i ? 1.0 : .895) + (i ? 6 : 0); a.tlift = CH * (.05 + i * .05); a.tsc = .87 - i * .07; }
  }
  function promote(fast) { // next in line steps up. If the engine picked someone else, a paper flip swaps them mid-stride.
    const c = s.cust; let i = queue.findIndex(a => a.k === c.k), a;
    if (c.vip) { a = actor('vip', W + 60); people.push(a); }
    else if (queue.length && i < 0 || i >= 0) { a = queue.splice(Math.max(0, i), 1)[0]; if (a.k !== c.k) { a.swap = c.k; a.flipT = 0; G.spr(c.k, cs); } }
    else { a = actor(c.k, W + 60); people.push(a); }
    a.ref = c; a.vip = c.vip; a.tx = CX; a.tlift = 0; a.tsc = 1; a.state = 'wait'; a.fill = a.lag = 1; a.run = fast ? 2.2 : 1; a.bub = 0; a.txtN = -1; cur = a; G.spr(HAPPY[c.k], cs); G.spr(PID[c.crave].bag, .36);
    if (c.vip) { sfx('customer_in', { pitch: 5 }); sfx('rare', { vol: .5 }); F.say('V.I.P!', 'gold', W * .8, hud + 40, 34, 1.3, -20, -14).rot = -.08; } else if (!fast && every('cin', .6)) sfx('customer_in', { vol: .4 });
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
      if (a.state === 'walkoff') { a.x += CH * 1.6 * dt; a.walk = 1; if (a.x > W + CH * .5) people.splice(i, 1); continue; }
      const d = a.tx - a.x, v = clamp(d * 9, -CH * 3.4 * a.run, CH * 3.4 * a.run); a.x += Math.abs(d) < .4 ? d : v * dt; a.walk = clamp(Math.abs(v) / (CH * .6), 0, 1);
      const k = 1 - Math.exp(-dt * 10); a.lift += (a.tlift - a.lift) * k; a.sc += (a.tsc - a.sc) * k;
      if (a.flipT < 1) { a.flipT = Math.min(1, a.flipT + dt * (a.run > 1 ? 9 : 5)); if (a.swap && a.flipT >= .5) { a.k = a.swap; a.swap = ''; } }
      if (a === cur && a.ref) {
        const f = clamp(a.ref.left / a.ref.demand, 0, 1); if (f < a.fill - .001) a.lagT = .22; a.fill = f; if ((a.lagT -= dt) < 0) a.lag = Math.max(f, a.lag - dt * 1.6);
        if (a.vip && every('vip', .12)) { const p = F.p(G.t('sparkgold'), a.x + rand(-CH * .3, CH * .3), ground - rand(CH), 0, -30, .7, .45); p.s1 = 0; p.vr = 3; }
      }
      a.tap = a === cur && empty;
    }
  }
  function drawPerson(a) {
    const y0 = ground + 6 - a.lift + (a.state === 'happy' ? 5 : 0), w = Math.sin(a.ph * 15), k = cs * a.sc, fever = s.fever > 0; let y = y0, rot = w * .085 * a.walk, sx = 1, sy = 1 + .013 * Math.sin(a.ph * 2.6), id = a.k;
    y -= Math.abs(w) * CH * .035 * a.walk; if (fever && a.walk < .2) { const b = Math.abs(Math.sin((beat + a.ph * .02) * Math.PI)); y -= b * CH * .045; rot += Math.sin(beat * Math.PI) * .04; }
    let face = 1; if (a.state === 'happy') { id = HAPPY[a.k]; if (a.t < .26) y -= Math.sin(a.t / .26 * Math.PI) * CH * .16; else { face = -1; y -= Math.abs(Math.sin(a.t * 11)) * CH * .09; } }
    if (a.state === 'walkoff') face = -1;
    if (a.tap) { sx = 1; rot += Math.sin(a.ph * 13) * .018; sy *= 1 + .02 * Math.sin(a.ph * 13); }
    if (a.flipT < 1) sx *= Math.max(.06, Math.abs(Math.cos(a.flipT * Math.PI)));
    if (s.cop?.phase === 'look') rot += Math.sin(T * 44 + a.ph) * .01;
    sy *= clamp(1 + a.sq.x, .65, 1.4); sx *= clamp(1 - a.sq.x * .75, .65, 1.4) * face;
    const e = G.spr(id, cs) || G.spr(a.k, cs); shadow(a.x, a.sc * (1 - (y0 - y) / CH), y0);
    G.put(e, a.x + a.kn.x, y, .5, .962, sx * k, sy * k, rot, 1);
    if (a.flash > 0 && !calm.matches) { G.add(true); G.put(e, a.x + a.kn.x, y, .5, .962, sx * k, sy * k, rot, a.flash * 7); G.add(false); }
  }
  function drawDemand() {
    const a = cur; if (!a || !a.ref || boss.on || s.hidden || s.cop || Math.abs(a.x - CX) > W * .16) return;
    const w = clamp(CH * .56, 66, 128) * (a.vip ? 1.25 : 1), h = clamp(CH * .075, 9, 15), top = Math.max(hud + 4, ground + 2 - CH - h), x = clamp(a.x - w / 2, 4, W - w - 4), y = top + a.sq.x * -14;
    G.world(); ctx.fillStyle = INK; G.rr(x - 3, y - 3, w + 6, h + 6, h * .6 + 3); ctx.fill(); ctx.fillStyle = '#56407a'; G.rr(x, y, w, h, h * .6); ctx.fill();
    if (a.lag > .02) { ctx.fillStyle = '#ffffff'; G.rr(x, y, w * a.lag, h, h * .6); ctx.fill(); }
    if (a.fill > .015) { ctx.fillStyle = a.vip ? '#ffb51a' : '#ff3d9a'; G.rr(x, y, Math.max(h * .8, w * a.fill), h, h * .6); ctx.fill(); ctx.fillStyle = '#ffffff70'; G.rr(x + 4, y + 2, Math.max(2, w * a.fill - 8), h * .28, 2); ctx.fill(); }
    const n = Math.ceil(a.ref.left); if (n !== a.txtN) { a.txtN = n; a.txt = fmt(n); } G.text(a.txt, 'white', x + w / 2, y + h / 2, h * 1.28, .5);
    const b = outBack(a.bub), bx = Math.min(W - 25, a.x + CH * .32), by = Math.max(hud + CH * .2, ground - CH * .74), bs = CH / 270 * b * (1 + .03 * Math.sin(T * 3)); if (a.walk < .3 || a.vip) { G.put(G.t('bubble'), bx, by, .5, .5, bs, bs, 0, 1); if (stockOut > 0) G.text('?', 'red', bx + 3 * bs, by - 5 * bs, 34 * bs, .5, 1, Math.sin(T * 8) * .15); else icon(PID[a.ref.crave].bag, bx + 2 * bs, by - 6 * bs, 36 * bs, Math.sin(T * 4) * .09); }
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
  const boss = { on: false, state: '', id: '', mad: '', big: false, name: '', t: 0, x: 0, kn: new Spring(300, 13), sq: new Spring(420, 13), flash: 0, angry: false, bars: 0 }, lurk = { block: -1, id: '' };
  function drawLurk() {
    if (boss.on || !game.isBossBlock()) return; if (lurk.block !== s.block) { lurk.block = s.block; const b = game.bossInfo(); lurk.id = b.sprite; lurk.big = b.big; G.spr(b.sprite, cs * 1.15); G.spr(b.sprite + '_mad', cs * 1.15); }
    const e = G.spr(lurk.id, cs * 1.15), k = cs * (lurk.big ? .78 : .84), x = W * .9 + Math.sin(T * .7) * 5, y = ground - CH * .1; shadow(x, .8, y); G.put(e, x, y, .5, .966, k, k * (1 + .02 * Math.sin(T * 2.2)), Math.sin(T * 1.3) * .03, 1);
  }
  function drawBoss(dt) {
    if (!boss.on) return; boss.t += dt; boss.kn.step(dt); boss.sq.step(dt); if (boss.flash > 0) boss.flash -= dt;
    const live = s.boss, k = cs * (boss.big ? 1.08 : 1.2), bx = W * .715; let x = bx + boss.kn.x, y = ground + 8, rot = 0, sy = 1 + .018 * Math.sin(T * 3.4), sx = 1, a = 1, id = boss.id;
    if (live) { const f = live.left / live.need; if (f < .45 && !boss.angry) { boss.angry = true; boss.sq.kick(12); shake(.45); sfx('boss_in', { pitch: 4, vol: .55 }); F.puffs(x, ground - CH, 6, 120, .5); F.say(pick(['GRRR!', 'HEY!!', 'NO FAIR!']), 'red', x, ground - CH * 1.05, 34, 1, 0, -30).rot = .08; } if (boss.angry) { rot += Math.sin(T * 38) * .012; } }
    if (boss.angry) id = boss.mad;
    if (boss.state === 'in') { const q = clamp(boss.t / .3, 0, 1); y -= (1 - q * q) * SH; if (q >= 1) { boss.state = 'fight'; boss.sq.kick(-14); shake(.9); sfx('boss_in'); buzz('heavy'); F.puffs(x - 30, ground, 9, 200, .8); F.puffs(x + 30, ground, 9, 200, .8); F.ring(x, ground, 20, CH * 1.1, .4); } }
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
  let potN = 1, slotW = 50, potS = .5, potY = 0; const pots = PID.map((d, i) => ({ i, sq: new Spring(420, 13), sway: new Spring(120, 7), stage: 0, x: 0, cnt: new Spring(500, 16), txt: '', full: false, tag: '', can: false, lock: false, ripeT: 0, drop: 0, flash: 0 }));
  function layoutPots() {
    potN = Math.min(8, game.potSlots()); slotW = Math.min(W / potN, W * .42, 150); const sh = Math.max(W / 480, PH / 150); potY = PT + PH - Math.max(28 * sh + 1, 26 + PH * .085);
    potS = Math.min((potY - PT + (potN < 3 ? 52 : potN < 5 ? 40 : 24)) / 186, (slotW - 2) / 114); for (let i = 0; i < 8; i++) pots[i].x = W / 2 + (i - (potN - 1) / 2) * slotW;
  }
  const potTop = () => potY - 58 * potS, plantY = i => potTop() + 5 * potS;
  function slowTick() { // ten times a second: anything that builds strings or scans tables
    const slots = Math.min(8, game.potSlots()); if (slots !== potN) { layoutPots(); warm(); }
    const e = s.equip; outfitKey = (e.head || '') + '|' + (e.face || '') + '|' + (e.neck || '') + '|' + (e.fit || '') + '|' + (e.feet || '');
    for (let i = 0; i < potN; i++) {
      const p = pots[i], q = s.pots[i]; if (q.lv) { const cap = game.stashCap(i), n = Math.floor(s.stock[i] + 1e-6); p.full = s.stock[i] >= cap - 1; p.txt = p.full ? 'FULL' : fmt(n, slotW < 60 ? 2 : 3); p.tag = ''; }
      else { p.lock = i > 0 && !s.pots[i - 1].lv; const c = game.cost('pot', i, 1); p.can = !p.lock && s.cash >= c; p.tag = p.lock ? '' : '$' + fmt(c); }
    }
    if (!boss.on && queue.length !== (game.isBossBlock() ? 0 : 2)) seatQueue();
    if (now > .5) for (const q of POSES) if (outfits.get(q)?.key !== outfitKey) wear(q);
    out = game.bestStock() < 0; priceUp = s.buffs.some(b => b.price > 1) || game.skillOn('party'); tapUp = s.buffs.some(b => b.tap > 1); if (!out) stockOut = Math.min(stockOut, 0);
  }
  let out = false, stockOut = 0, priceUp = false, tapUp = false;
  function drawPots(dt) {
    const shelf = G.spr(place('shelf_'), Math.max(W / 480, PH / 150)), sh = Math.max(W / 480, PH / 150), d = potS; G.put(shelf, W / 2, PT + PH, .5, 1, sh * 1.03, sh * 1.0, 0, 1);
    for (let i = 0; i < potN; i++) {
      const p = pots[i], q = s.pots[i], D = PID[i]; p.sq.step(dt); p.sway.step(dt); p.cnt.step(dt); if (p.flash > 0) p.flash -= dt; const sy = clamp(1 + p.sq.x, .7, 1.4), sx = clamp(1 - p.sq.x * .7, .7, 1.4);
      if (!q.lv) { drawSlot(p, D, i, sx, sy); p.stage = 0; continue; }
      const k = q.on ? clamp(q.t / D.time, 0, 1) : 0, ripe = q.on && k >= 1, st = !q.on ? 0 : ripe ? 4 : k < .22 ? 1 : k < .6 ? 2 : 3, pe = G.spr(D.pot, d); if (st !== p.stage) { if (st && p.stage < st) p.sq.kick(st === 4 ? 7 : 4.5); p.stage = st; }
      const x = p.x; let y = potY; if (p.drop > 0) { p.drop = Math.max(0, p.drop - dt * 3.2); y -= p.drop * p.drop * PH * 1.6; if (!p.drop) { p.sq.kick(-9); F.puffs(x, potY, 6, 90, .4); } }
      G.put(G.t('shadow'), x, y + 1, .5, .5, d * 1.15, d * .9, 0, .9);
      if (ripe) { p.ripeT += dt; G.add(true); G.put(G.glow('#ffd23a'), x, y - 105 * d, .5, .5, 1.5 * d, 1.6 * d, 0, .55 + .2 * Math.sin(T * 5 + i)); G.add(false); if (every('rs' + i, .28)) { const f = F.p(G.t('spark'), x + rand(-44, 44) * d, y - rand(60, 170) * d, 0, -14, .55, .45); f.s1 = 0; f.vr = 3; f.top = true; } } else p.ripeT = 0;
      G.put(pe, x, y, .5, .943, d * sx, d * (2 - sy > .8 ? 1 + (sy - 1) * .4 : 1), 0, 1);
      if (st) { const b = ripe ? Math.abs(Math.sin(T * 4.4 + i * .8)) : 0, g = ripe ? 1 : .86 + .14 * k, e = G.spr(D.st[st - 1], d), rot = Math.sin(T * 1.8 + i * 1.7) * .035 + p.sway.x, ey = y - 53 * d - b * 5 * d; G.put(e, x, ey, .5, .97, d * g * sx, d * g * sy * (1 + b * .04), rot, 1); if (p.flash > 0) { G.add(true); G.put(e, x, ey, .5, .97, d * g * sx, d * g * sy, rot, p.flash * 5); G.add(false); } }
      else if ((!hint || i) && !p.drop) { const b = Math.abs(Math.sin(T * 4)); G.text('PLANT', 'cash', x, y - 84 * d - b * 5, clamp(22 * d, 11, 17), .5); icon('ic_down', x, y - 66 * d - b * 5, 20 * d); }
      drawPotInfo(p, D, i, k, ripe, q, d);
    }
  }
  function drawPotInfo(p, D, i, k, ripe, q, d) {
    const x = p.x, w = Math.min(slotW - 8, 86), room = PT + PH - potY, h = clamp(room * .2, 5, 7), by = potY + 4; G.world();
    ctx.fillStyle = INK; G.rr(x - w / 2 - 2, by - 2, w + 4, h + 4, h); ctx.fill();
    if (k > .02) { ctx.fillStyle = ripe ? '#ffc21a' : '#5fd43a'; G.rr(x - w / 2, by, Math.max(h, w * k), h, h / 2); ctx.fill(); ctx.fillStyle = '#ffffff80'; ctx.fillRect(x - w / 2 + 3, by + 1, Math.max(0, w * k - 6), 1.5); }
    const ty = by + h + (PT + PH - by - h) * .5 - .5, ts = clamp(room * .42, 12, slotW < 60 ? 12.5 : 15) * (1 + p.cnt.x * .5), tw = G.measure(p.txt, 'white', ts), iw = ts * 1.25, x0 = x - (tw + iw) / 2; icon(D.bag, x0 + iw * .42, ty, iw * 1.15); G.text(p.txt, p.full ? 'red' : s.stock[i] < 1 ? 'dim' : 'white', x0 + iw, ty, ts, 0);
    if (q.auto) { const ax = x - 40 * d, ay = potY - 30 * d; G.world(); ctx.fillStyle = INK; const aw = clamp(46 * d, 24, 34), ah = aw * .42; G.rr(ax - aw / 2, ay - ah / 2, aw, ah, ah / 2); ctx.fill(); G.text('AUTO', 'cyan', ax, ay, ah * .82, .5); }
  }
  function drawSlot(p, D, i, sx, sy) {
    const d = potS, e = sil(D.pot, d), x = p.x, b = p.can ? Math.abs(Math.sin(T * 4)) : 0; G.put(G.t('shadow'), x, potY + 1, .5, .5, d, d * .8, 0, .6); G.put(e, x, potY - b * 4 * d, .5, .943, d * sx, d * sy, 0, p.lock ? .5 : .85);
    if (p.lock) { if (G.has('ic_lock')) icon('ic_lock', x, potY - 34 * d, 40 * d, 0, .9); else G.text('?', 'dim', x, potY - 30 * d, 26 * d); return; }
    const ty = potY - 84 * d - b * 6, sz = clamp(24 * d, 12, 17), w = G.measure(p.tag, 'white', sz) + 14; G.world(); ctx.fillStyle = INK; G.rr(x - w / 2 - 2, ty - sz * .78 - 2, w + 4, sz * 1.56 + 4, 8); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 7, ty + sz * .8); ctx.lineTo(x + 7, ty + sz * .8); ctx.lineTo(x, ty + sz * .8 + 8); ctx.fill(); ctx.fillStyle = p.can ? '#3fae2a' : '#5b2a86'; G.rr(x - w / 2, ty - sz * .78, w, sz * 1.56, 6); ctx.fill(); G.text(p.tag, p.can ? 'white' : 'dim', x, ty, sz); G.text('+', p.can ? 'cash' : 'dim', x, potY - 28 * d, 40 * d * (1 + b * .12));
  }
  // Ghost outline of an unbought pot.
  function sil(id, k) { const e = G.spr(id, k); if (!e) return null; return G.tex('sil' + id, e.w, e.h, (c, w, h) => { c.globalAlpha = 1; c.drawImage(e.bmp, 0, 0, w, h); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#8f6cc4'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .82; c.translate(w * .5, h * .5); c.scale(.9, .82); c.translate(-w * .5, -h * .5); c.fillStyle = '#2a1245'; c.fillRect(-w, -h, w * 3, h * 3); }); }

  // ---- fever, siren, letterbox ------------------------------------------------------------------
  let feverIn = 0, feverT = 9, sirenA = 0, trauma = 0, punch = new Spring(260, 16), hold = 0, slow = 0, stampT = 9, winT = 9, barsT = 0, combo = 0, comboT = 0;
  const shake = a => { trauma = Math.min(1, trauma + a); };
  function feverBack(e, id) { return G.tex('fv' + id, W + 24, SH + 24, (k, w, h) => { k.drawImage(e.bmp, w / 2 - 240 * bgS, ground + 12 - 440 * bgS, 480 * bgS, 520 * bgS); k.globalCompositeOperation = 'multiply'; const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a12b8'); g.addColorStop(.6, '#c02aa0'); g.addColorStop(1, '#5030d0'); k.fillStyle = g; k.fillRect(0, 0, w, h); k.globalCompositeOperation = 'source-over'; const m = k.createLinearGradient(0, h * .72, 0, h); m.addColorStop(0, '#ff3d9a00'); m.addColorStop(1, '#ff3d9a88'); k.fillStyle = m; k.fillRect(0, 0, w, h); }, 1); }
  const rays = (name, a, b) => G.tex(name, 600, 600, (k, w) => { const n = 11, r = 300; k.translate(r, r); for (let i = 0; i < n; i++) { const g = k.createRadialGradient(0, 0, 20, 0, 0, r); const c = i % 2 ? a : b; g.addColorStop(0, c + 'cc'); g.addColorStop(.7, c + '55'); g.addColorStop(1, c + '00'); k.fillStyle = g; k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, r, i / n * TAU, (i + .5) / n * TAU); k.fill(); } }, .6);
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
    if (s.cop?.phase === 'warn') { const q = 3 - s.cop.t, z = outBack(clamp(q / .25, 0, 1)), y = hud + 34; if (G.has('siren')) { const e = G.spr('siren', .8); G.put(e, W * .5, y, .5, .5, .62 * z, .62 * z, Math.sin(T * 12) * .1, 1); } G.text('5-0! HIDE!', f > .5 ? 'red' : 'cyan', W * .5, y + 44, clamp(W * .085, 24, 36) * z, .5, 1, Math.sin(T * 9) * .02); }
  }
  function drawBars(dt) {
    const want = boss.on && boss.state !== 'win' && boss.t < 1.55 && boss.state !== 'laugh' ? 1 : 0; barsT = clamp(barsT + (want ? dt * 6 : -dt * 4), 0, 1); if (barsT <= 0) return;
    const k = outCubic(barsT); G.screen(); ctx.fillStyle = '#0c0618'; ctx.fillRect(0, 0, W, (hud + 6) * k); ctx.fillRect(0, SH - 48 * k, W, 60);
    const u = boss.t; if (u < 1.75 && u > .3) {
      const q = u - .3, inn = outCubic(clamp(q / .2, 0, 1)), ex = clamp((q - 1.15) / .25, 0, 1), x = (inn - 1) * -W + ex * ex * -W * 1.3 - q * 10, h = clamp(SH * .15, 36, 68), y = ground - CH * .16; ctx.setTransform(G.dpr, -.07 * G.dpr, 0, G.dpr, x * G.dpr, (y + W * .035) * G.dpr);
      ctx.fillStyle = INK; ctx.fillRect(-W, -h / 2 - 5, W * 3, h + 10); ctx.fillStyle = boss.big ? '#e0243c' : '#8b2fd6'; ctx.fillRect(-W, -h / 2, W * 3, h); ctx.fillStyle = '#ffffff22'; ctx.fillRect(-W, -h / 2, W * 3, h * .3);
      G.text(boss.name, 'white', x + W / 2, y + 2, Math.min(h * .72, W * 1.5 / boss.name.length), .5, 1, -.07); G.text(boss.big ? 'BOSS BATTLE' : 'TURF WAR', 'gold', x + W / 2 - 4, y - h * .62, h * .34, .5, 1, -.07);
    }
  }
  function drawStamp(dt) {
    if (stampT > 2) return; stampT += dt; const k = stampT, z = k < .13 ? 3.2 - 2.2 * (k / .13) : 1, a = k > 1.6 ? (2 - k) / .4 : clamp(k * 12, 0, 1), sz = Math.min(W * .2, 86);
    if (k < .5) { G.screen(); ctx.globalAlpha = (calm.matches ? .15 : .4) * (1 - k / .5); ctx.fillStyle = '#ff2030'; ctx.fillRect(0, 0, W, SH); }
    ctx.save(); const w = sz * 3.7 * z, h = sz * 1.36 * z; ctx.setTransform(G.dpr, 0, 0, G.dpr, W / 2 * G.dpr, SH * .47 * G.dpr); ctx.rotate(-.2); ctx.globalAlpha = a; ctx.lineWidth = 15 * z; ctx.strokeStyle = INK; G.rr(-w / 2, -h / 2, w, h, 14); ctx.stroke(); ctx.lineWidth = 7 * z; ctx.strokeStyle = '#ff3545'; ctx.stroke(); ctx.restore();
    G.text('BUSTED!', 'red', W / 2, SH * .47, sz * z, .5, a, -.2);
  }

  // ---- events -----------------------------------------------------------------------------------
  const FAN = [2, 0, 4, 1, 3]; let fan = 0, quietTo = 0, muteTo = 0, tapX = -1, tapY = 0, served = null, hintT = 0, idle = 0;
  const on = (ev, fn) => game.on(ev, p => { if (L) fn(p); });
  const target = () => { if (boss.on && (boss.state === 'fight' || boss.state === 'in')) { hit.x = W * .69; hit.y = ground - CH * .6; } else { hit.x = cur ? clamp(cur.x, W * .5, W * .8) : CX; hit.y = ground - CH * .5; } return hit; };
  function money(n, x, y, combo, wait) { for (let i = 0; i < n; i++) { if (i > 1 && !F.room()) return; const coin = Math.random() < .4, e = G.fx(coin ? 'coin' : 'bill'), p = F.arc(e, x + rand(-14, 14), y + rand(-16, 16), cash.x + rand(-10, 10), cash.y + rand(-6, 6), rand(16, 60), rand(.42, .66), G.fxScale(coin ? 'coin' : 'bill', e) * rand(.5, .72)); p.vx = rand(-160, 160); p.vr = rand(-8, 8); p.tumble = rand(5, 11); p.s1 = p.s * .55; p.wait = wait + i * .022; p.top = true; } }
  on('sell', p => {
    if (!(p.units > 0)) return; const manual = !p.auto, h = target(), heat = s.fever > 0 ? 1 : s.hype, tier = clamp(p.top, 0, 7);
    if (manual || every('autopose', .12)) { jay.sell = .15; jay.alt = -jay.alt; jay.sq.kick(manual ? -4.5 - heat * 2 : -2.4); jay.lean.kick(jay.alt * (1 + heat) + .7); }
    if (!manual && !every('autosell', .1)) return;
    const a = boss.on ? boss : served || cur; if (a) { a.flash = .085; a.sq.kick(p.crit ? -13 : -5.5 - heat * 2); a.kn.kick((p.crit ? 330 : 130) * (boss.on ? .8 : 1)); }
    const bag = G.spr(PID[tier].bag, .36); if (bag) { const b = F.arc(bag, hx, hy, h.x - 8, h.y, 22 + rand(14), .17, CH / 640, null); b.vr = 14 * jay.alt; b.rot = rand(3); }
    const style = p.crit ? 'gold' : p.fever ? 'gold' : priceUp || tapUp ? 'pink' : 'cash', txt = '+$' + fmt(p.cash), size = Math.min(clamp(CH * .145, 20, 29) * (1 + heat * .35) * (manual ? 1 : .8), W * .75 / txt.length);
    if (p.cash > 0 && now > muteTo) {
      if (p.crit) { const sz = Math.min(clamp(CH * .28, 36, 56), W * .95 / txt.length), f = F.say(txt, 'gold', W * .52, ground - CH * .82, sz, 1.25, rand(-14, 14), -34); f.rot = rand(-.16, -.05); f.pop = 1.9; const g = F.say('BIG SALE!', 'pink', W * .52, ground - CH * .82 - sz * .85, sz * .55, 1.25, 0, -34); f.big = g.big = true; g.rot = f.rot; g.pop = 1.7; }
      else { fan = (fan + 1) % 5; const f = F.say(txt, style, clamp(h.x + CH * (.04 - FAN[fan] * .15), txt.length * size * .3, W - txt.length * size * .3), h.y - CH * (.02 + FAN[fan] * .07), size, heat > .3 ? .56 : .75, (FAN[fan] - 2) * -60, rand(-210, -170)); f.rot = (FAN[fan] - 2) * -.05; f.shrink = .5; f.pop = 1.45 + heat * .2; }
    }
    F.sparks(h.x - 12, h.y, p.crit ? 12 : 2 + (heat * 4 | 0), p.crit ? 330 : 190, heat > .5 ? 'sparkgold' : 'spark', .5); money(p.crit ? 12 : 1 + (heat * 3 | 0), h.x, h.y, heat, .1);
    if (p.crit) { shake(.42); punch.kick(.5); F.ring(h.x, h.y, 20, CH * .7, .35); F.toss('coin', h.x, h.y, 8, 300, .75); sfx('crit', { combo: s.hype }); buzz('medium'); } else if (manual) { sfx('sell', { combo: s.hype }); buzz('tick'); } else if (every('asnd', .16)) sfx('sell', { combo: s.hype, vol: .3 });
    served = null;
  });
  on('served', p => {
    const quiet = p.source !== 'tap'; if (!quiet) served = cur; if (!every('serve', quiet ? .22 : .08)) return; const x = cur ? clamp(cur.x, W * .45, W * .85) : CX, y = ground - CH * .7, e = G.fx('heart');
    if (cur) { cur.fill = 0; } for (let i = quiet ? 2 : 5; i-- > 0;) { const h = F.p(e, x + rand(-24, 24), y + rand(-10, 20), rand(-60, 60), rand(-150, -70), rand(.7, 1.1), G.fxScale('heart', e) * rand(.5, .85)); h.drag = 1.5; h.vr = rand(-1, 1); }
    if (now > muteTo && (!quiet || every('tipq', .8))) { const t = '+$' + fmt(p.tip); F.say(p.craved && !quiet ? 'SO GOOD!' : 'TIP!', p.craved ? 'pink' : 'cream', x + CH * .12, y - CH * .36, clamp(CH * .1, 15, 20), .95, 6, -50).wait = .04; const f = F.say(t, 'gold', x + CH * .12, y - CH * .2, clamp(CH * .15, 20, 30), 1, 6, -50); f.wait = .06; }
    money(quiet ? 2 : 5, x, y, 0, .12); if (!quiet) { F.confetti(x, y, 7, 260); sfx('customer_happy', { pitch: Math.min(7, combo / 20 | 0) }); buzz('light'); } else if (every('chq', .7)) sfx('customer_happy', { vol: .14 });
    if (p.cust.vip) { F.toss('coin', x, y, 14, 420, .9); F.confetti(x, y, 24, 420); if (!quiet) sfx('bignote'); jay.cheer = .8; }
    if (p.gift) { F.say(p.gift === 'tooth' ? 'GOLD TOOTH!' : 'FREE CRATE!', 'gold', W * .5, hud + 60, 28, 1.6, 0, -16); }
  });
  on('crewsell', p => {
    if (!crewN || s.hidden && s.cop) return; const h = target(), hired = crew.filter(c => c.on); for (let i = 0; i < Math.min(3, crewN); i++) { const c = pick(hired); c.sq.kick(-4); const best = PID[clamp(game.bestStock(), 0, 7)], e = G.spr(best.bag, .36); if (!e || !F.room()) break; const b = F.arc(e, c.x, c.y - CH * .3, h.x, h.y, 40, .32, CH / 900); b.wait = i * .13; b.vr = 8; const ce = G.fx('coin'), q = F.arc(ce, h.x, h.y, c.x, c.y - CH * .35, 46, .36, G.fxScale('coin', ce) * .45); q.wait = .3 + i * .13; q.tumble = 9; }
    const c = pick(hired); if (p.cash > 0 && now > muteTo) { const f = F.say('+$' + fmt(p.cash), 'white', c.x, c.y - CH * .6, clamp(CH * .085, 13, 17), .8, 0, -46); f.pop = 1.15; } const a = boss.on ? boss : cur; if (a) { a.sq.kick(-1.6); if (boss.on) boss.kn.kick(40); } if (every('csnd', 1.1)) sfx('sell', { vol: .07 });
  });
  on('stockout', () => { stockOut = 3; F.say('SOLD OUT!', 'red', JX + CH * .1, ground - CH * 1.0, clamp(CH * .16, 22, 32), 1, 0, -36).rot = -.06; F.say('GROW MORE!', 'cash', W * .27, PT - 14, clamp(CH * .13, 18, 26), 1.1, 0, -14).wave = .05; sfx('sad', { vol: .4 }); for (let i = 0; i < potN; i++) if (s.pots[i].lv) { pots[i].sq.kick(5); pots[i].flash = .12; } });
  on('block', () => { jay.cheer = 1.1; F.confetti(W * .3, ground - CH * .6, 22, 430); F.confetti(W * .75, ground - CH * .6, 22, 430); lurk.block = -1; seatQueue(); });
  on('bossready', b => { G.spr(b.sprite, cs * 1.15); });
  on('boss', b => { G.spr(b.sprite, cs * 1.15); G.spr(b.sprite + '_mad', cs * 1.15); Object.assign(boss, { on: true, state: 'in', t: -.12, id: b.sprite, mad: b.sprite + '_mad', big: b.big, name: b.name.toUpperCase(), angry: false }); if (cur) { leave(cur, false); cur = null; } for (const q of queue.splice(0)) leave(q, false); stampT = 9; buzz('medium'); });
  on('bosswin', p => {
    const x = W * .7, y = ground - CH * .6; F.hush(); quietTo = now + 2.4; muteTo = now + 2; boss.state = 'win'; boss.angry = true; boss.t = 0; boss.flash = .16; hold = .11; slow = .8; winT = 0; shake(1); punch.kick(1.1); jay.cheer = 2.2; F.ring(x, y, 20, W * .9, .55); F.ring(x, y, 10, W * .5, .4).wait = .1; F.sparks(x, y, 22, 520, 'sparkgold', .8); F.puffs(x, y, 10, 260, .9);
    F.toss('bill', x, y, stage.stats.lite ? 18 : 44, 720, 1.05); F.toss('coin', x, y, stage.stats.lite ? 12 : 26, 640, .95); F.confetti(x, y, 26, 560); money(14, x, y, 1, .55);
    const t = '+$' + fmt(p.cash), f = F.say(t, 'gold', W / 2, SH * .5, Math.min(60, W * .95 / t.length), 2.1, 0, -20); f.pop = 2.1; f.rot = -.05; const g = F.say('TURF WON!', 'pink', W / 2, SH * .5 - Math.min(56, W * .16), Math.min(40, W * .1), 2.1, 0, -20); f.big = g.big = true; g.pop = 1.9; g.rot = -.05; g.wave = .03; sfx('boss_win'); sfx('explosion', { vol: .7 }); buzz('success');
  });
  on('bosslose', p => { boss.state = 'laugh'; boss.angry = false; boss.t = 0; jay.sad = 1.6; jay.shock = p.fled ? 0 : .5; sfx('boss_lose'); buzz('fail'); });
  on('plant', ({ i }) => { const p = pots[i]; p.sq.kick(9); p.stage = 1; F.puffs(p.x, plantY(), 4, 60, .3); F.toss('leaf', p.x, plantY(), 4, 160, .5); sfx('plant'); buzz('light'); });
  on('grow', ({ i }) => { const p = pots[i], y = plantY() - 30 * potS; p.sq.kick(3.6); p.sway.kick(rand(-1.4, 1.4)); p.flash = .07; for (let n = 5; n-- > 0;) { const a = rand(-2.6, -.5), v = rand(90, 200), d = F.p(G.t('drop'), p.x + rand(-12, 12) * potS, y - 20 * potS, Math.cos(a) * v, Math.sin(a) * v, rand(.35, .55), rand(.35, .6)); d.g = 700; d.top = true; } const q = s.pots[i].t / PID[i].time; sfx('grow', { combo: clamp(q, 0, 1) }); buzz('tick'); });
  on('ripe', ({ i }) => { const p = pots[i]; if (i >= potN) return; p.sq.kick(8); p.flash = .16; F.ring(p.x, potY - 100 * potS, 10, 90 * potS, .35).top = true; for (let n = 8; n-- > 0;) { const a = rand(TAU), q = F.p(G.t('sparkgold'), p.x, potY - 100 * potS, Math.cos(a) * 130, Math.sin(a) * 130, .55, .5); q.s1 = 0; q.drag = 2.5; q.top = true; } if (every('ripe', .12)) sfx('ripe'); });
  const landed = p => { const q = pots[p.arg]; q.cnt.kick(4.5); };
  on('harvest', ({ i, units, manual }) => {
    if (i >= potN) return; const p = pots[i]; if (!manual && !every('ah' + i, .4)) return; const y = plantY() - 40 * potS, ty = PT + PH - (PT + PH - potY) * .4, e = G.spr(PID[i].bag, .36); p.sq.kick(manual ? -8 : -3); p.stage = 1;
    for (let n = manual ? 7 : 2; n-- > 0 && e;) { const b = F.arc(e, p.x + rand(-14, 14) * potS, y + rand(-20, 10), p.x - 10, ty, rand(40, 78) * (manual ? 1 : .5), rand(.34, .55), .36 * Math.max(.5, potS) * rand(.6, .95), landed, i); b.vx = rand(-190, 190) * (manual ? 1 : .4); b.vr = rand(-9, 9); b.s1 = b.s * .6; b.top = true; }
    if (manual) { F.toss('leaf', p.x, y, 7, 260, .6); { const g = F.ring(p.x, y, 8, 62 * potS, .24); g.top = true; g.a = .55; } F.sparks(p.x, y, 5, 170, 'sparkgold', .5); const f = F.say('+' + fmt(Math.max(1, units)), 'cash', p.x, y - 40 * potS, clamp(38 * potS, 18, 28), .9, 0, -70); f.pop = 1.6; sfx('harvest'); buzz('light'); } else if (every('ahs', .8)) sfx('harvest', { vol: .08 });
  });
  on('full', ({ i }) => { const p = pots[i]; p.sway.kick(3); p.cnt.kick(9); F.say('STASH FULL!', 'red', clamp(p.x, 60, W - 60), plantY() - 50 * potS, 20, .8, 0, -40); if (every('full', .25)) sfx('nocash', { vol: .7 }); });
  on('fever', () => { feverT = 0; quietTo = now + 1.6; punch.kick(1); shake(.35); F.ring(JX, ground - CH * .5, 20, W * 1.1, .6); F.confetti(W * .5, ground - CH * .4, 30, 560); jay.cheer = .9; sfx('fever_start'); buzz('heavy'); });
  on('feverend', () => { sfx('fever_end'); });
  on('cop', p => { if (p.phase === 'warn') { sfx('cop_warn'); buzz('fail'); } });
  on('copend', () => { if (cop.on) { cop.state = 'out'; cop.t = 0; } });
  on('smooth', p => { jay.cheer = 1.4; F.confetti(JX, ground - CH * .5, 24, 420); const f = F.say('SMOOTH!', 'cyan', W * .42, hud + 40, Math.min(40, W * .1), 1.5, 0, -14), g = F.say('+$' + fmt(p.cash), 'gold', W * .42, hud + 76, 26, 1.5, 0, -14); f.pop = 1.9; f.big = g.big = true; money(8, JX, ground - CH * .4, 1, .2); sfx('smooth'); buzz('success'); });
  on('busted', () => {
    F.hush(); quietTo = now + 2; muteTo = now + 1.8; stampT = 0; jay.shock = 2; jay.cheer = 0; shake(1); hold = .06; sfx('busted'); buzz('fail'); let n = 0; for (let i = 0; i < potN; i++) if (s.pots[i].lv) for (let j = 0; j < 4 && n < 20; j++, n++) { const e = G.spr(PID[i].bag, .36); if (!e) continue; const b = F.p(e, JX + rand(-20, 20), ground - CH * rand(.2, .6), rand(-260, 420), rand(-520, -260), 1.5, CH / 560 * rand(.7, 1.1)); b.g = 900; b.vr = rand(-12, 12); }
    F.toss('bill', JX, ground - CH * .4, 10, 480, .8); F.puffs(JX, ground - CH * .2, 8, 160, .7);
  });
  on('pigeon', () => { pig.on = true; pig.t = 0; sfx('pigeon'); G.warm(['pablo', 'pablo2'], .9); });
  on('pigeongone', () => { pig.on = false; });
  on('pigeonbuff', p => {
    pig.on = false; for (let i = 0; i < 14; i++) { const a = rand(TAU), v = rand(90, 300), q = F.p(G.t('feather'), pig.x, pig.y, Math.cos(a) * v, Math.sin(a) * v - 60, rand(.9, 1.7), rand(.5, .95)); q.g = 150; q.drag = 2.4; q.vr = rand(-7, 7); q.rot = rand(6); q.top = true; }
    const x = clamp(pig.x, W * .32, W * .68), y = Math.max(pig.y + 30, hud + 50), sz = Math.min(38, W * 1.55 / p.buff.name.length), f = F.say(p.buff.name + '!', 'gold', x + (W / 2 - x) * .7, y, sz, 2, 0, -16); f.pop = 1.9; f.rot = -.05; const g = F.say(p.cash ? '+$' + fmt(p.cash) : p.buff.text, 'white', W / 2, y + sz * .95, Math.min(24, W * 1.6 / p.buff.text.length), 2, 0, -16); g.wait = .1; f.big = g.big = true; F.sparks(pig.x, pig.y, 14, 320, 'sparkgold', .8); if (p.cash) { F.toss('bill', pig.x, pig.y, 16, 340, .8); money(8, pig.x, pig.y, 1, .3); } sfx('pigeon'); sfx('bignote', { delay: .08 }); jay.cheer = 1; shake(.2); buzz('success');
  });
  on('skill', ({ id }) => { jay.cheer = .6; punch.kick(.6); F.ring(JX, ground - CH * .5, 20, W * .8, .5); F.sparks(JX, ground - CH * .5, 16, 380, 'sparkgold', .7); if (id === 'miracle') for (let i = 0; i < potN; i++) F.sparks(pots[i].x, potY - 80 * potS, 6, 160, 'sparkgold', .6); });
  on('buy', p => {
    if (p.kind === 'pot') { const q = pots[p.i]; if (p.first) { q.drop = 1; warm(); } q.sq.kick(7); q.flash = .14; F.sparks(q.x, potY - 50 * potS, 6, 170, 'sparkgold', .5); F.say(p.first ? 'NEW!' : 'LV UP!', 'cyan', q.x, potY - 120 * potS, 16, .7, 0, -36); }
    else if (p.kind === 'jay') { jay.sq.kick(7); jay.glow = .18; F.ring(JX, ground - CH * .1, 10, CH * .5, .4); F.sparks(JX, ground - CH * .5, 8, 220, 'sparkgold', .6); }
    else if (p.kind === 'crew') { const c = crew[p.i]; if (!p.first) { c.sq.kick(8); F.sparks(c.x, c.y - CH * .3, 6, 160, 'sparkgold', .5); } }
    else if (p.kind === 'auto') { const q = pots[p.i]; q.sq.kick(8); F.say('HIRED!', 'cyan', q.x, potY - 120 * potS, 18, .9, 0, -36); F.sparks(q.x, potY - 50 * potS, 10, 190, 'sparkgold', .6); }
    else if (p.kind === 'hideout') { homeT = 0; homeSq.kick(-9); jay.cheer = 1.6; F.puffs(W * .22, ground - CH * .3, 18, 260, 1); F.confetti(W * .5, ground - CH * .6, 40, 560); shake(.6); layoutPots(); warm(); }
    else if (p.kind === 'up') { jay.glow = .15; F.sparks(JX, ground - CH * .6, 10, 260, 'sparkgold', .6); }
  });
  on('milestone', p => { const jayish = p.kind === 'jay', q = pots[p.i], x = jayish ? JX : p.kind === 'pot' ? q.x : crew[p.i].x || JX, y = p.kind === 'pot' ? potY - 90 * potS : ground - CH * .6; jay.cheer = 1.2; F.ring(x, y, 10, CH, .5).top = true; F.confetti(x, y, 24, 420); F.say('x' + p.mult + ' OUTPUT!', 'gold', clamp(x, 80, W - 80), y - 26, 26, 1.3, 0, -34).pop = 1.8; shake(.25); });
  on('gear', () => { jay.sq.kick(7); F.sparks(JX, ground - CH * .6, 10, 230, 'sparkgold', .6); });
  on('dump', p => { money(12, pots[Math.min(p.i, potN - 1)].x, potY, 1, 0); });
  on('prestige', () => { people.length = queue.length = 0; cur = null; boss.on = cop.on = pig.on = false; F.clear(); layoutPots(); });
  const homeSq = new Spring(260, 10); let homeT = 9;

  // ---- input ------------------------------------------------------------------------------------
  const fingers = new Map();
  const slotAt = x => clamp(Math.floor((x - (W / 2 - potN * slotW / 2)) / slotW), 0, potN - 1), inSlots = x => Math.abs(x - W / 2) <= potN * slotW / 2 + 12;
  function streetTap(x, y) {
    idle = 0; if (pig.on && s.pigeonGone && Math.abs(x - pig.x) < 54 && Math.abs(y - pig.y) < 48) { game.pigeonTap(); return; }
    tapX = x; tapY = y; const r = F.ring(x, y, 5, 27, .26), heat = s.fever > 0 ? 1 : s.hype; r.top = true; r.a = .6; F.sparks(x, y, 3 + (heat * 3 | 0), 130, heat > .5 ? 'sparkgold' : 'spark', .42);
    const res = game.tap();
    if (res?.ok) { combo++; comboT = 1.1; for (const w of WORDS) if (combo === w[0] && now > quietTo) { const f = F.say(w[1], w[2], W * .4, ground - CH * 1.02, clamp(CH * .2, 26, 40), 1.1, 0, -30); f.rot = -.08; f.pop = 1.9; f.wave = .05; sfx('combo', { combo: Math.min(1, combo / 150) }); } }
    else if (res?.reason === 'hidden') { jay.box.kick(rand() < .5 ? 1.6 : -1.6); if (every('shh', .5)) F.say('SHHH!', 'cream', JX + CH * .2, ground - CH * .8, 22, .7, 0, -30); sfx('tap', { vol: .5 }); buzz('tick'); }
    else if (res?.reason === 'empty') { jay.lean.kick(rand(-1.6, 1.6)); jay.sq.kick(-3); sfx('tap'); buzz('tick'); stockOut = Math.max(stockOut, 1.5); }
  }
  function potTap(i, drag) {
    idle = 0; const q = s.pots[i], p = pots[i]; if (!q.lv) { if (!drag) { p.sq.kick(6); (stage.ui || host.ui)?.openTab?.('grow'); } return; }
    if (drag && q.on && q.t < PID[i].time) { p.sway.kick(1.2); return; } if (drag && p.full && q.on) return; game.tapPot(i);
  }
  canvas.addEventListener('pointerdown', e => {
    if (!L || e.button > 0) return; e.preventDefault(); const x = e.clientX - rectX, y = e.clientY - rectY, inPots = y >= PT - 6; try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    const f = { pots: inPots, slot: -1, x, y, held: 0, acc: 0 }; fingers.set(e.pointerId, f); if (!inPots) { streetTap(x, y); return; }
    const r = F.ring(x, y, 5, 22, .24); r.top = true; r.a = .5; if (inSlots(x)) { f.slot = slotAt(x); potTap(f.slot, false); }
  });
  canvas.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return; const x = e.clientX - rectX, y = e.clientY - rectY; if (f.pots && y > PT - 40 && inSlots(x)) { const i = slotAt(x); if (i !== f.slot) { const step = f.slot < 0 ? 0 : Math.sign(i - f.slot); let j = f.slot < 0 ? i : f.slot + step; for (; ; j += step) { potTap(j, true); if (j === i || !step) break; } f.slot = i; } } f.x = x; f.y = y;
  });
  const lift = e => fingers.delete(e.pointerId); canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('lostpointercapture', lift);
  canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  window.addEventListener('pointerdown', () => { idle = 0; }, true); window.addEventListener('blur', () => fingers.clear()); document.addEventListener('visibilitychange', () => fingers.clear());
  function holdTaps(dt) { for (const f of fingers.values()) { if (f.pots) continue; f.held += dt; if (f.held < .4 || s.cop || s.hidden) { f.acc = 0; continue; } f.acc += dt; while (f.acc >= .2) { f.acc -= .2; streetTap(f.x, f.y); } } }

  // ---- first-time hand --------------------------------------------------------------------------
  function hintTarget() {
    if (s.quest >= 6 || s.cop || boss.on || idle < 2.5) return null; const q = game.quest(); if (q.done) return null; let tip = q.tip;
    if (tip === 'grow' || tip === 'crew') { const c = q.stat === 'jay' ? game.cost('jay') : q.stat === 'crew0' ? game.cost('crew', 0) : game.cost('pot', 0); if (s.cash >= c) return null; tip = 'street'; }
    if (tip === 'street' && game.bestStock() < 0) tip = 'pot'; return tip;
  }
  let hint = null, hintA = 0;
  function drawHand(dt) {
    idle += dt; hintA = clamp(hintA + (hint ? dt * 4 : -dt * 8), 0, 1); if (hintA <= 0) return; const pot = (hint || lastHint) === 'pot'; if (hint) lastHint = hint; const b = (T * 1.6) % 1, press = b < .25 ? b / .25 : b < .45 ? 1 : 1 - (b - .45) / .55, x = pot ? pots[0].x + 4 : CX - CH * .1, y = pot ? potY - 78 * potS : ground - CH * .42, k = clamp(CH / 190, .7, 1), o = (1 - press) * 20;
    if (b > .22 && b < .7) { G.add(true); const r = (b - .22) / .48; G.put(G.t('ring'), x, y, .5, .5, r * .75, r * .75, 0, (1 - r) * hintA); G.add(false); } G.put(G.t('hand'), x + o * .7, y + o, .36, .06, k * (1 - press * .08), k * (1 - press * .08), -.28, hintA);
    G.text(pot ? (!s.pots[0].on ? 'PLANT ME!' : s.pots[0].t >= PID[0].time ? 'HARVEST!' : 'TAP TO GROW!') : 'TAP TO SELL!', 'white', clamp(x + (pot ? 0 : -10), 70, W - 70), pot ? potY - 176 * potS : ground - CH * .66, clamp(CH * .13, 18, 25), .5, hintA, -.04, 1, 1, .04, T * 7);
  }
  let lastHint = 'pot';

  // ---- frame ------------------------------------------------------------------------------------
  let slowAt = 0, perfT = 0, perfN = 0, cashAt = 0, warmAt = 0, warmI = 1;
  function frame(dt, t) {
    if (!L) return; now += dt; adapt(dt); G.pump(now < 1.5 ? 99 : 1);
    if (now >= slowAt) { slowAt = now + .1; slowTick(); hint = hintTarget(); } if (now >= cashAt) { cashAt = now + 2; readHud(); }
    if (now > 3 && now > warmAt && warmI <= kindsNow() && !G.busy) { warmAt = now + .25; G.spr('k' + warmI, cs); G.spr(HAPPY['k' + warmI], cs); warmI++; }   // trickle-load upcoming faces
    holdTaps(dt); if (hold > 0) { hold -= dt; dt *= .03; } else if (slow > 0) { slow -= dt; dt *= .32; } const v = dt; T += v; beat += v * BPM / 60;
    if (stockOut > 0) stockOut -= v; if ((comboT -= v) < 0) combo = 0; feverT += v; winT += v; homeT += v; feverIn = clamp(feverIn + (s.fever > 0 ? v * 5 : -v * 2.5), 0, 1); sirenA = clamp(sirenA + (s.cop ? v * 3 : -v * 2), 0, 1); trauma = Math.max(0, trauma - v * 1.9); punch.step(v); homeSq.step(v);
    const q = calm.matches ? 0 : trauma * trauma * 11; G.cz = 1 + Math.max(0, punch.x) * .9 + (s.fever > 0 ? .012 * pulse() : 0) + (q ? .02 : 0); G.cx = W / 2 * (1 - G.cz) + Math.sin(t * 71) * q; G.cy = SH * .6 * (1 - G.cz) + Math.sin(t * 83 + 2) * q;
    stepPeople(v); F.step(v);
    // street
    const id = place('bg_'), bg = G.spr(id, bgS); G.screen(); if (!bg) { ctx.fillStyle = '#2a1245'; ctx.fillRect(0, 0, W, H); } else { ctx.globalCompositeOperation = 'source-over'; if (feverIn < 1) G.put(bg, W / 2, ground, .5, 440 / 520, bgS, bgS, 0, 1); drawFeverBack(bg, id, v); }
    if (winT < 1.6) { G.add(true); const k = Math.hypot(W, SH) / 480; G.put(rays('raysg', '#ffd23a', '#ff8a2b'), W * .6, ground - CH * .5, .5, .5, k, k, T * .7, clamp((1.6 - winT) * 1.4, 0, .9)); G.add(false); }
    const hs = CH / 220 * 1.03, hp = place('home_'), pop = homeT < .3 ? outBack(homeT / .3) : 1; G.put(G.spr(hp, hs), W * .2, ground + 1, .5, 214 / 220, hs * pop * (1 - homeSq.x * .5), hs * pop * (1 + homeSq.x + (s.fever > 0 ? .02 * pulse() : 0)), 0, 1);
    drawLurk(); drawCrew(v);
    for (let i = queue.length - 1; i >= 0; i--) drawPerson(queue[i]);
    for (let i = 0; i < people.length; i++) { const a = people[i]; if (a !== cur && a.state !== 'wait') drawPerson(a); }
    if (cur) drawPerson(cur); drawBoss(v); drawJay(v); drawDemand(); if (stockOut > 0 && boss.on === false && cur) { /* bubble shows ? */ } drawCop(v); drawPigeon(v);
    if (priceUp && every('pup', .14)) { const p = F.p(G.t('sparkgold'), JX + rand(-CH * .3, CH * .3), ground, 0, -rand(90, 170), .8, .5); p.s1 = .1; p.vr = 3; }
    F.draw(false); feverFront(v); drawSiren();
    // pots: clip shake seams by painting over the street's lower edge
    drawPots(v); F.draw(true); F.drawText(false); F.drawText(true); drawBars(v); feverWord(); drawStamp(v); drawHand(v); booted = now > 1;
  }
  function adapt(dt) { // one-way downgrade when a phone can't keep up
    if (now < 4 || dt > .2 || stage.stats.lite) return; perfT += dt; perfN++; if (perfT < 2) return; const avg = perfT / perfN; perfT = perfN = 0; if (avg > .022) { stage.stats.lite = true; F.limit = 130; const d = Math.min(1.5, G.dpr); if (d < G.dpr) { G.dpr = d; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); } }
  }

  // Extra bursts for the UI. kind: cash coins confetti stars hearts leaves smoke
  function burst(kind, x, y, o = {}) {
    if (!L) return; const n = o.n || 14, sp = o.speed || 360;
    if (kind === 'cash') { F.toss('bill', x, y, n, sp, .8); F.toss('coin', x, y, n >> 1, sp, .8); if (o.fly !== false) money(Math.min(10, n), x, y, 1, .2); } else if (kind === 'coins') F.toss('coin', x, y, n, sp, .8); else if (kind === 'hearts') F.toss('heart', x, y, n, sp, .7); else if (kind === 'leaves') F.toss('leaf', x, y, n, sp, .8);
    else if (kind === 'smoke') F.puffs(x, y, n, sp * .5, .7); else if (kind === 'stars') F.sparks(x, y, n, sp, 'sparkgold', .8); else F.confetti(x, y, n * 2, sp * 1.2);
  }

  G.setFont('"StageLilita","Lilita One",Impact,sans-serif');
  try { new FontFace('StageLilita', `url(${new URL('../fonts/lilita-one-latin-400-normal.woff2', import.meta.url)})`).load().then(f => { document.fonts.add(f); G.setFont('"StageLilita","Lilita One",Impact,sans-serif'); }).catch(() => {}); } catch { /* old WebView */ }
  stage.G = G; stage.F = F; stage.probe = () => pig; stage.potPos = i => ({ x: pots[i].x, y: potY - 60 * potS });
  return stage;
}
