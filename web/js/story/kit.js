// Shared pieces for the story scenes (early.js, mid.js, late.js). Scenes are lists of shots for play() in cutscene.js.
//
// CAMERA   s.V = view(S, zoom, cx, cy, rot)     first line of draw(); then in over(): say(S, 'Hi.', ...s.V(mouthX, mouthY), t - 1)
//          path(t, [[0, a, b], [1.2, c, d]])    eased keyframes: numbers or arrays, e.g. view(S, ...path(t, [[0, [1,180,400]], [1, [2,90,300]]]))
//          tempo(1.1, [shots])                  whole scene 10% brisker
// ACTORS   actor(S, id, x, y, k, o, extra)      feet on (x, y). Any 200x260 or 260x300 character. o: rot sx sy flip alpha. extra(ctx) draws in sprite space
//          walk(S, id, x, y, k, steps, o)       paper-doll waddle; `steps` = distance / stride, so whole numbers are standing still
//          crowd(S, ids, x, y, gap, k, t, o)    a queue; each one idles on its own beat. o.steps makes them shuffle forward
//          squash(t, a)                         -> { sx, sy } ring after a landing at t = 0
//          lob(S, id, k, x0,y0,x1,y1, h, z, o)  thrown thing at progress k (0..1)
// TALK     say(S, text, tipX, tipY, t, o)       speech bubble, screen space (use in over). o: hold, dx, dy, max, size, fill. Never leaves the screen
//          card(S, t, 'KNUCKLES', 'Ash Street', o)  slam title card. o: y, col, hold. cue at +.16: S.sfx('sting'), S.shake(12)
//          word(S, 'CRACK!', x, y, t, o)        sound effect lettering. o: size, col, hold, rot
// PLACES   place(S, 'bench', y, { k, x, night })   bg_<id> filling the screen, feet line at y (list 'bg_bench' in `ext`); moonlit(S, t, y, night) adds moon, stars, windows
//          skies(S, t, G, night, dx)            drawn sky, sun/moon and skyline standing on G; night 0..1
//          bench(S, x, y, k)   tinCan(S, x, y, k, { plant: 'p1_2', rot, sx, sy })  (x, y) = where it stands
// LIGHT    wet(S, t, a, y)  rain + splashes + blue tint     sirens(S, t, a)    tint(S, col, a)    torch(S, x, y, tx, ty, r)  everything dark but the beam
import { has, register, bitmap } from '../sprites.js';
import { HEROES } from '../art/heroes.js';
import { clamp, lerp, seg, out, inn, io, back, boing, spring, noise, INK, CREAM, FONT, TAU } from '../cutscene.js';

const W = 360;

// ---------- small props that no art module has ----------
const st = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const pigeon = (wing) => `<g ${st}><path d="M34 58 L34 68 M46 58 L46 68" stroke="#ff8a4a" stroke-width="4"/><path d="M8 40 L2 52 L18 50 C26 60 48 62 58 50 C66 42 64 30 62 24 L74 20 L62 14 C58 4 42 4 40 18 C38 28 20 28 8 40 Z" fill="#8d93b5"/><path d="M58 50 C66 42 64 30 62 24 C56 28 48 28 41 22 C40 30 46 36 52 40 Z" fill="#5fc9a4" stroke="none"/>${wing}<path d="M62 14 L76 20 L62 23 Z" fill="#ffb02e" stroke-width="4"/></g><circle cx="53" cy="15" r="6" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="54.500" cy="15.500" r="2.600" fill="${INK}"/>`;
const plank = (y, h, c = '#c9803f', d = '#a35f2c') => `<rect x="22" y="${y}" width="216" height="${h}" rx="5" fill="${c}"/><path d="M26 ${y + h - 4} H234" stroke="${d}" stroke-width="5"/><path d="M36 ${y + 6} H96" stroke="#e8a868" stroke-width="3.500"/>`;
const arm = x => `<path d="M${x} 62 C${x - 4} 84 ${x + 4} 96 ${x - 2} 126 M${x} 98 H${130 + (x - 130) * .84}" fill="none" stroke="${INK}" stroke-width="15"/><path d="M${x} 62 C${x - 4} 84 ${x + 4} 96 ${x - 2} 126" fill="none" stroke="#5a6180" stroke-width="6"/><rect x="${x - 25}" y="50" width="50" height="13" rx="5" fill="#7c86a8"/>`;
export const STORY_ART = {
  st_pigeon: { w: 80, h: 72, svg: pigeon('<path d="M12 40 C24 26 40 28 46 38 C40 52 24 54 12 44 Z" fill="#6c7296"/>') },
  st_pigeon2: { w: 80, h: 72, svg: pigeon('<path d="M22 38 C6 26 4 10 8 4 C24 6 42 20 44 36 C38 46 28 44 22 38 Z" fill="#a9afce"/>') },
  st_bench: { w: 280, h: 132, svg: `<g transform="translate(10 0)" ${st}><path d="M46 6 V96 M214 6 V96" stroke="${INK}" stroke-width="14"/><path d="M46 8 V94 M214 8 V94" stroke="#5a6180" stroke-width="5"/>${plank(10, 20)}${plank(36, 20)}${plank(80, 20, '#d99150')}${arm(22)}${arm(238)}</g>` },
  // Jay's own cap, off his head
  st_hat: { w: 146, h: 80, svg: `<g transform="translate(-42 -6)">${HEROES.gear_cap ? HEROES.gear_cap.svg.replaceAll('#ff4545', '#3a3350').replaceAll('#c01f3a', '#241d38').replaceAll('#ff9a8c', '#6a628c').replaceAll('#fff3d6', '#ffc21a') : ''}</g>` }
};
register(STORY_ART);

// ---------- maths ----------
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mixes = new Map();
export const mix = (a, b, k) => {
  k = Math.round(clamp(k) * 32) / 32; const key = a + b + k;
  if (!mixes.has(key)) { const p = hex(a), q = hex(b); mixes.set(key, '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join('')); }
  return mixes.get(key);
};
export function path(t, keys, ease = io) {
  let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const [a, ...p] = keys[i], [b, ...q] = keys[i + 1] || keys[i], k = b > a ? ease(seg(t, a, b)) : 1;
  const P = Array.isArray(p[0]) ? p[0] : p, Q = Array.isArray(q[0]) ? q[0] : q, v = P.map((n, j) => lerp(n, Q[j], k));
  return v.length === 1 ? v[0] : v;
}
export function view(S, z = 1, cx = W / 2, cy = S.H / 2, rot = 0) {
  const H = S.H, c = Math.cos(rot), s = Math.sin(rot);
  S.cam(z, cx, cy, rot);
  return (x, y) => { const a = (x - cx) * z, b = (y - cy) * z; return [W / 2 + a * c - b * s, H / 2 + a * s + b * c]; };
}

// ---------- actors ----------
// a private sprite if the shot listed it in `art`, else a shared one
export const put = (S, id, x, y, k = 1, o) => S.spr(id, x, y, k, o) || S.ext(id, x, y, k, o);
const TALL = /^b\d/;
export function actor(S, id, x, y, k = 1, o = {}, extra) {
  const big = TALL.test(id), w = big ? 260 : 200, h = big ? 300 : 260, foot = h - 10;
  put(S, id, x, y, k, { ax: .5, ay: foot / h, ...o });
  if (extra) {
    const { ctx } = S; ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
    ctx.scale(k * (o.flip ? -1 : 1) * (o.sx ?? 1), k * (o.sy ?? 1)); ctx.translate(-w / 2, -foot); extra(ctx); ctx.restore();
  }
}
export function walk(S, id, x, y, k, steps, o = {}, extra) {
  const a = Math.sin(steps * Math.PI), up = Math.abs(a);
  actor(S, id, x, y - up * 9 * k, k, { ...o, rot: (o.rot || 0) + a * (Math.floor(steps) % 2 ? -.07 : .07) * (o.rock ?? 1), sy: (o.sy ?? 1) * (.985 + up * .03) }, extra);
}
export function crowd(S, ids, x, y, gap, k, t, o = {}) {
  for (let i = ids.length - 1; i >= 0; i--) {
    const b = Math.sin(t * (2.4 + noise(i) * 1.6) + i * 2);
    if (o.steps) walk(S, ids[i], x + i * gap, y + (o.dy ? o.dy(i) : 0), k, o.steps + noise(i), o);
    else actor(S, ids[i], x + i * gap, y + (o.dy ? o.dy(i) : 0), k, { ...o, sy: 1 + b * .012, rot: b * .012 });
  }
}
export const squash = (t, a = .16, f = 3, d = 7) => { const j = boing(t, a, f, d); return { sx: 1 + j, sy: 1 - j }; };
export function lob(S, id, k, x0, y0, x1, y1, h = 60, z = .4, o = {}) {
  if (k <= 0 || k >= 1) return false;
  put(S, id, lerp(x0, x1, k), lerp(y0, y1, k) - Math.sin(k * Math.PI) * h, z, { rot: k * (o.spin ?? 7), ...o }); return true;
}

// play shots r times faster: cues, drawing and length together (particles keep real time)
export const tempo = (r, shots) => shots.map(q => ({ ...q, dur: q.dur / r, cues: q.cues.map(([a, ...c]) => [a / r, ...c]), tick: q.tick && ((S, t, s, dt) => q.tick(S, t * r, s, dt)), draw: (S, t, s) => q.draw(S, t * r, s), over: q.over && ((S, t, s) => q.over(S, t * r, s)) }));

// ---------- talk ----------
const wraps = new Map();
function wrapText(ctx, str, max, size) {
  const key = str + max + '|' + size;
  if (wraps.has(key)) return wraps.get(key);
  ctx.font = `400 ${size}px ${FONT}`;
  const lines = ['']; for (const w of str.split(' ')) { const i = lines.length - 1, q = lines[i] ? lines[i] + ' ' + w : w; if (lines[i] && ctx.measureText(q).width > max) lines.push(w); else lines[i] = q; }
  const r = { lines, w: Math.max(...lines.map(l => ctx.measureText(l).width)) };
  wraps.set(key, r); return r;
}
export function say(S, str, tx, ty, t, o = {}) {
  if (t < 0) return;
  const gone = o.hold ? seg(t, o.hold, o.hold + .12) : 0; if (gone >= 1) return;
  const { ctx } = S, size = o.size ?? 27, q = wrapText(ctx, str, o.max ?? 210, size), lh = size * 1.08;
  const w = Math.max(46, q.w + size * 1.3), h = q.lines.length * lh + size * .95, m = 10;
  const x = clamp(tx + (o.dx ?? 0), w / 2 + m, W - w / 2 - m), top = x + w / 2 > 258 ? 64 : 14;   // SKIP lives in the top right corner
  const y = clamp(ty + (o.dy ?? -(h / 2 + 34)), h / 2 + top, S.H - h / 2 - m);
  const k = back(seg(t, 0, .2), 2.2) * (1 - inn(gone)), r = Math.min(20, h / 2);
  // tail leaves the edge that faces the mouth
  let dx = tx - x, dy = ty - y; const flat = Math.abs(dy) * w > Math.abs(dx) * h, bw = 11;
  const bx = flat ? clamp(dx * .45, -w / 2 + r + bw, w / 2 - r - bw) : Math.sign(dx) * (w / 2 - 3), by = flat ? Math.sign(dy) * (h / 2 - 3) : clamp(dy * .45, -h / 2 + r, h / 2 - r);
  const len = Math.hypot(dx - bx, dy - by), cut = Math.min(1, 46 / (len || 1)); dx = bx + (dx - bx) * cut; dy = by + (dy - by) * cut;
  ctx.save(); ctx.translate(x, y); ctx.rotate((o.tilt ?? 0) + Math.sin(t * 2.6) * .008); ctx.scale(k, k);
  ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.fillStyle = o.fill || '#fffdf4';
  const box = () => { ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, r); };
  const tail = () => { ctx.beginPath(); if (flat) { ctx.moveTo(bx - bw, by); ctx.quadraticCurveTo(bx, (by + dy) / 2, dx, dy); ctx.quadraticCurveTo(bx + bw * .9, (by + dy) / 2, bx + bw, by); } else { ctx.moveTo(bx, by - bw); ctx.quadraticCurveTo((bx + dx) / 2, by, dx, dy); ctx.quadraticCurveTo((bx + dx) / 2, by + bw * .9, bx, by + bw); } ctx.closePath(); };
  if (len > 14) { tail(); ctx.stroke(); } box(); ctx.stroke(); box(); ctx.fill(); if (len > 14) { tail(); ctx.fill(); }
  q.lines.forEach((l, i) => S.text(l, 0, (i - (q.lines.length - 1) / 2) * lh + 1, size, o.col || INK, 0));
  ctx.restore();
}
export function word(S, str, x, y, t, o = {}) {
  if (t < 0 || (o.hold && t > o.hold)) return;
  const { ctx } = S, k = back(seg(t, 0, .13), 3) * (o.hold ? 1 - inn(seg(t, o.hold - .1, o.hold)) : 1), size = o.size ?? 44;
  ctx.save(); ctx.translate(x, y); ctx.rotate((o.rot ?? -.1) + Math.sin(t * 46) * .02 * Math.exp(-t * 3)); ctx.scale(Math.max(.01, k), Math.max(.01, k));
  S.text(str, 0, size * .07, size, INK); S.text(str, 0, 0, size, o.col || '#ffd21f'); ctx.restore();
}
export function card(S, t, name, sub, o = {}) {
  if (t < 0) return;
  const gone = o.hold ? inn(seg(t, o.hold, o.hold + .2)) : 0; if (gone >= 1) return;
  const { ctx } = S, y = o.y ?? S.H - 104, k = out(seg(t, 0, .16)), n = t - .16, col = o.col || '#ff3d9a', a = -.05;
  ctx.save(); ctx.translate(W / 2 + (1 - k) * -520 + gone * 560, y); ctx.rotate(a);
  ctx.fillStyle = INK; ctx.fillRect(-300, -47, 600, 94); ctx.fillStyle = col; ctx.fillRect(-300, -41, 600, 82);
  ctx.save(); ctx.globalAlpha = .16; ctx.fillStyle = '#fff'; ctx.beginPath(); const run = (t * 26) % 44; for (let i = -8; i < 9; i++) { const x = i * 44 + run; ctx.moveTo(x, -41); ctx.lineTo(x + 20, -41); ctx.lineTo(x - 12, 41); ctx.lineTo(x - 32, 41); } ctx.fill(); ctx.restore();
  if (n > 0) {
    ctx.font = `400 50px ${FONT}`; const w = ctx.measureText(name).width, fit = Math.min(1, 316 / w), z = lerp(2.6, 1, inn(seg(n, 0, .1))) * (1 + spring(n - .1, 3, 9) * .08 * (n > .1 ? 1 : 0)) * fit;
    ctx.save(); ctx.translate(0, sub ? -11 : 1); ctx.scale(z, z); S.text(name, 0, 4, 50, INK, 13); S.text(name, 0, 0, 50, '#fff', 11); ctx.restore();
    if (sub) { const s = back(seg(n, .22, .4), 2); if (s > 0) { ctx.save(); ctx.translate(0, 27); ctx.scale(s, s); ctx.font = `400 17px ${FONT}`; const sw = ctx.measureText(sub).width; ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-sw / 2 - 12, -13, sw + 24, 26, 7); ctx.fill(); S.text(sub, 0, 1, 17, '#ffd21f', 0); ctx.restore(); } }
  }
  ctx.restore();
}

// ---------- places ----------
const DAY = ['#ff6f7d', '#ff9a4a', '#ffc95e', '#fff0b8'], DARK = ['#0d0a30', '#221654', '#45297f', '#7d4a9c'];
export function skies(S, t, G, night = 0, dx = 0) {
  const { ctx } = S, day = 1 - night;
  S.sky(DAY.map((c, i) => mix(c, DARK[i], night)));
  if (night > .3) S.stars(t, G - 60, seg(night, .3, 1));
  const sy = G - 150 + night * 230, my = lerp(G + 80, G - 330, out(seg(night, .35, 1)));
  if (day > .05) { S.rays(224 + dx * .1, sy, 900, 18, t * .06, '#fff7c9', .32 * day); S.glow(224 + dx * .1, sy, 250, '255,250,200', .85 * day); put(S, 'cs_sun', 224 + dx * .1, sy, .86); }
  if (night > .35) { S.glow(76, my, 130, '255,240,200', .4 * night); put(S, 'cs_moon', 76, my, .82); }
  for (const [id, a] of [['cs_skydawn', 1], ['cs_skynight', night]]) if (a > 0) put(S, id, 180 + dx * .25, G + 8, 1, { ay: 1, alpha: a });
}
// A hideout backdrop (bg_<id>) filling the screen: `y` = feet line, k = scale. Top row and paving are extended past the art.
// `tile` = [y, h] of a strip of plain ground to repeat below it. night 0..1 multiplies it into moonlight; draw stars, moon and windows after it with moonlit().
export function place(S, id, y, { k = 1.3, x = W / 2, night = 0, tile = id === 'bench' ? [408, 42] : [456, 60] } = {}) {
  const { ctx } = S, b = bitmap('bg_' + id, 1.5); if (!b) { S.fill('#4a3a6b'); return; }
  const r = b.width / 480, top = y - 440 * k, end = top + 520 * k, left = x - 240 * k;
  if (top > -60) ctx.drawImage(b, 0, 2, b.width, 2, left, -80, 480 * k, top + 82);
  ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1);
  for (let q = end - 2; q < S.H + 240; q += tile[1] * k - 1) ctx.drawImage(b, 0, tile[0] * r, b.width, tile[1] * r, -240 * k, q, 480 * k, tile[1] * k);
  ctx.restore();
  ctx.drawImage(b, left, top, 480 * k, 520 * k);
  if (night > 0) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = mix('#ffffff', '#5a62cc', night); ctx.fillRect(-300, -120, 960, S.H + 300); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .26 * night; ctx.fillStyle = '#1b2a9a'; ctx.fillRect(-300, -120, 960, S.H + 300); ctx.restore(); }
}
export function moonlit(S, t, y, night, k = 1.3) {
  if (night <= .3) return;
  const { ctx } = S, a = seg(night, .3, 1), my = lerp(y - 240, Math.max(112, y - 470), out(a));
  S.stars(t, y - 330 * k, a); S.glow(132, my, 150, '255,240,200', .45 * a); ctx.save(); ctx.fillStyle = '#343c86'; ctx.globalAlpha = .8 * a; ctx.beginPath(); ctx.rect(180 + 50 * k, y - 262 * k, 45 * k, 74 * k); ctx.clip(); ctx.beginPath(); ctx.arc(180 + 61 * k, y - 200 * k, 60 * k, 0, TAU); ctx.fill(); ctx.restore();
  ctx.save(); ctx.globalAlpha = a; put(S, 'cs_moon', 132, my, .7); ctx.fillStyle = '#ffe27a';
  for (let i = 0; i < 56; i++) { const x = 180 + (noise(i) * 260 - 130) * k, h = y - (152 + noise(i + 50) * 46) * k, on = seg(a, noise(i + 9) * .8, noise(i + 9) * .8 + .1); ctx.globalAlpha = on * (.7 + .3 * Math.sin(t * 2 + i * 3)); ctx.fillRect(x, h, 5.500, 7.500); }
  ctx.restore();
}
export const bench = (S, x, y, k = 1, o) => put(S, "st_bench", x, y, k, { ay: 128 / 132, ...o });
export function tinCan(S, x, y, k = 1, o = {}) {
  const { ctx } = S; ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(k * (o.sx ?? 1), k * (o.sy ?? 1));
  if (o.plant && has(o.plant)) S.ext(o.plant, 0, -54, o.pk ?? 1.05, { ay: 136 / 140, rot: o.sway || 0 });
  S.ext('pot_p1', 0, 0, 1, { ay: 66 / 70 }); ctx.restore();
}

// ---------- light and weather ----------
export const tint = (S, col, a) => { if (a > 0) { S.ctx.save(); S.ctx.globalAlpha = a; S.fill(col); S.ctx.restore(); } };
export const wet = (S, t, a, y) => { S.splashes(t, y, S.H + 20, a); S.rain(t, a); tint(S, '#2a4cff', .09 * a); };
export const sirens = (S, t, a = .28) => tint(S, Math.floor(t * 5) % 2 ? '#ff2a4a' : '#2a5cff', a);
export function torch(S, x, y, tx, ty, r, dark = .62) {
  const { ctx } = S, a = Math.atan2(y - ty, x - tx), b = Math.acos(Math.min(.95, r / Math.max(1, Math.hypot(tx - x, ty - y))));
  const cone = () => { ctx.moveTo(x, y); ctx.arc(tx, ty, r, a + b, a - b + TAU); ctx.closePath(); };
  ctx.save(); ctx.fillStyle = `rgba(12,6,34,${dark})`; ctx.beginPath(); ctx.rect(-400, -400, 1200, 1900); cone(); ctx.fill('evenodd');
  ctx.globalAlpha = .2; ctx.fillStyle = '#fff3a8'; ctx.beginPath(); cone(); ctx.fill(); ctx.restore();
}
