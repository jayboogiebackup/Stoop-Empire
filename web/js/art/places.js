// Hideout art: bg_<id> 480x520 street backdrops, home_<id> 240x220 dwellings, shelf_<id> 480x150 grow strips.
// Everything is drawn with small shape helpers + seeded randomness so files stay tiny and deterministic.

/* ---------- helpers ---------- */
const OUT = '#1d1030';
const n1 = v => Math.round(v * 10) / 10;
const rng = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mx = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dk = (c, t = .25) => mx(c, OUT, t), lt = (c, t = .25) => mx(c, '#fff6e0', t);
const ol = (c = OUT, w = 3) => ` stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const op = o => ` opacity="${o}"`;
const R = (x, y, w, h, f, a = '', r = 0) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}"${r ? ` rx="${r}"` : ''} fill="${f}"${a}/>`;
const P = (d, f, a = '') => `<path d="${d}" fill="${f}"${a}/>`;
const L = (d, c, w = 3, a = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${a}/>`;
const E = (x, y, a, b, f, k = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(a)}" ry="${n1(b)}" fill="${f}"${k}/>`;
const C = (x, y, r, f, k = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${f}"${k}/>`;
const G = (a, ...k) => `<g ${a}>${k.join('')}</g>`;
const at = (x, y, s, ...k) => `<g transform="translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}">${k.join('')}</g>`;
const flip = (x, ...k) => `<g transform="translate(${2 * x} 0) scale(-1 1)">${k.join('')}</g>`;
const stops = s => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
const lin = (id, s, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`;
const rad = (id, s, cy = .5) => `<radialGradient id="${id}" cx=".5" cy="${cy}" r=".5">${stops(s)}</radialGradient>`;
const glowDef = (id, c, a = .8) => rad(id, [[0, c, a], [.45, c, a * .4], [1, c, 0]]);
const clip = (id, inner) => `<clipPath id="${id}">${inner}</clipPath>`;
const u = id => `url(#${id})`;
const pt = p => p.map(n1).join(' ');
const poly = ps => 'M' + ps.map(pt).join('L') + 'Z';
const rects = l => l.map(([x, y, w, h]) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}z`).join('');
// bilinear map onto a quad [tl,tr,br,bl]
const quad = q => (a, b) => [0, 1].map(i => (q[0][i] * (1 - a) + q[1][i] * a) * (1 - b) + (q[3][i] * (1 - a) + q[2][i] * a) * b);
const qp = (m, a, b, c, d) => poly([m(a, b), m(c, b), m(c, d), m(a, d)]);
// scattered bricks on a mapped wall
const bricks = (m, rows, cols, r, den = .3) => { let d = ''; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (r() < den) { const a = (i + (j % 2) * .5 + .06) / cols, c = Math.min(1, a + .86 / cols); if (a < 1) d += qp(m, a, (j + .12) / rows, c, (j + .86) / rows); } return d; };
const flat = (x, y, w, h) => quad([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
// puffy scalloped blob (bushes, clouds, smoke)
const scal = (cx, cy, rx, ry, n, r, j = .14, a0 = 0, a1 = Math.PI * 2) => {
  const full = a1 - a0 > 6.2, ps = []; for (let i = 0; i < n + (full ? 0 : 1); i++) { const a = a0 + (a1 - a0) * i / n, k = 1 + (r() - .5) * 2 * j; ps.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  if (full) ps.push(ps[0]); let d = 'M' + pt(ps[0]);
  for (let i = 1; i < ps.length; i++) { const c = Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1]) * .56; d += `A${n1(c)} ${n1(c)} 0 0 1 ${pt(ps[i])}`; } return d + 'Z';
};
const cloud = (x, y, w, h, c, hi, r) => P(scal(x, y, w, h, 7, r, .16, Math.PI, Math.PI * 2), c) + P(scal(x - w * .12, y - h * .2, w * .62, h * .62, 5, r, .12, Math.PI, Math.PI * 2), hi, op(.55));
const bush = (x, y, w, h, c, r, o, n = 11) => P(scal(x, y, w, h, n, r), c, o) + P(scal(x - w * .1, y - h * .2, w * .68, h * .6, 9, r), lt(c, .16)) + P(scal(x - w * .26, y - h * .42, w * .3, h * .28, 6, r), lt(c, .36)) + E(x + w * .3, y + h * .2, w * .1, h * .07, dk(c, .2)) + E(x + w * .02, y + h * .42, w * .12, h * .07, dk(c, .2));
const tuft = (x, y, s, c, o) => P(`M${x - 9 * s} ${y}Q${x - 10 * s} ${y - 9 * s} ${x - 14 * s} ${y - 12 * s}Q${x - 5 * s} ${y - 11 * s} ${x - 3 * s} ${y - 5 * s}Q${x - 2 * s} ${y - 14 * s} ${x + 2 * s} ${y - 19 * s}Q${x + 4 * s} ${y - 10 * s} ${x + 3 * s} ${y - 5 * s}Q${x + 7 * s} ${y - 12 * s} ${x + 14 * s} ${y - 12 * s}Q${x + 9 * s} ${y - 7 * s} ${x + 9 * s} ${y}Z`, c, o);
// skyline silhouette with varied roofs; returns [path, windowsPath]
const skyline = (r, x0, x1, base, h0, h1, w0, w1, win = .3, ww = 3, wh = 4) => {
  let d = `M${x0} ${base}`, w = '', x = x0; while (x < x1) {
    const bw = w0 + r() * (w1 - w0), h = h0 + r() * (h1 - h0), y = base - h, k = Math.floor(r() * 6), e = x + bw;
    d += k === 0 ? `L${pt([x, y])}L${pt([x + bw * .3, y])}V${n1(y - 9)}H${n1(x + bw * .7)}V${n1(y)}H${n1(e)}` : k === 1 ? `L${pt([x, y])}L${pt([x + bw / 2, y - 12])}L${pt([e, y])}` : k === 2 ? `L${pt([x, y])}H${n1(x + bw * .45)}V${n1(y - 20)}h2.5V${n1(y)}H${n1(e)}` : k === 3 ? `L${pt([x, y + 8])}L${pt([e, y - 6])}` : k === 4 ? `L${pt([x, y])}h${n1(bw * .2)}v-5l${n1(bw * .3)} -8l${n1(bw * .3)} 8v5H${n1(e)}` : `L${pt([x, y])}H${n1(e)}`;
    for (let a = x + 4; a < e - ww - 2; a += ww * 2.3) for (let b = y + 12; b < base - 8; b += wh * 2.3) if (r() < win) w += `M${n1(a)} ${n1(b)}h${ww}v${wh}h${-ww}z`;
    x = e;
  } return [d + `L${pt([x, base])}Z`, w];
};
const stars = (r, n, y1, c = '#fff', y0 = 0) => { let a = '', b = ''; for (let i = 0; i < n; i++) { const x = n1(r() * 480), y = n1(y0 + r() * (y1 - y0)), s = .6 + r() * 1.1; if (r() < .14) a += `M${x} ${n1(y - 5)}q.6 4.4 5 5q-4.4 .6 -5 5q-.6 -4.4 -5 -5q4.4 -.6 5 -5z`; else b += `M${n1(x - s)} ${y}a${n1(s)} ${n1(s)} 0 1 0 ${n1(2 * s)} 0a${n1(s)} ${n1(s)} 0 1 0 ${n1(-2 * s)} 0z`; } return P(b, c, op(.6)) + P(a, c, op(.85)); };
// perspective paving; joints converge on (vx,vy)
const paving = (y0, y1, vx, vy, step, rows, line, hi, stag = true, w = 2) => {
  const ys = []; for (let k = 0; k <= rows; k++) ys.push(y0 + (y1 - y0) * Math.pow(k / rows, 1.35)); let d = '', h = '';
  const X = (b, y) => vx + (b - vx) * (y - vy) / (520 - vy);
  for (let k = 0; k < rows; k++) { if (k) { d += `M0 ${n1(ys[k])}H480`; h += `M0 ${n1(ys[k] + w)}H480`; } for (let b = -2400 + (stag && k % 2 ? step / 2 : 0); b < 2900; b += step) { const a = X(b, ys[k]), c = X(b, ys[k + 1]); if (a > -30 && a < 510) d += `M${pt([a, ys[k]])}L${pt([c, ys[k + 1]])}`; } }
  return L(h, hi, w * .8, op(.35)) + L(d, line, w);
};
const neon = (d, c, w = 4) => L(d, c, w * 3.4, op(.18)) + L(d, c, w * 1.7, op(.5)) + L(d, mx(c, '#ffffff', .6), w * .8);
const bulbs = (pts, cs, s = 1) => pts.map(([x, y], i) => C(x, y + 5 * s, 8.5 * s, cs[i % cs.length], op(.25)) + R(x - 1.6 * s, y - 1, 3.2 * s, 3 * s, '#3a2440') + E(x, y + 5 * s, 3.1 * s, 4 * s, cs[i % cs.length]) + C(x - 1 * s, y + 4 * s, 1.1 * s, '#fff')).join('');
const swag = (x0, y0, x1, y1, sag, n) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + sag * 2, p = []; for (let i = 1; i <= n; i++) { const t = (i - .5) / n; p.push([(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1]); } return [`M${x0} ${y0}Q${n1(cx)} ${n1(cy)} ${x1} ${y1}`, p]; };
const lights = (x0, y0, x1, y1, sag, n, cs, s = 1, wire = '#2a1840') => { const [d, p] = swag(x0, y0, x1, y1, sag, n); return L(d, wire, 1.8 * s) + bulbs(p, cs, s); };
// palm tree, base (x,y)
const frond = (x, y, len, ang, dr) => {
  const sx = Math.cos(ang) < 0 ? -1 : 1, ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len * .8 + dr, qx = x + Math.cos(ang) * len * .62, qy = y + Math.sin(ang) * len * .95 - len * .3;
  const B = t => { const q = 1 - t; return [q * q * x + 2 * q * t * qx + t * t * ex, q * q * y + 2 * q * t * qy + t * t * ey]; }, N = 5;
  let d = `M${pt([x, y])}Q${pt([qx, qy - len * .06])} ${pt([ex, ey])}`;
  for (let i = N - 1; i >= 0; i--) { const p = B((i + .55) / N), k = B(i / N), w = len * (.17 + .15 * Math.sin(Math.PI * (i + .6) / N)); d += `Q${pt([p[0] + sx * len * .05, p[1] + w * .5])} ${pt([p[0] + sx * len * .02, p[1] + w])}Q${pt([k[0] + sx * len * .04, k[1] + w * .6])} ${pt([k[0], k[1] + (i ? len * .07 : 0)])}`; } return d + 'Z';
};
const palm = (x, y, h, lean, s, [tr, lf], o, seed = 3) => {
  const r = rng(seed), tx = x + lean, ty = y - h, w = 5.5 * s, cx = x + lean * .2, cy = y - h * .55; let rg = '';
  for (let i = 1; i < 9; i++) { const t = i / 9, q = 1 - t, bx = q * q * x + 2 * q * t * cx + t * t * tx, by = q * q * y + 2 * q * t * cy + t * t * ty, k = w * (1 - t * .4); rg += `M${pt([bx - k, by])}q${n1(k)} ${n1(4 * s)} ${n1(k * 1.9)} ${n1(-1 * s)}`; }
  const A = [[-2.75, .75], [-.4, .75], [-2.2, .2], [-.95, .2], [-1.3, -.02, .78], [2.95, 1], [.2, 1]], f = A.map(([a, d, k = 1]) => frond(tx, ty, (50 + r() * 9) * s * k, a, d * 34 * s));
  return P(`M${pt([x - w, y])}Q${pt([cx - w * .8, cy])} ${pt([tx - w * .55, ty])}L${pt([tx + w * .55, ty])}Q${pt([cx + w * .8, cy])} ${pt([x + w, y])}Z`, tr, o) + L(rg, dk(tr, .3), 1.6 * s) + f.map((d, i) => P(d, i > 4 ? dk(lf, .26) : i === 4 ? dk(lf, .12) : i % 2 ? lf : lt(lf, .16), o)).reverse().join('') + C(tx - 3 * s, ty + 3 * s, 4 * s, dk(tr, .15), o) + C(tx + 4 * s, ty + 4 * s, 4 * s, tr, o);
};
// cartoon sash window
const win = (x, y, w, h, { g = '#ffd36b', fr = '#d9b38c', o = '#3a2050', lit = 1, cur = 0, sill = 1, ow = 2.5 } = {}) => R(x - 3, y - 3, w + 6, h + 6, fr, ol(o, ow), 2) + R(x, y, w, h, g, ol(o, ow * .7)) + (lit ? '' : P(`M${x + 2} ${n1(y + h * .55)}L${n1(x + w * .55)} ${y + 1}H${n1(x + w * .8)}L${x + 2} ${n1(y + h * .8)}Z`, '#fff', op(.16))) + (cur ? P(`M${x} ${y}h${n1(w * .34)}q0 ${n1(h * .5)} ${n1(-w * .34)} ${n1(h * .7)}zM${x + w} ${y}h${n1(-w * .34)}q0 ${n1(h * .5)} ${n1(w * .34)} ${n1(h * .7)}z`, cur, op(.8)) : '') + L(`M${n1(x + w / 2)} ${y}V${y + h}M${x} ${n1(y + h * .48)}H${x + w}`, fr, 2.2) + (sill ? R(x - 6, y + h + 2, w + 12, 5, lt(fr, .2), ol(o, ow), 1.5) : '');

const PL = {};
const put = (k, w, h, defs, ...body) => { PL[k] = { w, h, svg: `<defs>${defs}</defs>${body.join('')}` }; };
const bg = (id, defs, ...b) => put('bg_' + id, 480, 520, defs, ...b);
const home = (id, defs, ...b) => put('home_' + id, 240, 220, defs, E(120, 212, 116, 9, '#120822', op(.35)), ...b);
const shelf = (id, defs, ...b) => put('shelf_' + id, 480, 150, defs, ...b);
// soft dark band where pots touch the surface
const potShade = (y = 108, c = OUT) => R(0, y, 480, 7, c, op(.22));

/* ================= 1. BOX — grimy alley at dusk ================= */
{
  const r = rng(11), i = 'bg_box', K = '#35184f', o = ol(K, 2.6);
  const [s1, w1] = skyline(r, 100, 420, 400, 80, 160, 20, 38, .22), [s2, w2] = skyline(r, 110, 410, 400, 50, 95, 28, 52, .3, 4, 5);
  const lq = [[-10, 20], [152, 128], [152, 402], [-10, 446]], rq = [[392, 128], [490, 40], [490, 452], [392, 402]], lw = quad(lq), rw = quad(rq);
  let fence = '', fh = ''; for (let x = 150; x < 394; x += 17) { const h = 316 + r() * 9; fence += `M${x} 402V${n1(h + 5)}l8.5 -6l8.5 6V402z`; fh += `M${x + 3.5} 398V${n1(h + 9)}`; }
  bg('box', lin(i + 's', [[0, '#2a1450'], [.2, '#55267f'], [.36, '#a63f86'], [.5, '#f0705a'], [.64, '#ffbe62']]) + glowDef(i + 'g', '#ffd27a', .9) + lin(i + 'l', [[0, '#5a2a5e'], [1, '#7c3a63']], 1, 0) + lin(i + 'r', [[0, '#6b3164'], [1, '#43204f']], 1, 0) + lin(i + 'f', [[0, '#6d4a78'], [.35, '#7d5784'], [1, '#54346a']]) + lin(i + 'a', [[0, OUT, 0], [1, OUT, .5]]) + lin(i + 'w', [[0, '#ffe08a', .55], [1, '#ffe08a', 0]]) + lin(i + 'p', [[0, '#ff9a5e'], [1, '#a34a9a']]),
    R(0, 0, 480, 520, u(i + 's')), stars(r, 34, 150, '#ffe6f5'),
    E(300, 270, 200, 170, u(i + 'g')), C(300, 262, 36, '#ffeeb0', op(.9)),
    P(scal(210, 212, 58, 9, 7, r, .1, Math.PI, 6.28), '#e8748a', op(.6)), P(scal(330, 186, 46, 8, 6, r, .1, Math.PI, 6.28), '#c9588f', op(.6)), P(scal(250, 160, 34, 6, 5, r, .1, Math.PI, 6.28), '#a84a90', op(.55)),
    P(s1, '#cf6078'), P(w1, '#ffc37a', op(.55)), P(s2, '#94406f'), P(w2, '#ffd98a', op(.7)),
    // water tower
    L('M330 292l-6 26M350 292l6 26M340 292v24M326 306h28', '#5f2b62', 3), P('M324 268h32v24h-32z', '#7a3a6c', ol('#5f2b62', 2.4)), P('M320 269l20 -15l20 15z', '#66305f', ol('#5f2b62', 2.4)),
    // wires + sneakers
    L('M120 150Q270 226 420 132M120 128Q260 186 420 108', '#3a1c55', 2), L('M243 188l-5 14M247 188l5 12', '#3a1c55', 1.8), P('M229 202h9l3 6q8 1 8 6h-20z', '#d9606e', ol(K, 2)), P('M247 199h9l3 6q8 1 8 6h-20z', '#d9606e', ol(K, 2)), L('M230 214h18M248 211h18', '#ffe9dc', 2.4),
    // fence
    P(fence, '#8b5570', o), L(fh, '#a96c7c', 2.4, op(.7)), R(150, 338, 244, 8, '#75455f', o), R(150, 376, 244, 8, '#75455f', o),
    P('M168 350l26 -3l2 25l-27 2z', '#d9b89a', ol(K, 2)), L('M176 356l12 11M188 355l-11 13', '#c0525e', 3.4),
    // cat
    G('transform="translate(34 0)"', P('M223 318q-3 -19 8 -22l-1 -10l7 4h7l6 -5l1 11q4 5 1 10q7 4 6 12q9 1 11 -8q1 -8 6 -7q5 2 1 10q-5 12 -20 11z', '#40204f', ol('#2c1440', 2)), E(236, 297, 2.4, 2.8, '#ffe45c'), E(245, 297, 2.4, 2.8, '#ffe45c'), L('M236 296v2M245 296v2', OUT, 1.2)),
    // left wall
    P(poly(lq), u(i + 'l')), P(bricks(lw, 26, 8, r, .2), '#8d466b', op(.8)), P(bricks(lw, 26, 8, r, .14), '#46204f', op(.6)), L(poly([lq[1], lq[2]]), K, 3), L(`M148 130V400`, '#b8627a', 2, op(.6)),
    P(qp(lw, .3, .2, .66, .47), '#3f1f4c', o), P(qp(lw, .34, .22, .62, .45), '#ffc765'), P(qp(lw, .34, .22, .42, .45), '#e88a5a', op(.8)), L(`M${pt(lw(.48, .22))}L${pt(lw(.48, .45))}M${pt(lw(.34, .335))}L${pt(lw(.62, .335))}`, '#3f1f4c', 3), P(qp(lw, .27, .47, .69, .5), '#a3617c', o),
    L('M132 122V400', '#3d1d4c', 9), L('M132 122V400', '#6a4378', 5), L('M127 190h10M127 280h10M127 360h10', '#3d1d4c', 4),
    // right wall + fire escape
    P(poly(rq), u(i + 'r')), P(bricks(rw, 26, 5, r, .22), '#7d3d68', op(.75)), P(bricks(rw, 26, 5, r, .14), '#33173f', op(.6)), L(`M392 128V402`, K, 3),
    P(qp(rw, .2, .2, .66, .4), '#2f1642', o), P(qp(rw, .26, .22, .6, .38), '#7f5aa0'), P(qp(rw, .26, .22, .4, .3), '#a884c0', op(.6)),
    P('M362 232L470 206V214L364 241Z', '#4b2a5c', o), L('M362 232V206L470 176M362 219L470 191M380 228V201M398 223V196M416 219V191M434 214V186M452 210V181', '#43224f', 2.6), L('M372 240V330M386 237V326M372 252h14M372 266h14M372 280h14M372 294h14M372 308h14M372 322h14', '#43224f', 2.8),
    P(qp(rw, .3, .56, .72, .72), '#c79a8c', o), P(qp(rw, .37, .59, .65, .65), '#8d4a70'), L(`M${pt(rw(.38, .68))}L${pt(rw(.64, .685))}`, '#8d4a70', 3), P(qp(rw, .5, .74, .85, .86), '#8fa0b0', o), P(qp(rw, .56, .757, .78, .8), '#5d6484'), L(`M${pt(rw(.57, .818))}L${pt(rw(.78, .82))}M${pt(rw(.57, .838))}L${pt(rw(.7, .84))}`, '#5d6484', 2.4),
    // wall lamp
    L('M392 268h-14q-6 0 -6 6', '#2f1642', 4), P('M360 282q2 -12 12 -12t12 12z', '#5d3a6e', o), P('M361 283L318 404H430L383 283Z', u(i + 'w')), E(372, 283, 7, 4, '#fff0b8'),
    // dumpster
    E(337, 408, 62, 7, OUT, op(.35)), P('M292 346l4 -14q8 -10 18 -6q10 -8 20 2q12 -6 20 4l4 14z', '#4c2b62', o), P('M306 330q6 -5 11 0', 'none', ol('#7c58a0', 2.4)),
    P('M280 346H396L390 404H287Z', '#56707a', o), P('M362 346h34l-6 58h-24z', '#45566c'), P('M276 338H399V349H276Z', '#6d8a8e', o), L('M282 341H392', '#a3bcb4', 2.4, op(.7)), L('M308 354l3 44M334 354l1 44M360 354l-2 44', '#3a5a62', 3.4), P('M275 356h9v14h-7z', '#3d5f66', o), C(298, 405, 6, '#33203f', o), C(380, 405, 6, '#33203f', o), P('M314 372q6 5 16 1t14 5l-1 7q-9 -4 -15 -1t-14 -4z', '#c67a9a', op(.55)),
    E(347, 336, 3, 3.4, '#ffe45c'), E(356, 336, 3, 3.4, '#ffe45c'), C(347.5, 336, 1.3, OUT), C(356.5, 336, 1.3, OUT),
    L('M322 316q-6 -8 0 -15t0 -14M336 312q-5 -7 0 -13t0 -12', '#a9d08a', 2.6, op(.5)),
    P(scal(414, 398, 22, 18, 8, r), '#43264f', o), P('M408 382l6 -9l6 9z', '#43264f', o), L('M402 392q4 -7 10 -8', '#8a6aa0', 2.6),
    // ground
    R(0, 402, 480, 118, u(i + 'f')), paving(402, 520, 262, 300, 96, 5, '#46295e', '#a37aa6'), R(0, 402, 480, 8, OUT, op(.28)),
    E(372, 420, 100, 26, u(i + 'g'), op(.55)), E(290, 440, 230, 60, u(i + 'g'), op(.3)),
    P('M-10 446L152 402V410L-10 456Z', OUT, op(.25)),
    P('M296 487q12 -10 40 -8q34 -9 58 2q32 2 26 12q-8 11 -48 9q-28 6 -50 -1q-34 -2 -26 -14z', u(i + 'p'), ol('#4a2a66', 2.4)), L('M322 488h34M346 494h40M388 487h12', '#ffe3b0', 2.4, op(.75)),
    P('M58 500q10 -7 32 -4q18 2 12 9q-14 6 -34 3q-14 -1 -10 -8z', u(i + 'p'), ol('#4a2a66', 2)), L('M72 501h16', '#ffe3b0', 2, op(.7)),
    L('M196 448l14 8l-4 9l12 7M428 424l-9 7l5 7', '#3f2356', 2.2),
    tuft(148, 412, .7, '#6f9a5a', ol(K, 2)), tuft(396, 414, .6, '#6f9a5a', ol(K, 2)),
    G('transform="rotate(-14 232 498)"', R(222, 491, 20, 11, '#c9525e', ol(K, 2.2), 3), R(222, 491, 4, 11, '#d8c8d8', ol(K, 1.8)), R(229, 494, 10, 2.4, '#ffd9c0')),
    R(0, 430, 480, 90, u(i + 'a'), op(.5)));

  const H = 'home_box', c = '#d99a56', q = ol(OUT, 4.5);
  home('box', lin(H + 'i', [[0, '#3b1d33'], [1, '#6e3c33']]) + glowDef(H + 'g', '#ffd36b', .85),
    // right side + top
    P('M176 82L222 64V194L178 212Z', '#a86c36', q), P('M186 92v104M200 88v100M212 82v98', 'none', ol('#93592c', 2)), P('M26 88L70 66H222L176 84Z', '#efb975', q), P('M104 66h16l-24 21h-17z', '#e8dcb4', ol('#b89a68', 2)),
    // opening
    P('M26 87L177 83L179 212L31 213Z', c, q), P('M38 98L166 95L168 204L42 205Z', u(H + 'i'), ol(OUT, 3.5)), E(108, 158, 62, 52, u(H + 'g')),
    // inside: fairy lights, lantern, pillow, blanket
    lights(42, 100, 166, 98, 9, 6, ['#ffd36b', '#ff8a5c', '#7be0ff'], .9), P('M50 120l22 -2l2 24l-23 2z', '#fff3d6', ol(OUT, 2.4)), C(62, 128, 5, '#ff8a2b'), P('M54 140l7 -8l5 5l4 -3l3 5z', '#5fd43a'),
    P('M40 205q-2 -22 14 -26q18 -5 24 6q10 -8 24 -3q26 -8 44 2q22 4 21 21z', '#5d4fc0', ol(OUT, 3.5)), P('M44 200q8 -16 22 -15M84 190q-2 8 2 13M112 188q4 8 2 15', 'none', ol('#7f73e6', 3)), P('M128 185q18 -4 36 14l3 6h-34z', '#463a9c'), P('M44 184q2 -16 22 -15q16 1 15 13q-1 8 -18 8q-18 1 -19 -6z', '#fff3d6', ol(OUT, 3.2)), L('M54 176q8 -4 16 -2', '#e0c9a4', 2.4), P('M92 194l12 -3l2 11l-12 2z', '#ff6f91', ol(OUT, 2)),
    // flaps
    P('M26 88L4 116L10 204L31 212Z', '#eab06a', q), P('M10 122l3 76', 'none', ol('#fbd49a', 3)), P('M31 213L179 212L196 219L22 220Z', '#c78744', ol(OUT, 3.5)),
    // awning flap with stick
    L('M178 100L198 64', '#6d4427', 6), P('M24 88L177 84L204 52L4 58Z', '#e3a45f', q), P('M24 84L10 62L44 61L50 84Z', '#f3c284'), L('M12 63L196 57', '#fbd49a', 3), L('M60 85L52 60M140 82L150 57', '#c78744', 2.4),
    // arrows & patch
    P('M92 79v-9h-6l10 -9l10 9h-6v9zM114 78v-9h-6l10 -9l10 9h-6v9z', '#9a5f30'), P('M196 112l18 -7v22l-18 7z', '#e8dcb4', ol('#8a5a34', 2.4)), L('M199 118l12 -4M199 125l12 -4', '#b89a68', 2),
    // roof clutter: bent antenna, flag, tin-can chimney
    L('M58 60L48 22M58 60L76 26', OUT, 5), L('M58 60L48 22M58 60L76 26', '#b9c0d0', 2.4), C(48, 21, 4, '#ff4545', ol(OUT, 2.4)), C(76, 25, 4, '#ff4545', ol(OUT, 2.4)), P('M50 60q0 -9 9 -9t9 9z', '#7a5aa8', ol(OUT, 3)),
    R(146, 34, 20, 24, '#b9c0d0', ol(OUT, 3.6), 3), R(146, 40, 20, 9, '#ff5b6b', ol(OUT, 2)), R(149, 36, 4, 20, '#fff', op(.55)), P('M143 33h26l-5 -8h-16z', '#8f97ad', ol(OUT, 3.2)), P(scal(160, 14, 10, 8, 7, rng(4)), '#e6dcf0', op(.75)), C(172, 4, 5, '#e6dcf0', op(.55)),
    // welcome mat
    P('M70 214l72 -1l8 7H62z', '#4fae5a', ol(OUT, 3)), L('M78 217h58', '#a6e08a', 2, ' stroke-dasharray="1 5"'));

  const S = 'shelf_box'; let slats = ''; const sr = rng(5);
  shelf('box', lin(S + 'd', [[0, '#3a2036'], [1, '#5b3440']]) + lin(S + 'w', [[0, '#c98d55'], [1, '#a8693c']]) + lin(S + 'k', [[0, '#a58bb0'], [1, '#77598c']]),
    R(0, 0, 480, 150, u(S + 'd')), P(bricks(flat(0, 24, 480, 86), 6, 13, sr, .34), '#6b3d4e', op(.75)), P(bricks(flat(0, 24, 480, 86), 6, 13, sr, .15), '#2f182e', op(.6)),
    P('M40 24q4 26 -3 40M44 24q14 14 30 16M180 24q-4 20 6 34M318 24q8 18 0 30M330 24q18 8 24 26', 'none', ol('#7a5648', 3)), [[92, 60, 9, 6], [262, 78, 11, 7], [402, 58, 10, 7], [150, 84, 7, 5], [350, 86, 8, 5]].map(([x, y, a, b]) => E(x, y, a, b, '#83606a', ol('#2f182e', 2)) + E(x - a * .3, y - b * .3, a * .4, b * .3, '#ab8790')).join(''),
    L('M424 92q-8 -8 -16 0t-16 0', '#d98a86', 5), L('M424 92q-8 -8 -16 0t-16 0', '#eaa69c', 2),
    R(0, 0, 480, 22, u(S + 'k'), ol(OUT, 3)), R(0, 2, 480, 5, '#cdb8d4'), L('M78 2v20M214 2v20M352 2v20M118 22l5 -9l-4 -5M430 22l-6 -8', '#553a6c', 2.6), R(0, 23.5, 480, 8, OUT, op(.35)), tuft(178, 24, .7, '#5fae4a', ol(OUT, 2.2)), tuft(388, 24, .6, '#5fae4a', ol(OUT, 2.2)),
    // crate planks
    R(0, 107, 480, 22, u(S + 'w'), ol(OUT, 3)), L('M2 112H478', '#e6b37c', 2.6), L('M0 118q60 -3 120 0t120 -1t120 1t120 -1M30 123h40M160 124h60M300 123h30M400 124h50', '#94582f', 1.8), L('M122 108v20M244 108v20M362 108v20', OUT, 3), potShade(107),
    R(0, 129, 480, 21, '#7d4a2e', ol(OUT, 3)), L('M2 133H478', '#a56a40', 2.4), L('M10 142h70M140 143h60M262 141h70M380 143h60', '#643822', 2), [60, 184, 304, 420].map(x => R(x - 13, 129, 26, 21, '#93592f', ol(OUT, 3)) + C(x - 5, 139, 2.4, '#d8c3c8') + C(x + 5, 139, 2.4, '#d8c3c8')).join(''), slats);
}

/* ================= 2. TENT — under the overpass, teal dawn ================= */
{
  const r = rng(23), i = 'bg_tent', K = '#1f3a50', o = ol(K, 2.8), B = ['#ffd36b', '#ff9a5c', '#ff7aa8', '#8ff0d0'];
  const [s1, w1] = skyline(r, 0, 480, 372, 45, 92, 20, 38, .2), [s2] = skyline(r, 0, 480, 372, 24, 50, 26, 60, 0);
  const pillar = (x, w, y0, y1, c, k) => P(`M${x - w * .9} ${y0}H${x + w * .9}L${x + w * .5} ${y0 + w * .75}V${y1}H${x - w * .5}V${y0 + w * .75}Z`, c, k) + P(`M${x + w * .9} ${y0}L${x + w * .5} ${y0 + w * .75}V${y1}H${x + w * .16}V${y0}Z`, dk(c, .16)) + L(`M${x - w * .36} ${y0 + w * .9}V${y1 - 4}`, lt(c, .3), w * .08, op(.7));
  const tag = (d, c, k = '#24485c') => P(d, k, ol(k, 8)) + P(d, c, ol(k, 2));
  bg('tent', lin(i + 's', [[0, '#5fb9c4'], [.36, '#9ed8c8'], [.56, '#ffe0a4'], [.68, '#ffc38a']]) + lin(i + 'd', [[0, '#8fb0b0'], [1, '#688f99']]) + lin(i + 'u', [[0, '#1f4155'], [1, '#3b6f80']]) + lin(i + 'f', [[0, '#5d8b91'], [.4, '#6c9a9a'], [1, '#3b6577']]) + lin(i + 'w', [[0, '#7fb0b0'], [1, '#5b8f98']]) + glowDef(i + 'g', '#fff0c0', .9) + glowDef(i + 'o', '#ffb04a', .8) + lin(i + 'h', [[0, '#d8f0dc', 0], [.6, '#d8f0dc', .5], [1, '#d8f0dc', .1]]) + lin(i + 'a', [[0, '#16304a', 0], [1, '#16304a', .5]]) + clip(i + 'c', R(0, 318, 480, 86, '#000')),
    R(0, 0, 480, 520, u(i + 's')), cloud(120, 62, 60, 18, '#c5ebdf', '#f3fff2', r), cloud(350, 44, 74, 20, '#c5ebdf', '#f3fff2', r),
    // view beyond
    E(300, 300, 220, 120, u(i + 'g')), C(332, 262, 30, '#fffbe6'), P(s1, '#7fbdb8'), P(w1, '#ffeab0', op(.8)), P(s2, '#6daab0'),
    P('M0 372Q60 344 130 352T300 350T480 340V400H0Z', '#5b9a96'), P(scal(60, 356, 46, 22, 9, r) + scal(214, 356, 34, 16, 9, r) + scal(420, 350, 54, 24, 10, r), '#4c8a8a'),
    R(0, 230, 480, 170, u(i + 'h')),
    // back embankment wall with graffiti
    P('M0 330L480 318V404H0Z', u(i + 'w'), o), P('M0 330L480 318V327L0 339Z', '#a4cfc6', ol(K, 2.4)), L('M66 338V402M158 336V402M250 333V402M342 331V402M434 329V402', '#4a7d8a', 2.4),
    G(op(.8), tag('M284 392q-10 -8 -5 -20q-2 -17 14 -21q12 -11 24 -3q15 -7 23 5q16 1 15 17q8 13 -5 22q-16 6 -31 1q-20 5 -35 -1z', '#ff8fb4'), P('M282 380q10 6 34 4t36 -4q2 8 -6 12q-15 5 -28 1q-20 5 -34 -1z', '#d8648f'), L('M288 366q3 -9 12 -9M322 355q8 -2 12 3', '#ffe6ef', 3.4), E(304, 370, 8, 9.5, '#fff8ea', ol('#24485c', 2.6)), E(328, 370, 8, 9.5, '#fff8ea', ol('#24485c', 2.6)), C(306, 372, 3.6, '#24485c'), C(330, 372, 3.6, '#24485c'), L('M307 385q9 5 18 -1', '#24485c', 3),
      tag('M296 344l-3 -20l11 7l10 -13l10 13l12 -8l-4 21q-18 -5 -36 0z', '#ffd45c'), C(304, 337, 2.2, '#d08a2a'), C(314, 335, 2.2, '#d08a2a'), C(324, 337, 2.2, '#d08a2a'),
      tag('M206 390q-10 -16 -2 -26q10 -9 16 2q8 -10 16 0q6 12 -14 26z', '#b58cf0'), L('M208 370q2 -5 7 -4', '#efe2ff', 3), tag('M372 372l6 -14l6 14l14 2l-11 9l3 14l-12 -8l-12 8l3 -14l-11 -9z', '#8ce0ff'), L('M377 366l2 -4', '#fff', 3)),
    L('M292 396v7M330 397v6M224 392v8', '#ff8fb4', 2.6, op(.5)),
    // far pillars
    pillar(170, 24, 200, 396, '#7fb3b2', ol('#3f7484', 2.4)), pillar(258, 24, 200, 394, '#7fb3b2', ol('#3f7484', 2.4)),
    // deck
    P('M0 156H480V196L0 206Z', u(i + 'u')), P('M0 182L480 176V186L0 193Z', '#2b586c'), L('M40 156L70 204M130 156L146 202M230 156L232 200M330 156L318 198M428 156L402 197', '#2b586c', 7), L('M0 206L480 196', K, 3),
    P('M0 98H480V160H0Z', u(i + 'd'), o), R(0, 101, 480, 7, '#c0d8cd', op(.8)), R(0, 146, 480, 14, '#5a828e'), L('M0 146H480M92 99V159M240 99V159M388 99V159', '#4d7683', 2.4), G(op(.7), P('M104 128l14 -4l-2 -10l16 11l14 -9l-3 9h42v-9l22 14l-22 15v-9h-40l5 9l-17 -7l-15 9l1 -11z', '#ff9a72', ol('#3d6878', 4)), L('M126 127l8 -4M152 129h34', '#ffe6c8', 3), P('M120 134h66v3h-64z', '#c9604f')),
    R(262, 108, 86, 44, '#4c9a7c', ol('#2e5a68', 3), 5), R(266, 112, 78, 36, 'none', ol('#cfeedd', 2), 3), L('M280 141v-12q0 -7 7 -7h8M290 116l7 6l-7 6M312 121h22M312 130h16M312 139h20', '#e6f8ea', 3.2), L('M170 160v14M176 160v24M352 160v18', '#48707e', 3, op(.7)),
    // guard rail, sign, car
    L('M0 82H480M0 91H480', '#4f7f8c', 3), L('M20 78V99M80 78V99M140 78V99M200 78V99M260 78V99M320 78V99M380 78V99M440 78V99', '#4f7f8c', 4),
    G(op(.9), P('M196 80q0 -10 11 -11l9 -11h28l12 11q14 1 14 11z', '#e58b7a', ol('#4a6f80', 2.4)), P('M213 68l6 -7h9v7zM232 68v-7h9l7 7z', '#d6f2ee'), C(211, 81, 6, '#33586c'), C(255, 81, 6, '#33586c')),
    // big near pillars
    pillar(36, 58, 200, 414, '#86aaa9', o), pillar(430, 54, 194, 412, '#86aaa9', o), G('transform="translate(0 6)"', G(op(.7), P('M410 312q0 -17 18 -17t18 17q0 9 -7 13v8h-22v-8q-7 -4 -7 -13z', '#f4e8d0', ol('#24485c', 3)), E(421, 313, 4.4, 5.4, '#24485c'), E(435, 313, 4.4, 5.4, '#24485c'), L('M424 327v5M432 327v5', '#24485c', 2.6)), L('M408 262h36M408 268h36', '#f4c85c', 4, op(.6))),
    // barrel fire
    G('transform="translate(48 0)"',     E(334, 409, 34, 6, K, op(.35)), E(334, 350, 70, 62, u(i + 'o')), P('M322 362q-6 -14 5 -22q-2 -10 7 -17q1 9 7 12q9 8 4 27z', '#ff9a3d', ol('#b9583a', 2)), P('M328 362q-2 -9 5 -15q7 6 6 15z', '#ffe27a'), P('M315 360H353L350 407H318Z', '#8b6a72', o), L('M316 374H352M317 390H351', '#64495c', 3), L('M322 364l1 38', '#c59a92', 3, op(.8)), C(329, 383, 2.6, '#ffce5c'), C(340, 383, 2.6, '#ffce5c'), C(334, 397, 2.6, '#ffce5c')),
    // ground
    R(0, 404, 480, 116, u(i + 'f')), P('M0 404H480V412Q360 418 240 411T0 414Z', K, op(.3)), L('M0 446Q140 438 236 448T480 440M0 486Q120 494 250 484T480 490M70 410L-20 520M196 410L150 520M300 410L330 520M400 410L500 520', '#4a7886', 2.2), L('M0 449Q140 441 236 451T480 443M0 489Q120 497 250 487T480 493', '#a8d0c4', 1.6, op(.5)),
    E(382, 424, 120, 26, u(i + 'o'), op(.75)), E(200, 446, 200, 40, u(i + 'g'), op(.3)),
    P('M330 492q16 -9 44 -6q34 -5 40 6q2 10 -30 10q-26 6 -44 0q-20 -2 -10 -10z', '#a9ded6', ol('#44707f', 2.2)), L('M348 492h26M366 498h26', '#f4fff0', 2.4, op(.8)), L('M214 470l10 8l-4 9l14 5M120 494l12 -5l9 6', '#3f6b7a', 2.2),
    tuft(74, 416, 1, '#7dbb62', o), tuft(392, 417, .9, '#7dbb62', o), tuft(462, 420, 1.1, '#7dbb62', o), tuft(228, 409, .6, '#7dbb62', ol(K, 2)), tuft(28, 508, 1.1, '#7dbb62', o), tuft(452, 512, .9, '#7dbb62', o),
    P('M236 500l12 -4l3 9l-13 3z', '#e8e0c4', ol(K, 2)), G('transform="rotate(8 170 505)"', R(162, 500, 17, 10, '#4fa7c9', ol(K, 2), 3)),
    // string lights
    lights(56, 226, 286, 222, 30, 9, B, 1.05, '#24485c'), lights(286, 222, 412, 218, 18, 5, B, 1.05, '#24485c'),
    R(0, 440, 480, 80, u(i + 'a'), op(.55)));

  const H = 'home_tent', q = ol(OUT, 4.5);
  home('tent', glowDef(H + 'g', '#ffe08a', .95) + lin(H + 'i', [[0, '#5a2438'], [1, '#93402f']]),
    // rainfly shadow side + body
    L('M20 210L4 214M206 208L234 214M176 60L226 204', OUT, 5), L('M176 60L226 204', '#ffe0b0', 2),
    P('M112 34Q190 52 214 206L160 212Q160 90 112 34Z', '#d9562f', q), P('M112 34Q30 66 14 210L160 212Q168 98 112 34Z', '#ff8f3a', q),
    P('M102 42Q42 76 26 200l12 1Q50 84 108 44Z', '#ffb765'), P('M164 74q24 34 32 82', 'none', ol('#f07a48', 4)),
    P('M112 34Q150 52 176 60Q150 72 132 66Q82 66 40 104Q62 52 112 34Z', '#36b8a8', q), P('M106 42Q78 54 60 78Q92 56 126 58z', '#7fe0cc'),
    // door
    P('M100 84Q142 116 146 211H52Q56 118 100 84Z', u(H + 'i'), ol(OUT, 4)), E(100, 172, 46, 46, u(H + 'g')),
    P('M56 210q4 -20 22 -20q10 -6 18 2q22 -6 30 6q14 0 16 12z', '#3f7fd9', ol(OUT, 3)), L('M66 202q6 -7 14 -6M100 200q10 -4 18 2', '#86baff', 3), E(74, 190, 13, 8, '#fff3d6', ol(OUT, 3)),
    L('M100 92v28', OUT, 2.4), P('M91 120h18v5l4 16h-26l4 -16z', '#4b5a78', ol(OUT, 2.8)), P('M91 126h18l3 12h-24z', '#fff0a0'),
    P('M100 84Q142 116 146 211l22 0Q176 130 100 84Z', '#ffa95a', ol(OUT, 3.6)), P('M150 208q2 -50 -18 -86', 'none', ol('#fff3d6', 2.4) + ' stroke-dasharray="3 5"'), P('M155 158l14 4', 'none', ol('#4f9fe8', 5)),
    // patches
    P('M34 142l20 -4l3 20l-20 4z', '#ffd34d', ol(OUT, 3)), L('M33 148l-5 1M35 158l-5 1M54 143l5 -1M56 153l5 -1', OUT, 2), P('M184 132l15 2l4 18l-15 -1z', '#7a5fd0', ol(OUT, 3)),
    // flag
    L('M112 36V6', OUT, 5), L('M112 34V7', '#ffe0b0', 2), P('M113 6q14 -6 24 1q10 5 20 0l-6 17q-10 4 -18 0t-20 2z', '#7b4fd6', ol(OUT, 3.2)), P('M126 17q-5 -5 -1 -7q4 -1 4 2q2 -3 5 -1q3 3 -5 8z', '#ffd9ec'),
    // cooler, mug
    P('M176 184h44v28h-44z', '#e84f5f', ol(OUT, 4)), P('M173 176h50v11h-50z', '#fff3d6', ol(OUT, 4)), L('M181 194h14', '#ff9aa0', 3), P('M206 160h12v15h-12z', '#7fe0ff', ol(OUT, 3)), L('M219 163q7 1 5 6q-1 3 -5 3', OUT, 2.6), L('M210 154q-3 -4 0 -7M215 154q-3 -4 0 -8', '#fff', 2, op(.6)),
    tuft(20, 215, .9, '#6cc24a', ol(OUT, 2.6)), tuft(160, 217, .7, '#6cc24a', ol(OUT, 2.6)));

  const S = 'shelf_tent', sr = rng(41); let tarp = '';
  for (let x = 30; x < 480; x += 64) tarp += `M${x} 26q${n1(6 - sr() * 12)} 40 ${n1(4 - sr() * 8)} 80`;
  shelf('tent', lin(S + 'd', [[0, '#1c4a63'], [1, '#2f7386']]) + lin(S + 'w', [[0, '#f3ead6'], [1, '#c9c0c0']]) + lin(S + 'k', [[0, '#a9c4c0'], [1, '#6f949b']]),
    R(0, 0, 480, 150, u(S + 'd')), L(tarp, '#173d55', 7, op(.7)), L(tarp, '#4b95a3', 3, ' transform="translate(9 0)" opacity=".55"'), P('M210 58l34 -3l3 26l-35 3z', '#c4683f', ol('#163448', 2.6)), L('M208 64l-5 1M210 76l-5 1M246 60l5 -1M248 72l5 -1', '#e8dcc0', 2.2), P('M392 42l22 4l-3 20l-22 -4z', '#7a62b8', ol('#163448', 2.6)),
    R(0, 0, 480, 20, u(S + 'k'), ol(OUT, 3)), R(0, 2, 480, 5, '#d8e8dc'), L('M96 2v18M250 2v18M404 2v18M160 20l4 -8l-5 -5', '#4a7380', 2.6), P(rects([[20, 8, 34, 9], [122, 8, 34, 9], [196, 8, 34, 9], [292, 8, 34, 9], [350, 8, 34, 9], [430, 8, 34, 9]]), '#f2c24a', op(.65)), R(0, 21.5, 480, 8, OUT, op(.35)),
    [26, 92, 158, 224, 290, 356, 422, 470].map((x, k) => C(x, 30, 4, '#d8e8dc', ol(OUT, 2.2)) + L(`M${x} 27V20`, '#e8dcc0', 2)).join(''), lights(0, 32, 240, 32, 9, 7, ['#ffd36b', '#ff9a5c', '#8ff0d0'], .8, '#122f42'), lights(240, 32, 480, 32, 9, 7, ['#ff7aa8', '#ffd36b', '#8ff0d0'], .8, '#122f42'),
    // folding table
    R(0, 105, 480, 24, u(S + 'w'), ol(OUT, 3)), L('M2 110H478', '#fffdf2', 3), potShade(105, '#6a5a78'), L('M242 106v22', '#8d8496', 3), [[120, 119, 20], [392, 121, 15]].map(([x, y, a]) => L(`M${x - a} ${y}a${a} 4 0 1 0 ${a * 1.4} -3`, '#c9a98a', 2.4, op(.7))).join(''),
    R(0, 129, 480, 9, '#8794a8', ol(OUT, 3)), L('M2 132H478', '#c3cedb', 2.2), R(0, 138, 480, 12, '#173348'), [40, 206, 274, 440].map(x => L(`M${x} 139l${x % 4 ? 10 : -10} 14`, OUT, 9) + L(`M${x} 139l${x % 4 ? 10 : -10} 14`, '#9fb0c2', 4)).join(''), R(226, 126, 28, 12, '#66738a', ol(OUT, 3), 2));
}

/* ================= 3. VAN — neon car wash at night ================= */
{
  const r = rng(37), i = 'bg_van', K = '#1a1650', o = ol(K, 2.8), M = '#ff4fa8', Y = '#3fd8ff';
  const [s1, w1] = skyline(r, 0, 480, 350, 60, 150, 24, 46, .3);
  const streak = (x, y, w, h, c, a = .3) => { let d = ''; for (let k = 0, yy = y; yy < y + h; k++) { const ww = w * (1 - k * .06) * (.7 + r() * .5), hh = 4 + k * .5; d += `M${n1(x - ww / 2 + (r() - .5) * 5)} ${n1(yy)}h${n1(ww)}q3 ${n1(hh / 2)} 0 ${n1(hh)}h${n1(-ww)}q-3 ${n1(-hh / 2)} 0 ${n1(-hh)}z`; yy += hh + 2.5; } return P(d, c, op(a)); };
  bg('van', lin(i + 's', [[0, '#0d0f3d'], [.35, '#1f1b66'], [.6, '#5a2a92'], [.76, '#c0408f']]) + lin(i + 'b', [[0, '#41378c'], [1, '#2c2570']]) + lin(i + 't', [[0, '#120f42'], [1, '#2f2a86']]) + lin(i + 'f', [[0, '#2f2a72'], [.45, '#28235f'], [1, '#171444']]) + glowDef(i + 'm', M, .6) + glowDef(i + 'y', Y, .6) + lin(i + 'l', [[0, '#bfefff', .4], [1, '#bfefff', 0]]),
    R(0, 0, 480, 520, u(i + 's')), stars(r, 60, 210, '#cfe0ff'), P('M288 106a24 24 0 1 0 25 32a21 21 0 1 1 -25 -32z', '#e8e4ff', op(.9)), P(scal(300, 150, 50, 7, 7, r, .1, Math.PI, 6.28), '#3c2f8a', op(.8)), P(scal(190, 214, 70, 9, 8, r, .1, Math.PI, 6.28), '#54318f', op(.8)),
    P(s1, '#34256f'), P(w1, '#ff9ad0', op(.5)), G(op(.85), palm(446, 340, 158, -8, 1.1, ['#2b1c5e', '#3d3190'], '', 4), palm(204, 350, 150, -14, .9, ['#2b1c5e', '#3d3190'], '', 9)),
    // glow behind
    E(330, 300, 250, 170, u(i + 'm')), E(250, 250, 150, 110, u(i + 'y')),
    // car wash building
    P('M182 272H470V404H182Z', u(i + 'b'), o), P('M172 258H480V280H172Z', '#5b4bb0', o), R(174, 261, 306, 5, '#8d7ae0', op(.8)), neon('M174 284H480', Y, 3),
    P(rects([...Array(20)].map((_, k) => [184 + k * 15, 386 + (k % 2) * 8, 15, 8])), '#6a5bc0', op(.75)),
    // big arch sign
    P('M214 258q0 -72 92 -72t92 72z', '#3a2f86', o), neon('M226 252q4 -54 80 -54t80 54', M, 3.6),
    neon('M268 238q-9 0 -8 -9q1 -7 11 -8l10 -11h30l12 11q17 1 17 10q0 7 -8 7z', Y, 2.6), C(281, 239, 6, '#241c66', ol('#c4f6ff', 2.6)), C(319, 239, 6, '#241c66', ol('#c4f6ff', 2.6)), L('M285 220l5 -6h8v6M304 220v-6h7l5 6', '#c4f6ff', 2), [[250, 226, 5], [362, 226, 6], [352, 213, 4], [260, 211, 3.5], [372, 240, 4]].map(([x, y, a]) => C(x, y, a + 2, Y, op(.25)) + C(x, y, a, 'none', ol('#d6f8ff', 1.8))).join(''),
    // tunnel openings with brushes
    [[204, 300, 76, M, Y], [300, 300, 76, Y, M]].map(([x, y, w, a, b]) => P(`M${x} 404V${y + 14}q0 -14 14 -14h${w - 28}q14 0 14 14V404Z`, u(i + 't'), o) + [0, 1, 2, 3].map(k => P(`M${x + 6 + k * 17} ${y + 8}h13l${k % 2 ? 2 : -1} 74q-7 9 -13 0z`, mx(k % 2 ? a : b, '#2a2170', .42)) + L(`M${x + 10 + k * 17} ${y + 12}v66`, mx(k % 2 ? a : b, '#8a80e0', .3), 2)).join('') + neon(`M${x} 402V${y + 14}q0 -14 14 -14h${w - 28}q14 0 14 14V402`, a, 2.4)).join(''),
    // kiosk + vacuum
    P('M396 308h60v96h-60z', '#4a3f98', o), P('M402 316h48v34h-48z', '#ffc98a', o), P('M402 316h48v9q-6 6 -12 0q-6 6 -12 0q-6 6 -12 0q-6 6 -12 0z', '#e8609c', ol(K, 2)), C(426, 340, 7, '#8a4a78'), P('M414 350q2 -9 12 -9t12 9z', '#8a4a78'), L('M404 366h44M404 378h44', '#352b7c', 3), P(scal(290, 404, 40, 12, 8, r, .1, Math.PI, 6.28), '#a9b4f0', op(.55)), P(scal(232, 404, 30, 10, 7, r, .1, Math.PI, 6.28), '#c49aec', op(.5)),
    [[252, 372, 5], [270, 356, 3.5], [330, 366, 5], [345, 350, 3], [286, 330, 4], [388, 330, 3.5], [240, 334, 3]].map(([x, y, a]) => C(x, y, a, '#d6f0ff', op(.18)) + C(x, y, a, 'none', ol('#d6f0ff', 1.4) + op(.7)) + C(x - a * .3, y - a * .3, a * .25, '#fff', op(.8))).join(''),
    // lamp post
    L('M160 404V168', K, 8), L('M160 404V168', '#5b4bb0', 4), L('M160 168q0 -12 -14 -12h-20', K, 7), L('M160 168q0 -12 -14 -12h-20', '#5b4bb0', 3), P('M104 152h28v10h-28z', '#7a6ad0', o), P('M106 164L52 404H206L130 164Z', u(i + 'l')), R(107, 161, 22, 4, '#e6faff'),
    // ground: wet asphalt
    R(0, 404, 480, 116, u(i + 'f')), R(0, 400, 480, 8, '#7a6ad0', o), R(0, 401, 480, 3, '#a99af0', op(.7)), R(0, 409, 480, 7, '#0f0c36', op(.4)),
    streak(242, 416, 84, 80, M, .26), streak(338, 416, 84, 86, Y, .22), streak(306, 424, 60, 80, '#ffd0ef', .13), streak(426, 416, 46, 60, '#ffc98a', .22), streak(120, 416, 60, 60, '#bfefff', .13),
    L('M36 416L-34 520M146 416L112 520M256 416L260 520M366 416L410 520', '#d8d4ff', 5, op(.42)), L('M452 416L520 484', '#d8d4ff', 5, op(.42)),
    P('M156 500q18 -9 48 -6q30 -3 32 6q-4 10 -36 9q-34 4 -44 -9z', '#7c4cc8', op(.55)), L('M176 500h28', '#ffb8e4', 2.4, op(.8)), P('M396 498q12 -7 36 -5q20 1 18 8q-10 7 -34 6q-22 0 -20 -9z', '#3f8fd0', op(.5)), L('M412 499h18', '#c4f6ff', 2.4, op(.8)), P('M264 470q10 -5 26 -3q12 3 2 8q-18 4 -28 -5z', '#120f3c', op(.5)));

  const H = 'home_van', q = ol(OUT, 4.5), wheel = x => C(x, 192, 20, '#2a2440', q) + C(x, 192, 10.5, '#d5d9ea', ol(OUT, 3)) + C(x, 192, 3.6, '#ff5b7a', ol(OUT, 2)) + L(`M${x - 13} 184q3 -6 8 -8`, '#6a6290', 3), brk = x => P(`M${x - 17} 196h34v18h-34z`, '#a59ab4', ol(OUT, 3.6)) + P(`M${x - 13} 182h26v14h-26z`, '#bdb3ca', ol(OUT, 3.6)) + R(x - 10, 201, 7, 7, OUT, op(.7)) + R(x + 3, 201, 7, 7, OUT, op(.7)) + R(x - 4, 186, 8, 6, OUT, op(.7));
  home('van', glowDef(H + 'g', '#ffd36b', .9) + clip(H + 'c', P('M8 80Q8 54 34 54H176Q196 54 208 84L222 122Q234 126 234 142V184H8Z', '#000')),
    brk(182), R(20, 176, 200, 14, '#1b1430'), wheel(60),
    P('M8 80Q8 54 34 54H176Q196 54 208 84L222 122Q234 126 234 142V184H8Z', '#ff9b3d', q), G(`clip-path="${u(H + 'c')}"`, P('M0 44H240V122Q190 118 176 132Q140 160 90 142T0 132Z', '#fff3d6'), P('M0 164H240V190H0Z', '#d86a24'), L('M0 134Q46 126 92 145T178 134Q192 120 240 124', '#ff4f7d', 6), L('M20 62H180', '#fff', 5), P('M208 186L222 118H240V190Z', '#d86a24', op(.7))),
    P('M8 80Q8 54 34 54H176Q196 54 208 84L222 122Q234 126 234 142V184H8Z', 'none', q),
    // windows
    P('M176 66q12 0 18 16l14 36H168V74q0 -8 8 -8z', '#54c8f0', ol(OUT, 3.8)), P('M176 72q8 0 12 12l4 10L174 112V76z', '#c9f3ff', op(.75)), C(197, 110, 7, '#ff9fc4', ol(OUT, 2.4)), C(193, 105, 3, '#ff9fc4', ol(OUT, 2)), C(201, 105, 3, '#ff9fc4', ol(OUT, 2)),
    P('M22 74q0 -6 6 -6h40q6 0 6 6v34H22z', '#ffcf62', ol(OUT, 3.8)), P('M24 70h16q2 22 -16 32zM72 70H56q-2 22 16 32z', '#a04fd0', ol(OUT, 2.2)), P('M38 108q-1 -14 10 -14t10 14z', '#3c9f3c', ol(OUT, 2.2)), P('M48 94q-10 -4 -8 -13q8 2 8 9q1 -9 9 -10q0 10 -9 14z', '#5fd43a', ol(OUT, 2)),
    // open side door
    P('M86 66h68v114H86z', '#4a2350', ol(OUT, 3.8)), E(120, 128, 40, 56, u(H + 'g')), P('M88 150h64v28H88z', '#5d4fc0', ol(OUT, 2.6)), P('M90 142h22v12H90z', '#fff3d6', ol(OUT, 2.6), 4), L('M98 164h40', '#8d7df0', 3), lights(88, 74, 152, 74, 8, 4, ['#7be0ff', '#ff7aa8', '#ffd36b'], .8), C(120, 106, 10, '#ff5fb0', ol(OUT, 2.4)), C(120, 106, 4, '#ffd34d'), P('M154 62h12v120h-12z', '#ffb257', ol(OUT, 3.4)), L('M160 116v14', OUT, 3.4),
    // stickers, lights, bumper
    P('M22 158q-3 -9 4 -10q5 0 6 4q2 -4 7 -3q7 2 0 11l-8 7z', '#ff4f7d', ol(OUT, 2.4)), C(222, 146, 7.5, '#fff0a0', ol(OUT, 3)), P('M196 134h12', 'none', ol(OUT, 3)), P('M200 172h38v13h-38z', '#c9cfe0', ol(OUT, 3.8), 5), L('M206 176h22', '#fff', 2.4), P('M2 172h26v12H2z', '#c9cfe0', ol(OUT, 3.6)), P('M204 156l10 3l-2 6l-11 -2z', '#c98a4a', ol(OUT, 2)),
    // roof junk
    P('M26 44h84v9H26z', '#b98cf0', ol(OUT, 3.8), 4), P('M28 34h80v11H28z', '#7fd0ff', ol(OUT, 3.8), 4), L('M44 34v20M92 34v20', '#ff5b6b', 4), P('M50 33v-15q0 -5 5 -5h22q5 0 5 5v15z', '#c98a4a', ol(OUT, 3.4)), L('M66 14v18M51 23h30', '#e8dcb4', 3), P('M122 54v-10h16v10z', '#9aa3bc', ol(OUT, 3.2)), P('M119 45q0 -10 11 -10t11 10z', '#c9cfe0', ol(OUT, 3.2)), P(scal(140, 22, 10, 8, 7, rng(4)) + scal(152, 10, 6, 5, 6, rng(5)), '#d9c8ff', op(.75)), L('M172 54L190 20', OUT, 4.6), L('M172 54L190 20', '#c9cfe0', 2), P('M190 20l12 4l-10 6z', '#ff5b6b', ol(OUT, 2.4)),
    // step
    P('M92 196h54v8H92z', '#6d4a8a', ol(OUT, 3.4)), P('M96 204h8v10h-8zM134 204h8v10h-8z', '#52346e', ol(OUT, 3)));

  const S = 'shelf_van'; let shag = '', shg2 = ''; const sr = rng(8);
  for (let x = 6; x < 480; x += 13) for (let y = 36; y < 100; y += 14) { shag += `M${n1(x + sr() * 6)} ${n1(y + sr() * 6)}q${n1(-3 + sr() * 6)} 6 ${n1(-3 + sr() * 6)} 9`; }
  shelf('van', lin(S + 'd', [[0, '#451d66'], [1, '#6d2f86']]) + lin(S + 'c', [[0, '#8f98bd'], [.25, '#f2f6ff'], [.5, '#a5aecf'], [1, '#5d6491']]) + lin(S + 'w', [[0, '#9aa5c8'], [1, '#6c769f']]) + glowDef(S + 'm', M, .5) + glowDef(S + 'y', Y, .4),
    R(0, 0, 480, 150, u(S + 'd')), L(shag, '#8a449f', 3, op(.65)), E(120, 60, 150, 60, u(S + 'm')), E(370, 60, 150, 60, u(S + 'y')),
    neon('M22 40H458', M, 2.4),
    R(0, 0, 480, 24, u(S + 'c'), ol(OUT, 3)), [70, 178, 302, 410].map(x => C(x, 12, 3.4, '#6d7499', ol(OUT, 2))).join(''), P('M212 3h56v17h-56z', '#ffd34d', ol(OUT, 2.8)), L('M219 8v7M225 8v7M231 8v7M249 8v7M255 8v7M261 8v7', '#a4522a', 2.6), P('M240 16l-5 -5q0 -4 3 -3l2 2l2 -2q3 -1 3 3z', '#ff4f7d'), P('M18 5h30v14H18z', '#ff4f5f', ol(OUT, 2.8)), L('M23 9h12', '#ffc0c0', 2.4), P('M432 5h30v14h-30z', '#ff4f5f', ol(OUT, 2.8)), L('M437 9h12', '#ffc0c0', 2.4), R(0, 25.5, 480, 8, OUT, op(.35)),
    R(0, 105, 480, 27, u(S + 'w'), ol(OUT, 3)), L('M2 110H478', '#d7def2', 2.6), L('M2 117H478M2 124H478', '#59628c', 2), potShade(105), P([...Array(16)].map((_, k) => `M${k * 31 + 8} 113l9 0M${k * 31 + 22} 120.5l9 0M${k * 31 + 6} 128l9 0`).join(''), 'none', ol('#c3cbe6', 2)),
    R(0, 132, 480, 18, '#3a2f6e', ol(OUT, 3)), L('M2 136H478', '#6f60b8', 2.4), [30, 135, 240, 345, 450].map(x => C(x, 142, 3, '#a5aecf', ol(OUT, 1.8))).join(''));
}

/* ================= 4. TRAILER — desert park, golden hour ================= */
{
  const r = rng(51), i = 'bg_trailer', K = '#7a3a3a', o = ol(K, 2.6);
  const mesa = (x, w, h, b, c, s) => { const y = b - h; return P(`M${x - w * .7} ${b}Q${x - w * .52} ${b - h * .4} ${x - w * .46} ${y + 6}L${x - w * .4} ${y}H${x - w * .1}l6 5H${x + w * .3}l5 -4H${x + w * .42}L${x + w * .47} ${y + 9}Q${x + w * .55} ${b - h * .35} ${x + w * .75} ${b}Z`, c) + P(`M${x + w * .1} ${b}L${x + w * .14} ${y + 4}H${x + w * .3}l5 -4H${x + w * .42}L${x + w * .47} ${y + 9}Q${x + w * .55} ${b - h * .35} ${x + w * .75} ${b}Z`, s) + L(`M${x - w * .44} ${y + h * .22}H${x + w * .06}M${x - w * .47} ${y + h * .36}H${x + w * .05}`, s, 2.6, op(.6)); };
  const cactus = (x, y, s, c, ow = 2.6) => at(x, y, s, P('M-9 0V-62q0 -10 9 -10t9 10V0z', c, ol(K, ow)), P('M-9 -20h-10q-12 0 -12 -12v-12q0 -6 6 -6t6 6v10h10zM9 -30h9q3 0 3 -3v-14q0 -6 6 -6t6 6v18q0 11 -12 11h-12z', c, ol(K, ow)), P('M-9 -21v13h18v-10V-31z', c), L('M-3 -60V-4M4 -56V-4M-25 -42v9', dk(c, .22), 2), L('M-6 -62v20', lt(c, .4), 2.4), P('M-5 -72q-3 -7 2 -6q3 -5 6 0q5 -1 2 6z', '#ff7a9a', ol(K, 2)));
  const flam = (x, y, s, f = 1, c = '#f77f9c', k = K) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})">` + L('M-3 0V-26M4 0V-24', k, 2.4) + P('M-14 -34q2 -10 16 -9q10 0 13 -8q2 -8 -5 -12q-8 -3 -10 5q-6 -1 -4 -7q4 -10 15 -8q13 5 10 20q-3 22 -20 23q-14 0 -21 6q-1 -6 6 -10z', c, ol(k, 2.6)) + P('M-8 -33q8 -6 16 -2q-3 8 -12 7z', dk(c, .16)) + P('M-1 -60l-7 4l1 6l6 -3z', '#fff3d6', ol(k, 1.8)) + C(5, -63, 1.6, OUT) + '</g>';
  bg('trailer', lin(i + 's', [[0, '#e8604a'], [.26, '#ff8f4c'], [.5, '#ffc765'], [.66, '#fff0b4']]) + lin(i + 'f', [[0, '#f3b86c'], [.35, '#eaa15c'], [1, '#bd6a48']]) + glowDef(i + 'g', '#fff6c8', 1) + lin(i + 'h', [[0, '#ffe3a0', 0], [.7, '#ffe3a0', .55], [1, '#ffe3a0', .1]]) + lin(i + 'v', [[0, '#e3e6dc'], [.45, '#c5b9ae'], [1, '#9f8a8a']]) + lin(i + 'a', [[0, '#5a2440', 0], [1, '#5a2440', .45]]),
    R(0, 0, 480, 520, u(i + 's')), E(300, 262, 270, 220, u(i + 'g')), C(300, 262, 50, '#fffbe0'), [0, 1, 2].map(k => R(236 + k * 6, 272 + k * 11, 128 - k * 12, 3 + k, '#ffd98a', op(.75))).join(''),
    cloud(96, 128, 70, 14, '#ffb070', '#ffd9a0', r), cloud(392, 168, 66, 13, '#ffbe78', '#ffe6b4', r), cloud(230, 92, 44, 9, '#ff9e62', '#ffc48c', r), L('M150 214q6 -6 10 0q4 -6 10 0M186 200q5 -5 8 0q3 -5 8 0', '#b8564a', 2.4),
    // mesas
    mesa(104, 120, 92, 352, '#ee9d68', '#dd8560'), mesa(420, 110, 112, 352, '#ee9d68', '#dd8560'), mesa(236, 64, 50, 352, '#f5b476', '#e79c69'), mesa(338, 50, 32, 352, '#f5b476', '#e79c69'),
    P('M0 344Q80 332 170 346T340 344T480 338V410H0Z', '#dc9560'), P('M0 366Q110 350 240 364T480 356V410H0Z', '#cf8558'), R(0, 260, 480, 140, u(i + 'h')),
    // power poles
    [[214, 252, .8], [268, 286, .6], [304, 304, .45]].map(([x, y, s]) => L(`M${x} ${y}V372M${x - 24 * s} ${y + 12 * s}H${x + 24 * s}M${x - 17 * s} ${y + 26 * s}H${x + 17 * s}`, '#a65c4a', 5 * s)).join(''), L('M-10 190Q110 270 195 262Q236 294 254 293Q280 312 293 309M480 200Q370 330 315 309', '#a65c4a', 1.6, op(.8)),
    // water tower
    L('M390 316l-9 50M424 316l9 50M407 316v50M384 344h46', '#a8604e', 3.4), P('M382 286h50v26q-25 12 -50 0z', '#d9967a', ol('#a8604e', 2.4)), P('M416 286h16v26q-6 4 -16 5z', '#c27c68'), P('M378 287q29 -26 58 0z', '#c97a66', ol('#a8604e', 2.4)), P('M396 294q10 -6 20 0q-2 10 -10 10t-10 -10z', '#ffe2b4', op(.7)),
    // neighbours: airstream
    E(332, 400, 74, 6, K, op(.35)), P('M268 392V366q0 -30 32 -30h62q34 0 34 32v24z', u(i + 'v'), o), P('M276 354q6 -13 24 -13h60q16 0 24 12z', '#fffaf0', op(.65)), L('M284 338V392M382 344V392M268 372H396', '#8d7a7c', 2, op(.7)), R(266, 378, 131, 6, '#e8775c', ol(K, 2)), P('M292 392V356q0 -7 7 -7h12q7 0 7 7v36z', '#c06a58', o), C(305, 362, 5.5, '#ffe9a8', ol(K, 2)), win(330, 354, 36, 15, { g: '#ffe9a8', fr: '#a68f8c', o: K, sill: 0, ow: 2 }), C(290, 394, 8, '#5a3440', o), C(368, 394, 8, '#5a3440', o), C(368, 394, 3, '#d8c4b4'), P('M398 384h14l4 8h-18z', '#8d7a7c', o), P('M326 342h48l7 10h-62z', '#6fb5a4', ol(K, 2)), P('M338 342h12l1 10h-15zM362 342h12l7 10h-14z', '#fff0d0'),
    // picket fence + mailbox right
    P([0, 1, 2, 3, 4].map(k => `M${428 + k * 13} 408V380l4.5 -5l4.500 5V408z`).join(''), '#f6dcb8', ol(K, 2.2)), R(422, 386, 70, 5, '#f6dcb8', ol(K, 2)), R(422, 398, 70, 5, '#f6dcb8', ol(K, 2)),
    cactus(248, 400, .82, '#8fae64'), cactus(420, 398, .5, '#a3b070'),
    // ground
    R(0, 402, 480, 118, u(i + 'f')), P('M0 402Q120 396 240 403T480 401V412Q330 418 200 411T0 415Z', '#d18a56', op(.8)), P('M150 520Q230 452 236 406H300Q318 452 440 520Z', '#f7c67e', op(.5)), L('M168 520Q240 460 244 410M420 520Q316 460 292 410', '#c97e50', 3, op(.5) + ' stroke-dasharray="14 7"'),
    P('M268 402h130l64 26q-90 8 -150 -4z', K, op(.16)), E(300, 440, 230, 48, u(i + 'g'), op(.35)),
    L('M20 452q24 -5 48 0M330 446q30 -5 54 1M96 484q30 -6 60 0M250 474q22 -4 44 0M390 482q26 -5 50 0M200 506q30 -5 54 0', '#c0744c', 2.4, op(.6)), L('M22 455q24 -5 44 0M332 449q30 -5 50 1M98 487q30 -6 56 0M392 485q26 -5 46 0', '#ffdc9a', 1.8, op(.7)),
    flam(276, 414, .62), flam(398, 418, .66, -1), flam(446, 426, .82, -1, '#ff8fae'),
    [[34, 500, 9, 6], [52, 505, 5, 4], [452, 502, 10, 7], [342, 508, 6, 4], [224, 494, 5, 3.4]].map(([x, y, a, b]) => E(x, y, a, b, '#b8805e', ol(K, 2.2)) + E(x - a * .3, y - b * .35, a * .42, b * .3, '#eebf8c')).join(''),
    C(372, 494, 11, 'none', ol('#a8683c', 2.4)), L('M362 490q10 -8 20 3M364 500q12 2 17 -9M370 484q-4 12 6 20M377 485q-12 8 -9 18M363 494h18', '#a8683c', 1.8), tuft(74, 508, .9, '#a8a258', o), tuft(470, 440, .9, '#a8a258', o), tuft(256, 409, .6, '#a8a258', ol(K, 2)), R(0, 440, 480, 80, u(i + 'a'), op(.5)));

  const H = 'home_trailer', q = ol(OUT, 4.5);
  home('trailer', lin(H + 'b', [[0, '#fff6e0'], [1, '#ead3b8']]) + clip(H + 'c', P('M8 92Q8 66 34 66H196Q232 66 232 104V172Q232 184 220 184H20Q8 184 8 172Z', '#000')) + glowDef(H + 'g', '#ffe08a', .9),
    P('M40 182h20v28H40zM182 182h20v28h-20z', '#a59ab4', ol(OUT, 3.6)), P('M12 184h216l-5 14H17z', '#6a4a5e', ol(OUT, 3.6)), L('M34 186v10M58 186v10M160 186v10M206 186v10', OUT, 2.6), C(160, 196, 17, '#2a2440', q), C(160, 196, 8, '#d5d9ea', ol(OUT, 3)),
    P('M8 92Q8 66 34 66H196Q232 66 232 104V172Q232 184 220 184H20Q8 184 8 172Z', u(H + 'b'), q),
    G(`clip-path="${u(H + 'c')}"`, R(0, 124, 240, 40, '#36b3a8'), R(0, 124, 240, 7, '#83e0cd'), R(0, 164, 240, 6, '#ff7a5c'), P('M208 60q14 60 4 130h40V60z', OUT, op(.14)), R(16, 71, 190, 6, '#fff'), L('M80 66V184M176 66V184', '#c9ae98', 2), P(rects([[86, 176, 86, 3]]), '#c9ae98')), P('M8 92Q8 66 34 66H196Q232 66 232 104V172Q232 184 220 184H20Q8 184 8 172Z', 'none', q),
    // windows
    win(20, 92, 46, 32, { g: '#ffd76b', fr: '#fff', o: OUT, cur: '#ff7aa0', ow: 3.6, sill: 0 }), P('M15 130h56v13H15z', '#a8603c', ol(OUT, 3.4)), [22, 34, 46, 58].map((x, k) => C(x + 3, 126 - (k % 2) * 3, 6.5, ['#ff5b7a', '#ffd34d', '#c78cff', '#ff8a2b'][k], ol(OUT, 2.4)) + C(x + 3, 126 - (k % 2) * 3, 2, '#fff3d6')).join(''), win(184, 92, 34, 30, { g: '#ffd76b', fr: '#fff', o: OUT, ow: 3.6, sill: 0 }), P('M190 122q0 -14 9 -14t9 14z', '#5b2a86', ol(OUT, 2)), 
    // door
    P('M96 186V98q0 -8 8 -8h34q8 0 8 8v88z', '#ff9a4a', ol(OUT, 4)), P('M136 90q10 0 10 8v88h-9z', '#d9702e'), R(105, 100, 30, 34, '#ffe08a', ol(OUT, 3), 5), P('M120 104l3.500 8l8 1l-6 5l2 8l-7.500 -4l-7.500 4l2 -8l-6 -5l8 -1z', '#ff5b7a', ol(OUT, 2)), C(137, 148, 3.6, '#ffe08a', ol(OUT, 2.4)), L('M102 104v72', '#ffc58a', 2.6),
    P('M88 188h66v10H88z', '#c98a56', ol(OUT, 3.6)), P('M80 200h82v13H80z', '#b3733f', ol(OUT, 3.6)), L('M92 191h54M85 204h70', '#ecb988', 2.4),
    // awning
    P('M82 76h80l16 26H66z', '#ff5b6b', ol(OUT, 4)), P('M98 76h16l-2 26H89zM130 76h16l10 26h-23z', '#fff3d6'), P('M66 102h112q-3 9 -14 9t-14 -6q-3 6 -14 6t-14 -6q-3 6 -14 6t-14 -6q-3 6 -14 6t-14 -9z', '#e2475c', ol(OUT, 3.4)), P('M82 76h80l16 26H66z', 'none', ol(OUT, 4)),
    lights(10, 82, 66, 104, 6, 3, ['#ffd34d', '#7be0ff'], .95), lights(178, 102, 230, 84, 6, 3, ['#ff7aa8', '#ffd34d'], .95),
    // roof: satellite dish, AC, plastic flamingo
    P('M30 66V50h40v16z', '#c9cfe0', ol(OUT, 3.8)), L('M37 55h26M37 60h26', '#8790ac', 2.4), P(scal(76, 36, 9, 7, 7, rng(3)), '#fff3e0', op(.6)), L('M192 66V46', OUT, 7), L('M192 66V46', '#c9cfe0', 3), P('M172 20q-6 22 12 31t32 -4z', '#e8edf6', ol(OUT, 3.8)), P('M176 26q-1 16 11 21q10 4 20 0z', '#b4bcd4'), L('M193 34l12 -14', OUT, 4), C(206, 19, 4, '#ff5b6b', ol(OUT, 2.4)), flam(122, 66, .82, 1, '#ff7fa6', OUT), 
    // gas bottle, tyre planter
    P('M196 190q0 -8 9 -8t9 8v22h-18z', '#ff5b6b', ol(OUT, 3.6)), R(201, 177, 8, 6, '#c9cfe0', ol(OUT, 2.8)), L('M201 192v14', '#ffb0b0', 2.6), P('M10 196h34v17H10z', '#3a3050', ol(OUT, 3.8), 8), L('M16 202h20', '#6a6290', 2.6), P('M16 196q-6 -16 4 -18q2 -8 9 -4q9 -2 8 8q6 6 0 14z', '#5fc24a', ol(OUT, 3)), C(22, 186, 3.4, '#ff7aa8', ol(OUT, 1.8)), C(32, 182, 3.4, '#ffd34d', ol(OUT, 1.8)));

  const S = 'shelf_trailer', sr = rng(4); let paper = '';
  for (let k = 0; k < 13; k++) for (let j = 0; j < 3; j++) { const x = 20 + k * 38 + (j % 2) * 19, y = 42 + j * 24; paper += [0, 1, 2, 3, 4].map(a => C(x + Math.cos(a * 1.257) * 5, y + Math.sin(a * 1.257) * 5, 3.8, j % 2 ? '#c97a52' : '#b8604e')).join('') + C(x, y, 2.8, '#e8b368'); }
  shelf('trailer', lin(S + 'd', [[0, '#8f4a44'], [1, '#a8604c']]) + lin(S + 'c', [[0, '#7d8aa8'], [.3, '#f6faff'], [.6, '#aab6cf'], [1, '#67708f']]) + lin(S + 'w', [[0, '#e6a868'], [1, '#c57d4a']]),
    R(0, 0, 480, 150, u(S + 'd')), P(rects([...Array(12)].map((_, k) => [k * 40 + 10, 24, 20, 84])), '#9c5648', op(.6)), G(op(.75), paper), L('M0 96H480', '#7a3a3a', 3), R(0, 96, 480, 10, '#c98358'), L('M0 98H480', '#eab27a', 2),
    R(0, 0, 480, 22, u(S + 'w'), ol(OUT, 3)), L('M2 4H478', '#ffd394', 3), L('M10 12h60M96 14h70M190 11h50M270 14h80M380 12h70', '#a05e38', 2), [80, 178, 254, 362].map(x => L(`M${x} 2v19`, OUT, 2.8) + C(x - 6, 11, 2, '#7a4630') + C(x + 6, 11, 2, '#7a4630')).join(''), R(0, 23.5, 480, 8, OUT, op(.35)),
    R(0, 105, 480, 23, '#46bdb0', ol(OUT, 3)), L('M2 110H478', '#a4f0de', 2.6), P([...Array(40)].map(() => { const x = n1(sr() * 474), y = n1(113 + sr() * 12), k = sr() > .5; return k ? `M${x} ${y}l5 -2l-1 4z` : `M${x} ${y}h5v1.800h-5z`; }).join(''), '#e8fff4', op(.65)), potShade(105),
    R(0, 128, 480, 12, u(S + 'c'), ol(OUT, 3)), L('M2 134H478', '#59628c', 1.8), R(0, 140, 480, 10, '#8a4438', ol(OUT, 3)));
}

/* ================= 5. APARTMENT — brownstone block at sunset ================= */
{
  const r = rng(67), i = 'bg_apartment', K = '#532546', o = ol(K, 2.6), [s1, w1] = skyline(r, 200, 330, 402, 78, 132, 14, 26, .25), W = (x, y, w, h, k = {}) => win(x, y, w, h, { fr: '#d49a86', o: K, ow: 2.3, ...k });
  const cornice = (x, y, w, c) => P(`M${x - 7} ${y}H${x + w + 7}V${y + 9}H${x + w + 3}V${y + 17}H${x - 3}V${y + 9}H${x - 7}Z`, c, o) + L(`M${x - 4} ${y + 3}H${x + w + 4}`, lt(c, .4), 2.4) + P(rects([...Array(Math.floor(w / 12))].map((_, k) => [x + 4 + k * 12, y + 10, 5, 6])), dk(c, .3));
  const fe = (x, y, w) => R(x, y, w, 6, '#6a3f60', ol(K, 2)) + L(`M${x} ${y}v-20H${x + w}v20` + [...Array(Math.floor(w / 8))].map((_, k) => `M${x + 8 + k * 8} ${y}v-20`).join(''), '#6a3f60', 2.2);
  bg('apartment', lin(i + 's', [[0, '#8b5fc4'], [.2, '#e2749f'], [.42, '#ff9f86'], [.62, '#ffd9a0']]) + lin(i + 'l', [[0, '#a85560'], [1, '#8e4658']]) + lin(i + 'r', [[0, '#c77a68'], [1, '#a65c5e']]) + lin(i + 'f', [[0, '#c69a9c'], [.4, '#b98c98'], [1, '#855f80']]) + glowDef(i + 'g', '#fff0b4', .95) + glowDef(i + 'w', '#ffd98a', .8) + lin(i + 'h', [[0, '#ffc39a', 0], [1, '#ffc39a', .28]]) + lin(i + 'a', [[0, '#3a1a4a', 0], [1, '#3a1a4a', .45]]),
    R(0, 0, 480, 520, u(i + 's')), cloud(262, 70, 60, 12, '#e98fb0', '#ffc0c0', r), cloud(130, 48, 50, 11, '#c779b4', '#eca0c0', r), cloud(400, 56, 54, 11, '#d982b0', '#f7b0bc', r),
    E(268, 290, 150, 150, u(i + 'g')), C(262, 266, 32, '#fff6d4'), P(s1, '#e58f8c'), P(w1, '#ffe2a8', op(.8)), P('M210 402V334h20v-14h22v20h24v-10h26v72z', '#c97482'), P(scal(256, 398, 40, 22, 9, r), '#9b7a6c'),
    // left brownstone (home sits here)
    P('M-10 106H216V404H-10Z', u(i + 'l'), o), P(bricks(flat(-10, 124, 226, 280), 30, 13, r, .16), '#bb6a6c', op(.8)), P(bricks(flat(-10, 124, 226, 280), 30, 13, r, .12), '#78384f', op(.7)), P('M196 124h20v280h-20z', '#78384f', op(.5)), cornice(-10, 100, 226, '#9b5a72'),
    W(26, 140, 34, 48, { g: '#8a78b4', lit: 0 }), W(92, 140, 34, 48, { g: '#ffcf7a', cur: '#d8687c' }), W(156, 140, 34, 48, { g: '#ffcf7a' }), W(156, 226, 34, 48, { g: '#8a78b4', lit: 0 }), W(92, 226, 34, 48, { g: '#ffcf7a' }), W(26, 226, 34, 48, { g: '#ffcf7a' }), W(156, 316, 34, 48, { g: '#ffcf7a', cur: '#7aa8a0' }),
    // cat in window & plants
    P('M96 274q-4 -9 3 -12q1 -7 8 -5q8 -4 10 4q7 3 3 13z', '#7f9a62', ol(K, 2)),
    // gap laundry
    ...[[216, 150, 298, 158], [216, 214, 298, 206]].map(([a, b, c, d]) => L(`M${a} ${b}Q${(a + c) / 2} ${(b + d) / 2 + 20} ${c} ${d}`, K, 1.8)), P('M228 155l14 4l12 1l-2 22l-24 -3z', '#fff0dc', ol(K, 2)), P('M262 163l16 -2l3 24l-6 0l-4 -14l-3 15l-6 -1z', '#7a9fd0', ol(K, 2)), P('M234 217l10 3l6 -1l8 1l8 -2l6 6l-6 4v18h-24v-20l-8 -2z', '#ffd06a', ol(K, 2)), P('M280 216l8 -1v13q8 3 6 8h-13z', '#f08aa0', ol(K, 2)),
    // right building + bodega
    P('M298 124H490V404H298Z', u(i + 'r'), o), P(bricks(flat(298, 142, 192, 158), 17, 11, r, .16), '#dc9480', op(.8)), P(bricks(flat(298, 142, 192, 158), 17, 11, r, .1), '#8f4a58', op(.6)), R(299, 142, 9, 160, '#eaa98c', op(.6)), cornice(298, 118, 192, '#7f9a94'),
    W(322, 160, 32, 44, { g: '#ffcf7a' }), W(376, 160, 32, 44, { g: '#8a78b4', lit: 0 }), W(430, 160, 32, 44, { g: '#ffcf7a', cur: '#b07ac0' }), W(322, 232, 32, 42, { g: '#8a78b4', lit: 0 }), W(376, 232, 32, 42, { g: '#ffcf7a', cur: '#d8687c' }), W(430, 232, 32, 42, { g: '#ffcf7a' }),
    fe(314, 214, 104), fe(314, 284, 104), L('M408 214L372 278M416 214L380 278M405 222h8M400 231h8M395 240h8M390 249h8M385 258h8M380 267h8', '#6a3f60', 2.2), P('M330 214v-9h9v9zM346 214v-9h9v9z', '#c96a4a', ol(K, 1.8)), P('M328 206q-2 -10 6 -10t7 10zM344 206q0 -12 7 -12t6 12z', '#8aa868', ol(K, 1.8)),
    // bodega
    P('M304 300H484V404H304Z', '#7d9a90', o), P('M304 300H484V322H304Z', '#e6c268', o), L('M308 304H480', '#fff0b8', 2.4), [[330, '#d8596a'], [352, '#5f9a6a'], [374, '#d8596a'], [396, '#5a7ab8'], [418, '#d8596a'], [440, '#5f9a6a']].map(([x, c]) => C(x, 312, 5.5, c, ol(K, 1.6)) + C(x - 1.5, 310.5, 1.6, '#fff', op(.8))).join(''),
    R(314, 340, 66, 44, '#ffe3a0', ol(K, 2.6)), P('M314 372h66v12h-66zM314 356h66v3h-66z', '#c78a6a'), P(rects([[319, 346, 6, 10], [328, 344, 7, 12], [338, 347, 6, 9], [347, 343, 8, 13], [359, 346, 6, 10], [368, 345, 7, 11]]), '#c9687a'), P(rects([[321, 362, 9, 10], [334, 361, 7, 11], [345, 363, 9, 9], [358, 361, 8, 11], [369, 363, 8, 9]]), '#6f9a86'), P('M318 382L352 341h12L326 384z', '#fff', op(.3)),
    P('M390 404V338h38v66z', '#a55a62', o), R(396, 344, 26, 34, '#ffe3a0', ol(K, 2)), C(423, 384, 2.4, '#ffe3a0'), P('M400 352h18v11h-18z', '#d8596a', ol(K, 1.6)), L('M404 357.500h10', '#fff3d6', 2.2), R(436, 340, 44, 44, '#ffe3a0', ol(K, 2.6)), R(436, 366, 44, 18, '#c78a6a'),
    P('M298 322H484L492 346H288Z', '#e8695f', o), P([0, 1, 2, 3, 4].map(k => `M${316 + k * 37} 322h17l${k - 1.500} 24h-19.500z`).join(''), '#fff0dc'), P('M288 346' + 'q1 9 10 9t10 -9'.repeat(10) + 'z', '#cf5358', ol(K, 2.2)), R(288, 344, 200, 3, K, op(.5)), E(386, 396, 110, 40, u(i + 'w'), op(.6)),
    // fruit crates
    P('M308 386h30v18h-30zM342 386h30v18h-30z', '#b98058', ol(K, 2.4)), L('M310 395h26M344 395h26', '#8a5446', 2.2), [312, 320, 328, 334].map(x => C(x, 384, 5, '#f0943f', ol(K, 1.8))).join(''), [347, 354, 361, 368].map(x => C(x, 384, 5, '#a3c25a', ol(K, 1.8))).join(''), P('M440 404v-24h28v24z', '#8fa8c0', ol(K, 2.4)), L('M444 387h20M444 393h20M444 399h12', '#fff3e0', 2.2),
    // ground
    R(0, 404, 480, 116, u(i + 'f')), paving(404, 520, 262, 300, 130, 4, '#7d5876', '#f0cbbd'), R(0, 404, 480, 7, K, op(.35)), E(268, 440, 210, 50, u(i + 'g'), op(.45)),
    // tree + hydrant
    E(252, 413, 26, 6, K, op(.35)), P('M232 408h40l-5 10h-30z', '#8a5a56', ol(K, 2.2)), P('M247 410q4 -40 -2 -70l7 -2l3 14l8 -12l5 3l-10 18q-3 24 1 49z', '#7a4a52', o), bush(256, 320, 38, 30, '#c98a4a', r, o), P(scal(236, 334, 16, 13, 7, r), '#b8763f'),
    P('M440 420v-20q0 -9 8 -9t8 9v20z', '#d8605c', ol(K, 2.4)), P('M436 402h24v5h-24zM436 418h24v5h-24z', '#e87a6c', ol(K, 2.2)), C(448, 412, 3.4, '#f6d0a0', ol(K, 1.8)), 
    P('M42 494l18 -5l6 12l-18 5z', '#f3e6d2', ol(K, 2.2)), L('M48 497l10 -3M50 501l10 -3', '#a88a98', 1.8), P('M414 498q8 -8 16 -1q9 -4 11 4q-6 8 -16 5q-12 2 -11 -8z', '#c98a4a', ol(K, 2)), P('M232 502q5 -9 12 -4q-1 8 -12 4zM350 492q4 -8 11 -4q-1 8 -11 4zM132 512q5 -8 12 -3q-2 7 -12 3z', '#e0a05a', ol(K, 1.8)),
    R(0, 180, 480, 224, u(i + 'h')), R(0, 440, 480, 80, u(i + 'a'), op(.5)));

  const H = 'home_apartment', q = ol(OUT, 4.5), hr = rng(19), HW = (x, y, k) => win(x, y, 34, 38, { fr: '#fff0d8', o: OUT, ow: 3.2, ...k });
  home('apartment', lin(H + 'b', [[0, '#c2593f'], [1, '#a5432f']]) + glowDef(H + 'g', '#ffe08a', .9),
    '<g transform="translate(2.400 4.300) scale(.98)">', P('M14 212V34H202V212Z', u(H + 'b'), q), P(bricks(flat(16, 50, 184, 160), 18, 10, hr, .2), '#dd7a56', op(.85)), P(bricks(flat(16, 50, 184, 160), 18, 10, hr, .16), '#86302a', op(.75)), P('M182 50h18v160h-18z', OUT, op(.18)),
    P('M4 14H212V28H206V40H10V28H4Z', '#e8b46c', q), L('M9 19H206', '#ffe3a8', 3), P(rects([...Array(12)].map((_, k) => [18 + k * 15.5, 30, 7, 8])), '#b87f42'), P('M14 40h188v7H14z', OUT, op(.25)),
    // roof stuff
    P('M30 14V2h20v12z', '#a5432f', ol(OUT, 3.6)), P('M150 13q-4 -11 6 -12q6 -3 10 2q9 -1 8 10z', '#5fc24a', ol(OUT, 3)),
    HW(30, 60, { g: '#ffd76b', cur: '#ff7aa0' }), HW(152, 60, { g: '#ffd76b' }), P('M158 98q-1 -18 6 -19l-2 -8l6 4h4l6 -4l-1 9q6 3 5 18z', '#2f2050', ol(OUT, 2)), C(166, 84, 1.8, '#ffe45c'), C(173, 84, 1.8, '#ffe45c'),
    // middle window: 4B with glow plant
    HW(91, 60, { g: '#c9f58a' }), P('M100 98v-9h16v9z', '#ff8a5c', ol(OUT, 2.4)), P('M108 89q-12 -3 -10 -13q8 1 10 7q-2 -10 1 -15q5 6 1 15q3 -7 10 -7q0 11 -12 13z', '#3faf3a', ol(OUT, 2.2)),
    HW(30, 128, { g: '#7a8ad8', lit: 0 }), P('M24 168h46v11H24z', '#7a4630', ol(OUT, 3)), [30, 40, 50, 60].map((x, k) => C(x + 2, 164, 5.6, k % 2 ? '#ffd34d' : '#ff6f91', ol(OUT, 2.2))).join(''),
    // door + stoop
    P('M100 176V126q0 -20 24 -20h20q24 0 24 20v50z', '#fff0d8', ol(OUT, 3.8)), P('M108 176V130q0 -14 18 -14h16q18 0 18 14v46z', '#2f8f86', ol(OUT, 3.4)), P('M112 131q0 -11 14 -11h16q14 0 14 11z', '#ffe08a', ol(OUT, 2.8)), L('M134 120v11', OUT, 2.4), P('M115 137h15v34h-15zM138 137h15v34h-15z', '#247269', ol(OUT, 2.4)), C(134, 155, 3, '#ffd34d', ol(OUT, 2)), L('M118 141v24', '#58c0b2', 2.4),
    P('M94 174h80v12H94z', '#e0a888', ol(OUT, 3.6)), P('M90 186h88v13H90z', '#cf9276', ol(OUT, 3.6)), P('M86 199h96v14H86z', '#bf8068', ol(OUT, 3.6)), L('M98 178h72M94 190h80M90 203h88', '#fbd8b8', 2.6),
    P('M80 214V166q0 -4 5 -4t5 4v48zM178 214V166q0 -4 5 -4t5 4v48z', '#5b3a72', ol(OUT, 3.4)), C(85, 160, 6, '#ffd34d', ol(OUT, 3)), C(183, 160, 6, '#ffd34d', ol(OUT, 3)),
    // lamp by door, trash can
    E(90, 134, 18, 18, u(H + 'g')), P('M84 128h11l-2 13h-7z', '#ffe9a8', ol(OUT, 2.8)), P('M22 188h30l-3 25H25z', '#97a4bc', ol(OUT, 3.6)), P('M18 181h38v8H18z', '#b8c4d8', ol(OUT, 3.4), 3), L('M31 194l1 13M42 194l-1 13', '#66728e', 2.6), P('M198 214v-16q0 -5 5 -5h22q5 0 5 5v16z', '#ff8a2b', ol(OUT, 3.6)), P('M203 193q-4 -16 6 -19q2 -9 9 -5q10 1 7 11q5 5 1 13z', '#5fc24a', ol(OUT, 3)), '</g>');

  const S = 'shelf_apartment', T = '#7d4a5a'; let tiles = '', th = ''; for (let j = 0; j < 4; j++) for (let k = -1; k < 13; k++) { const x = k * 40 + (j % 2) * 20, y = 24 + j * 21; tiles += `M${x + 1.5} ${y + 1.5}h37v18h-37z`; if ((k * 7 + j * 3) % 5 === 0) th += `M${x + 1.5} ${y + 1.5}h37v18h-37z`; }
  shelf('apartment', lin(S + 'k', [[0, '#d9a898'], [1, '#a87480']]) + lin(S + 'w', [[0, '#d88a4c'], [1, '#b0602f']]) + lin(S + 'v', [[0, OUT, .35], [.5, OUT, 0]]),
    R(0, 0, 480, 150, '#56304e'), P(tiles, '#8d5870'), P(th, '#a86c78'), L([0, 1, 2, 3].map(j => `M0 ${27.5 + j * 21}H480`).join(''), '#c48a90', 1.6, op(.3)), R(0, 24, 480, 84, u(S + 'v')),
    L('M20 52H460', OUT, 6), L('M20 52H460', '#c98a5a', 2.6), [[150, 1], [226, 0], [324, 1], [430, 0]].map(([x, k]) => L(`M${x} 52v8`, OUT, 3) + (k ? P(`M${x - 4} 60h8v12h-8zM${x - 9} 72h18l2 8q-11 10 -22 0z`, '#77597c', ol('#3a1f42', 2.4)) : C(x, 72, 10, '#77597c', ol('#3a1f42', 2.4)) + C(x, 72, 5.500, '#8d6c90'))).join(''),
    R(0, 0, 480, 22, u(S + 'k'), ol(OUT, 3)), L('M2 5H478', '#ffd9c4', 3), L('M120 2v19M240 2v19M360 2v19M60 16l5 -7M300 20l-4 -8l5 -5', T, 2.6), R(0, 23.5, 480, 8, OUT, op(.35)),
    R(0, 105, 480, 25, u(S + 'w'), ol(OUT, 3)), L('M2 110H478', '#ffc588', 2.8), L('M10 118q50 -4 100 0t90 -1M230 121q50 -4 90 -1t130 -1M60 125h60M340 126h70', '#8a4826', 1.8), potShade(105),
    R(0, 130, 480, 20, '#6d3a2c', ol(OUT, 3)), [4, 124, 244, 364].map(x => R(x, 134, 112, 20, '#8a4a34', ol(OUT, 2.6), 3) + L(`M${x + 6} 138h100`, '#b8704a', 2) + R(x + 46, 141, 20, 5, '#ffd34d', ol(OUT, 2), 2)).join(''));
}

/* ================= 6. GROW HOUSE — very normal suburb at night ================= */
{
  const r = rng(83), i = 'bg_growhouse', K = '#1d2b58', o = ol(K, 2.6), GR = '#7dff6a', PU = '#d06bff';
  const [s1, w1] = skyline(r, 0, 480, 352, 24, 62, 20, 40, .2);
  const house = (x, y, s, c, rf, eye, lit = '#ffdc8a') => at(x, y, s,
    P('M-46 0V-50H46V0Z', c, o), P('M20 0V-50H46V0Z', dk(c, .14)), P('M22 -50V-74h12v20z', '#a8799a', o), R(20, -78, 16, 6, '#c493ae', ol(K, 2.2)),
    P('M-54 -48L-10 -92L34 -48Z', c, o), P('M-60 -44L-10 -96L-2 -88H40L58 -44H34L-10 -86L-54 -40Z', rf, o), L('M-54 -46L-10 -91', lt(rf, .35), 2.4), L('M8 -78h28M14 -68h28M22 -58h28', dk(rf, .22), 2),
    win(-19, -72, 17, 16, { g: lit, fr: '#e4e4f4', o: K, ow: 2, sill: 0 }), win(-37, -36, 22, 20, { g: eye ? lit : '#5f7cba', fr: '#e4e4f4', o: K, ow: 2, lit: eye }), eye ? P('M-32 -16q0 -11 6 -11t6 11z', '#4a3a72') + P('M-30 -26h10v4h-10z', '#2a2050') + C(-28, -24, 1.4, '#fff') + C(-23, -24, 1.4, '#fff') : '',
    P('M-7 0V-30q0 -4 4 -4h10q4 0 4 4V0z', '#d88a9a', ol(K, 2.2)), C(7, -14, 1.6, '#ffe9a0'), P('M17 0V-26h26V0z', '#dfe2f4', ol(K, 2.2)), L('M18 -19h24M18 -12h24M18 -5h24', '#a4aed6', 2));
  bg('growhouse', lin(i + 's', [[0, '#10194a'], [.3, '#22407e'], [.52, '#4d86a6'], [.7, '#a6dcb8']]) + lin(i + 'n', [[0, '#4d9a78'], [1, '#2f7468']]) + lin(i + 'f', [[0, '#7f8fc0'], [.5, '#6d7cb0'], [1, '#434f88']]) + glowDef(i + 'g', GR, .75) + glowDef(i + 'p', PU, .7) + glowDef(i + 'w', '#ffe6a0', .8) + lin(i + 'l', [[0, '#ffe6a0', .5], [1, '#ffe6a0', 0]]) + lin(i + 'r', [[0, '#c8ffb0', 0], [1, '#c8ffb0', .3]]) + lin(i + 'c', [[0, '#e8fbff', .34], [1, '#e8fbff', 0]], .7, 1) + lin(i + 'a', [[0, '#0d1240', 0], [1, '#0d1240', .5]]) + lin(i + 'h', [[0, '#8fd0c8', 0], [1, '#8fd0c8', .3]]),
    R(0, 0, 480, 520, u(i + 's')), stars(r, 60, 230, '#e0f4ff'), P(scal(330, 206, 66, 9, 8, r, .1, Math.PI, 6.28), '#5a93b0', op(.7)), P(scal(120, 150, 56, 8, 8, r, .1, Math.PI, 6.28), '#2f5890', op(.8)), P(scal(410, 128, 46, 7, 7, r, .1, Math.PI, 6.28), '#2f5890', op(.8)),
    E(120, 260, 250, 210, u(i + 'g')), E(90, 220, 170, 150, u(i + 'p'), op(.8)),
    // light rays escaping the house
    P('M110 300L20 60H76ZM124 300L112 40H168ZM138 300L214 80L262 118Z', u(i + 'r')),
    P(s1, '#5f9fae'), P(w1, '#f4ffc4', op(.6)), P(scal(120, 356, 140, 34, 14, r) + scal(360, 356, 150, 40, 16, r), '#3f7f88'),
    // chopper
    G(op(.8), P('M352 152l70 96l34 -14l-90 -86z', u(i + 'c')), P('M336 140q2 -11 16 -11h8q12 1 13 11q-2 8 -14 8h-10q-11 0 -13 -8z', '#38508e', ol(K, 2)), P('M338 139q3 -7 11 -7v8z', '#bfeaff'), L('M372 138L398 132M398 126v11M330 124h52M356 124v5M342 152h24', '#38508e', 2.8), C(356, 149, 2.6, '#ff6a7a')),
    // houses
    house(238, 398, .92, '#8f9fd0', '#5a5a9c', 0), house(446, 398, 1.06, '#a5a0d4', '#5f62a4', 0), house(344, 402, 1.12, '#97b2d6', '#6a5aa0', 1), bush(292, 392, 17, 20, '#3f8a70', r, o, 9), bush(396, 390, 18, 24, '#3f8a70', r, o, 9),
    // overloaded pole
    L('M192 404V150', K, 9), L('M192 404V150', '#7a6a8e', 5), L('M160 168H226M166 186H220', K, 8), L('M160 168H226M166 186H220', '#8f7ca0', 4), [164, 178, 206, 222].map(x => R(x - 3, 159, 6, 8, '#bfe6f0', ol(K, 1.8), 2)).join(''), R(198, 194, 17, 26, '#8fa4c0', ol(K, 2.4), 4), L('M201 202h10M201 208h10', '#5c7098', 2),
    L('M164 160Q110 210 60 236M178 160Q130 230 90 240M206 160Q150 250 120 246M206 220Q170 270 140 250M166 186Q100 220 70 250', K, 2.4), L('M222 160Q330 220 500 150M206 160Q320 236 500 172', K, 1.8, op(.8)), P('M214 188l9 -2l-4 7l9 -1l-14 13l3 -9l-8 1z', '#fff07a', ol('#b88a2a', 1.6)),
    // fence + lawn
    P('M0 396Q120 388 240 393T480 390V412H0Z', u(i + 'n')), P([...Array(20)].map((_, k) => `M${204 + k * 14} 410V389l4.500 -5l4.500 5V410z`).join(''), '#cfd8f0', ol(K, 1.9)), R(200, 393, 290, 4, '#cfd8f0', ol(K, 1.7)), R(200, 402, 290, 4, '#cfd8f0', ol(K, 1.7)),
    // street lamp
    L('M410 414V214q0 -14 -14 -14h-12', K, 7.5), L('M410 414V214q0 -14 -14 -14h-12', '#7f90c4', 3.4), P('M380 210L334 410H432L396 210Z', u(i + 'l')), P('M372 208q0 -12 16 -12t16 12z', '#7f90c4', o), E(388, 209, 13, 4, '#fff6cf'),
    // ground: sidewalk
    R(0, 408, 480, 10, '#4fa27c', o), R(0, 416, 480, 104, u(i + 'f')), paving(418, 520, 240, 300, 150, 3, '#4b5892', '#b4c4e8', false), R(0, 418, 480, 5, K, op(.3)), E(110, 430, 230, 60, u(i + 'g'), op(.7)), E(200, 452, 190, 40, u(i + 'p'), op(.45)), E(384, 430, 100, 26, u(i + 'w'), op(.5)),
    [30, 210, 262, 318, 372, 446].map((x, k) => tuft(x, 418, .5 + (k % 3) * .12, '#5fb886', ol(K, 1.8))).join(''),
    // chalk hopscotch, newspaper, hose
    G(op(.5), L('M300 486l34 -1l4 14l-36 1zM334 485l34 -2l5 14l-35 2zM368 476l30 -1l6 13l-32 2zM372 490l33 -2l6 14l-34 2z', '#ffe0f4', 2.6)), G('transform="rotate(-12 226 500)"', R(212, 494, 30, 11, '#dfe6f6', ol(K, 2.2), 5), L('M219 495v9M236 495v9', '#e88aa0', 2.4)), P('M58 500q2 -9 12 -9q14 -2 16 6q-2 9 -14 9q-12 1 -14 -6z', '#5a4a8a', op(.5)),
    P('M438 418V396h5v22z', '#a8799a', o), P('M428 398V386q0 -7 7 -7h14q7 0 7 7v12z', '#e07a92', o), P('M428 398V386q0 -7 6 -7t6 7v12z', '#b85a7a', ol(K, 2)), P('M456 386v-10h8v5h-6', '#ffd86a', ol(K, 1.8)),
    R(0, 200, 480, 200, u(i + 'h')), R(0, 440, 480, 80, u(i + 'a'), op(.5)));

  const H = 'home_growhouse', q = ol(OUT, 4.5), gw = (x, y, w, h, c) => R(x - 3, y - 3, w + 6, h + 6, '#fff6ff', ol(OUT, 3.4), 2) + R(x, y, w, h, c, ol(OUT, 2.6)), leaf = (x, y, s, a, c = '#4fcf3c') => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">` + P('M0 0Q-9 -3 -14 -12Q-6 -12 -3 -8Q-12 -18 -11 -28Q-4 -22 -2 -14Q-4 -28 0 -36Q4 -28 2 -14Q4 -22 11 -28Q12 -18 3 -8Q6 -12 14 -12Q9 -3 0 0Z', c, ol(OUT, 3)) + L('M0 -2V-26', '#a9f58a', 1.8) + '</g>';
  home('growhouse', lin(H + 'b', [[0, '#f0e2ff'], [1, '#c9b2ea']]) + glowDef(H + 'g', GR, .75) + glowDef(H + 'p', PU, .8) + lin(H + 'w', [[0, '#ff8df0'], [1, '#a03cf0']]) + lin(H + 'v', [[0, '#e0ff9a'], [1, '#4fd84a']]),
    E(104, 96, 118, 96, u(H + 'g')), E(120, 150, 118, 70, u(H + 'p')),
    // big plant bursting from roof
    leaf(92, 46, 1.15, -46, '#37a836'), leaf(116, 46, 1.15, 44, '#37a836'), leaf(104, 48, 1.3, 0), leaf(94, 52, .9, -78), leaf(116, 52, .9, 78),
    // right wing (garage)
    P('M140 212V120H226V212Z', '#bfa6e2', q), P('M132 124L150 92H222L236 124Z', '#5b45b0', q), L('M146 104h76M141 114h88', '#3f2f8a', 2.4), L('M153 96h66', '#8f7ae0', 3), P('M154 212V146h60v66z', u(H + 'w'), ol(OUT, 3.8)), L('M156 162h56M156 178h56M156 194h56', '#ffc4f8', 3), P('M154 212h60v-6h-60z', '#7a2cc0'), leaf(162, 212, .55, -18), leaf(182, 214, .7, 4), leaf(204, 213, .55, 20),
    // main house
    P('M22 212V102H146V212Z', u(H + 'b'), q), P('M22 102L84 46L146 102Z', '#e2d0f6', q), P('M128 104h16v106h-16z', OUT, op(.14)), L('M26 126h18M26 142h12M122 126h20M26 196h16M126 190h16', '#a88fd0', 2.4),
    P('M8 104L84 36L160 104L150 114L84 56L18 114Z', '#6c52c8', q), L('M16 102L84 42L118 72', '#a992f5', 3.4),
    C(84, 84, 13.5, '#fff6ff', ol(OUT, 3.4)), C(84, 84, 9.5, u(H + 'v'), ol(OUT, 2.4)), L('M84 75v18M75 84h18', '#fff6ff', 2.4),
    gw(34, 116, 34, 34, u(H + 'w')), gw(98, 116, 34, 34, u(H + 'v')), leaf(44, 151, .72, -14), leaf(58, 151, .6, 18, '#37a836'), leaf(110, 151, .6, -16, '#37a836'), leaf(122, 152, .74, 12), L('M51 116v12M34 126h34M115 116v12M98 126h34', '#fff6ff', 2.4), P('M28 152h46v7H28zM92 152h46v7H92z', '#fff6ff', ol(OUT, 3)),
    P('M66 212V176q0 -8 8 -8h20q8 0 8 8v36z', '#ff8a4c', ol(OUT, 3.8)), P('M72 180q0 -6 6 -6h12q6 0 6 6v8H72z', u(H + 'v'), ol(OUT, 2.4)), C(96, 197, 2.8, '#ffe08a', ol(OUT, 2)), P('M56 210h56v8H56z', '#a59ab4', ol(OUT, 3.4)),
    // vents, pipes, meter
    P('M32 88V60h12v18z', '#b9c4d8', ol(OUT, 3.4)), P('M27 60q0 -10 11 -10t11 10z', '#dfe6f2', ol(OUT, 3.2)), P(scal(32, 36, 11, 9, 7, rng(4)) + scal(20, 20, 7, 6, 6, rng(9)), '#b6f58a', op(.75)), P('M176 92V72h14v20z', '#b9c4d8', ol(OUT, 3.4)), P('M171 74q0 -11 12 -11t12 11z', '#dfe6f2', ol(OUT, 3.2)), P(scal(190, 48, 11, 9, 7, rng(14)) + scal(202, 32, 7, 6, 6, rng(19)), '#e0a8ff', op(.75)), R(200, 76, 24, 17, '#dfe6f2', ol(OUT, 3.4), 3), C(212, 84.500, 5, '#7a86a4', ol(OUT, 2)),
    P('M4 160h16v24H4z', '#b9c4d8', ol(OUT, 3.4)), C(12, 170, 5.500, '#fff', ol(OUT, 2.2)), L('M12 170l3 -3', '#ff4545', 2.2), L('M8 184q-6 14 6 24M15 184q8 14 0 26', OUT, 3), P('M12 146l6 -6l-1 6l5 -1l-8 10l1 -6l-5 1z', '#fff07a', ol(OUT, 2)),
    // gnome
    P('M34 213q-3 -18 9 -18t9 18z', '#3f8fe0', ol(OUT, 3)), P('M34 196l9 -22l9 22z', '#ff4f5f', ol(OUT, 3)), P('M35 196h16q0 14 -8 14t-8 -14z', '#fff6ff', ol(OUT, 2.6)), R(36.500, 195, 13, 4.500, OUT, '', 2));

  const S = 'shelf_growhouse'; let foil = '', fd = ''; for (let k = 0; k < 13; k++) for (let j = 0; j < 3; j++) { const x = k * 40 - 10 + (j % 2) * 20, y = 24 + j * 28; foil += `M${x} ${y + 14}l20 -14l20 14l-20 14z`; fd += `M${x + 6} ${y + 14}l14 -10l6 4z`; }
  const sr = rng(6); let bl = `M0 14V5`; for (let x = 0; x < 480; x += 8) bl += `L${n1(x + 2 + sr() * 4)} ${n1(-4 + sr() * 6)}L${x + 8} ${n1(5 + sr() * 3)}`; bl += 'V14Z';
  shelf('growhouse', lin(S + 'd', [[0, '#4d2a8c'], [.6, '#3c2878'], [1, '#2c2160']]) + lin(S + 'l', [[0, '#ff7af0', .42], [1, '#d06bff', .04]]) + lin(S + 'w', [[0, '#4fb890'], [1, '#2b7a72']]) + lin(S + 't', [[0, '#e8eefc'], [1, '#8f9cc4']]),
    R(0, 0, 480, 150, u(S + 'd')), P(foil, 'none', ol('#2f2068', 2)), P(fd, '#8f74d8', op(.4)),
    [70, 240, 410].map(x => P(`M${x - 50} 40H${x + 50}L${x + 84} 106H${x - 84}Z`, u(S + 'l'))).join(''), R(0, 0, 480, 22, '#6b4a5e'), P([...Array(16)].map((_, k) => `M${k * 31 + 8} 16h9v3h-9z`).join(''), '#93707c'), P(`M0 13${'q12 9 24 0'.repeat(20)}V0H0Z`, '#3f9e58', ol(OUT, 2.4)), P(bl, '#63cf68'), L('M0 22H480', OUT, 3), R(0, 23.500, 480, 7, OUT, op(.35)),
    [70, 240, 410].map(x => L(`M${x - 36} 22v10M${x + 36} 22v10`, OUT, 3) + R(x - 54, 31, 108, 10, '#e8eefc', ol(OUT, 2.8), 3) + R(x - 49, 37, 98, 4, '#ff6af0', '', 2) + P(rects([0, 1, 2, 3, 4, 5].map(k => [x - 44 + k * 16, 37.500, 7, 3])), '#fff')).join(''),
    R(0, 104, 480, 26, u(S + 'w'), ol(OUT, 3)), L('M2 109H478', '#b0f0d0', 2.8), P([...Array(12)].map((_, k) => `M${k * 40 + 6} 116h28v7h-28z`).join(''), '#23805a', op(.5)), potShade(104),
    R(0, 130, 480, 20, u(S + 't'), ol(OUT, 3)), L('M2 134H478', '#fff', 2.4), [60, 180, 300, 420].map(x => P(`M${x} 140q-6 -5 0 -8q6 3 0 8z`, '#5fd43a') + C(x - 24, 141, 2.600, '#5c6a94') + C(x + 24, 141, 2.600, '#5c6a94')).join(''), L('M0 146H480', '#6d7aa4', 2));
}

/* ================= 7. WAREHOUSE — moonlit docks ================= */
{
  const r = rng(97), i = 'bg_warehouse', K = '#0d2145', o = ol(K, 2.8), [s1, w1] = skyline(r, 0, 480, 340, 18, 60, 16, 34, .4, 2.4, 3);
  const box = (x, y, w, h, c) => R(x, y, w, h, c, o) + R(x + 1, y + 2, w - 2, 4, lt(c, .3), op(.8)) + R(x + w - 9, y + 2, 8, h - 3, dk(c, .22)) + L([...Array(Math.floor((w - 16) / 8))].map((_, k) => `M${x + 9 + k * 8} ${y + 10}V${y + h - 5}`).join(''), dk(c, .22), 2.6);
  const crane = (x, y, s, c, d) => at(x, y, s, L('M-26 0L-16 -120M26 0L16 -120M-22 -46H22M-19 -84H19M-22 -46L19 -84M22 -46L-19 -84M-26 -4L22 -46M26 -4L-22 -46', d, 5), L('M-16 -120V-132M16 -120V-132', d, 6), L('M-24 -120H24', c, 10), L('M-92 -132H46', c, 8), L('M0 -168L-86 -134M0 -168L44 -134M-9 -132L0 -168L9 -132', d, 2.6), L('M-86 -132' + 'l7 5l7 -5'.repeat(9), d, 1.8), R(-14, -130, 20, 16, c, ol(d, 3)), R(-11, -127, 8, 8, '#ffe28a'), R(30, -146, 20, 16, d), C(0, -170, 3.6, '#ff6a6a'), C(-92, -134, 3, '#ff6a6a'), C(0, -170, 8, '#ff6a6a', op(.25)));
  let glint = ''; for (let k = 0; k < 26; k++) { const y = 344 + k * 2.2, w = (26 - Math.abs(k - 8)) * (.5 + r() * .9); glint += `M${n1(296 - w / 2 + (r() - .5) * 18)} ${n1(y)}h${n1(w)}`; } let wav = ''; for (let k = 0; k < 40; k++) wav += `M${n1(r() * 470)} ${n1(346 + r() * 54)}h${n1(8 + r() * 20)}`;
  bg('warehouse', lin(i + 's', [[0, '#061029'], [.28, '#102c5c'], [.52, '#235d8c'], [.68, '#66acbc']]) + lin(i + 'w', [[0, '#3f86a4'], [.4, '#1f5580'], [1, '#143a66']]) + lin(i + 'f', [[0, '#5b7898'], [.4, '#4c6789'], [1, '#26395f']]) + glowDef(i + 'm', '#a8dcf4', .8) + glowDef(i + 'y', '#ffc65a', .75) + lin(i + 'l', [[0, '#ffd98a', .5], [1, '#ffd98a', 0]]) + lin(i + 'h', [[0, '#7fc0d0', 0], [.7, '#7fc0d0', .32], [1, '#7fc0d0', 0]]) + lin(i + 'a', [[0, '#050d26', 0], [1, '#050d26', .5]]),
    R(0, 0, 480, 520, u(i + 's')), stars(r, 64, 230, '#dcefff'), E(304, 176, 180, 160, u(i + 'm')), at(8, -24, 1, C(296, 200, 48, '#f3fbff'), C(280, 186, 9, '#d2e6f2'), C(312, 214, 12, '#d2e6f2'), C(309, 180, 5, '#d2e6f2'), C(284, 222, 6, '#d2e6f2'), C(322, 192, 4, '#d2e6f2')),
    P(scal(348, 214, 60, 12, 8, r, .12, Math.PI, 6.28), '#4a86a8', op(.85)), P(scal(236, 206, 44, 9, 7, r, .12, Math.PI, 6.28), '#3a7298', op(.8)), P(scal(110, 140, 60, 10, 8, r, .12, Math.PI, 6.28), '#1c4474', op(.9)), P(scal(420, 128, 50, 9, 7, r, .12, Math.PI, 6.28), '#1c4474', op(.9)),
    L('M210 160q7 -7 12 0q5 -7 12 0M232 176q5 -5 9 0q4 -5 9 0', '#b9dcea', 2.4),
    P(s1, '#2f6a8c'), P(w1, '#ffe59a', op(.8)), crane(168, 344, .9, '#3b7494', '#2c5f82'), R(0, 250, 480, 100, u(i + 'h')),
    // sea
    R(0, 338, 480, 70, u(i + 'w')), L('M0 339H480', '#a8dce4', 1.6, op(.7)), L(wav, '#6db4c8', 1.8, op(.45)), L(glint, '#f0fbff', 2.2, op(.8)),
    // ship
    P('M196 344H352L338 368H212Z', '#24507a', ol('#143459', 2.4)), P('M196 344H352L350 349H199Z', '#c86a6a'), P('M206 344v-26h30v26z', '#b9d4de', ol('#143459', 2.4)), P('M210 324h22v6h-22z', '#ffe28a'), P('M214 318v-12h9v12z', '#c86a6a', ol('#143459', 2.2)), [[242, 332, '#b86a78'], [264, 332, '#c9a25c'], [286, 332, '#5a9a94'], [308, 332, '#8a78b8'], [253, 320, '#5a9a94'], [275, 320, '#8a78b8'], [297, 320, '#b86a78']].map(([x, y, c]) => R(x, y, 21, 12, c, ol('#143459', 2))).join(''), L('M206 371h126M220 376h90', '#a8dce4', 2, op(.6)),
    // near crane holding container
    crane(424, 404, 1.42, '#4d7ea0', '#264e74'), L('M316 220V262M316 262L296 276M316 262L336 276', '#264e74', 2.6), box(286, 276, 60, 24, '#a8687c'),
    // containers
    box(388, 370, 100, 36, '#a4646e'), box(362, 372, 24, 34, '#54889a'), box(398, 334, 90, 36, '#4f8c92'), box(414, 299, 74, 35, '#bd9458'), P('M434 344q9 -6 16 0q6 8 -2 14h-12q-8 -6 -2 -14z', '#d8f0ea', op(.55)),
    // light mast
    L('M262 404V276', K, 8), L('M262 404V276', '#5b82a4', 3.6), P('M244 268h36v10h-36z', '#5b82a4', o), P('M248 278L206 404H322L276 278Z', u(i + 'l')), R(248, 276, 28, 4, '#fff3c4'),
    // quay
    R(0, 402, 480, 118, u(i + 'f')), R(0, 398, 480, 10, '#8aa4bc', o), L('M0 401H480', '#c8dce8', 2.4), P([...Array(16)].map((_, k) => `M${k * 34} 412h16l-7 9h-16z`).join(''), '#d8ac4c', op(.75)), L('M0 411H480M0 422H480', '#33507a', 1.8),
    paving(424, 520, 240, 300, 170, 3, '#344e76', '#90b0c8', false), L('M0 458H480M0 466H480', '#2a4068', 3), L('M0 456H480M0 464H480', '#a4c2d4', 1.6, op(.7)), E(262, 430, 120, 26, u(i + 'y'), op(.6)), E(300, 450, 200, 46, u(i + 'm'), op(.25)),
    // bollards + rope
    ...[232, 344].map(x => P(`M${x - 8} 412v-14h-3q-3 -9 5 -9h12q8 0 5 9h-3v14z`, '#c25f62', o) + L(`M${x - 5} 393h7`, '#f2b0a4', 2.4)), L('M242 402Q290 420 336 402', K, 5.500), L('M242 402Q290 420 336 402', '#d0b48a', 2.6),
    // pelican
    P('M334 389q-6 -12 4 -16q8 -4 13 2q1 -10 -3 -14q-1 -7 6 -7q5 0 6 5l11 6q-4 5 -11 3q2 12 -3 18q-5 6 -14 5z', '#dcebf2', ol(K, 2.4)), P('M359 359l12 6q-3 6 -11 3z', '#f0a850', ol(K, 1.8)), C(355, 357, 1.4, OUT), L('M340 380q6 3 11 -1', '#8fb0c4', 2.2),
    P('M318 494q12 -7 38 -5q28 -4 34 4q4 9 -26 9q-24 5 -38 1q-16 -2 -8 -9z', '#7fc0d4', op(.65)), L('M336 494h26M356 499h20', '#f0fbff', 2.4, op(.85)), L('M44 496q14 -10 28 -2t24 -3', '#c8a878', 4), L('M206 484l9 7l-3 7', '#2a4068', 2.2), P('M434 500l5 -9l5 9l9 1l-7 6l2 8l-9 -4l-8 4l2 -8l-7 -6z', '#e08a6a', ol(K, 2)),
    R(0, 440, 480, 80, u(i + 'a'), op(.5)));

  const H = 'home_warehouse', q = ol(OUT, 4.5), crate = (x, y, w, h, c) => R(x, y, w, h, c, ol(OUT, 3.6)) + R(x + 5, y + 5, w - 10, h - 10, dk(c, .16), ol(OUT, 2)) + L(`M${x + 7} ${y + h - 7}L${x + w - 7} ${y + 7}`, lt(c, .2), 4) + L(`M${x + 3} ${y + 3}h${w - 7}`, lt(c, .45), 2);
  home('warehouse', lin(H + 'b', [[0, '#e8604f'], [1, '#b83a44']]) + lin(H + 'r', [[0, '#9fb4d0'], [1, '#62789e']]) + lin(H + 'i', [[0, '#5a2a5a'], [1, '#c8703a']]) + glowDef(H + 'g', '#ffe08a', .95),
    // body
    P('M10 212V92H222V212Z', u(H + 'b'), q), P([...Array(13)].map((_, k) => `M${20 + k * 16} 94h5v116h-5z`).join(''), '#8f2a3c', op(.5)), P('M198 94h22v116h-22z', OUT, op(.2)), L('M14 98V208', '#ff9a80', 3),
    // chimneys
    P('M176 40V16h16v52h-16z', '#b83a44', ol(OUT, 3.8)), P('M176 26h16v7h-16z', '#fff3d6', ol(OUT, 2.4)), P('M173 12h22v7h-22z', '#7f96ba', ol(OUT, 3.4)), P(scal(202, 10, 9, 7, 7, rng(4)), '#cfe4f4', op(.6)),
    // sawtooth roof
    ...[10, 81, 152].map(x => P(`M${x} 94V60L${x + 70} 34V94Z`, u(H + 'r'), q) + P(`M${x + 8} 88V66L${x + 62} 46V88Z`, '#ffe08a', ol(OUT, 3)) + L(`M${x + 26} 60V88M${x + 44} 53V88M${x + 8} 78H${x + 62}`, OUT, 2.4) + P(`M${x + 11} 85V68l12 -4v21z`, '#fff8d8', op(.8)) + L(`M${x + 3} 58L${x + 66} 35`, '#dfeaf8', 3)), P('M4 90H228V102H4Z', '#7f96ba', q), L('M9 94H222', '#dfeaf8', 2.8),
    // rolling door half open
    P('M62 212V126H170V212Z', u(H + 'i'), ol(OUT, 4)), E(116, 186, 54, 40, u(H + 'g')), crate(70, 184, 26, 26, '#e0a050'), crate(98, 188, 22, 22, '#4fae9a'), crate(78, 164, 22, 21, '#4fae9a'), P('M128 210v-18h26v18z', '#ffd34d', ol(OUT, 3)), P('M136 192v-20h16v20', 'none', ol(OUT, 3.6)), L('M126 208V176', OUT, 4), C(134, 210, 5, '#3a3050', ol(OUT, 2.6)), C(150, 210, 5, '#3a3050', ol(OUT, 2.6)),
    P('M62 126H170V158H62Z', '#c4d2e6', ol(OUT, 4)), L('M64 134h104M64 142h104M64 150h104', '#8094b8', 2.6), P('M62 155h108v7H62z', '#ffd34d', ol(OUT, 3)), P('M70 155h9l-5 7h-9zM88 155h9l-5 7h-9zM106 155h9l-5 7h-9zM124 155h9l-5 7h-9zM142 155h9l-5 7h-9zM160 155h8l-5 7h-8z', OUT),
    // duck sign
    P('M88 118q0 -14 10 -14h36q10 0 10 14v0q0 14 -10 14h-36q-10 0 -10 -14z', '#1f2f66', ol(OUT, 4)), P('M102 120q0 -5 6 -4h7q-3 -11 7 -11q8 0 8 7l5 1q0 4 -6 4q2 10 -9 10h-8q-10 0 -10 -7z', '#ffd34d', ol('#fff0a8', 1.4)), C(125, 110, 1.6, OUT), P('M130 112l6 1q-1 3 -6 3z', '#ff8a2b'),
    // lamps, side door, pallets
    L('M40 118q0 -8 9 -8', OUT, 3.6), P('M32 126q0 -9 8 -9t8 9z', '#3fb0a0', ol(OUT, 3)), E(40, 130, 16, 12, u(H + 'g')), P('M26 212v-52h28v52z', '#3a5a9a', ol(OUT, 3.6)), R(31, 166, 18, 16, '#ffe08a', ol(OUT, 2.4)), C(49, 191, 2.6, '#ffd34d', ol(OUT, 1.8)),
    crate(178, 180, 34, 33, '#e0a050'), crate(204, 188, 28, 26, '#8a6ad8'), crate(184, 154, 27, 26, '#4fae9a'), P('M10 214v-12h16v12z', '#ff8a2b', ol(OUT, 3)), P('M18 202l-5 0l5 -16l5 16z', '#ff8a2b', ol(OUT, 3)), L('M15.500 197h5', '#fff', 3));

  const S = 'shelf_warehouse';
  shelf('warehouse', lin(S + 'd', [[0, '#122b52'], [1, '#234a76']]) + lin(S + 'k', [[0, '#a4b8cc'], [1, '#5f7898']]) + lin(S + 'w', [[0, '#ff9f45'], [1, '#d8662e']]) + lin(S + 'b', [[0, '#4a5878'], [1, '#2c3656']]) + glowDef(S + 'g', '#8fdcff', .4),
    R(0, 0, 480, 150, u(S + 'd')), P([...Array(31)].map((_, k) => `M${k * 16} 24h7v84h-7z`).join(''), '#0f2446', op(.6)), L([...Array(31)].map((_, k) => `M${k * 16 + 8.500} 26V106`).join(''), '#3f6f9a', 1.6, op(.5)), E(140, 60, 130, 60, u(S + 'g')), E(350, 60, 130, 60, u(S + 'g')),
    L('M0 44H480', OUT, 11), L('M0 44H480', '#4f7ea4', 6), L('M0 42.500H480', '#9fcbe0', 1.8), [60, 180, 300, 420].map(x => R(x - 6, 37, 12, 14, '#6d9cbc', ol(OUT, 2.6), 2)).join(''), C(240, 44, 11, '#c4504a', ol(OUT, 2.8)), C(240, 44, 4, '#7a2a34'), L('M232 44h16M240 36v16', '#e88a7a', 2.4),
    R(0, 0, 480, 22, u(S + 'k'), ol(OUT, 3)), L('M2 4H478', '#dbe8f2', 2.6), P([...Array(22)].map((_, k) => `M${k * 24} 9h12l-7 11h-12z`).join(''), '#ffc83a'), P([...Array(22)].map((_, k) => `M${k * 24 + 12} 9h12l-7 11h-12z`).join(''), '#2a2448'), L('M0 8.500H480', OUT, 1.8), R(0, 23.500, 480, 8, OUT, op(.4)),
    // conveyor
    R(0, 105, 480, 22, u(S + 'b'), ol(OUT, 3)), L('M2 109.500H478', '#8494b8', 2.4), P([...Array(17)].map((_, k) => `M${k * 30 + 4} 113l8 4.500l-8 4.500h6l8 -4.500l-8 -4.500z`).join(''), '#5f7098'), potShade(105),
    R(0, 127, 480, 23, u(S + 'w'), ol(OUT, 3)), L('M2 131H478', '#ffd09a', 2.6), [...Array(12)].map((_, k) => C(k * 42 + 10, 141, 6, '#b8c8da', ol(OUT, 2.6)) + C(k * 42 + 8.500, 139.500, 2, '#fff')).join(''));
}

// two-tone checker floor in perspective
const checker = (y0, y1, vx, vy, step, rows, c) => { const ys = []; for (let k = 0; k <= rows; k++) ys.push(y0 + (y1 - y0) * Math.pow(k / rows, 1.35)); const X = (b, y) => vx + (b - vx) * (y - vy) / (520 - vy); let d = ''; for (let k = 0; k < rows; k++) for (let b = -40; b < 40; b++) if ((b + k) % 2 === 0) { const q = [[X(vx + b * step, ys[k]), ys[k]], [X(vx + (b + 1) * step, ys[k]), ys[k]], [X(vx + (b + 1) * step, ys[k + 1]), ys[k + 1]], [X(vx + b * step, ys[k + 1]), ys[k + 1]]]; if (Math.max(q[1][0], q[2][0]) > 0 && Math.min(q[0][0], q[3][0]) < 480) d += poly(q); } return P(d, c); };

/* ================= 8. MANSION — palm hills above the city lights ================= */
{
  const r = rng(113), i = 'bg_mansion', K = '#4a2a72', o = ol(K, 2.6), WH = '#efe0f0', WS = '#c9aed8', GO = '#eebd62';
  const [s1, w1] = skyline(r, 180, 480, 352, 14, 60, 9, 20, .5, 2, 2.6);
  let lt1 = '', lt2 = ''; for (let k = 0; k < 230; k++) { const y = 330 + Math.pow(r(), 1.3) * 56, s = 1 + (y - 326) / 42; const x = 130 + r() * 350; if (r() < .7) lt1 += `M${n1(x)} ${n1(y)}h${n1(s * 1.5)}v${n1(s)}h${n1(-s * 1.5)}z`; else lt2 += `M${n1(x)} ${n1(y)}h${n1(s * 1.5)}v${n1(s)}h${n1(-s * 1.5)}z`; }
  const villa = (x, y, s) => at(x, y, s, P('M-20 0V-14H4V-22H24V0Z', '#cfa8dc', ol('#6b4596', 2)), P('M-24 -14H6v-4H-24zM0 -22H28v-4H0z', '#e8cdee', ol('#6b4596', 1.6)), P('M-16 -10h7v6h-7zM-5 -10h7v6h-7zM8 -18h12v10h-12z', '#ffe2a0'));
  const PC = ['#8a5a86', '#4f8f8a'];
  bg('mansion', lin(i + 's', [[0, '#3a2a8c'], [.24, '#7a4cc0'], [.44, '#e07ac0'], [.58, '#ffb3a0'], [.68, '#ffe0b0']]) + lin(i + 'c', [[0, '#a05cb0'], [1, '#5a3a94']]) + lin(i + 'f', [[0, '#f0dcec'], [.45, '#e2c6e2'], [1, '#a884bc']]) + lin(i + 'w', [[0, '#c8f8ff'], [1, '#62bfe0']]) + glowDef(i + 'g', '#fff0c0', .9) + glowDef(i + 'y', '#ffe08a', .7) + lin(i + 'h', [[0, '#ffc0c8', 0], [1, '#ffc0c8', .3]]) + lin(i + 'a', [[0, '#3a1a66', 0], [1, '#3a1a66', .42]]),
    R(0, 0, 480, 520, u(i + 's')), stars(r, 26, 110, '#fff0ff'), cloud(340, 130, 74, 13, '#b86ad0', '#e498dc', r), cloud(200, 176, 60, 11, '#dc82c8', '#ffb4d0', r), cloud(420, 206, 60, 11, '#f09cc0', '#ffc8cc', r), cloud(96, 108, 56, 10, '#8f58c8', '#b880dc', r),
    E(286, 296, 230, 130, u(i + 'g')), C(286, 300, 36, '#fff8dc'),
    // far hills + city basin
    P('M0 318Q50 280 110 300T210 316Q290 330 350 312T480 290V400H0Z', '#c783c4'), P(s1, '#a867b8'), P(w1, '#ffe9a8', op(.85)), R(0, 326, 480, 74, u(i + 'c')), L('M150 398Q250 360 300 328M330 398Q322 360 312 328M470 392Q390 352 326 328M130 352H480M130 368H480', '#ffc88a', 1.6, op(.4)), P(lt1, '#ffe59a', op(.9)), P(lt2, '#9fe8ff', op(.85)),
    // near hills with villas
    P('M330 400Q360 350 410 336T500 300V404H330Z', '#7a5aa8'), P('M330 400Q360 350 410 336T500 300V308Q440 338 412 346T344 400Z', '#a07cc4', op(.8)), villa(410, 338, .9), villa(452, 322, 1.05), P(scal(384, 356, 14, 9, 7, r) + scal(438, 340, 12, 9, 7, r) + scal(470, 346, 20, 14, 8, r) + scal(424, 366, 22, 12, 8, r), '#5f6aa4'),
    P('M-10 404V300Q60 286 120 320T236 404Z', '#7a5aa8'), P(scal(150, 344, 30, 20, 9, r) + scal(196, 376, 30, 18, 9, r), '#5f6aa4'),
    // palms
    palm(232, 402, 214, -12, 1.12, PC, ol(K, 2.2), 5), palm(268, 400, 150, 12, .82, PC, ol(K, 2), 8), palm(450, 402, 236, -16, 1.2, PC, ol(K, 2.2), 12), palm(404, 400, 164, 10, .84, PC, ol(K, 2), 15),
    // hedge + balustrade
    P('M170 392V366' + 'q7 -9 14 0'.repeat(24) + 'V392Z', '#5f9a86', o), P('M172 372' + 'q7 -8 14 0'.repeat(23), 'none', ol('#93c8a4', 3) + op(.8)), 
    R(160, 376, 330, 8, WH, o), R(160, 400, 330, 10, WH, o), P([...Array(24)].map((_, k) => `M${170 + k * 14} 384h6q4 8 -1 16h-4q-5 -8 -1 -16z`).join(''), WH, ol(K, 1.8)), [206, 262, 402, 458].map(x => P(`M${x - 9} 410V372h18v38z`, WH, o) + R(x + 2, 374, 6, 35, WS) + R(x - 12, 367, 24, 7, '#fbf0f6', o) + C(x, 360, 7, GO, o) + C(x - 2, 358, 2, '#fff')).join(''),
    // fountain
    E(332, 412, 66, 8, K, op(.3)), P('M270 392q62 -16 124 0l-6 18q-56 10 -112 0z', WS, o), E(332, 391, 61, 9, u(i + 'w'), o), E(332, 390, 40, 4.500, '#f0ffff', op(.6)), P('M326 390l2 -34h8l2 34z', WH, o), P('M304 352q28 -8 56 0q-4 12 -28 13t-28 -13z', WH, o), E(332, 352, 27, 4.500, u(i + 'w'), ol(K, 2)), P('M329 352v-20h6v20z', WH, ol(K, 2)), P('M318 330q14 -5 28 0q-3 8 -14 8t-14 -8z', WH, o), C(332, 320, 8, GO, o), P('M326 316l-3 -9l6 4l3 -6l3 6l6 -4l-3 9z', GO, ol(K, 2)),
    L('M330 330Q316 326 312 348M334 330Q348 326 352 348M306 354Q288 356 286 386M358 354Q376 356 378 386M316 362V386M348 362V386', '#d8fbff', 3.4, op(.85)), L('M282 388h8M374 388h8M312 389h8M344 389h8', '#fff', 3), P('M274 400q58 10 116 0', 'none', ol('#fbf0f6', 3)), P(rects([...Array(9)].map((_, k) => [284 + k * 11.500, 403, 5, 5])), GO, op(.9)),
    // ground
    R(0, 408, 480, 112, u(i + 'f')), checker(410, 520, 250, 300, 78, 5, '#c39fd0'), L('M0 411H480', K, 2.600), R(0, 412, 480, 7, K, op(.22)), G(op(.4), P('M0 446H480V449H0ZM0 480H480V484H0Z', '#fff'))
    , E(310, 440, 220, 50, u(i + 'g'), op(.45)), E(120, 440, 190, 44, u(i + 'y'), op(.4)),
    // lawn lights and dropped money
    [226, 288, 376, 440].map(x => E(x, 416, 20, 7, u(i + 'y')) + P(`M${x - 4} 418l1 -9h6l1 9z`, '#6b4a90', ol(K, 1.8)) + R(x - 5, 405, 10, 5, '#fff0b0', ol(K, 1.800), 2)).join(''),
    G('transform="rotate(-10 226 500)"', R(212, 493, 28, 13, '#8fce8a', ol(K, 2.2), 2), C(226, 499.500, 3.600, '#e4f8d0')), G('transform="rotate(14 424 496)"', R(412, 490, 26, 12, '#8fce8a', ol(K, 2.2), 2), C(425, 496, 3.400, '#e4f8d0')), C(344, 502, 5, GO, ol(K, 2)), C(356, 505, 5, GO, ol(K, 2)), C(342.500, 500.500, 1.500, '#fff'),
    R(0, 200, 480, 210, u(i + 'h')), R(0, 440, 480, 80, u(i + 'a'), op(.5)));

  const H = 'home_mansion', q = ol(OUT, 4.5), col = (x, y, h) => R(x, y, 12, h, '#fffaf4', ol(OUT, 3.4)) + R(x + 7.500, y + 2, 3.500, h - 4, '#d8c0e0') + R(x - 3, y - 2, 18, 7, '#ffd34d', ol(OUT, 2.800), 2) + R(x - 3, y + h - 5, 18, 7, '#ffd34d', ol(OUT, 2.8), 2), gwn = (x, y, w, h) => P(`M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z`, '#ffe08a', ol(OUT, 3.2)) + P(`M${x + 2.500} ${y + h - 2}V${y + w / 2}a${w / 2 - 2.500} ${w / 2 - 2.500} 0 0 1 5 -6V${y + h - 2}Z`, '#fffbe0') + L(`M${x + w / 2} ${y + 2}V${y + h}M${x} ${y + h * .55}h${w}`, OUT, 2.2);
  home('mansion', lin(H + 'b', [[0, '#ff9cc6'], [1, '#e8649c']]) + lin(H + 'g', [[0, '#fff0a0'], [.5, '#ffc92e'], [1, '#e08a1e']]) + glowDef(H + 'y', '#ffe89a', .95) + lin(H + 'r', [[0, '#ff5b7a'], [1, '#c02a5c']]),
    '<g transform="translate(7.200 12.400) scale(.94)">',
    // wings
    P('M8 212V108H232V212Z', u(H + 'b'), q), P('M206 110h24v100h-24z', '#c04a86', op(.75)), P('M2 98H238V110H2Z', u(H + 'g'), ol(OUT, 4)), P('M10 98l8 -22H66l6 22zM168 98l6 -22h48l8 22z', '#25a8a8', q), L('M20 82h42M176 82h42', '#8af0dc', 3), L('M16 90h50M172 90h52', '#187a86', 2.4),
    gwn(16, 118, 22, 38), gwn(44, 118, 18, 38), gwn(178, 118, 18, 38), gwn(202, 118, 22, 38), gwn(16, 168, 22, 34), gwn(202, 168, 22, 34),
    // onion dome with crown, flanked by gold pigeons
    P('M82 78V52H158V78Z', '#ff9cc6', q), P('M78 54q-8 -20 14 -32q20 -10 28 -24q8 14 28 24q22 12 14 32z', u(H + 'g'), q), P('M100 53q-8 -20 14 -40M140 53q8 -20 -14 -40', 'none', ol('#c9761a', 2.6)), P('M86 48q-4 -14 12 -22q8 -5 12 -10q-14 18 -14 32z', '#fffbd0', op(.85)), P(rects([[91, 59, 9, 13], [107, 59, 9, 13], [124, 59, 9, 13], [140, 59, 9, 13]]), '#ffe08a', ol(OUT, 2.2)), P('M76 50h88v7H76z', '#fffaf4', ol(OUT, 3.4)), C(120, -3, 5.500, '#ff5b8a', ol(OUT, 3)),
    ...[[44, 1], [196, -1]].map(([x, f]) => `<g transform="translate(${x} 76) scale(${f} 1)">` + P('M-13 -10q6 -2 11 -6q2 -12 11 -12q8 0 8 8l6 2l-6 2q0 14 -11 15h-10q-8 -2 -9 -9z', u(H + 'g'), ol(OUT, 3.200)) + C(11, -20, 1.700, OUT) + L('M-4 -9q6 4 11 -1', '#c9761a', 2.4) + '</g>'),
    // portico
    P('M66 212V100H174V212Z', '#ffd0e2', q), E(120, 172, 50, 48, u(H + 'y')), P('M58 100L120 62L182 100Z', '#fffaf4', q), P('M76 95L120 69L164 95Z', '#25a8a8', ol(OUT, 3)), P('M120 92Q112 90 108 82Q115 82 117.500 85Q115 78 120 71Q125 78 122.500 85Q125 82 132 82Q128 90 120 92Z', '#ffd34d', ol(OUT, 2)), P('M54 98H186V108H54Z', u(H + 'g'), ol(OUT, 4)),
    // balcony + door
    P('M100 134q0 -16 20 -16t20 16v4h-40z', '#ffe08a', ol(OUT, 3)), L('M120 119v18', OUT, 2.2), P('M94 134h52v7H94z', '#fffaf4', ol(OUT, 3)), 
    P('M98 200V160q0 -12 12 -12h20q12 0 12 12v40z', u(H + 'g'), ol(OUT, 3.8)), P('M103 200V163q0 -9 9 -9h6v46zM122 154h6q9 0 9 9v37h-15z', '#c03a68', ol(OUT, 2.4)), C(115, 180, 2.600, '#ffd34d', ol(OUT, 1.600)), C(125, 180, 2.600, '#ffd34d', ol(OUT, 1.600)), L('M107 164v28M133 164v28', '#ff7a9c', 2.4),
    col(68, 112, 90), col(86, 112, 90), col(142, 112, 90), col(160, 112, 90),
    // stairs + carpet
    P('M60 198h120v7H60zM52 205h136v9H52z', '#fffaf4', ol(OUT, 3.6)), P('M104 198h32l3 7h-38zM101 205h38l5 9h-48z', u(H + 'r'), ol(OUT, 2.8)),
    // topiary + gold pigeon statues
    [28, 212].map(x => P(`M${x - 11} 214v-13h22v13z`, u(H + 'g'), ol(OUT, 3.2)) + R(x - 2, 188, 4, 13, '#7a4a3a', ol(OUT, 2)) + C(x, 182, 13, '#4fb84a', ol(OUT, 3.4)) + C(x - 4, 178, 5, '#9be87a') + C(x, 163, 8.500, '#4fb84a', ol(OUT, 3.2)) + C(x - 3, 160, 3, '#9be87a')).join(''),
    '</g>');

  const S = 'shelf_mansion'; let dm = ''; for (let k = 0; k < 13; k++) for (let j = 0; j < 2; j++) { const x = k * 40 + (j % 2) * 20, y = 50 + j * 32; dm += `M${x} ${y - 14}q10 8 6 14q8 -2 8 4q-6 8 -14 4q-8 4 -14 -4q0 -6 8 -4q-4 -6 6 -14z`; }
  const frame = (x, w, h, inner) => R(x - w / 2, 66 - h / 2, w, h, '#4a1f5e', ol(OUT, 9)) + R(x - w / 2, 66 - h / 2, w, h, '#54286a', ol('#d99a3a', 5)) + R(x - w / 2 - 1.500, 66 - h / 2 - 1.500, w + 3, h + 3, 'none', ol('#ffe08a', 1.500)) + inner;
  shelf('mansion', lin(S + 'd', [[0, '#6a1f56'], [1, '#8a2f66']]) + lin(S + 'g', [[0, '#fff2a8'], [.4, '#ffc92e'], [1, '#c9761a']]) + lin(S + 'w', [[0, '#fffaf6'], [1, '#dcc6e0']]),
    R(0, 0, 480, 150, u(S + 'd')), P(dm, '#9c3f78', op(.6)),
    frame(120, 46, 50, P('M103 88q0 -18 17 -18t17 18z', '#7a5aa8') + C(120, 60, 10, '#a884c8') + P('M111 55l-1 -9l6 4l4 -6l4 6l6 -4l-1 9z', '#d99a3a')), frame(360, 46, 50, P('M360 90q-18 -4 -18 -20q8 2 12 6q-4 -14 6 -26q10 12 6 26q4 -4 12 -6q0 16 -18 20z', '#6f8a78')), frame(240, 70, 38, P('M208 82q14 -22 26 -8q12 -20 38 8z', '#7a5aa8') + C(254, 58, 5, '#d99a3a')), [30, 180, 300, 450].map(x => P(`M${x - 5} 84l3 -20h4l3 20z`, '#c98a34', ol(OUT, 2.4)) + P(`M${x} 62q-9 -8 0 -18q9 10 0 18z`, '#ffcf6a', ol('#8a3f3a', 2)) + C(x, 52, 14, '#ffd98a', op(.16))).join(''),
    R(0, 0, 480, 22, u(S + 'g'), ol(OUT, 3)), L('M2 4H478', '#fffbe0', 2.800), P([...Array(24)].map((_, k) => `M${k * 20 + 3} 9h14v3q-7 8 -14 0z`).join(''), '#fff6e8', ol('#a8601e', 1.800)), R(0, 23.500, 480, 8, OUT, op(.35)),
    R(0, 104, 480, 26, u(S + 'w'), ol(OUT, 3)), L('M2 109H478', '#fff', 3), L('M20 106q14 8 10 14t16 8M96 128q10 -10 30 -8t30 -12M206 106q8 12 26 12t26 10M300 128q6 -12 22 -12t18 -10M388 108q10 10 28 8t30 12', '#b59cc4', 2), L('M36 118l12 -5M118 120l-8 -8M236 118l8 -9M320 116l10 8M418 116l12 -7', '#cdb8d8', 1.600), potShade(104, '#6a3f86'),
    R(0, 130, 480, 8, u(S + 'g'), ol(OUT, 3)), R(0, 138, 480, 14, '#fff2f6', ol(OUT, 3)), P([...Array(16)].map((_, k) => `M${k * 30 + 9} 145l6 -5l6 5l-6 5z`).join(''), '#ffc92e', ol('#c9761a', 1.600)));
}

/* ================= 9. ISLAND — turquoise lagoon, gold sand, suspicious volcano ================= */
{
  const r = rng(131), i = 'bg_island', K = '#1f6a80', o = ol(K, 2.6), PC = ['#c08a5a', '#4aa86a'];
  let wav = ''; for (let k = 0; k < 46; k++) { const y = 346 + r() * 44, w = 6 + (y - 340) * .4; wav += `M${n1(130 + r() * 340)} ${n1(y)}q${n1(w / 2)} -3 ${n1(w)} 0`; }
  bg('island', lin(i + 's', [[0, '#1aa0dc'], [.3, '#4fcdea'], [.52, '#a4ecec'], [.68, '#fff4c4']]) + lin(i + 'w', [[0, '#3cc4d4'], [.5, '#4fdcd4'], [1, '#a8f4dc']]) + lin(i + 'f', [[0, '#ffe9a8'], [.4, '#fbd888'], [1, '#e2a85e']]) + lin(i + 'v', [[0, '#a07a94'], [.5, '#86889e'], [1, '#74aca0']]) + lin(i + 'l', [[0, '#fff09a'], [1, '#ff8a5a']]) + glowDef(i + 'g', '#fffbd8', .95) + glowDef(i + 'r', '#ff9a6a', .75) + lin(i + 'h', [[0, '#d8fbf0', 0], [1, '#d8fbf0', .36]]) + lin(i + 'a', [[0, '#9a4a3a', 0], [1, '#9a4a3a', .4]]),
    R(0, 0, 480, 520, u(i + 's')), E(196, 170, 190, 160, u(i + 'g')), C(196, 168, 34, '#fffef0'),
    cloud(84, 150, 74, 24, '#c8f4f4', '#ffffff', r), cloud(424, 112, 70, 22, '#c0f0f4', '#ffffff', r), cloud(250, 92, 50, 13, '#8fe0f0', '#d8fafa', r), cloud(242, 330, 70, 26, '#d4f8ee', '#ffffff', r), cloud(454, 326, 60, 26, '#d4f8ee', '#ffffff', r), L('M232 214q7 -7 12 0q5 -7 12 0M262 236q5 -5 9 0q4 -5 9 0', '#3f94ac', 2.4),
    // volcano
    E(338, 206, 92, 66, u(i + 'r')), P(scal(344, 172, 26, 17, 9, r), '#e8d0d8', op(.9)), P(scal(366, 142, 19, 13, 8, r), '#eedce2', op(.85)), P(scal(384, 118, 12, 9, 7, r), '#f6eaee', op(.8)),
    P('M226 350Q282 316 306 216L316 206Q338 214 360 206L370 216Q394 316 456 350Z', u(i + 'v'), o), P('M372 220Q394 316 456 350H380Q372 280 358 214z', '#6d7a94', op(.55)), E(338, 211, 25, 6.500, '#b8505a', ol(K, 2.2)), E(338, 211, 18, 4, '#ffe07a'),
    P('M318 212q-3 26 -12 40q-3 8 3 9q7 0 8 -10q4 -6 7 4q-2 26 -7 38q0 8 6 7q7 -2 6 -16q2 -22 6 -34q5 -4 6 6q0 18 5 28q6 3 6 -5q-4 -24 1 -38q5 -4 7 6q3 16 10 16q6 -2 3 -10q-9 -18 -10 -42q-28 10 -55 1z', u(i + 'l'), ol('#c0604e', 2)), L('M280 318q8 -14 14 -30M398 312q-8 -12 -12 -26M300 330q6 -10 8 -20', '#5f8f94', 3, op(.6)),
    P(scal(254, 344, 40, 20, 10, r) + scal(320, 344, 54, 18, 12, r) + scal(400, 342, 60, 22, 13, r) + scal(464, 346, 34, 16, 9, r), '#4a9f86', ol(K, 2)), P(scal(248, 338, 24, 10, 8, r) + scal(316, 338, 30, 8, 9, r) + scal(392, 334, 34, 11, 9, r), '#7cc89a', op(.8)),
    // lagoon
    R(0, 344, 480, 76, u(i + 'w')), L('M0 345H480', '#e8fff4', 2, op(.8)), P('M160 356H480V362H200ZM130 374H480V382H170Z', '#7cece0', op(.6)), L(wav, '#f4fffa', 2, op(.7)),
    // yacht
    G('transform="translate(-14 2)"', E(404, 380, 70, 5, '#1f9aa8', op(.5)), P('M334 356H474L452 380H350Q338 372 334 356Z', '#ffffff', o), P('M341 368H463L452 380H350Q344 376 341 368Z', '#5a7ac0', o), P('M352 356V342H440l10 14z', '#f4fbff', o), P('M364 342V330H420l10 12z', '#ffffff', o), P('M358 346h72l5 6h-77zM370 333h46l5 5h-51z', '#4a7a9c'), L('M388 330V312M388 316h16', K, 3), P('M389 308h17l-5 5l5 5h-17z', '#ffc94a', ol(K, 1.800)), L('M336 358H472', '#ffd86a', 3), L('M456 356v-9h16', K, 2)),
    // jet-ski duck float
    G('transform="translate(0 2)"', E(282, 389, 20, 4, '#1f9aa8', op(.45)), P('M264 380q18 5 36 0q0 9 -8 9h-20q-8 0 -8 -9z', '#ffd04f', o), P('M288 382q-4 -18 7 -18q9 0 8 9q0 8 -5 10z', '#ffd04f', o), P('M302 370l8 1q-2 5 -8 3z', '#ff9a4a', ol(K, 1.800)), C(297, 370, 1.500, OUT)),
    // shore foam + sand
    P('M0 398Q50 392 100 398T220 402T340 398T480 402V520H0Z', '#f8fff4'), P('M0 405Q60 399 110 405T230 409T350 405T480 409V520H0Z', '#e8c888'), P('M0 410Q60 404 110 410T230 414T350 410T480 414V520H0Z', u(i + 'f')),
    E(260, 444, 230, 44, u(i + 'g'), op(.5)), L('M30 452q26 -6 52 0M316 448q30 -6 56 0M110 486q34 -7 66 0M262 474q26 -5 50 0M392 482q26 -6 52 0', '#d49a56', 2.4, op(.55)), L('M32 455q26 -6 48 0M318 451q30 -6 52 0M112 489q34 -7 62 0M394 485q26 -6 48 0', '#fff8d4', 2, op(.8)),
    // right palm framing
    P('M404 422Q440 402 490 412V436Q440 440 404 422Z', '#e8c078', op(.8)), palm(452, 422, 232, -30, 1.25, PC, ol('#2a6a6a', 2.4), 21), palm(478, 426, 150, 8, 1, PC, ol('#2a6a6a', 2.4), 27), bush(462, 418, 24, 14, '#5cb478', r, ol('#2a6a6a', 2.4), 9),
    // treasure, shells, starfish, footprints
    P('M388 424v-14h34v14z', '#b8784a', ol('#7a4a3a', 2.4)), P('M388 411q0 -13 17 -13t17 13z', '#cf9058', ol('#7a4a3a', 2.4)), P('M392 410q3 -5 7 -2q4 -5 8 0q5 -4 9 2z', '#ffd84a', ol('#7a4a3a', 1.800)), R(401, 409, 8, 7, '#ffd84a', ol('#7a4a3a', 2)),
    P('M228 498l5 -10l5 10l10 1l-8 7l3 10l-10 -6l-9 6l2 -10l-8 -7z', '#ff9a7a', ol('#b8604e', 2.4)), C(233, 502, 1.500, '#ffe0c8'), P('M340 506q-10 -3 -9 -12q9 -8 18 0q1 9 -9 12z', '#ffc4d4', ol('#b87a8a', 2.2)), L('M340 503v-12M335 500l-2 -7M345 500l2 -7', '#e08aa4', 1.800), P('M52 506q0 -10 10 -10t10 10z', '#fff0dc', ol('#b8905e', 2.2)), L('M57 505q1 -5 4 -7M66 505q-1 -5 -3 -7', '#e0b080', 1.800),
    P([[150, 462], [164, 472], [150, 484], [166, 496], [152, 508]].map(([x, y], k) => `M${x} ${y}a5 3 ${k % 2 ? 20 : -20} 1 0 .1 0z`).join(''), '#cf9a58', op(.6)),
    R(0, 220, 480, 190, u(i + 'h'), op(.8)), R(0, 440, 480, 80, u(i + 'a'), op(.5)));

  const H = 'home_island', q = ol(OUT, 4.5), TH = '#e8b04a', thatch = (x0, x1, y0, tx0, tx1, y1) => { let d = `M${tx0} ${y0}Q${(tx0 + tx1) / 2} ${y0 - 6} ${tx1} ${y0}Q${(tx1 + x1) / 2 + 4} ${(y0 + y1) / 2 + 6} ${x1} ${y1}`; const n = Math.round((x1 - x0) / 13), st = (x1 - x0) / n; for (let k = 0; k < n; k++) d += `l${n1(-st * .5)} 9l${n1(-st * .5)} -9`; d += `Q${(tx0 + x0) / 2 - 4} ${(y0 + y1) / 2 + 6} ${tx0} ${y0}Z`; let l = ''; for (let k = 1; k < n * 1.300; k++) { const t = k / (n * 1.300); l += `M${n1(tx0 + (tx1 - tx0) * t)} ${y0 + 8}L${n1(x0 + 6 + (x1 - x0 - 12) * t)} ${y1 - 4 - (k % 3) * 7}`; } return P(d, TH, q) + L(l, '#b97a2a', 2.4) + L(`M${tx0 + 2} ${y0 + 5}Q${(tx0 + x0) / 2} ${(y0 + y1) / 2 + 6} ${x0 + 12} ${y1 - 3}`, '#ffe08a', 4); };
  const torch = (x, y) => L(`M${x} 212V${y}`, OUT, 7.500) + L(`M${x} 210V${y}`, '#b9793f', 3.400) + C(x, y - 12, 17, u(H + 'f')) + P(`M${x - 7} ${y - 8}h14l-3 12h-8z`, '#8a5a34', ol(OUT, 3)) + P(`M${x - 6} ${y - 8}q-3 -9 3 -13q0 -6 4 -9q0 6 4 10q5 6 1 12z`, '#ff8a2b', ol(OUT, 2.600)) + P(`M${x - 2} ${y - 9}q-1 -6 2 -9q5 5 2 9z`, '#ffe45c');
  home('island', glowDef(H + 'g', '#fff0a0', .95) + glowDef(H + 'f', '#ffb04a', .7) + lin(H + 'w', [[0, '#7ff0f0'], [1, '#2fa8d8']]) + lin(H + 'b', [[0, '#d99a58'], [1, '#a86434']]) + lin(H + 'o', [[0, '#fff0a0'], [.5, '#ffc92e'], [1, '#e08a1e']]),
    '<g transform="translate(8.400 15)scale(.93)">',
    // infinity pool under the deck
    P('M12 190H222V213H12Z', '#3a2a66', q), P('M18 194H216V210H18Z', u(H + 'w'), ol(OUT, 2.600)), L('M24 199h30M160 200h34M46 205h20M178 206h24', '#e0ffff', 2.600), 
    // surfboards behind
    P('M206 190q-12 -50 4 -92q18 40 10 92z', '#ff6fa0', ol(OUT, 3.800)), L('M211 108V186', '#fff3d6', 3),
    // main hall
    P('M30 186V112H200V186Z', '#fff6ea', q), P('M184 114h14v70h-14z', '#d8c0dc'), [33, 83, 138, 188].map(x => R(x, 112, 9, 74, u(H + 'o'), ol(OUT, 2.800))).join(''),
    P('M45 126h34v44H45z', u(H + 'w'), ol(OUT, 3.800)), P('M48 166l20 -38h9l-22 40z', '#fff', op(.55)), L('M62 126v44', OUT, 2.6), P('M151 126h34v44h-34z', u(H + 'w'), ol(OUT, 3.800)), P('M154 166l20 -38h9l-22 40z', '#fff', op(.55)), L('M168 126v44', OUT, 2.6), P('M38 170h46v7H38zM146 170h46v7h-46z', u(H + 'o'), ol(OUT, 3)),
    // tiki mouth door
    P('M90 188V124q0 -12 12 -12h26q12 0 12 12v64z', u(H + 'o'), ol(OUT, 4)), P('M98 188V160q0 -9 9 -9h16q9 0 9 9v28z', '#ffe08a', ol(OUT, 3.400)), E(115, 172, 28, 24, u(H + 'g')), P('M98 154h34v7l-5 6l-5 -6l-7 6l-7 -6l-5 6l-5 -6z', '#fff3d6', ol(OUT, 2.600)), P('M97 126l15 5v9h-13zM133 126l-15 5v9h13z', '#3ff0b8', ol(OUT, 2.800)), C(106, 135, 2.400, OUT), C(124, 135, 2.400, OUT), P('M111 138h8l3 10h-14z', '#ff9a3a', ol(OUT, 2.600)), L('M96 119h12M122 119h12', '#e0486a', 4.500),
    // lower thatch
    thatch(10, 220, 84, 50, 180, 116),
    // upper lounge
    P('M72 86V58H158V86Z', '#fff6ea', q), P('M80 64h70v18H80z', '#ffe9a0', ol(OUT, 3)), L('M97 64v18M115 64v18M133 64v18', OUT, 2.4), thatch(52, 178, 22, 100, 130, 60),
    // gold pigeon finial
    P('M106 22h18l-3 -7h-12z', u(H + 'o'), ol(OUT, 3)), P('M101 12q-6 -2 -8 -8q8 3 12 0q0 -10 9 -11q8 0 8 7l6 2l-6 2q0 10 -10 11q-8 1 -11 -3z', u(H + 'o'), ol(OUT, 3)), C(116, -1, 1.500, OUT),
    // deck
    P('M10 183H224V194H10Z', '#fffaf4', ol(OUT, 4)), P('M12 190H222V193H12Z', '#ffc92e'), P('M88 194h54l6 9H82zM78 203h74l6 10H72z', '#fffaf4', ol(OUT, 3.400)), P('M103 194h24l3 9h-30zM100 203h30l4 10h-38z', '#ff5b8a', ol(OUT, 2.400)),
    lights(30, 118, 92, 120, 6, 4, ['#ff7aa8', '#ffe45c', '#5fffd8'], .9), lights(138, 120, 200, 118, 6, 4, ['#ffe45c', '#ff7aa8', '#5fffd8'], .9),
    torch(14, 150), torch(226, 154), P('M34 214q-9 -10 -3 -17q9 2 8 12q2 -14 12 -16q3 12 -8 21z', '#4fc85a', ol(OUT, 3)), C(38, 204, 4.500, '#ff5b8a', ol(OUT, 2.2)), P('M184 214q-8 -8 -2 -15q8 2 7 10q3 -12 13 -12q2 10 -8 17z', '#4fc85a', ol(OUT, 3)), C(192, 205, 4.500, '#ffd34d', ol(OUT, 2.2)),
    '</g>');

  const S = 'shelf_island'; let mat = '', mat2 = ''; for (let k = 0; k < 25; k++) for (let j = 0; j < 4; j++) { const x = k * 20 - 4, y = 24 + j * 20; if ((k + j) % 2) mat += `M${x + 1} ${y + 3}h18M${x + 1} ${y + 9}h18M${x + 1} ${y + 15}h18`; else mat2 += `M${x + 4} ${y + 1}v18M${x + 10} ${y + 1}v18M${x + 16} ${y + 1}v18`; }
  const mask = (x, c) => P(`M${x - 17} 44q17 -9 34 0l-3 34q-14 14 -28 0z`, c, ol(OUT, 3)) + P(`M${x - 12} 52l9 4v5h-9zM${x + 12} 52l-9 4v5h9z`, '#6ff0d0', ol(OUT, 2)) + R(x - 8, 70, 16, 6, '#e8d8b0', ol(OUT, 2), 2) + L(`M${x - 3} 70v6M${x + 3} 70v6`, OUT, 1.600) + P(`M${x - 14} 43l-4 -13l9 7l3 -10l6 9l6 -9l3 10l9 -7l-4 13q-14 -7 -28 0z`, '#3f9a7a', ol(OUT, 2.600));
  shelf('island', lin(S + 'd', [[0, '#1c5a66'], [1, '#2a7a78']]) + lin(S + 'k', [[0, '#ffe08a'], [.5, '#e8ac4a'], [1, '#b0702c']]) + lin(S + 'w', [[0, '#4a3a78'], [1, '#241a4a']]) + lin(S + 'l', [[0, '#ffe45c'], [1, '#ff6a3a']]),
    R(0, 0, 480, 150, u(S + 'd')), L(mat, '#3a9088', 3, op(.55)), L(mat2, '#174c5a', 3, op(.6)), P('M0 108V60q14 6 16 22q4 -24 24 -30q4 28 -12 56zM480 108V60q-14 6 -16 22q-4 -24 -24 -30q-4 28 12 56zM196 108q-14 -20 -4 -36q12 10 12 26q8 -28 26 -32q6 26 -14 42zM300 108q-12 -14 -4 -28q12 6 12 20q6 -20 20 -24q4 20 -10 32z', '#277f6c', ol('#14434e', 2.6)), mask(120, '#8a5a4a'), mask(360, '#7a5a78'),
    P(`M0 20V28${'l5 9l5 -8l5 7l5 -8'.repeat(24)}V20Z`, '#d99a3e', ol(OUT, 2.600)), R(0, 0, 480, 21, u(S + 'k'), ol(OUT, 3), 0), L('M2 5H478', '#fff6c8', 3), [58, 154, 250, 346, 442].map(x => R(x - 4, 0, 8, 21, '#c98a38', ol(OUT, 2.4)) + L(`M${x - 1} 3v14`, '#ffe08a', 2)).join(''), [106, 298].map(x => L(`M${x - 5} 1l10 19M${x + 5} 1l-10 19`, OUT, 5) + L(`M${x - 5} 1l10 19M${x + 5} 1l-10 19`, '#fff0c8', 2.4)).join(''),
    R(0, 104, 480, 26, u(S + 'w'), ol(OUT, 3)), L('M2 109H478', '#a08ce8', 2.800), P('M20 112l40 -2l-14 12zM150 126l30 -12l22 10zM300 112l36 2l-24 10zM410 126l24 -14l20 10z', '#6a56a8', op(.5)), potShade(104),
    R(0, 130, 480, 20, '#2f2258', ol(OUT, 3)), ...['#ff6a3a', '#ffe45c'].map((c, k) => L('M0 141l30 3l20 -7l34 5l26 -4M150 137l22 6l40 -5l18 6l36 -4M300 144l24 -7l30 6l28 -3M414 137l22 7l44 -4M50 137l6 -4M84 142l8 5M172 143l-8 4M230 144l8 3M266 140l10 -6M354 143l10 4M436 144l-10 4', c, k ? 2.200 : 6)));
}
/*NEXT*/
export const PLACES = PL;
