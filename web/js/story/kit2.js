// More shared pieces for the later scenes (mid.js, late.js). Builds on kit.js; see the notes at the top of that file.
//
// JAYS     mixJay('idle', 'sad')  -> id. Any body (idle offer cheer down) with any face (idle blink sell cheer shock sad smug); see art/jay.js
//          holdJay('can', 'idle')  Jay with a thing standing on his open palm: can sprout key plug note cash none
//          'mo2_tow'              Mo's bike with no back wheel (it hangs on a trailer)      'pab' 'pab2'  Pablo without the parcel (all pictures, see art/raster.js)
// DRAWING  rr(S, x, y, w, h, r, fill, lw)   poly(S, pts, fill, lw)   path2(S, d, fill, lw)   blob(S, x, y, rx, ry, fill, lw)   outlined shapes
// BITS     puffs() spray() shine() flick() steam() bang()     particle bursts, for cues
// SETS     room(S, F, o)   pane(S, t, x, y, w, h, o)
import { register, has } from '../sprites.js';
import { figure } from '../art/jay.js';
import { lerp, rand, noise, INK, TAU } from '../cutscene.js';

export const mixJay = (body, face) => figure(body, face);

const st = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const st4 = st.replace('"5"', '"4"');
// things on his palm, 60 x 78, standing on the bottom edge
const HELD = {
  key: `<g ${st4}><path d="M0 -6 L0 -44 M0 -40 h10 M0 -30 h8" stroke-width="13"/><path d="M0 -6 L0 -44 M0 -40 h10 M0 -30 h8" stroke="#ffc21a" stroke-width="5.500"/><path d="M-20 -8 H18 V20 L-1 32 L-20 20 Z" fill="#ff3d9a"/></g><path d="M-9 0 H7 L-2 20" fill="none" stroke="#fff3d6" stroke-width="5.500" stroke-linejoin="round"/>`,
  plug: `<g ${st4}><path d="M-10 -30 V-14 M6 -30 V-14" stroke="${INK}" stroke-width="9"/><path d="M-10 -30 V-14 M6 -30 V-14" stroke="#c8d0e6" stroke-width="4"/><path d="M-18 -14 H14 V8 C14 18 -18 18 -18 8 Z" fill="#4b4470"/></g>`,
  note: `<g ${st4}><path d="M-22 -26 H18 V14 H-22 Z" fill="#fffdf4"/><path d="M-22 -26 L-2 -6 L18 -26" fill="none"/></g><circle cx="-2" cy="-5" r="5" fill="#ff4545" stroke="${INK}" stroke-width="3"/>`,
  cash: `<g ${st4}><path d="M-20 -24 H16 V12 H-20 Z" fill="#8be08d"/></g><circle cx="-2" cy="-8" r="7" fill="#d5f7c9"/>`
};
register(Object.fromEntries(Object.entries(HELD).filter(([k]) => !has('held_' + k)).map(([k, g]) => ['held_' + k, { w: 60, h: 80, svg: `<g transform="translate(30 46)">${g}</g>` }])));
export const holdJay = (thing, face = 'sell') => figure('offer', face, {}, { thing });

// ---------- drawing ----------
const ink = (ctx, fill, lw) => { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); } };
export const rr = ({ ctx }, x, y, w, h, r, fill, lw = 5) => { ctx.beginPath(); if (r) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); ink(ctx, fill, lw); };
export const poly = ({ ctx }, pts, fill, lw = 5) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ink(ctx, fill, lw); };
export const blob = ({ ctx }, x, y, rx, ry, fill, lw = 5, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ink(ctx, fill, lw); };
const p2 = new Map();
export const path2 = ({ ctx }, d, fill, lw = 5, col = INK) => { if (!p2.has(d)) p2.set(d, new Path2D(d)); const p = p2.get(d); if (fill) { ctx.fillStyle = fill; ctx.fill(p); } if (lw) { ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.stroke(p); } };
// a line with an outline: cable, rope, pole, arm
export const cord = ({ ctx }, pts, w, col, ow = 9) => { for (const [lw, c] of [[w + ow, INK], [w, col]]) { ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.beginPath(); pts.forEach((p, i) => i ? p.length > 2 ? ctx.quadraticCurveTo(...p) : ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.stroke(); } };
export const at = ({ ctx }, x, y, k, rot, draw) => { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (Array.isArray(k)) ctx.scale(...k); else if (k !== 1) ctx.scale(k, k); draw(ctx); ctx.restore(); };
export const fade = (S, a, draw) => { if (a <= 0) return; S.ctx.save(); S.ctx.globalAlpha *= Math.min(1, a); draw(S.ctx); S.ctx.restore(); };

// ---------- particles (list cs_puff_dust, cs_puff_smoke, cs_twinkle in `art`) ----------
export const puffs = (S, x, y, n = 8, k = 1, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.PI + (i + .5) / n * Math.PI; S.emit('cs_puff_dust', x + Math.cos(a) * 20 * k, y, { vx: Math.cos(a) * rand(90, 190) * k, vy: Math.sin(a) * rand(20, 80) * k, drag: 4, s0: .2 * k, s1: rand(.4, .6) * k, life: rand(.4, .65), rot: rand(6), ...o }); } };
export const spray = (S, x, y, n, cols, v = 260, o = {}) => { for (let i = 0; i < n; i++) { const a = rand(TAU), q = rand(.4, 1) * v; S.emit('dot', x, y, { vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * .4, g: 700, s0: rand(.5, 1.1), life: rand(.5, .9), col: cols[i % cols.length], layer: 1, ...o }); } };
export const shine = (S, x, y, n, R, layer = 1) => { for (let i = 0; i < n; i++) { const a = rand(TAU), q = rand(.3, 1) * R; S.emit('cs_twinkle', x + Math.cos(a) * q, y + Math.sin(a) * q, { vy: -20, s0: .1, s1: rand(.4, .8), life: rand(.4, .8), delay: rand(.3), vr: 2, layer }); } };
export const flick = (S, x, y, n, col = '#ffd21f', v = 260, layer = 1) => { for (let i = 0; i < n; i++) { const a = rand(TAU), q = rand(.5, 1) * v; S.emit('line', x, y, { vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: 300, drag: 2, s0: 1.7, s1: .5, life: rand(.25, .5), col, layer }); } };
export const steam = (S, x, y, o = {}) => S.emit('cs_puff_smoke', x + rand(-8, 8), y, { vx: rand(-14, 22), vy: rand(-80, -50), s0: .16, s1: rand(.4, .62), life: rand(.9, 1.4), rot: rand(-.4, .4), vr: rand(-.6, .6), ...o });
export const party = (S, x, y, n = 20, ids = ['fx_bill', 'fx_leaf', 'fx_coin'], v = 480) => { for (let i = 0; i < n; i++) { const a = -Math.PI * rand(.05, .95), q = rand(.4, 1) * v; S.emit(ids[i % ids.length], x, y, { vx: Math.cos(a) * q * .7, vy: Math.sin(a) * q, g: 520, drag: .7, rot: rand(6), vr: rand(-7, 7), s0: .3, s1: rand(.34, .55), life: rand(1.2, 2.2), layer: 1 }); } };
// every `gap` seconds while on:  every(s, 'smoke', dt, .1, () => ...)
export const every = (s, k, dt, gap, fn) => { s[k] = (s[k] ?? 0) - dt; if (s[k] <= 0) { s[k] = gap; fn(); } };

// ---------- sets ----------
// A painted set (set_<id> in `art`, 533 x 800): the wall meets the floor on F, x = its middle. Past the picture the wall goes on
// (top rows stretched) and the floor is mirrored. o.tint: colour laid over it (multiply), o.a: how much of it,
// o.deep: floor drawn this much deeper instead of mirrored, for floors with lines that run away from you
export function scenery(S, id, F, { x = 180, tint, a = 1, deep = 1 } = {}) {
  const { ctx } = S, o = { ay: 0 }, top = F - 520; id = 'set_' + id;
  if (top > -120) { ctx.save(); ctx.beginPath(); ctx.rect(x - 300, top - 400, 600, 401); ctx.clip(); S.spr(id, x, top - 402, 1, { ay: 0, sy: 200 }); ctx.restore(); }
  if (F + 280 < S.H + 60) S.spr(id, x, F + 1078, 1, { ay: 0, sy: -1 });
  S.spr(id, x, top, 1, o);
  if (deep > 1) { ctx.save(); ctx.beginPath(); ctx.rect(x - 300, F, 600, 1400); ctx.clip(); S.spr(id, x, F - 520 * deep, 1, { ay: 0, sy: deep }); ctx.restore(); }
  if (tint && a > 0) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = a; ctx.fillStyle = tint; ctx.fillRect(x - 300, -300, 600, S.H + 700); ctx.restore(); }
}
// flat wall down to F, skirting board, floor. o: wall, wall2 (stripes), gap, floor, floor2 (boards), trim
export function room(S, F, o = {}) {
  const { ctx } = S, gap = o.gap ?? 44;
  ctx.fillStyle = o.wall || '#4aa7a0'; ctx.fillRect(-300, -300, 960, F + 300);
  if (o.wall2) { ctx.fillStyle = o.wall2; for (let i = -7; i < 15; i++) ctx.fillRect(i * gap, -300, gap / 2, F + 300); }
  if (o.dado) { ctx.fillStyle = o.dado; ctx.fillRect(-300, F - 96, 960, 96); ctx.fillStyle = INK; ctx.fillRect(-300, F - 99, 960, 5); }
  ctx.fillStyle = o.floor || '#a8623c'; ctx.fillRect(-300, F, 960, S.H + 300);
  ctx.strokeStyle = o.floor2 || '#8b4d30'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 1; i < 9; i++) { const y = F + i * i * 5 + i * 14; ctx.moveTo(-300, y); ctx.lineTo(660, y); } for (let i = 0; i < 26; i++) { const r = 1 + i % 8, y = F + r * r * 5 + r * 14, x = -260 + noise(i) * 900; ctx.moveTo(x, y); ctx.lineTo(x, y + r * 10 + 19); } ctx.stroke();
  ctx.fillStyle = o.trim || '#fff3d6'; ctx.fillRect(-300, F - 15, 960, 15); ctx.fillStyle = INK; ctx.fillRect(-300, F - 19, 960, 5); ctx.fillRect(-300, F - 2, 960, 5);
}
// window: night sky, city, optional rain on the glass. (x, y) = top left of the glass
export function pane(S, t, x, y, w, h, { rain = 0, sky = ['#1a1048', '#5b2f8e'], city = 'cs_skynight', frame = '#fff3d6', bars = true, glow, cx = 0, glass } = {}) {
  const { ctx } = S; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (!glass) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
  if (city && !glass) S.spr(city, x + w / 2 + cx, y + h + 34, .62, { ay: 1 });
  if (glow) S.glow(x + w * .8, y + h * .3, w * .8, glow, .5);
  if (rain) { ctx.strokeStyle = '#b9dcff'; ctx.lineCap = 'round'; for (let i = 0; i < 22; i++) { const q = (noise(i) + t * (.9 + noise(i + 4) * .8)) % 1.1; ctx.globalAlpha = .75 * rain; ctx.lineWidth = 2.400; ctx.beginPath(); ctx.moveTo(x + noise(i + 20) * w * 1.1 - q * 14, y + q * h); ctx.lineTo(x + noise(i + 20) * w * 1.1 - q * 14 - 3, y + q * h + 16); ctx.stroke(); }
    ctx.lineWidth = 3; for (let i = 0; i < 7; i++) { const q = (noise(i + 60) + t * .12 * (1 + noise(i))) % 1; ctx.globalAlpha = .4 * rain; ctx.beginPath(); ctx.moveTo(x + (i + .5) / 7 * w, y + q * h - 18); ctx.lineTo(x + (i + .5) / 7 * w + Math.sin(q * 20) * 2, y + q * h); ctx.stroke(); } }
  ctx.globalAlpha = .13; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + w * .16, y + h); ctx.lineTo(x + w * .56, y); ctx.lineTo(x + w * .76, y); ctx.lineTo(x + w * .36, y + h); ctx.fill();
  ctx.restore();
  if (glass) return; // the window itself is painted: only weather and shine
  for (const [lw, c] of [[17, INK], [8, frame]]) { ctx.lineJoin = 'miter'; ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.beginPath(); ctx.rect(x, y, w, h); if (bars) { ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); } ctx.stroke(); }
}
export const ironOut = (S, x, y, t, a, b) => { const k = (t - a) / (b - a); if (k > 0) S.iris(x, y, Math.max(0, 1 - k) ** 2 * S.H * .8); };
export const endFade = (S, t, a, b) => { const e = (t - a) / (b - a); if (e > 0) { S.ctx.save(); S.ctx.globalAlpha = Math.min(1, e); S.fill('#120822'); S.ctx.restore(); } };
export const pablo = (S, x, y, k, t, o = {}) => { const up = o.fly && Math.floor(t * 11) % 2; S.ext(o.fly ? up ? 'pab' : 'pab2' : 'pab2', x, y + (o.fly ? Math.sin(t * 22) * 3 : 0), k, { ax: 59 / 120, ay: 80 / 100, flip: o.flip, rot: o.rot || 0, sy: o.sy ?? 1 }); if (o.wear) at(S, x, y, [o.flip ? -k : k, k], o.rot || 0, c => { c.translate(28, -70); o.wear(c); }); };
export { lerp as mixN };
// the microwave (cs_micro, cs_micro_in, cs_plate, cs_sticker in `art`); stands on (x, y). o: k, label, lit, col, eyes
export function micro(S, x, y, { k = .5, label = '0:00', lit = 0, dead = false, col = '#5dff8a', sx = 1, sy = 1, rot = 0 } = {}) {
  at(S, x, y, [k * sx, k * sy], rot, ctx => {
    ctx.translate(-160, -204);
    S.spr('cs_micro_in', 160, 105); if (lit) { ctx.save(); ctx.globalAlpha = lit; ctx.fillStyle = '#ffb02e'; ctx.fillRect(24, 34, 192, 132); ctx.restore(); S.glow(120, 104, 120, '255,250,200', lit); }
    S.spr('cs_plate', 120, 148, 1.02); S.spr('cs_micro', 160, 105);
    if (!dead) S.text(label, 261, 41, label.length > 4 ? 18 : 23, col, 0);
    S.spr('cs_sticker', 261, 137, .37); S.text('NO FOIL', 261, 157, 9.5, INK, 0);
  });
}
export const MICRO = ['cs_micro', 'cs_micro_in', 'cs_plate', 'cs_sticker'];
// a music note that reads on dark skies
export const note = (S, x, y, k, col = '#fff3d6', rot = 0) => { if (k > .02) at(S, x, y, k, rot, () => { for (const [w, c] of [[14, INK], [5, col]]) { path2(S, 'M-8 16 V-18 L18 -24 V10', null, w, c); } blob(S, -14, 18, 8, 6, col, 4, -.3); blob(S, 12, 12, 8, 6, col, 4, -.3); }); };
// play a shot f times faster without touching its timings; also puts its cues in order, because the player walks them with an index
export const pace = (q, f = 1) => ({
  ...q, dur: q.dur / f, cues: (q.cues || []).map(([t, ...r]) => [t / f, ...r]).sort((a, b) => a[0] - b[0]),
  ...(q.tick && { tick: (S, t, s, dt) => q.tick(S, t * f, s, dt * f) }), ...(q.draw && { draw: (S, t, s) => q.draw(S, t * f, s) }), ...(q.over && { over: (S, t, s) => q.over(S, t * f, s) })
});
export const cut = (scenes, speeds = {}) => Object.fromEntries(Object.entries(scenes).map(([id, shots]) => [id, shots.map(q => pace(q, speeds[q.id] ?? speeds[id]))]));
