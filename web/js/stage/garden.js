// The plants: the two-slot hotbar under the street, and the grow room the panel slides off. Owns their layout, life, effects and gestures.
// Layers for particles and text: 2 = hotbar, 3 = grow room (each is drawn with its own camera).
import { PRODUCTS, HIDEOUTS, LAMP } from '../data.js';
import { fmt } from '../engine.js';
import { Spring, INK, clamp, lerp, rand, outBack, outCubic } from './gfx.js';
import { createPlantMods } from './plantmods.js';
import { createLamps } from './lamp.js';

const TAU = Math.PI * 2, BAR = 2, ROOM = 3;
const PID = PRODUCTS.map((p, i) => ({ bag: 'bag_' + p.id, pot: 'pot_' + p.id, st: [1, 2, 3, 4].map(k => `${p.id}_${k}`), time: p.time, name: p.name, i }));
const LIGHT = ['#c8ff5a', '#4dff7a', '#b07aff', '#fff04a', '#ff5fd0', '#5fe0ff', '#4dffb0', '#ffc21a'];
const LAMPS = { box: 'bulb', bench: 'bulb', motel: 'bulb', apartment: 'bulb', trap: 'tube', growhouse: 'tube', warehouse: 'tube', mansion: 'gold', island: 'tiki' };
const DISCO = ['#ff5fd0', '#5fe0ff', '#ffe04a', '#8a6bff'];
const NEEDS = PRODUCTS.map((_, i) => HIDEOUTS.find(h => h.pots > i)), SHORT = h => h.id.toUpperCase();
// Cut-outs that move on their own, in sprite units (120 x 140). `hole` is removed from the body; `part` overlaps it a little so no seam shows.
const CUTS = {
  1: [{ under: true, px: 40, py: 48, hole: [22, 6, 48, 6, 50, 33, 40, 39, 34, 52, 22, 52] }, { under: true, px: 80, py: 48, hole: [98, 6, 72, 6, 70, 33, 80, 39, 86, 52, 98, 52] }, { under: true, px: 94, py: 130, hole: [107, 82, 124, 82, 124, 140, 88, 140, 90, 133, 104, 126] }],
  3: [{ px: 86, py: 52, hole: [20, 4, 100, 4, 100, 50, 86, 59, 60, 62, 34, 59, 20, 50] }],
  6: [{ px: 26, py: 58, hole: [0, 10, 37, 10, 36, 45, 0, 45] }, { px: 94, py: 58, hole: [120, 10, 83, 10, 84, 45, 120, 45] }, { px: 56, py: 134, hole: [0, 84, 38, 84, 42, 112, 55, 126, 55, 140, 0, 140] }, { px: 64, py: 134, hole: [120, 84, 82, 84, 78, 112, 65, 126, 65, 140, 120, 140] }]
};
const PIPES = { box: '#7a6478', bench: '#5f8a64', motel: '#5f8a94', apartment: '#a8705c', trap: '#8a7a5a', growhouse: '#6fae7a', warehouse: '#5b7fb0', mansion: '#ffc21a', island: '#c98f3a' };

export function createGarden({ G, F, E, s, game, host, calm, sfx, buzz, every, icon, scene, rays }) {
  const ctx = G.ctx, pots = PID.map((d, i) => ({ i, sq: new Spring(420, 13), sway: new Spring(120, 7), cnt: new Spring(500, 16), stage: 0, flash: 0, blink: rand(1, 4), ex: 0, ey: 0, txt: '', full: false, state: 'order', label: '', can: false, bench: 0 }));
  const hot = [0, 1].map(() => ({ x: 0, y: 0, d: .5, top: 0, layer: BAR })), cell = PID.map(() => ({ x: 0, y: 0, d: .4, top: 0, layer: ROOM })), slot = [0, 1].map(() => ({ i: -1, t: 9, x: 0, y: 0, fan: false, fan2: 0, hold: 0 }));
  const cam = { z: 1, x: 0, y: 0 }, cue = { x: 0, y: 0, w: 0, h: 0, ripe: 0, sq: new Spring(320, 12) };
  let solo = true, slide = 0, xIn = 0, nudged = 0, BY = 0, W = 1, PT = 0, PH = 1, SB = 1, RT = 0, RH = 1, sh = 1, zig = false, pillH = 14, cw = 1, open = 0, lift = 0, slots = 2, offer = -1, via = 0, bgKey = '', ready = false, sparse = 1;
  const g = { pots, hot, cell, get open() { return open; } }, mods = createPlantMods({ G, E, game }); g.mods = mods;
  // Free plank beside a hotbar plant, in plant units, and which way it is (+1 right). A lone plant keeps its stock count on the right, so its things go left.
  const inward = P => solo || slide < .5 ? -1 : P === hot[0] ? 1 : -1, spare = P => (solo || slide < .5 ? P.x - 6 : W / 2 - Math.min(P.x, W - P.x) - 4) / P.d;

  // The lamp over a hotbar plant can be cranked. Off while the tall list squeezes the strip.
  const words = [], word = (i, f) => { const o = words[i], gap = o && (o.f.size + f.size) * .62; if (o && o.f !== f && o.f.on && o.f.str === o.str && Math.abs(o.f.y - f.y) < gap) f.y = o.f.y + gap; words[i] = { f, str: f.str }; }; // two words over one plant: the newer one goes below
  const lamps = g.lamps = mods.lamps = createLamps({ G, F, E, s, game, sfx, buzz, every, word, at: i => { const k = barSlot(i); return k >= 0 && lift < .1 && !solo ? hot[k] : null; }, fx: (i, fn) => { const k = barSlot(i); if (k >= 0) onLayer(hot[k], fn); }, shown: () => ready && (host.ui?.open?.('crank') ?? game.has('crank')) });

  // ---- layout -----------------------------------------------------------------------------------
  g.layout = () => {
    const L = E.L; W = L.w; PT = L.potsTop; PH = L.potsH; SB = PT + PH; RT = L.roomTop; RH = L.roomH; sh = Math.max(W / 480, PH / 150);
    const pad = L.shape && !L.shape.panel ? L.insets?.bottom || 0 : 0; BY = SB - pad - Math.round(13 * sh); // plank the pots stand on
    solo = !game.has('seeds'); const d2 = Math.min((BY - PT - 3) / 184, W * .3 / 114), d1 = Math.min((BY - PT - 4) / 184, W * .62 / 114); xIn = Math.max(57 * d2 + 6, W * .185); if (slide > 0 && solo) slide = 0; seat(d1, d2);
    cw = W / 4; const rh = RH / 2, dg = Math.min((cw - 6) / 114, (rh - 24) / 184); zig = dg < .4; pillH = zig ? 12 : 14;
    if (!zig) for (let i = 0; i < 8; i++) Object.assign(cell[i], { x: (i % 4 + .5) * cw, y: RT + rh * (i < 4 ? 1 : 2) - 18, d: dg, top: RT + rh * (i < 4 ? 0 : 1) + 3 });
    else { // short phones: one zigzag row, alternate plants a step back
      const y0 = RH * .67, y1 = RH - 15, dz = Math.min(W / 8 * 1.5 / 114, (y0 - 5) / 184); for (let i = 0; i < 8; i++) Object.assign(cell[i], { x: (i + .5) * W / 8, y: RT + (i % 2 ? y1 : y0), d: dz, top: RT + 2 });
    }
    cue.h = E.small ? 13 : 15; cue.y = SB - (E.small ? 14 : 17); bgKey = ''; ready = true;
  };
  // One plant sits in the middle until there are seeds for a second; then it slides over.
  let dBig = .5, dTwo = .5; function seat(d1 = dBig, d2 = dTwo) { dBig = d1; dTwo = d2; const e = solo ? 0 : outCubic(slide), d = lerp(d1, d2, e); Object.assign(hot[0], { x: lerp(W / 2, xIn, e), y: BY, d, top: PT + 1 }); Object.assign(hot[1], { x: W - xIn, y: BY, d: d2, top: PT + 1 }); }
  g.warm = () => { for (let i = 0; i < 8; i++) { if (s.pots[i].lv) { const d = s.hot.includes(i) ? hot[0].d : cell[0].d; G.warm(PID[i].st, d); G.spr(PID[i].pot, d); G.spr(PID[i].bag, .36); mods.warm(i, d); } else if (i <= offer || open) { G.spr(PID[i].pot, cell[0].d); G.spr(PID[i].st[2], cell[0].d); } } };
  g.slow = () => {
    slots = Math.min(8, game.potSlots()); offer = -1; cue.ripe = 0; if (solo === game.has('seeds')) { solo = !solo; if (!ready || E.T < 1.2) slide = 1; seat(); }
    for (let i = 0; i < 8; i++) {
      const p = pots[i], q = s.pots[i]; if (q.lv) { p.full = s.stock[i] >= game.stashCap(i) - 1; p.state = 'own'; p.txt = p.full ? 'FULL' : fmt(Math.floor(s.stock[i] + 1e-6), zig ? 2 : 3); if (!s.hot.includes(i) && !p.full && q.on && q.t >= PID[i].time) cue.ripe++; continue; }
      const c = game.cost('pot', i, 1); p.state = i >= slots ? 'lock' : i && !s.pots[i - 1].lv ? 'order' : 'buy'; p.can = p.state === 'buy' && s.cash >= c; p.label = p.state === 'buy' ? '$' + fmt(c) : p.state === 'lock' ? SHORT(NEEDS[i] || HIDEOUTS.at(-1)) : '???'; if (p.state === 'buy' && game.has('seeds')) offer = i;
    }
    for (let k = 0; k < 2; k++) if (slot[k].i !== s.hot[k]) slot[k].i = s.hot[k];
  };
  const barSlot = i => s.pots[s.hot[0]].lv || s.hot[0] === i ? s.hot.indexOf(i) : -1;
  // Where effects for plant i belong right now: the spot that was touched, else its hotbar slot, else the open room. Null = not on screen.
  function at(i) { const k = barSlot(i); return via === ROOM && open > 0 ? cell[i] : k >= 0 ? hot[k] : open > .4 ? cell[i] : null; }
  g.at = i => at(i) || (open > 0 ? cell[i] : hot[0]);
  const onLayer = (P, fn) => { if (!P) return; const was = F.layer; F.layer = P.layer; fn(P); F.layer = was; };
  g.fx = (i, fn) => onLayer(at(i), fn);
  g.bagAt = i => { const k = barSlot(i); if (k < 0) return { x: W / 2, y: PT + PH * .5 }; const c = cnt(k); return { x: c.x + c.dir * 12, y: c.y }; };
  g.eachHot = fn => { for (let k = 0; k < 2; k++) if (s.pots[s.hot[k]].lv) onLayer(hot[k], P => fn(P, pots[s.hot[k]])); };

  // ---- per-frame state -----------------------------------------------------------------------------
  g.step = dt => {
    if (!solo && slide < 1) { slide = Math.min(1, E.T < 1.2 ? 1 : slide + dt / .5); seat(); } if (nudged > 0) nudged -= dt;
    const L = E.L, want = L.panel === 'down' ? 1 : 0; open = clamp(open + (want ? dt / .25 : -dt / .22), 0, 1); sparse = E.lite ? 2 : 1;
    // Tall list open: the strip rides up to sit on top of it, as long as a readable size fits under the HUD.
    const top = L.panelTop, room = top - E.hud - 6, up = L.panel === 'up' && room / PH >= .45 ? 1 : 0, z = Math.min(1, Math.max(.45, room / PH)); if (up) { cam.zz = z; cam.top = top; } lift = clamp(lift + (up ? dt / .26 : -dt / .2), 0, 1);
    const e = outCubic(lift); cam.z = lerp(1, cam.zz || 1, e); cam.y = lerp(SB, cam.top || SB, e) - SB * cam.z; cam.x = W / 2 * (1 - cam.z) + E.shake * .6;
    mods.step(dt); lamps.step(dt); cue.sq.step(dt); const wait = host.ui?.busy?.() ?? host.ui?.debug?.plants?.on; for (const q of slot) { if (q.fan && q.t <= 0 && wait && (q.hold += dt) < 3.5) continue; q.t += dt; } // let the shop's packet-opening card finish first
   
    for (let i = 0; i < 8; i++) {
      const p = pots[i], q = s.pots[i]; p.sq.step(dt); p.sway.step(dt); p.cnt.step(dt); if (p.flash > 0) p.flash -= dt; if (!q.lv) { p.stage = 0; continue; }
      const k = q.on ? q.t / PID[i].time : 0, st = !q.on ? 0 : k >= 1 ? 4 : k < .22 ? 1 : k < .6 ? 2 : 3; if (st !== p.stage) { if (st && p.stage < st) p.sq.kick(st === 4 ? 7 : 4.5); p.stage = st; }
      if ((p.blink -= dt) < -.13) p.blink = rand(1.5, 4.5);
    }
    const n = slot.find(q => q.fan && q.t >= .55); if (n) land(n);
  };

  // ---- one living plant ----------------------------------------------------------------------------
  const local = (e, x, y, sx, sy, rot) => { const p = G.dpr * G.cz, c = Math.cos(rot), n = Math.sin(rot); ctx.setTransform(c * sx * p, n * sx * p, -n * sy * p, c * sy * p, (x * G.cz + G.cx) * G.dpr, (y * G.cz + G.cy) * G.dpr); ctx.translate(-e.w * .5, -e.h * .97); ctx.globalAlpha = 1; };
  const oval = (x, y, rx, ry, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };
  const poly = (k, a) => { k.beginPath(); for (let i = 0; i < a.length; i += 2) k.lineTo(a[i], a[i + 1]); k.closePath(); };
  function cut(i, e) { // body with its moving parts removed, plus each part
    const list = CUTS[i]; if (!list || !e.res) return null; let c = cuts.get(e); if (c) return c; const id = e.id + '@' + e.res.toFixed(2);
    c = { src: e, body: G.tex(id + 'b', e.w, e.h, k => { k.drawImage(e.bmp, 0, 0, e.w, e.h); k.globalCompositeOperation = 'destination-out'; for (const q of list) { poly(k, q.hole); k.fill(); } }, e.res) };
    c.parts = list.map((q, n) => G.tex(id + n, e.w, e.h, k => { k.drawImage(e.bmp, 0, 0, e.w, e.h); k.globalCompositeOperation = 'destination-in'; poly(k, q.hole); k.lineWidth = q.under ? 7 : 1.5; k.fill(); k.globalCompositeOperation = 'source-over'; if (q.under) { k.clearRect(0, 0, e.w, e.h); poly(k, q.hole); k.stroke(); k.fill(); k.globalCompositeOperation = 'source-in'; k.drawImage(e.bmp, 0, 0, e.w, e.h); } }, e.res));
    cuts.set(e, c); return c;
  }
  const cuts = new Map(); g.flush = () => cuts.clear();
  const part = (c, i, n, rot, dy = 0) => { const q = CUTS[i][n], e = c.parts[n]; ctx.save(); ctx.translate(q.px, q.py + dy); ctx.rotate(rot); ctx.drawImage(e.bmp, -q.px, -q.py, e.w, e.h); ctx.restore(); };
  function mote(P, color, dx, dy, vy, life, size) { const p = F.p(G.glow(color), P.x + dx * P.d, P.y - dy * P.d, rand(-9, 9), vy, life, size * P.d); p.add = true; p.s1 = p.s * .4; p.a = .9; return p; }
  function life(i, P, st, ripe) { // ambient particles, one personality each
    const d = P.d, T = E.T, room = P.layer === ROOM ? 1.9 : 2.2, gate = (n, sec) => every(n + i + P.layer, sec * sparse * room); if (E.calmFx) return;
    if (ripe && gate('rs', .5)) { const f = F.p(G.t('spark'), P.x + rand(-46, 46) * d, P.y - rand(60, 170) * d, 0, -12, .55, .62 * d); f.s1 = 0; f.vr = 3; }
    if (st < 3) return;
    if (i === 2) { if (gate('a', .3)) mote(P, '#c48aff', rand(-50, 50), rand(70, 130), -16, 1.7, .16); if (gate('z', 1.5)) { const z = F.say('Z', 'violet', P.x + 30 * d, P.y - 112 * d, clamp(24 * d, 9, 17), 1.6, 26, -38); z.rot = .2; z.pop = 1; } }
    else if (i === 3) { if (gate('a', .8)) { const n = F.p(G.t('juice'), P.x + (Math.random() < .5 ? -37 : 37) * d, P.y - 72 * d, 0, 10, .5, .6 * d); n.g = 260; } if (T % 3.4 > .5 && T % 3.4 < .62 && gate('h', 1)) for (const m of [-1, 1]) { const n = F.p(G.t('puff'), P.x + m * 30 * d, P.y - 118 * d, m * 60 * d, -14, .6, .16 * d + .04); n.s1 = n.s * 2.2; n.drag = 2; n.a = .85; } }
    else if (i === 4) { if (gate('a', .5)) { const n = F.p(G.confetti(), P.x + rand(-60, 60) * d, P.y - 175 * d, rand(-8, 8), 34, 1.3, .6 * d + .2); n.tumble = 9; n.vr = 3; } }
    else if (i === 5) { if (gate('a', .26)) mote(P, '#bff4ff', rand(-58, 58), rand(0, 60), -20, 2, .13); }
    else if (i === 6) { if (gate('a', .4)) mote(P, '#4dffb0', rand(-56, 56), rand(20, 120), -14, 1.5, .17); }
    else if (i === 7) { if (gate('a', .2)) { const n = F.p(G.t('sparkgold'), P.x + rand(-54, 54) * d, P.y - rand(70, 180) * d, 0, 16, .8, .5 * d); n.s1 = 0; n.vr = 3; } if (ripe && gate('c', 2.1)) { const e = G.fx('coin'), n = F.p(e, P.x + rand(-16, 16) * d, P.y - 130 * d, rand(-46, 46), -130 * d - 30, .85, G.fxScale('coin', e) * .8 * d); n.g = 330; n.tumble = 9; } }
    else if (i === 1 && gate('a', .9)) mote(P, '#4dff7a', rand(-50, 50), rand(60, 150), -12, 1.2, .14);
  }
  function plant(i, P, fan) {
    const p = pots[i], q = s.pots[i], D = PID[i], d = P.d, x = P.x, T = E.T, B = E.beat * Math.PI, st = p.stage, ripe = st === 4, k = q.on ? clamp(q.t / D.time, 0, 1) : 0, m = st >= 3 ? 1 : .55; let y = P.y, hop = 0, sy = clamp(1 + p.sq.x, .7, 1.4), sx = clamp(1 - p.sq.x * .7, .7, 1.4), rot = p.sway.x + Math.sin(T * 1.8 + i * 1.7) * .025;
    if (i === 0) { rot += (Math.sin(T * 2.3) * .055 + Math.sin(T * 5.3) * .025) * m; sx *= 1 + .035 * Math.sin(T * 4.6) * m; sy *= 1 - .025 * Math.sin(T * 4.6) * m; }
    else if (i === 2) { const b = Math.sin(T * 1.5); sy *= 1 + .05 * b * m; sx *= 1 - .03 * b * m; rot *= .5; }
    else if (i === 3) { const h = T % 3.4; if (h < .5) sy *= 1 + .06 * Math.sin(h * Math.PI) * m; else if (h < .9) { sy *= 1 - .09 * Math.sin((h - .5) / .4 * Math.PI) * m; sx *= 1 + .07 * Math.sin((h - .5) / .4 * Math.PI) * m; } rot = p.sway.x + (h < .9 ? Math.sin(T * 40) * .012 : 0); }
    else if (i === 4) { const b = Math.abs(Math.sin(B)); hop = b * 6 * m; sy *= .95 + .08 * b; sx *= 1.04 - .06 * b; rot += Math.sin(B) * .06 * m; }
    else if (i === 5) { y -= (6 + 4 * Math.sin(T * 1.1)) * d; rot += Math.sin(T * .8) * .06; }
    else if (i === 6) rot += Math.sin(T * 1.2) * .03 * m;
    else if (i === 7) rot *= .4;
    // light first, then pot, then the plant
    G.add(true); if (i === 7 && st >= 3) G.put(rays('raysg', '#ffd23a', '#ff8a2b'), x, P.y - 100 * d, .5, .5, d * (P.layer === ROOM ? .3 : .42), d * (P.layer === ROOM ? .3 : .42), T * .35, ripe ? .7 : .35); if (fan > 0) G.put(rays('raysf', '#ff3d9a', '#35d6ff'), x, P.y - 95 * d, .5, .5, d * .62, d * .62, T * .9, fan);
    G.put(G.glow(LIGHT[i]), x, P.y - 98 * d, .5, .5, 1.5 * d, 1.65 * d, 0, ripe ? .5 + .16 * Math.sin(T * 5 + i) : solo && !st ? .4 + .15 * Math.sin(T * 3) : st ? .26 : .12);
    if (i === 4 && st >= 3) for (let n = 0; n < 4; n++) { const a = T * (.9 + n * .13) + n * 1.6; G.put(G.glow(DISCO[n]), x + Math.cos(a) * 62 * d, P.y - 92 * d + Math.sin(a * 1.4) * 62 * d, .5, .5, .3 * d, .18 * d, .5 * Math.cos(a), .85); }
    G.add(false); const lift = i === 5 ? .75 : 1; G.put(G.t('shadow'), x, P.y + 1, .5, .5, d * 1.15 * lift, d * .9 * lift, 0, .9 * lift);
    const bar = P.layer === BAR, dir = bar ? inward(P) : i % 4 < 2 ? 1 : -1, free = bar ? spare(P) : 0, one = bar && (solo || slide < .5), busy = st > 0 && !ripe && !q.dark; if (bar) lamps.behind(i, P); if (bar || !zig) mods.draw('back', i, P, bar, dir, free, busy, one); mods.draw('side', i, P, bar, dir, free, busy, one);
    G.put(G.spr(D.pot, d), x, y, .5, .943, d * sx * mods.girth(i), d * (1 + (sy - 1) * .4), i === 5 ? rot * .5 : 0, 1); mods.draw('front', i, P, bar, dir, free, busy, one); mods.draw('rim', i, P, bar, dir, free, busy, one);
    if (!st) { const b = Math.abs(Math.sin(T * 4)); if (P.layer === ROOM || E.idle > 2 && !g.hint && !solo) { G.text('PLANT', 'cash', x, y - 84 * d - b * 5, clamp(22 * d, 11, 17), .5); icon('ic_down', x, y - 66 * d - b * 5, 20 * d); } return; }
    const gs = ripe ? .92 : .8 + .12 * k, ey = y - 53 * d - hop * d - (ripe && i !== 4 && i !== 5 && i !== 2 ? Math.abs(Math.sin(T * 4.4 + i * .8)) * 3 * d : 0), e = G.spr(D.st[st - 1], d); if (!e) return;
    const ax = d * gs * sx, ay = d * gs * Math.min(sy, (ey - P.top) / (136 * d * gs)), c = ripe ? cut(i, e) : null; // never stretch behind the bar above
    local(e, x, ey, ax, ay, rot);
    if (c && i === 1) { const f = T % 2.7, tw = f < .3 ? Math.sin(f / .3 * TAU) : 0, u = (T + 1.1) % 3.7, tr = u < .24 ? Math.sin(u / .24 * TAU) : 0; part(c, 1, 0, -tw * .2); part(c, 1, 1, tr * .2); part(c, 1, 2, Math.sin(T * 2.1) * .13 + Math.max(0, Math.sin(T * .9)) ** 6 * Math.sin(T * 13) * .16); }
    if (c && i === 3) { oval(60, 60, 27, 17, INK); oval(60, 60, 23, 13, '#f4ef3f'); oval(51, 53, 6, 3, '#ffffc4'); }
    ctx.drawImage((c ? c.body : e).bmp, 0, 0, e.w, e.h);
    if (c && i === 3) { const u = (T + 2) % 6.2, h = T % 3.4, tip = u < .9 ? Math.sin(u / .9 * Math.PI) : 0, j = h > .5 && h < .9 ? Math.abs(Math.sin((h - .5) * 24)) : 0; part(c, 3, 0, tip * .3, -tip * 5 - j * 3); }
    if (c && i === 6) { const a = Math.sin(T * 1.6), b = Math.sin(T * 1.6 + 1.3); part(c, 6, 2, a * .09); part(c, 6, 3, -b * .09); part(c, 6, 0, b * .06); part(c, 6, 1, a * .06); }
    if (ripe) face(i, p, x, ey, d);
    if (p.flash > 0 && !calm.matches) { G.add(true); G.put(e, x, ey, .5, .97, ax, ay, rot, p.flash * 5); G.add(false); }
    if (i === 0 && st >= 3) flies(P, d);
    life(i, P, st, ripe);
  }
  function lids(p, x0, x1, y, rx, ry, fill) { if (p.blink > 0) return; for (const x of [x0, x1]) { oval(x, y, rx, ry, fill); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y - 2, rx * .75, .35, Math.PI - .35); ctx.stroke(); } }
  function face(i, p, x, ey, d) { // live eyes and mouths, painted in sprite units over the art
    const T = E.T; if (i === 0) { oval(50, 77.5, 7.4, 7.4, '#fff'); oval(71, 74, 6.4, 6.4, '#fff'); const a = T * 2.3 + Math.sin(T * 1.3) * 2, b = -T * 1.8 + Math.sin(T * 2.1); oval(50 + Math.cos(a) * 3.2, 77.5 + Math.sin(a) * 3.2, 3.9, 3.9, INK); oval(71 + Math.cos(b) * 2.7, 74 + Math.sin(b) * 2.7, 3.4, 3.4, INK); }
    else if (i === 1) lids(p, 46, 72, 60, 9, 12.5, '#46e03c');
    else if (i === 2) { const c = T * .33 % 1, r = c < .9 ? 6 + 10 * outCubic(c / .9) : 16 + (c - .9) * 40; if (c < .93) { const bx = 63 + r * .9, by = 95 + r * .75; oval(bx, by, r + 2.6, r + 2.6, INK); oval(bx, by, r, r, '#a9dcff'); oval(bx - r * .35, by - r * .35, r * .3, r * .3, '#fff'); } }
    else if (i === 5) lids(p, 47, 71, 77, 7, 9.5, '#4fd8ff');
    else if (i === 6) {
      const idle = E.idle > 3, gx = idle ? Math.sin(T * .7) * 200 : E.tx - x, gy = idle ? Math.sin(T * 1.1) * 60 : E.ty - (ey - 66 * d), l = Math.hypot(gx, gy) || 1, r = Math.min(7, l * .12); p.ex += (gx / l * r - p.ex) * .16; p.ey += (gy / l * r - p.ey) * .16;
      if (p.blink <= 0) { oval(60, 67.5, 25, 25, '#4fe89c'); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(60, 62, 17, .4, Math.PI - .4); ctx.stroke(); return; }
      const cx = 60.5 + p.ex, cy = 67.8 + p.ey; oval(60, 68, 21.4, 21.4, '#fffbe0'); oval(cx, cy, 14.2, 14.2, '#b13dff'); oval(cx, cy, 10.4, 10.4, '#ff5fd8'); const w = 3.6 + 1.6 * Math.sin(T * 1.9); oval(cx, cy, w, 12.6, INK); oval(cx - 5.5, cy - 6, 3.6, 3.6, '#fff'); oval(cx + 5, cy + 6, 1.8, 1.8, '#fff');
    }
  }
  function flies(P, d) { const T = E.T; G.world(); for (let n = 0; n < 2; n++) { const a = T * (2.3 + n * .7) + n * 3, x = P.x + (Math.sin(a) * 50 + Math.sin(a * 2.7) * 12) * d, y = Math.max(P.top + 4, P.y - (126 + n * 24) * d + Math.cos(a * 1.6) * 16 * d), r = clamp(3.4 * d, 1.5, 2.6), f = Math.sin(T * 60 + n) > 0 ? 1 : .4; ctx.globalAlpha = .8; oval(x - r, y - r, r * f, r * 1.2, '#fff'); oval(x + r, y - r, r * f, r * 1.2, '#fff'); ctx.globalAlpha = 1; oval(x, y, r, r * .85, INK); } }

  // ---- small widgets ------------------------------------------------------------------------------
  const box = (x, y, w, h, r, fill) => { ctx.fillStyle = fill; G.rr(x, y, w, h, r); ctx.fill(); };
  function growBar(x, y, w, h, i) {
    const p = pots[i], q = s.pots[i], k = q.on ? clamp(q.t / PID[i].time, 0, 1) : 0, ripe = k >= 1; box(x - 2.5, y - 2.5, w + 5, h + 5, h * .5 + 2, INK); box(x, y, w, h, h * .5, p.full && ripe ? '#6b1f3f' : '#4a3270');
    if (k > .02) { box(x, y, Math.max(h, w * k), h, h * .5, ripe ? p.full ? '#c03a4a' : '#f0a010' : '#3fae2a'); if (h > 8) box(x + 4, y + 1.5, Math.max(0, w * k - 8), h * .2, 1.5, '#ffffff55'); }
  }
  function price(i, x, y, h, maxW) { const p = pots[i], sz = h * .82, w = Math.min(maxW, G.measure(p.label, 'white', sz) + h * .9), b = p.can ? 1 + .05 * Math.sin(E.T * 7) : 1; x = clamp(x, w / 2 + 3, W - w / 2 - 3); G.world(); box(x - w * b / 2 - 2.5, y - h * b / 2 - 2.5, w * b + 5, h * b + 5, h * .4 + 2, INK); box(x - w * b / 2, y - h * b / 2, w * b, h * b, h * .4, p.can ? '#3fae2a' : p.state === 'lock' ? '#3a2458' : '#5b2a86'); const fit = Math.min(1, (w - 5) / G.measure(p.label, 'white', sz)); G.text(p.label, p.can ? 'white' : 'dim', x, y, sz * b * fit, .5); }
  function ghost(id, d, tint) { const e = G.spr(id, d); if (!e?.res) return null; return G.tex('gh' + id, e.w, e.h, (c, w, h) => { c.drawImage(e.bmp, 0, 0, w, h); c.globalCompositeOperation = 'source-in'; c.fillStyle = tint; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .88; c.translate(w * .5, h * .55); c.scale(.87, .87); c.translate(-w * .5, -h * .55); c.fillStyle = '#3a2266'; c.fillRect(-w, -h, w * 3, h * 3); }, e.res); }
  function packet(i) { const id = PID[i].st[3], e = G.spr(id, .5); if (!e?.res) return null; return G.tex('pk' + i, 56, 72, k => { k.fillStyle = INK; k.beginPath(); k.roundRect(1, 1, 54, 70, 6); k.fill(); k.fillStyle = '#fff3d6'; k.beginPath(); k.roundRect(5, 5, 46, 62, 3); k.fill(); k.fillStyle = PRODUCTS[i].color; k.fillRect(5, 5, 46, 12); k.fillStyle = '#ffffff66'; k.fillRect(5, 5, 46, 3); k.fillStyle = INK; for (let x = 8; x < 50; x += 6) k.fillRect(x, 11, 3, 1.6); k.fillStyle = '#2a1245'; k.beginPath(); k.roundRect(8, 20, 40, 44, 4); k.fill(); const r = k.createRadialGradient(28, 42, 2, 28, 42, 24); r.addColorStop(0, LIGHT[i] + 'cc'); r.addColorStop(1, LIGHT[i] + '00'); k.fillStyle = r; k.fillRect(8, 20, 40, 44); k.drawImage(e.bmp, 9.5, 19.5, 37, 43); }, 2 * G.res); }
  // A slot with no seed yet: dark outline of what is coming, plus its packet when it can be bought.
  function empty(i, P) {
    const p = pots[i], d = P.d, T = E.T, sy = clamp(1 + p.sq.x, .7, 1.4), a = p.state === 'buy' ? 1 : .9, b = p.can ? Math.abs(Math.sin(T * 3.6)) : 0; G.put(G.t('shadow'), P.x, P.y + 1, .5, .5, d, d * .8, 0, .6);
    G.add(true); G.put(G.glow(LIGHT[i]), P.x, P.y - 90 * d, .5, .5, 1.5 * d, 1.5 * d, 0, p.can ? .42 + .12 * Math.sin(T * 5) : p.state === 'buy' ? .28 : .15 + .05 * Math.sin(T * 1.3 + i)); G.add(false);
    G.put(ghost(PID[i].pot, d, '#9a7fd0'), P.x, P.y, .5, .943, d, d, 0, a); G.put(ghost(PID[i].st[2], d, LIGHT[i]), P.x, P.y - 53 * d, .5, .97, d * .9, d * .9 * (1 + .012 * Math.sin(T * 2 + i)), Math.sin(T * 1.4 + i) * .02, a);
    if (p.state === 'lock') icon('ic_lock', P.x, P.y - 72 * d, 58 * d, Math.sin(p.sq.x * 6) * .4, 1); else if (p.state === 'order') G.text('?', 'violet', P.x, P.y - 92 * d, 52 * d, .5, .85, p.sq.x);
    else G.put(packet(i), P.x, P.y - 78 * d - b * 6 * d, .5, .5, d * 1.16 * (2 - sy), d * 1.16 * sy, Math.sin(T * 2.2) * .06, 1);
  }

  // ---- hotbar -------------------------------------------------------------------------------------
  function useBar(on) { if (on) { bz = G.cz; bx = G.cx; by = G.cy; G.cz = cam.z; G.cx = cam.x; G.cy = cam.y; } else { G.cz = bz; G.cx = bx; G.cy = by; } } let bz = 1, bx = 0, by = 0;
  g.drawBar = v => {
    const shift = 15 * sh, sv = (PH + shift) / 150; if (lift > 0) G.put(scene('shelf_', Math.max(sh, sv)), W / 2, SB + shift, .5, 1, sh * 1.03, sv, 0, 1); // its empty shelf, seen while the panel moves
    useBar(true); const wide = Math.max(1, 1 / cam.z); if (open > 0) { ctx.save(); G.screen(); ctx.beginPath(); ctx.rect(0, 0, W, SB); ctx.clip(); } G.put(scene('shelf_', Math.max(sh, sv)), W / 2, SB + shift, .5, 1, sh * 1.03 * wide, sv, 0, 1); if (open > 0) ctx.restore();
    for (let k = 0; k < (solo ? 1 : 2); k++) {
      const q = slot[k], i = s.hot[k], own = s.pots[i].lv > 0, P = hot[k], c = cnt(k), sm = PH < 112;
      if (own) {
        if (q.fan && q.t < .55) flight(q, P, i); else plant(i, P, q.fan2 > 0 ? Math.min(1, q.fan2 -= v) : 0); lamps.shade(i, P);
        const p = pots[i], z = 1 + p.cnt.x * .5, ts = sm ? 15 : clamp(PH * .14, 17, 21); G.world(); const bw = clamp(92 * P.d, 50, 130), bh = clamp(6 * P.d + 2, 5, 9); if (s.pots[i].on || !solo) growBar(P.x - bw / 2, P.y + 3, bw, bh, i);
        if (game.has('cash') && (game.has('grow') || s.stock[i] >= 1)) { const iw = ts * 1.25, fs = p.full ? ts * .8 : ts, tw = G.measure(p.txt, 'white', fs), x0 = c.dir > 0 ? c.x : c.x - iw - tw - 3; icon(PID[i].bag, x0 + iw * .5, c.y, iw * 1.15 * z); G.text(p.txt, p.full ? 'red' : 'white', x0 + iw + 3, c.y, fs * z, 0); }
      } else if (offer >= 0 && k === 1) { empty(offer, P); price(offer, c.dir > 0 ? c.x + 24 : c.x - 24, c.y, sm ? 15 : 18, W * .24); }
    }
    if (game.has('room')) drawCue(); if (lift < .1 && !solo) for (const i of s.hot) if (s.pots[i].lv) lamps.over(i, hot[barSlot(i)]); F.draw(BAR); F.drawText(BAR); if (lift < .1) lamps.hint(); useBar(false);
  };
  // Stock count: beside the pot, on the side facing the middle.
  const cntAt = { x: 0, y: 0, dir: 1 }; function cnt(k) { const P = hot[k], big = solo || slide < .5; cntAt.dir = k ? -1 : 1; cntAt.x = P.x + cntAt.dir * (big ? 62 : 54) * P.d; cntAt.y = big ? P.y - 34 * P.d : PT + PH * .4; return cntAt; }
  // Somebody tapped the street with nothing to sell yet: look at the can!
  g.nudge = () => { if (nudged > 0) return; nudged = .4; const p = pots[s.hot[0]]; p.sq.kick(6); p.flash = .1; };
  g.opened = id => { if (id === 'room') cue.sq.kick(7); else if (hot[1]) { slide = 0; sfx('whoosh', { vol: .5 }); } };
  function flight(q, P, i) { // seed packet swoops in, plant lands in the slot
    if (q.t <= 0) return; const u = q.t / .55, e = u * u * (3 - 2 * u), x = lerp(q.x, P.x, e), y = lerp(q.y, P.y - 60 * P.d, e) - Math.sin(u * Math.PI) * PH * .3, k = P.d * (1.4 + (1 - u) * 1.2) * Math.min(1, u * 8); G.add(true); G.put(G.glow(LIGHT[i]), x, y, .5, .5, k, k, 0, .8); G.add(false); G.put(packet(i), x, y, .5, .5, k, k, u * TAU * 1.5, 1); if (every('trail', .025)) { const was = F.layer; F.layer = BAR; F.sparks(x, y, 1, 40, 'sparkgold', .5); F.layer = was; }
  }
  function land(q) {
    q.fan = false; q.fan2 = 2; const k = slot.indexOf(q), P = hot[k], i = s.hot[k], p = pots[i]; p.sq.kick(-11); p.flash = .16;
    onLayer(P, () => { F.puffs(P.x, P.y - 4, 6, 150, .5); F.ring(P.x, P.y - 80 * P.d, 10, PH * .7, .4); F.confetti(P.x, P.y - 90 * P.d, 8, 300); F.sparks(P.x, P.y - 90 * P.d, 6, 230, 'sparkgold', .7); const f = F.say('NEW SEED!', 'gold', clamp(P.x, 56, W - 56), PT + PH * .3, clamp(PH * .16, 16, 23), 1.5, 0, -8); f.pop = 2; f.rot = -.06; }); sfx('plant'); buzz('medium');
  }
  function drawCue() { // small label on the shelf edge, with a dot when something in there wants picking
    const down = E.L.panel === 'down', n = cue.ripe && !down, h = cue.h, str = 'GROW ROOM', ts = h * .82, tw = G.measure(str, 'cream', ts), w = tw + h * 2, b = (n ? Math.abs(Math.sin(E.T * 3.2)) * 2 : 0) + cue.sq.x * 14, x = W / 2 - w / 2, y = cue.y - b; cue.x = W / 2; cue.w = w; G.world();
    ctx.globalAlpha = .72; box(x, y - h * .62, w, h * 1.24, 5, INK); ctx.globalAlpha = 1; G.text(str, n ? 'gold' : 'cream', x + h * .45, y, ts, 0); G.world();
    const ax = x + w - h * .75, a = h * .26, dir = down ? -1 : 1; ctx.fillStyle = n ? '#ffc21a' : '#fff3d6'; ctx.beginPath(); ctx.moveTo(ax - a, y - a * .7 * dir); ctx.lineTo(ax + a, y - a * .7 * dir); ctx.lineTo(ax, y + a * .9 * dir); ctx.fill();
  }

  // ---- grow room -----------------------------------------------------------------------------------
  function scenery() { // whole room baked once per hideout and set of plants: walls, ledges, pipes, lamps and their light
    const src = scene('shelf_', sh), hid = HIDEOUTS[s.hideout].id; let mask = 0; for (let i = 0; i < 8; i++) if (s.pots[i].lv) mask |= 1 << i; if (!src?.res) return bgKey ? G.tex(bgKey, 1, 1, () => {}) : null; const key = 'room' + src.id + mask; if (key !== bgKey && bgKey) G.drop(bgKey); bgKey = key;
    return G.tex(key, W, RH, k => {
      const r = src.res, aw = 480 * sh * 1.05, ax = (W - aw) / 2, slice = (y0, y1, y, h) => k.drawImage(src.bmp, 0, y0 * r, src.bmp.width, (y1 - y0) * r, ax, y, aw, h + .5), rows = zig ? [cell[0].y - RT + 13, RH] : [RH / 2, RH], pipe = PIPES[hid] || '#8a93b8'; let top = 0;
      for (let n = 0; n < 2; n++) { const bot = rows[n], lh = zig ? (n ? 26 : 17) : 30; slice(24, 100, top, bot - lh - top); slice(104, 150, bot - lh, lh); const g1 = k.createLinearGradient(0, top, 0, bot - lh); g1.addColorStop(0, '#12062ae0'); g1.addColorStop(.35, '#12062a88'); g1.addColorStop(1, '#12062a66'); k.fillStyle = g1; k.fillRect(0, top, W, bot - lh - top); k.fillStyle = '#12062a55'; k.fillRect(0, bot - lh, W, lh); k.fillStyle = INK; k.fillRect(0, bot - lh - 1.5, W, 3); if (n === 0) k.fillRect(0, bot - 2, W, 4); top = bot; }
      const tube = (y, h) => { k.fillStyle = INK; k.fillRect(0, y - 2, W, h + 4); k.fillStyle = pipe; k.fillRect(0, y, W, h); k.fillStyle = '#ffffff55'; k.fillRect(0, y + 1, W, h * .25); k.fillStyle = '#00000033'; k.fillRect(0, y + h * .65, W, h * .35); for (let x = W * .125; x < W; x += W * .25) { k.fillStyle = INK; k.fillRect(x - 6, y - 3.5, 12, h + 7); k.fillStyle = pipe; k.fillRect(x - 4, y - 1.5, 8, h + 3); } };
      tube(4, zig ? 4 : 5); if (!zig) tube(RH / 2 + 5, 4);
      const kind = LAMPS[hid] || 'tube';
      for (let i = 0; i < 8; i++) {
        const P = cell[i], x = P.x, y0 = zig || i < 4 ? 6 : RH / 2 + 7, base = P.y - RT, on = mask >> i & 1, c = LIGHT[i], z = zig ? .62 : clamp(W / 412, .8, 1.15), hw = 20 * z, ly = y0 + (kind === 'tube' ? 3 : 7) * z;
        if (on) { k.globalCompositeOperation = 'lighter'; const g2 = k.createLinearGradient(0, ly, 0, base); g2.addColorStop(0, c + '9a'); g2.addColorStop(1, c + '12'); k.fillStyle = g2; k.beginPath(); k.moveTo(x - hw * .7, ly + 6); k.lineTo(x + hw * .7, ly + 6); k.lineTo(x + 58 * P.d, base); k.lineTo(x - 58 * P.d, base); k.fill(); const g3 = k.createRadialGradient(x, base, 2, x, base, 62 * P.d); g3.addColorStop(0, c + '88'); g3.addColorStop(1, c + '00'); k.fillStyle = g3; k.save(); k.translate(0, base * .76); k.scale(1, .24); k.fillRect(x - 70 * P.d, base - 70 * P.d, 140 * P.d, 140 * P.d); k.restore(); k.globalCompositeOperation = 'source-over'; }
        k.strokeStyle = INK; k.lineWidth = 2.5; k.beginPath(); k.moveTo(x - (kind === 'tube' ? hw * .6 : 0), y0); k.lineTo(x - (kind === 'tube' ? hw * .6 : 0), ly); if (kind === 'tube') { k.moveTo(x + hw * .6, y0); k.lineTo(x + hw * .6, ly); } k.stroke(); k.lineWidth = 3;
        const lit = on ? c : '#4a3a66'; if (kind === 'tube') { k.fillStyle = '#e8eef8'; k.beginPath(); k.moveTo(x - hw * .7, ly); k.lineTo(x + hw * .7, ly); k.lineTo(x + hw, ly + 7 * z); k.lineTo(x - hw, ly + 7 * z); k.closePath(); k.stroke(); k.fill(); k.fillStyle = INK; k.fillRect(x - hw, ly + 6 * z, hw * 2, 5 * z); k.fillStyle = lit; k.fillRect(x - hw + 2, ly + 7 * z, hw * 2 - 4, 3 * z); }
        else { const col = kind === 'gold' ? '#ffc21a' : kind === 'tiki' ? '#c97a2a' : '#8a93b8', R = 6.5 * z; k.fillStyle = col; k.beginPath(); k.moveTo(x - 4 * z, ly - 2); k.lineTo(x + 4 * z, ly - 2); k.lineTo(x + (kind === 'bulb' ? 6 : 13) * z, ly + 5 * z); k.lineTo(x - (kind === 'bulb' ? 6 : 13) * z, ly + 5 * z); k.closePath(); k.stroke(); k.fill(); k.beginPath(); k.arc(x, ly + 9 * z, R, 0, TAU); k.stroke(); k.fillStyle = lit; k.fill(); if (on) { k.fillStyle = '#fffbe0'; k.beginPath(); k.arc(x - 1, ly + 8 * z, R * .5, 0, TAU); k.fill(); } }
      }
    }, G.res);
  }
  let tease = -1; // the one empty spot worth showing: whatever comes next
  g.drawRoom = () => {
    tease = s.pots.findIndex(p => !p.lv);
    G.screen(); ctx.fillStyle = INK; if (open <= 0) { ctx.fillRect(0, SB - 1, W, 20); return; } ctx.fillRect(0, SB - 1, W, RH + 2);
    const e = outCubic(open), z0 = G.cz, x0 = G.cx, y0 = G.cy; G.cz = 1; G.cx = 0; G.cy = (e - 1) * 34; G.put(scenery(), 0, RT, 0, 0, 1, 1, 0, 1); mist(0);
    for (let n = 0; n < 8; n++) { const i = zig ? (n < 4 ? n * 2 : n * 2 - 7) : n; if (s.pots[i].lv) { plant(i, cell[i], 0); lamps.shade(i, cell[i]); } else if (i === tease) empty(i, cell[i]); if (zig && n === 3 || n === 7) for (let j = zig && n === 7 ? 4 : 0; j <= n; j++) tag(zig ? (j < 4 ? j * 2 : j * 2 - 7) : j); }
    if (zig) for (let i = 0; i < 8; i += 2) if (!s.pots[i].lv) tag(i);
    mist(1); F.draw(ROOM); F.drawText(ROOM); if (e < 1) { G.screen(); ctx.globalAlpha = (1 - e) * .8; ctx.fillStyle = INK; ctx.fillRect(0, SB, W, RH); } G.cz = z0; G.cx = x0; G.cy = y0; ctx.globalAlpha = 1;
  };
  function mist(front) { if (E.lite && !front) return; G.add(true); const y = RT + RH * (front ? .97 : zig ? .6 : .5), c = G.glow('#8fb8ff'); for (let n = 0; n < 2; n++) G.put(c, W * (.5 + .55 * Math.sin(E.T * (.13 + n * .05) + n * 2.6 + front)), y, .5, .5, W / 150, RH / 620, 0, .2); G.add(false); }
  function tag(i) { // stock pill on the ledge, hotbar star, robot badge
    if (!s.pots[i].lv) { if (i === tease) price(i, cell[i].x, cell[i].y + 9, pillH - 1, zig ? W / 8 + 5 : cw - 8); return; } const P = cell[i], p = pots[i], w = zig ? W / 4 - 104 * P.d : Math.min(cw - 10, 92), pw = zig ? clamp(w, 32, 48) : w, h = pillH - 1, y = P.y + 3, z = 1 + p.cnt.x * .5, ts = h * .92, iw = zig ? 0 : ts * 1.3; G.world(); growBar(P.x - pw / 2, y, pw, h, i); const tw = G.measure(p.txt, 'white', ts), x0 = P.x - (tw + iw) / 2; if (iw) icon(PID[i].bag, x0 + iw * .42, y + h / 2, iw * 1.25 * z); G.text(p.txt, p.full ? 'red' : 'white', x0 + iw + tw / 2, y + h / 2, ts * z, .5);
    const r = zig ? 8 : 10; if (s.hot.includes(i)) { const tx = Math.max(r + 2, P.x - 43 * P.d), ty = P.y - 22 * P.d; G.world(); oval(tx, ty, r + 1, r + 1, INK); oval(tx, ty, r - 1, r - 1, '#e0243c'); icon('ic_star', tx, ty, r * 1.6, Math.sin(E.T * 3) * .15); } if (s.pots[i].auto && zig) icon('ic_auto', P.x + 42 * P.d, P.y - 20 * P.d, 17, E.T * 1.2);
  }

  // ---- gestures -------------------------------------------------------------------------------------
  // A touch only acts once the finger lifts without having travelled, so swipes never grow or harvest by accident.
  const holds = new Set();
  g.zone = (x, y) => { const Y = (y - cam.y) / cam.z; if (lift > .5) return Y >= PT - 4 && Y < SB + 4 ? BAR : 0; if (y < PT - 6 && lamps.hit(x, y) < 0) { lamps.touched(x, y); return 0; } return y < SB ? BAR : open > .5 ? ROOM : 0; };
  g.down = (x, y, zone) => { const f = { zone, x, y, lx: x, ly: y, mode: '', done: false, hit: new Set(), lamp: zone === BAR && lift < .1 ? lamps.hit(x, y) : -1 }; holds.add(f); if (zone === BAR && f.lamp < 0) lamps.touched(x, y); const P = pick(f, x, y); if (P >= 0 && f.lamp < 0) pots[P].sq.kick(-1.6); return f; };
  const nearest = (x, y) => { let b = 0, m = 1e9; for (let i = 0; i < 8; i++) { const P = cell[i], q = (x - P.x) ** 2 + ((y - (P.y - 60 * P.d)) * .8) ** 2; if (q < m) { m = q; b = i; } } return b; };
  function pick(f, x, y) { if (f.zone === ROOM) return nearest(x, y); const X = (x - cam.x) / cam.z; const i = s.hot[solo || X < W / 2 ? 0 : 1]; return s.pots[i].lv ? i : offer; }
  const setPanel = m => { host.setPanel?.(m); sfx('whoosh'); buzz('light'); }; // the panel is silent when moved from here
  function commit(f) {
    f.done = true; const { x, y } = f; if (f.lamp >= 0) return lamps.tap(f.lamp); if (f.zone === BAR) { const X = (x - cam.x) / cam.z, Y = (y - cam.y) / cam.z; if (game.has('room') && Math.abs(X - cue.x) < cue.w / 2 + 8 && Y > cue.y - 17) { cue.sq.kick(5); setPanel(E.L.panel === 'down' ? 'mid' : 'down'); return; } }
    const i = pick(f, x, y); if (i < 0) return; const was = F.layer; F.layer = f.zone; const X = f.zone === BAR ? (x - cam.x) / cam.z : x, Y = f.zone === BAR ? (y - cam.y) / cam.z : y, r = F.ring(X, Y, 5, 20, .2); r.a = .3; via = f.zone; tap(i, f.zone); via = 0; F.layer = was;
  }
  function tap(i, zone) {
    const p = pots[i], q = s.pots[i]; if (!q.lv) {
      if (zone === ROOM && i !== s.pots.findIndex(p => !p.lv)) return;
      p.sq.kick(6); if (p.can) { game.buy('pot', i); return; } sfx('nocash', { vol: .5 }); if (p.state === 'buy') { if (zone === BAR) host.ui?.openTab?.('grow'); } const P = zone === ROOM ? cell[i] : g.at(i); F.say(p.state === 'lock' ? 'MOVE TO THE ' + p.label : p.state === 'order' ? 'NOT YET!' : 'NEED ' + p.label, 'red', clamp(P.x, 78, W - 78), P.y - 100 * P.d, 14, 1, 0, -14); return;
    }
    if (game.tapPot(i) === 'slow') { const P = cell[i]; if (every('slowsay', .5)) F.say('TOP 2 GROW FAST!', 'cyan', clamp(P.x, 66, W - 66), P.y - 110 * P.d, 14, 1, 0, -14); if (host.ui?.pickHotbar) host.ui.pickHotbar(i); else game.setHot((PRODUCTS[s.hot[0]].value * !!s.pots[s.hot[0]].lv) <= (PRODUCTS[s.hot[1]].value * !!s.pots[s.hot[1]].lv) ? 0 : 1, i); }
  }
  function reap(f, x, y) { const i = pick(f, x, y); if (i < 0 || f.hit.has(i)) return; f.hit.add(i); const q = s.pots[i]; if (!q.lv || !q.on) return; if (q.t < PID[i].time || pots[i].full) { pots[i].sway.kick(1.2); return; } via = f.zone; game.tapPot(i); via = 0; }
  g.move = (f, x, y) => {
    const dx = x - f.x, dy = y - f.y; if (!f.done && !f.mode) { if (Math.abs(dy) > 24 && Math.abs(dy) > Math.abs(dx) * 1.2) f.mode = 'v'; else if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) f.mode = 'h'; if (f.mode === 'v') { f.done = true; const P = E.L.panel; if (dy > 0) { if (P === 'mid' && game.has('room')) setPanel('down'); else if (P === 'up') setPanel('mid'); } else if (P === 'down') setPanel('mid'); } else if (f.mode === 'h') reap(f, f.x, f.y); }
    if (f.mode === 'h') { const n = Math.max(1, Math.ceil(Math.hypot(x - f.lx, y - f.ly) / 18)); for (let k = 1; k <= n; k++) reap(f, lerp(f.lx, x, k / n), lerp(f.ly, y, k / n)); } f.lx = x; f.ly = y;
  };
  g.up = f => { holds.delete(f); if (!f.done && !f.mode && !f.cancel && Math.hypot(f.lx - f.x, f.ly - f.y) < 20) commit(f); };
  g.drop = () => { for (const f of holds) f.cancel = true; holds.clear(); };

  // ---- events ---------------------------------------------------------------------------------------
  const on = (ev, fn) => game.on(ev, p => { if (ready) fn(p, pots[p?.i]); });
  on('plant', ({ i }, p) => { p.sq.kick(9); p.stage = 1; g.fx(i, P => { F.puffs(P.x, P.y - 53 * P.d, 3, 60, .3); F.toss('leaf', P.x, P.y - 53 * P.d, 2, 160, .5); }); sfx('plant'); buzz('light'); });
  on('grow', ({ i }, p) => { p.sq.kick(3.6); p.sway.kick(rand(-1.4, 1.4)); if (every('gf' + i, .22)) p.flash = .06; if (every('gd' + i, .2)) g.fx(i, P => { { const m = Math.random() < .5 ? 1 : -1, d = F.p(G.t('drop'), P.x + m * 34 * P.d, P.y - 58 * P.d, m * rand(50, 110), rand(-150, -90), rand(.3, .42), rand(.26, .38) * clamp(P.d, .8, 1.5)); d.g = 760; } }); sfx('grow', { combo: clamp(s.pots[i].t / PID[i].time, 0, 1) }); buzz('tick'); });
  on('ripe', ({ i }, p) => { p.sq.kick(8); p.flash = .16; const P = at(i); if (!P) { cue.sq.kick(4); return; } onLayer(P, () => { const y = P.y - 100 * P.d; F.ring(P.x, y, 10, 90 * P.d, .35); for (let n = 5; n-- > 0;) { const a = rand(TAU), q = F.p(G.t('sparkgold'), P.x, y, Math.cos(a) * 130, Math.sin(a) * 130, .55, .5); q.s1 = 0; q.drag = 2.5; } }); if (every('ripe', .12)) sfx('ripe'); });
  const landed = q => pots[q.arg].cnt.kick(4.5);
  on('harvest', ({ i, units, manual }, p) => {
    if (!manual) mods.picked(i); if (!manual && !every('ah' + i, .4)) return; p.sq.kick(manual ? -8 : -3); p.stage = 1; if (manual) { sfx('harvest'); buzz('light'); } else if (every('ahs', .8)) sfx('harvest', { vol: .08 });
    g.fx(i, P => {
      const bar = P.layer === BAR, d = P.d, y = P.y - 93 * d, k = s.hot.indexOf(i), shown = game.has('cash'), c = bar ? cnt(Math.max(0, k)) : null, tx = !bar ? P.x - 8 : shown ? c.x + c.dir * 12 : W * .235, ty = !bar ? P.y + 8 : shown ? c.y : PT - 70, e = G.spr(PID[i].bag, .36); // before there is a counter the bags go straight to Jay
      for (let n = manual ? 4 : 1; n-- > 0 && e;) { const b = F.arc(e, P.x + rand(-14, 14) * d, y + rand(-20, 10), tx, ty, rand(24, 56) * (manual ? 1 : .5), rand(.34, .55), .36 * clamp(d, .5, 1) * rand(.6, .95), landed, i); b.vx = rand(-90, 90) * (manual ? 1 : .4); b.vr = rand(-9, 9); b.s1 = b.s * .6; }
      if (manual) { F.toss('leaf', P.x, y, 3, 240, .55); F.sparks(P.x, y, 3, 170, 'sparkgold', .5); if (shown) { const f = F.say('+' + fmt(Math.max(1, units)), 'cash', P.x, P.y - 100 * d, clamp(30 * d, 15, 24), .55, 0, -30); f.pop = 1.4; } }
    });
  });
  on('full', ({ i }, p) => { p.sway.kick(3); p.cnt.kick(9); g.fx(i, P => F.say('STASH FULL!', 'red', clamp(P.x, 60, W - 60), P.y - 66 * P.d, 18, .8, 0, -12)); if (every('full', .25)) sfx('nocash', { vol: .7 }); });
  on('slow', (_, p) => { p.sway.kick(2.6); p.sq.kick(4); sfx('tap', { vol: .5 }); buzz('tick'); });
  on('hot', ({ slot: k, i }) => { slot[k].i = i; pots[i].sq.kick(9); pots[i].flash = .14; g.warm(); onLayer(hot[k], P => { F.puffs(P.x, P.y - 6, 4, 120, .4); F.sparks(P.x, P.y - 80 * P.d, 5, 180, 'sparkgold', .6); }); });
  on('buy', p => {
    const pi = p.kind !== 'up' ? p.i : /^u_k/.test(p.i) ? s.hot.find(i => s.pots[i].lv >= LAMP.lv) ?? -1 : /^u_p(\d)_/.exec(p.i)?.[1] - 1, news = ['pot', 'rig', 'auto', 'up'].includes(p.kind) ? mods.refresh(pi >= 0 ? pi : -1) : null; if (news && !(p.first && p.kind === 'pot')) arrive(pi, news);
    if (p.kind !== 'pot' && p.kind !== 'auto') { if (p.kind === 'hideout') { bgKey && G.drop(bgKey); bgKey = ''; g.slow(); g.warm(); } return; } const q = pots[p.i], k = s.hot.indexOf(p.i); q.sq.kick(7); q.flash = .14; g.slow();
    if (p.first && p.kind === 'pot' && k >= 0) { const c = cell[p.i], n = slot[k]; q.stage = 0; g.warm(); packet(p.i); n.t = 0; n.hold = 0; n.fan = true; n.x = W / 2; n.y = PT * .62; return; }
    g.fx(p.i, P => { if (every('lv' + p.i, .2)) F.sparks(P.x, P.y - 50 * P.d, 4, 160, 'sparkgold', .5); if (p.kind === 'auto' || every('lvs', .5)) !news && F.say(p.kind === 'auto' ? 'HIRED!' : 'LV UP!', 'cyan', P.x, P.y - 118 * P.d, 13, .5, 0, -30); });
  });
  // Something new on the plant: it springs out of nothing with a puff, and says what it is.
  function arrive(i, m) { if (!m) return; g.warm(); pots[i].sq.kick(6); g.fx(i, P => { const dir = inward(P), x = P.x + (m.at === 'side' ? dir : m.out ? mods.outer(dir, solo) : 1) * m.x * P.d, y = m.top ? P.top + (20 + (m.dy || 0)) * P.d : P.y - (m.y + (m.at === 'side' ? 30 : m.ay === 1 && m.at === 'back' ? 70 : 0)) * P.d; F.puffs(x, y, 5, 130, .4); F.ring(x, y, 6, 54 * P.d, .35); F.sparks(x, y, 7, 210, 'sparkgold', .65); const f = F.say(m.say, 'gold', clamp(P.x, 70, W - 70), P.y - 128 * P.d, clamp(26 * P.d, 14, 20), 1.1, 0, -22); f.pop = 1.6; word(i, f); }); sfx('unlock', { vol: .5 }); buzz('medium'); }
  on('prestige', () => { mods.refresh(); bgKey && G.drop(bgKey); bgKey = ''; g.slow(); g.warm(); });
  g.pos = i => { const k = barSlot(i), P = k >= 0 ? hot[k] : cell[i], y = P.y - 60 * P.d; return k >= 0 ? { x: P.x * cam.z + cam.x, y: y * cam.z + cam.y } : { x: P.x, y }; };
  g.cuePos = () => ({ x: cue.x, y: cue.y }); g.roomPos = i => ({ x: cell[i].x, y: cell[i].y - 60 * cell[i].d });
  return g;
}
