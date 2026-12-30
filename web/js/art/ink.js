// The brush. Turns a few hand-placed points into inked, slightly imperfect cartoon drawing. See ART.md for how to use it.
// Points are [x, y] or [x, y, flags]. Flags: 'c' corner · '0' no line here · '-' thin · '+' heavy · 'x' pen overshoots this corner.
// Everything is deterministic (seeded by the figure id) and returns plain SVG markup.
export const INK = '#1d1030';

/* ------------------------------------------------------------ pen state */
let S = null;                                             // current figure
const fresh = id => ({ id, n: 0, sil: [], tf: [], s: [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) });
const rnd = () => { const q = S || (S = fresh('x')); q.s = (q.s * 1664525 + 1013904223) >>> 0; return q.s / 4294967296; };
const jit = a => (rnd() + rnd() - 1) * a;

/* ------------------------------------------------------------ compact path writer (relative, .1 precision) */
const num = v => { const s = String(Math.round(v) / 10); return s[0] === '0' && s[1] ? s.slice(1) : s.startsWith('-0.') ? '-' + s.slice(2) : s; };
const seq = a => { let o = ''; for (const v of a) { const t = num(v); o += o && t[0] !== '-' && !(t[0] === '.' && /\.\d+$/.test(o)) ? ' ' + t : t; } return o; };
class Path {
  constructor() { this.d = ''; this.x = 0; this.y = 0; }
  M(p) { this.x = Math.round(p[0] * 10); this.y = Math.round(p[1] * 10); this.d += 'M' + seq([this.x, this.y]); return this; }
  C(a, b, p) {
    const { x, y } = this, X = Math.round(p[0] * 10), Y = Math.round(p[1] * 10);
    this.d += 'c' + seq([a[0] * 10 - x, a[1] * 10 - y, b[0] * 10 - x, b[1] * 10 - y, X - x, Y - y].map(Math.round)); this.x = X; this.y = Y; return this;
  }
  Z() { this.d += 'z'; return this; }
}

/* ------------------------------------------------------------ curve maths */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = v => Math.hypot(v[0], v[1]) || 1e-6, unit = v => { const l = len(v); return [v[0] / l, v[1] / l]; };
const add = (a, v, k = 1) => [a[0] + v[0] * k, a[1] + v[1] * k];
const has = (p, f) => typeof p[2] === 'string' && p[2].includes(f);
/** Bezier segments through points: [p0, c1, c2, p1]. Smooth points get one shared tangent, corners stay sharp, corner-to-corner is a straight with a hint of bow. */
const curve = (P, closed) => {
  const n = P.length, T = P.map((p, i) => {
    if (has(p, 'c')) return null;
    const a = P[i - 1] || (closed ? P[n - 1] : null), b = P[i + 1] || (closed ? P[0] : null);
    if (!a || !b) return null;
    const u = sub(p, a), v = sub(b, p), lu = len(u), lv = len(v);
    return unit([u[0] / lu * lv + v[0] / lv * lu, u[1] / lu * lv + v[1] / lv * lu]);
  }), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = P[i], b = P[(i + 1) % n], v = sub(b, a), l = len(v), ta = T[i], tb = T[(i + 1) % n];
    let c1 = ta && add(a, ta, l * .38), c2 = tb && add(b, tb, -l * .38);
    if (!c1 && !c2) { const k = jit(.035) * l, nx = -v[1] / l * k, ny = v[0] / l * k; c1 = [a[0] + v[0] * .35 + nx, a[1] + v[1] * .35 + ny]; c2 = [a[0] + v[0] * .7 + nx, a[1] + v[1] * .7 + ny]; }
    else if (!c1) c1 = add(a, sub(c2, a), .5); else if (!c2) c2 = add(b, sub(c1, b), .5);
    out.push([a, c1, c2, b]);
  }
  return out;
};
const nrm = v => { const u = unit(v); return [u[1], -u[0]]; };
/** Offset a run of segments sideways. w(i) = distance at point i. */
const offset = (segs, w, closed) => {
  const n = segs.length, pts = [];
  for (let i = 0; i <= n; i++) {
    const inS = segs[i - 1] || (closed ? segs[n - 1] : null), outS = segs[i] || (closed ? segs[0] : null), p = outS ? outS[0] : inS[3];
    const a = inS && nrm(sub(inS[3], inS[2])), b = outS && nrm(sub(outS[1], outS[0]));
    const m = a && b ? [a[0] + b[0], a[1] + b[1]] : a || b, k = a && b ? Math.min(2.1, 2 / Math.max(.2, 1 + a[0] * b[0] + a[1] * b[1])) / 2 : 1;
    pts.push(add(p, m, w(closed ? i % n : i) * k));
  }
  return segs.map((s, i) => { const r = Math.min(2, len(sub(pts[i + 1], pts[i])) / len(sub(s[3], s[0]))); return [pts[i], add(pts[i], sub(s[1], s[0]), r), add(pts[i + 1], sub(s[2], s[3]), r), pts[i + 1]]; });
};
const rev = segs => segs.map(s => [s[3], s[2], s[1], s[0]]).reverse();
const trace = (q, segs) => { for (const s of segs) q.C(s[1], s[2], s[3]); return q; };
const split = ([a, b, c, d], t = .5) => { const m = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], e = m(a, b), f = m(b, c), g = m(c, d), h = m(e, f), i = m(f, g), j = m(h, i); return [[a, e, h, j], [j, i, g, d]]; };
const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
const shaky = (P, a) => P.map(p => has(p, 'c') ? p : [p[0] + jit(a), p[1] + jit(a), p[2]]);
const parse = P => typeof P === 'string' ? P.trim().split(/\s+/).map(t => { const [, x, y, f] = t.match(/^(-?[\d.]+),(-?[\d.]+)(\D*0?.*)$/); return f ? [+x, +y, f] : [+x, +y]; }) : P;
const tag = (d, fill, x = '') => `<path${fill && fill !== INK ? ` fill="${fill}"` : ''}${x} d="${d}"/>`;

/* ------------------------------------------------------------ brush strokes */
const strokeD = (P, { w = 3.4, taper = [.15, 0], press = .45, wob = .5 } = {}) => {
  let segs = curve(shaky(P, wob), false);
  if (segs.length === 1) segs = split(segs[0], press);
  const L = [0]; for (const s of segs) L.push(L.at(-1) + len(sub(s[3], s[0])));
  const T = L.at(-1), [a, b] = taper, ww = L.map((l, i) => {
    const t = l / T, k = t < press ? a + (1 - a) * Math.sin(t / press * Math.PI / 2) : b + (1 - b) * Math.cos((t - press) / (1 - press) * Math.PI / 2);
    return w / 2 * Math.max(.02, k) * (i && i < L.length - 1 ? 1 + jit(.22) : 1);
  });
  const l = offset(segs, i => ww[i]), r = rev(offset(segs, i => -ww[i])), q = new Path().M(l[0][0]);
  trace(q, l);
  const e = l.at(-1)[3], f = r[0][0], cap = (p, o, v) => q.C(add(p, v), add(o, v), o);      // blunt ends get a round-ish cap
  const s = segs.at(-1), z = segs[0];
  cap(e, f, add([0, 0], unit(sub(s[3], s[2])), ww.at(-1) * 1.2)); trace(q, r); cap(r.at(-1)[3], l[0][0], add([0, 0], unit(sub(z[0], z[1])), ww[0] * 1.2));
  return q.Z().d;
};
/** One confident brush line. w = belly width, taper = [entry, exit] 0..1, press = where along the line the belly sits, c = colour. */
export const ink = (P, o = {}) => tag(strokeD(parse(P), o), o.c);
/** Several lines at once: 'x,y x,y x,y | x,y x,y'. */
export const lines = (s, o = {}) => tag(s.split('|').map(t => strokeD(parse(t), o)).join(''), o.c);

/* ------------------------------------------------------------ closed forms */
/** Flat colour form, no line. Use inside another shape (`in`) for shadows, patterns, spot blacks. */
export const flat = (P, fill = INK, { wob = .5 } = {}) => { P = parse(P); if (area(P) < 0) P = [...P].reverse(); const s = curve(shaky(P, wob), true); return tag(trace(new Path().M(s[0][0]), s).Z().d, fill); };
/**
 * Inked form. The line is thin where light hits (top-left) and heavy underneath; colour is printed a hair off-register.
 * o.w line weight · o.in markup clipped inside (shadow, stripes) · o.sil=false keeps it out of the heavy outer silhouette · o.reg register slip · o.wob hand wobble
 */
export const shape = (P, fill, o = {}) => {
  const { w = 3.2, reg = .7, wob = .7, sil = true } = o, inn = o.in || '';
  P = parse(P); if (area(P) < 0) P = [...P].reverse();
  P = shaky(P, wob);
  const segs = curve(P, true), N = segs.map((s, i) => { const a = segs[(i || segs.length) - 1]; return nrm(add(unit(sub(a[3], a[2])), unit(sub(s[1], s[0])))); });
  const W = P.map((p, i) => has(p, '0') ? -1.2 : w * (.72 + .5 * (N[i][0] * .45 + N[i][1] * .89) + jit(.16)) * (has(p, '-') ? .45 : has(p, '+') ? 1.6 : 1));
  const out = offset(segs, i => W[i], true), q = S, id = q.id + '_' + (q.n++).toString(36);
  const ci = inn && id + 'c', d = trace(new Path().M(add(segs[0][0], [-reg * .7, -reg])), segs.map(s => s.map(p => [p[0] - reg * .7, p[1] - reg]))).Z().d;
  let over = '';
  P.forEach((p, i) => { if (has(p, 'x')) { const a = segs[(i || segs.length) - 1], v = unit(sub(a[3], a[2])); over += strokeD([add(p, v, -5), add(p, v, 5 + rnd() * 3)], { w: w * .9, taper: [.7, 0], press: .3, wob: .3 }); } });
  if (sil) q.sil.push([id, q.tf.join(' ')]);
  return tag(trace(new Path().M(out[0][0]), out).Z().d, '', sil ? ` id="${id}"` : '') +
    (inn ? `<clipPath id="${ci}"><path id="${ci}p" d="${d}"/></clipPath><use href="#${ci}p" fill="${fill}"/><g clip-path="url(#${ci})">${inn}</g>` : tag(d, fill)) + (over && tag(over));
};
/** Tapered tube from a spine [[x, y, width], ...]. a / b = flags for the two ends ('0' melts into whatever it joins). o.round = end bulge. */
export const limb = (sp, fill, o = {}) => {
  const seg = curve(sp.map(p => [p[0], p[1]]), false), l = offset(seg, i => sp[i][2] / 2), r = offset(seg, i => -sp[i][2] / 2), { a = '', b = '', round = .32 } = o;
  const L = [l[0][0], ...l.map(s => s[3])], R = [r[0][0], ...r.map(s => s[3])], n = L.length - 1, F = i => i === 0 ? a : i === n ? b : '';
  const tip = (s, e, w, f) => { const v = unit(sub(e, s)); return [[...add(e, v, w * round), f]]; };
  const pts = [...L.map((p, i) => [...p, F(i)]), ...tip(seg.at(-1)[2], seg.at(-1)[3], sp.at(-1)[2], b), ...R.map((p, i) => [...p, F(i)]).reverse(), ...tip(seg[0][1], seg[0][0], sp[0][2], a)];
  return shape(pts, fill, { wob: .4, ...o });
};
/** Lumpy hand-drawn oval as a point list, to feed shape()/flat(). lump = how un-round. */
export const oval = (x, y, rx, ry = rx, rot = 0, lump = .06) => {
  const a = rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), n = rx + ry > 26 ? 6 : 4, t0 = rnd();
  return Array.from({ length: n }, (_, i) => { const t = (i + t0) / n * Math.PI * 2, k = 1 + jit(lump), u = Math.cos(t) * rx * k, v = Math.sin(t) * ry * k; return [x + u * c - v * s, y + u * s + v * c]; });
};
export const dot = (x, y, rx, ry = rx, rot = 0, c = INK) => flat(oval(x, y, rx, ry, rot, .05), c, { wob: .1 });

/* ------------------------------------------------------------ texture, used rarely */
/** 2-5 quick parallel flicks. ang = direction of each flick in degrees, gap = spacing along `along` (defaults to ang+90). */
export const hatch = (x, y, { n = 3, len: l = 10, ang = 60, gap = 4.5, w = 1.8, along = ang + 90, c } = {}) => {
  const r = Math.PI / 180, u = [Math.cos(ang * r), Math.sin(ang * r)], v = [Math.cos(along * r), Math.sin(along * r)]; let d = '';
  for (let i = 0; i < n; i++) { const p = add([x + jit(1), y + jit(1)], v, gap * i), k = l * (1 - .55 * Math.abs(i / Math.max(1, n - 1) - .35)) * (.9 + rnd() * .2); d += strokeD([p, add(add(p, u, k), v, jit(1.4))], { w, taper: [.8, 0], press: .25, wob: .3 }); }
  return tag(d, c);
};
/** Dry-brush patch (blush, stubble, worn cloth): streaky strokes of one colour. */
export const dry = (x, y, l, h, c, { ang = -18, n = 4 } = {}) => {
  const r = ang * Math.PI / 180, u = [Math.cos(r), Math.sin(r)], v = [-u[1], u[0]]; let d = '';
  for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5, k = l * Math.sqrt(1 - t * t * 2.4) * (.8 + rnd() * .3), p = add([x, y], v, t * h); d += strokeD([add(p, u, -k / 2 + jit(l * .15)), add(p, v, jit(.6)), add(p, u, k / 2)], { w: h / n * 1.05, taper: [.5, .1], wob: .3 }); }
  return tag(d, c);
};

/* ------------------------------------------------------------ assembly */
/** Move / rotate / scale a piece. fn is called inside so its silhouette moves too: at('translate(10 0) rotate(5 100 120)', () => ...). */
export const at = (t, fn) => { S.tf.push(t); const s = fn(); S.tf.pop(); return `<g transform="${t}">${s}</g>`; };
const RUN = /(?:<path(?: fill="[^"]*")? d="[^"]*"\/>){2,}/g, ONE = /<path( fill="[^"]*")? d="([^"]*)"\/>/g;
const merge = s => s.replace(RUN, r => { const o = []; for (const [, f = '', d] of r.matchAll(ONE)) o.length && o.at(-1)[0] === f ? o.at(-1)[1] += d : o.push([f, d]); return o.map(([f, d]) => `<path${f} d="${d}"/>`).join(''); });
/** Draw a sprite. fn returns markup (or an array). rim = extra weight of the outer silhouette over the inner lines. */
export const figure = (id, fn, { w = 200, h = 260, rim = 3.2, seed = '' } = {}) => {
  S = fresh(id + seed); S.id = id;
  const body = [fn()].flat(9).filter(Boolean).join(''), { sil } = S; S = null;
  const back = rim ? `<g stroke="${INK}" stroke-width="${rim}" stroke-linejoin="round">${sil.map(([i, t]) => `<use href="#${i}"${t ? ` transform="${t}"` : ''}/>`).join('')}</g>` : '';
  return { w, h, svg: `<g fill="${INK}">${back}${merge(body)}</g>` };
};
