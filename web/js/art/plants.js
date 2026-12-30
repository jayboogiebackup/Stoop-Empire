// Plants, pots and product bags. Sprites are composed from small shape builders so every one shares the same sticker look.
export const O = '#1d1030';
const f1 = n => Math.round(n * 10) / 10;
const rad = a => a * Math.PI / 180;

/* ---------- shape kit (also used by icons.js) ---------- */
export const ell = (x, y, a, b = a) => `M${f1(x - a)} ${f1(y)}a${a} ${b} 0 1 1 ${2 * a} 0a${a} ${b} 0 1 1 ${-2 * a} 0z`;
export const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}z`;
export const P = (d, f = 'none', w = 0, s = O) => `<path d="${d}" fill="${f}"${w ? ` stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`;
export const L = (d, s = O, w = 4) => P(d, 'none', w, s);
export const G = (t, inner) => `<g transform="${t}">${inner}</g>`;
export const A = (o, inner) => `<g opacity="${o}">${inner}</g>`;
export const star = (x, y, r, k = .45, n = 5, rot = 0) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) { const a = rad(rot - 90 + i * 180 / n), q = i % 2 ? r * k : r; d += `${i ? 'L' : 'M'}${f1(x + q * Math.cos(a))} ${f1(y + q * Math.sin(a))}`; }
  return d + 'z';
};
// four-point twinkle with curved-in sides
export const twk = (x, y, r) => { const k = r * .16; return `M${f1(x)} ${f1(y - r)}Q${f1(x + k)} ${f1(y - k)} ${f1(x + r)} ${f1(y)}Q${f1(x + k)} ${f1(y + k)} ${f1(x)} ${f1(y + r)}Q${f1(x - k)} ${f1(y + k)} ${f1(x - r)} ${f1(y)}Q${f1(x - k)} ${f1(y - k)} ${f1(x)} ${f1(y - r)}z`; };
export const spark = (x, y, r, f = '#fff') => P(twk(x, y, r), f, 5) + P(twk(x, y, r), f);
export const kit = id => {
  let n = 0;
  const k = {
    d: '',
    // sticker shape: shade colour underneath, main colour shifted to the top-left, details clipped inside, outline on top
    S(d, f, s, { w = 5, dx = -4, dy = -5, x = '' } = {}) {
      const c = `${id}_c${n++}`;
      k.d += `<clipPath id="${c}"><path d="${d}"/></clipPath>`;
      return P(d, s) + `<g clip-path="url(#${c})"><path d="${d}" fill="${f}" transform="translate(${dx} ${dy})"/>${x}</g>` + (w ? L(d, O, w) : '');
    },
    lin(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) { const g = `${id}_g${n++}`; k.d += `<linearGradient id="${g}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${k.st(stops)}</linearGradient>`; return `url(#${g})`; },
    rad(stops) { const g = `${id}_g${n++}`; k.d += `<radialGradient id="${g}">${k.st(stops)}</radialGradient>`; return `url(#${g})`; },
    st: s => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join(''),
    glow: (x, y, r, c, a = .8) => P(ell(x, y, r), k.rad([[0, c, a], [.45, c, a * .55], [1, c, 0]]))
  };
  return k;
};
export const sprite = (id, w, h, fn) => { const k = kit(id), b = fn(k); return { w, h, svg: (k.d ? `<defs>${k.d}</defs>` : '') + b }; };

/* ---------- plant parts ---------- */
const at = (x, y, rot, px, py) => { const a = rad(rot), c = Math.cos(a), s = Math.sin(a); return [x + px * c - py * s, y + px * s + py * c]; };
const pt = p => `${f1(p[0])} ${f1(p[1])}`;
// serrated hand-shaped leaf; all fingers in one path so the outline stays a single silhouette
const FAN = { 3: [[0, 1], [-48, .72], [48, .72]], 5: [[0, 1], [-42, .84], [42, .84], [-86, .56], [86, .56]], 7: [[0, 1], [-34, .92], [34, .92], [-70, .74], [70, .74], [-108, .45], [108, .45]] };
function fan(x, y, R, rot, n, c, w = 3.3, fat = R > 40 ? .155 : .175) {
  let all = '', half = '', rib = '';
  for (const [a, q] of [...FAN[n]].reverse()) {
    const len = R * q, W = len * fat, r = rot + a, teeth = R > 22 ? 3 : 0;
    const side = s => {
      if (!teeth) return `Q${pt(at(x, y, r, s * W * 1.1, -len * .5))} ${pt(at(x, y, r, 0, -len))}`;
      let d = '', prof = [[.34, .9], [.54, 1], [.74, .72]];
      for (const [t, o] of prof) d += `L${pt(at(x, y, r, s * W * o * .62, -len * (t - .13)))}L${pt(at(x, y, r, s * W * o, -len * t))}`;
      return d + `L${pt(at(x, y, r, 0, -len))}`;
    };
    const back = s => {
      if (!teeth) return `Q${pt(at(x, y, r, s * W * 1.1, -len * .5))} ${pt([x, y])}`;
      let d = '', prof = [[.74, .72], [.54, 1], [.34, .9]];
      for (const [t, o] of prof) d += `L${pt(at(x, y, r, s * W * o, -len * t))}L${pt(at(x, y, r, s * W * o * .62, -len * (t - .13)))}`;
      return d + `L${pt([x, y])}`;
    };
    all += `M${pt([x, y])}${side(-1)}${back(1)}z`;
    half += `M${pt([x, y])}${side(1)}L${pt([x, y])}z`;
    rib += `M${pt([x, y])}L${pt(at(x, y, r, 0, -len * .8))}`;
  }
  return P(all, O, w * 2) + P(all, c.f) + P(half, c.s) + (R > 30 ? L(rib, c.r || c.s, 1.2) : '');
}
// berry-like bud: union outline, then calyx blobs from the tip down
function bud(x, y, w, h, rot, c, { r = w * .2, w: ow = 4, hair = 1, leaf = 1 } = {}) {
  const rows = Math.max(2, Math.round((h - 2 * r) / (r * 1.12))), bl = [];
  for (let i = 0; i <= rows; i++) {
    const u = i / rows, v = u < .62 ? Math.sin((.13 + u / .62 * .87) * Math.PI / 2) : Math.cos((u - .62) / .38 * .72), hw = Math.max(0, w / 2 * v - r);
    const m = i === 0 ? 1 : Math.max(2, Math.round(2 * hw / (r * 1.3)) + 1);
    for (let j = 0; j < m; j++) bl.push([m === 1 ? 0 : -hw + 2 * hw * j / (m - 1), -h + r + (h - 2 * r) * u, i, j]);
  }
  let out = '', fill = '', hairs = '', sug = '';
  if (leaf) for (const [u, m] of [[.12, 1], [.12, -1], [.42, 1], [.42, -1]]) {
    const o = at(x, y, rot, m * w * .22, -h * u), a = rot + m * (62 - u * 34), len = w * .5 + 3;
    sug += `M${pt(o)}Q${pt(at(o[0], o[1], a, -r * .75, -len * .5))} ${pt(at(o[0], o[1], a, 0, -len))}Q${pt(at(o[0], o[1], a, r * .75, -len * .5))} ${pt(o)}z`;
  }
  bl.forEach(([bx, by, i, j], q) => {
    const [cx, cy] = at(x, y, rot, bx, by), rx = r1(r * .98), ry = r1(r * 1.12);
    const lean = rot + bx / w * 60, cal = (ox, oy, q) => `M${pt(at(cx + ox, cy + oy, lean, 0, -ry * 1.28 * q))}Q${pt(at(cx + ox, cy + oy, lean, rx * 1.12 * q, -ry * .7 * q))} ${pt(at(cx + ox, cy + oy, lean, rx * q, ry * .12 * q))}A${r1(rx * q)} ${r1(ry * .9 * q)} ${f1(lean)} 0 1 ${pt(at(cx + ox, cy + oy, lean, -rx * q, ry * .12 * q))}Q${pt(at(cx + ox, cy + oy, lean, -rx * 1.12 * q, -ry * .7 * q))} ${pt(at(cx + ox, cy + oy, lean, 0, -ry * 1.28 * q))}z`;
    out += cal(0, 0, 1);
    fill += P(cal(0, 0, 1), c.d) + P(cal(-r * .1, -r * .1, .84), (i + j) % 2 ? c.f : c.m || c.f) + P(ell(f1(cx - r * .32), f1(cy - r * .34), r1(r * .27), r1(r * .24)), c.h);
    if (hair && (q * 5 + i) % 4 === 1 && i) { const d = j % 2 ? 1 : -1; hairs += `M${f1(cx)} ${f1(cy + r * .2)}q${f1(d * r * .2)} ${f1(-r * .8)} ${f1(d * r * .95)} ${f1(-r * .75)}`; }
  });
  return P(out + sug, O, ow * 2) + (sug ? P(sug, c.l || c.d) : '') + fill + (hairs ? L(hairs, c.hair || '#ff8a2b', Math.max(1.8, r * .24)) : '');
}
const r1 = f1;
// tapered tube along a cubic (stems, tentacles)
function tube(p, w0, w1, f, s, ow = 4) {
  const b = (t, i) => { const u = 1 - t; return u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]; }, l = [], r = [], m = [], N = 14;
  for (let i = 0; i <= N; i++) {
    const t = i / N, e = .01, x = b(t, 0), y = b(t, 1), dx = b(Math.min(1, t + e), 0) - b(Math.max(0, t - e), 0), dy = b(Math.min(1, t + e), 1) - b(Math.max(0, t - e), 1), q = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2, nx = -dy / q, ny = dx / q;
    l.push([x + nx * w, y + ny * w]); r.unshift([x - nx * w, y - ny * w]); m.push([x + (nx > 0 ? nx : -nx) * w * .45, y + (nx > 0 ? ny : -ny) * w * .45]);
  }
  const d = 'M' + [...l, ...r].map(pt).join('L') + 'z', mid = 'M' + m.map(pt).join('L');
  return { o: P(d, O, ow * 2), f: P(d, f) + L(mid, s, Math.max(1.5, (w0 + w1) / 2 * .32)), d };
}
// tentacle: samples a cubic then winds into a curl, with suckers along the inside
function tentacle(p, w0, w1, dir, R0, turns, f, s, ow = 4) {
  const pts = [], N = 12;
  for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; pts.push([0, 1].map(j => u * u * u * p[0][j] + 3 * u * u * t * p[1][j] + 3 * u * t * t * p[2][j] + t * t * t * p[3][j])); }
  let a = Math.atan2(p[3][1] - p[2][1], p[3][0] - p[2][0]), [x, y] = p[3];
  const M = Math.round(turns * 14);
  for (let i = 1; i <= M; i++) { const r = R0 * (1 - .62 * i / M), st = 2 * Math.PI * r / 14; a += dir * 2 * Math.PI / 14; x += Math.cos(a) * st; y += Math.sin(a) * st; pts.push([x, y]); }
  const l = [], r = [], m = [], suck = [];
  pts.forEach((q, i) => {
    const A = pts[Math.max(0, i - 1)], B = pts[Math.min(pts.length - 1, i + 1)], dx = B[0] - A[0], dy = B[1] - A[1], g = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (pts.length - 1)) / 2, nx = -dy / g * dir, ny = dx / g * dir;
    l.push([q[0] + nx * w, q[1] + ny * w]); r.unshift([q[0] - nx * w, q[1] - ny * w]); m.push([q[0] - nx * w * .5, q[1] - ny * w * .5]);
    if (i > 3 && i % 2 === 0 && i < pts.length - 4) suck.push([q[0] + nx * w * .35, q[1] + ny * w * .35, Math.max(1.3, w * .36)]);
  });
  const e = pts[pts.length - 1], d = 'M' + [...l, ...r].map(pt).join('L') + 'z' + ell(e[0], e[1], r1(w1 / 2));
  return { o: P(d, O, ow * 2), f: P(d, f) + L('M' + m.map(pt).join('L'), s, Math.max(1.6, (w0 + w1) / 2 * .26)) + suck.map(q => P(ell(q[0], q[1], r1(q[2])), '#ff7de0')).join('') };
}
const tents = (list, f, s) => { const t = list.map(a => tentacle(...a, f, s)); return t.map(q => q.o + q.f).join(''); };
const tubes = (list, f, s, ow = 4) => { const t = list.map(a => tube(a[0], a[1], a[2], a[3] || f, a[4] || s, ow)); return t.map(q => q.o).join('') + t.map(q => q.f).join(''); };
const eye = (x, y, r, px = 0, py = 0, pr = .52) => P(ell(x, y, r, r * 1.08), '#fff', 3.6) + P(ell(x + px, y + py, r1(r * pr)), O) + P(ell(x + px - r * .18, y + py - r * .2, r1(r * .2)), '#fff');

/* ---------- palettes ---------- */
const C = {
  p1: { f: '#93c93c', m: '#a9d84e', d: '#5b8a22', h: '#e6f7a0', hair: '#e07a2a', l: '#5f9427' }, l1: { f: '#8ac23a', s: '#5f9427', r: '#4a7a1e' },
  p2: { f: '#46e03c', m: '#74f05a', d: '#1c9a34', h: '#dcffc4', hair: '#ff8a2b', l: '#17883a' }, l2: { f: '#2fbf3f', s: '#17883a', r: '#0f6a30' },
  p3: { f: '#a95cff', m: '#bf7dff', d: '#6a2cc4', h: '#ecd6ff', hair: '#ff9a4a', l: '#51249a' }, l3: { f: '#7a3fc9', s: '#51249a', r: '#3b1778' },
  l4: { f: '#b9d62a', s: '#84a314', r: '#6a860f' },
  p8: { f: '#ffc21a', m: '#ffd84a', d: '#d97a08', h: '#fff6c0', hair: '#ff3d6a', l: '#1fae6a' }, l8: { f: '#ffd23a', s: '#e08f12', r: '#b86a08' }, g8: { f: '#1fae6a', s: '#0f7a4e', r: '#0a5c3c' }
};

/* ---------- hero heads, drawn around 0,0 at roughly 56 units wide; shared by ripe plants and bags ---------- */
const H = {
  p1: (k, leaf = 1) => bud(0, 32, 50, 64, 0, C.p1, { leaf }) +
    eye(-10, -3, 9.5, 2.5, 2.5) + eye(11, -5, 7.5, -1.5, -2) +
    P('M-11 13Q0 20 13 10Q12 25 1 25Q-9 24 -11 13z', '#7a1f3a', 3.6) + P('M-3 20Q3 15 8 19L8 27Q3 33 -2 27z', '#ff7d9c', 3) + L('M3 20v5', '#d9486e', 1.6),
  p2: k => k.S('M-29 -2L-29 -42Q-14 -38 -4 -20z', '#46e03c', '#1c9a34', { w: 4 }) + k.S('M29 -2L29 -42Q14 -38 4 -20z', '#46e03c', '#1c9a34', { w: 4 }) + P('M-24 -14L-24.5 -34Q-17 -31 -12 -20z', '#ff9ac0') + P('M24 -14L24.5 -34Q17 -31 12 -20z', '#ff9ac0') +
    bud(0, 28, 60, 54, 0, C.p2, { r: 11, leaf: 0 }) +
    P(ell(-12, -3, 7, 8.5), '#fff27a', 3.4) + P(ell(12, -3, 7, 8.5), '#fff27a', 3.4) + P(ell(-11, -2, 3, 6), O) + P(ell(11, -2, 3, 6), O) + P(ell(-12.5, -5, 1.6), '#fff') + P(ell(9.5, -5, 1.6), '#fff') +
    L('M-22 7L-37 4M-22 11L-36 14M22 7L37 4M22 11L36 14', O, 5) + L('M-22 7L-37 4M-22 11L-36 14M22 7L37 4M22 11L36 14', '#fff', 2.2) +
    P('M-4.5 7h9Q3 12 0 12.500Q-3 12 -4.5 7z', '#ff7db0', 3) + L('M0 12Q-1 18 -7 17M0 12Q1 18 7 17', O, 3),
  p3: (k, leaf = 1) => bud(0, 34, 62, 66, 0, C.p3, { r: 12, leaf }) +
    P('M-19 1Q-11 11 -3 1M4 1Q12 11 20 1', 'none', 7, '#ecd6ff') + L('M-19 1Q-11 11 -3 1M4 1Q12 11 20 1', O, 4.2) + L('M-17 5l-3 4M-11 7v5M12 7v5M18 5l3 4', O, 2.6) +
    P(ell(1, 18, 5, 4), '#5a1550', 3.2) + P(ell(-19, 14, 5, 3), '#ff8ae0') + P(ell(21, 14, 5, 3), '#ff8ae0') +
    P(ell(12, 24, 8.5), '#bfeaff', 3) + P(ell(9.5, 21, 2.4), '#fff'),
  p4: k => k.S('M-37 6Q-33 2 -29 -2Q-20 -21 0 -21Q20 -21 29 -2Q33 2 37 6Q33 11 29 13Q20 30 0 30Q-20 30 -29 13Q-33 11 -37 6z', '#f4ef3f', '#c4ae12', { w: 4.5, x: P('M-22 -6Q-16 -16 -4 -17', 'none', 4.5, '#ffffc4') + P(ell(-24, 14, 1.5) + ell(-17, 22, 1.5) + ell(22, 18, 1.5) + ell(15, 24, 1.5) + ell(26, 5, 1.5), '#c4ae12') }) +
    k.S('M-17 -22L-15 -47Q0 -51 15 -47L17 -22Q0 -17 -17 -22z', '#4a2a72', '#2c1450', { w: 4, dx: -5, dy: 0, x: P('M-18 -31Q0 -26 18 -31V-22Q0 -17 -18 -22z', '#ff3d6a') }) + k.S('M-27 -22Q0 -10 27 -22Q27 -15 20 -13Q0 -7 -20 -13Q-27 -15 -27 -22z', '#4a2a72', '#2c1450', { w: 4, dy: -3 }) +
    eye(-10, 2, 6.5, 1, 1.5) + eye(10, 2, 6.5, -1, 1.5) + L('M-20 -8L-4 -1M20 -8L4 -1', O, 5) +
    P(ell(10, 2, 9.5), 'none', 5) + P(ell(10, 2, 9.5), 'none', 2.4, '#ffc21a') + L('M19 5Q25 14 22 24', '#ffc21a', 1.8) +
    P('M0 12Q-6 8 -12 13Q-17 17 -22 12Q-20 22 -11 21Q-4 21 0 17Q4 21 11 21Q20 22 22 12Q17 17 12 13Q6 8 0 12z', '#6b3a1c', 3) + L('M-5 25Q0 22 5 25', O, 2.8),
  p5: k => shroom(k, 0, 0, 38, 36, 0, 1),
  p6: k => k.S('M-24 32Q-27 -26 0 -27Q27 -26 24 32z', '#4fd8ff', '#1f86d6', { w: 4.5, dx: -5, dy: -2, x: crater(-14, -12, 5) + crater(15, -9, 4) + crater(-17, 21, 4) + crater(16, 22, 5) + L('M-19 -2Q-19 -16 -8 -21', '#d9f8ff', 3.4) }) +
    spikes([[-25, -4, -80], [-26, 12, -90], [25, -4, 80], [26, 12, 90], [-15, -23, -35], [15, -23, 35]]) +
    P(ell(-8, 3, 4.6, 6), O) + P(ell(9, 3, 4.6, 6), O) + P(ell(-9.5, .5, 1.8), '#fff') + P(ell(7.5, .5, 1.8), '#fff') + P('M-5 12Q1 21 7 12z', '#7a1f5a', 3) + P(ell(-16, 12, 4, 2.6), '#ff8ad0') + P(ell(17, 12, 4, 2.6), '#ff8ad0') +
    flower(k, 1, -31, 15),
  p7: k => bigEye(k, 0, 0, 27, 1),
  p8: (k, leaf = 1) => crownBud(k, leaf)
};
const crater = (x, y, r) => P(ell(x, y, r, r1(r * .85)), '#1f86d6') + P(ell(x + r * .15, y + r * .22, r1(r * .72), r1(r * .55)), '#2fa4ea') + L(`M${f1(x - r)} ${y}a${r} ${r1(r * .85)} 0 0 0 ${2 * r} 0`, '#aef0ff', 1.3);
const spikes = l => { let d = ''; for (const [x, y, a] of l) { const p = [at(x, y, a, -2.4, 0), at(x, y, a, 0, -7), at(x, y, a, 2.4, 0)]; d += 'M' + p.map(pt).join('L') + 'z'; } return P(d, '#fff', 3.4) + P(d, '#fff'); };
function flower(k, x, y, r) {
  let pet = '', inn = '';
  for (let i = 0; i < 5; i++) { const a = -90 + (i - 2) * 38, c = at(x, y, a + 90, 0, -r * .62); pet += G(`rotate(${a + 90} ${f1(c[0])} ${f1(c[1])})`, P(ell(c[0], c[1], r1(r * .34), r1(r * .62)), '#ff7de0', 3.4)); inn += G(`rotate(${a + 90} ${f1(c[0])} ${f1(c[1])})`, P(ell(c[0] - .6, c[1] - 1, r1(r * .2), r1(r * .44)), '#ffc9f4')); }
  return pet + inn + P(ell(x, y - 1, r1(r * .36), r1(r * .3)), '#ffe45a', 3);
}
// mushroom with mirror-ball cap; R half-width of the cap, (x,y) centre of cap rim
const MIR = ['#ff5fb0', '#ff9ad2', '#ffd0ea', '#ff3d9a', '#c05bff', '#35d6ff', '#ffe45a', '#ff7ac4', '#fff', '#e0389a'];
function shroom(k, x, y, R, stemH, rot, face, lit = 1) {
  const cap = `M${x - R} ${y + 2}C${x - R} ${f1(y - R * 1.25)} ${x + R} ${f1(y - R * 1.25)} ${x + R} ${y + 2}Q${x} ${f1(y + R * .34)} ${x - R} ${y + 2}z`, sw = R * .42;
  let t = '', rows = R > 26 ? 4 : 3, cols = R > 26 ? 7 : 5, q = 3;
  if (lit) for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const p = (a, b) => { const la = rad(-14 + a * 100 / rows), lo = rad(-88 + b * 176 / cols); return [x + R * 1.02 * Math.cos(la) * Math.sin(lo), y + R * .1 * Math.cos(la) * Math.cos(lo) - R * .93 * Math.sin(la) + 3]; };
    q = i * 3 + j * 7 + (i * j) % 3;
    t += P('M' + [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)].map(pt).join('L') + 'z', j > cols * .7 && i < 2 ? ['#c02a86', '#7a3ad8', '#1f9ad0', '#e0389a'][q % 4] : MIR[q % MIR.length], 1.5, '#7a1a68');
  }
  const stem = k.S(`M${f1(x - sw * .8)} ${y}Q${f1(x - sw * .7)} ${f1(y + stemH * .5)} ${f1(x - sw * 1.1)} ${y + stemH}Q${x} ${f1(y + stemH + 5)} ${f1(x + sw * 1.1)} ${y + stemH}Q${f1(x + sw * .7)} ${f1(y + stemH * .5)} ${f1(x + sw * .8)} ${y}z`, '#fff0d8', '#d9a9b8', { w: 4, dy: 0 });
  return G(`rotate(${rot} ${x} ${y + stemH})`, stem +
    k.S(cap, '#ff5fb0', '#c02a86', { w: 4.5, x: P(ell(x, y + R * .16, R * .95, R * .2), '#a01f70') + t + (lit ? '' : P(ell(x - R * .4, y - R * .4, r1(R * .2), r1(R * .15)) + ell(x + R * .25, y - R * .6, r1(R * .14), r1(R * .1)) + ell(x + R * .45, y - R * .15, r1(R * .16), r1(R * .12)), '#ffd0ea')) + L(`M${f1(x - R * .72)} ${f1(y - R * .32)}Q${f1(x - R * .55)} ${f1(y - R * .72)} ${f1(x - R * .2)} ${f1(y - R * .82)}`, '#fff', R * .11) }) +
    (face ? P(`M${f1(x - sw * 1.2)} ${y + 13}h${f1(sw * 2.4)}l-1.5 7q-2 5 -${f1(sw * .55)} 5q-4 0 -${f1(sw * .42)} -7q-3 7 -7 7q-6 0 -8 -5z`, '#2a1245', 3.4) + L(`M${f1(x - sw * .8)} ${y + 17}l4 -1M${f1(x + sw * .4)} ${y + 17}l4 -1`, '#35d6ff', 2.2) + L(`M${x - 4} ${y + 29}q5 4 9 -1`, O, 2.8) : ''));
}
function bigEye(k, x, y, R, open) { // open: 0 shut, .5 half, 1 wide
  let b = P(ell(x, y, R, R), '#6dffb0', 9) + k.S(ell(x, y, R), '#6dffb0', '#22b884', { w: 0 });
  if (open) {
    const e = R * .76;
    b += k.S(ell(x, y + 1, r1(e), r1(e)), '#fffbe0', '#e8d8a0', { w: 3.6, dx: -2, dy: 3, x: P(ell(x + 1, y + 2, r1(e * .66)), '#b13dff') + P(ell(x + 1, y + 2, r1(e * .48)), '#ff5fd8') + P(`M${x + 1} ${f1(y + 2 - e * .6)}Q${f1(x + 1 + e * .36)} ${y + 2} ${x + 1} ${f1(y + 2 + e * .6)}Q${f1(x + 1 - e * .36)} ${y + 2} ${x + 1} ${f1(y + 2 - e * .6)}z`, O) + P(ell(x - e * .3, y - e * .28, r1(e * .2)), '#fff') + P(ell(x + e * .3, y + e * .4, r1(e * .1)), '#fff') + (open < 1 ? P(`M${x - R} ${y - R}h${2 * R}V${y - 1}Q${x} ${y + 5} ${x - R} ${y - 1}z`, '#46e69a', 3.6) : '') });
    b += L(`M${f1(x - R * .6)} ${f1(y - R * .72)}Q${x} ${f1(y - R * 1.12)} ${f1(x + R * .5)} ${f1(y - R * .78)}`, '#d8ffe9', 3);
  } else b += L(`M${f1(x - R * .6)} ${y + 2}Q${x} ${f1(y + R * .6)} ${f1(x + R * .6)} ${y + 2}`, O, 4) + L(`M${f1(x - R * .4)} ${f1(y + R * .3)}l-2 4M${x} ${f1(y + R * .4)}v5M${f1(x + R * .4)} ${f1(y + R * .3)}l2 4`, O, 2.6) + L(`M${f1(x - R * .6)} ${f1(y - R * .4)}Q${f1(x - R * .4)} ${f1(y - R * .7)} ${f1(x - R * .1)} ${f1(y - R * .74)}`, '#d8ffe9', 3);
  return b;
}
const gem = (k, x, y, r, f, s) => k.S(`M${x} ${y - r}L${x + r * .85} ${y}L${x} ${y + r}L${f1(x - r * .85)} ${y}z`, f, s, { w: 3.4, dx: -2, dy: -2 }) + P(ell(x - r * .25, y - r * .3, r1(r * .2)), '#fff');
function crownBud(k, leaf) {
  return bud(-19, 22, 27, 45, -21, C.p8, { r: 8, leaf: 0 }) + bud(19, 22, 27, 45, 21, C.p8, { r: 8, leaf: 0 }) + bud(0, 24, 34, 60, 0, C.p8, { r: 9.6, leaf }) +
    gem(k, -36, -22, 7, '#35d6ff', '#1a86d0') + gem(k, 36, -22, 7, '#5fd43a', '#2f9e2f') + gem(k, 0, -39, 9, '#ff4560', '#b81440') +
    k.S('M-32 12Q0 25 32 12L29 30Q0 42 -29 30z', '#ffd84a', '#d97a08', { w: 4.5, dy: -4, x: L('M-28 16Q0 28 28 16', '#fff6c0', 2.4) }) + gem(k, 0, 27, 7, '#ff3d9a', '#b01870') + P(ell(-18, 24, 3.6), '#35d6ff', 3) + P(ell(18, 24, 3.6), '#35d6ff', 3);
}

/* ---------- plants ---------- */
const base = [60, 138];
const ripe = (k, c, list, y = 64) => [k.glow(60, y, 60, c, .95), list.map(([x, y, r]) => spark(x, y, r)).join('')];
const Z = (x, y, s) => G(`translate(${x} ${y}) scale(${s})`, P('M-5 -6H5L-4 6H6', 'none', 7) + L('M-5 -6H5L-4 6H6', '#fff', 3.4));
const PL = {
  p1: [
    () => tubes([[[base, [60, 126], [54, 118], [61, 108]], 6, 5]], '#a9c94a', '#74922a') + fan(61, 109, 22, -62, 3, C.l1) + fan(61, 109, 22, 58, 3, C.l1) + fan(61, 109, 15, 4, 3, C.l1),
    () => tubes([[[base, [60, 122], [50, 108], [62, 88]], 7, 5]], '#a9c94a', '#74922a') + fan(56, 112, 26, -72, 5, C.l1) + fan(57, 108, 24, 74, 5, C.l1) + fan(62, 92, 36, 6, 5, C.l1),
    () => tubes([[[base, [60, 112], [44, 100], [62, 70]], 8, 6]], '#a9c94a', '#74922a') + fan(53, 114, 32, -80, 5, C.l1) + fan(55, 106, 32, 78, 5, C.l1) + fan(62, 76, 54, 5, 7, C.l1),
    k => { const [g, s] = ripe(k, '#d8ff6a', [[16, 22, 9], [107, 34, 7], [98, 116, 6]]); return g + tubes([[[base, [60, 112], [46, 104], [60, 80]], 9, 7]], '#a9c94a', '#74922a') + fan(60, 70, 62, 0, 7, C.l1) + fan(52, 118, 28, -84, 5, C.l1) + fan(64, 118, 28, 84, 5, C.l1) + bud(29, 116, 25, 34, -24, C.p1, { leaf: 0, r: 6.5 }) + bud(91, 116, 25, 34, 24, C.p1, { leaf: 0, r: 6.5 }) + G('translate(60 78)', H.p1(k)) + s; }],
  p2: [
    () => tubes([[[base, [60, 128], [60, 120], [60, 112]], 6, 6]], '#5fe04a', '#2a9a3a') + P('M60 116Q38 116 34 92Q56 92 60 116z', C.l2.f, 4) + P('M60 116Q82 116 86 92Q64 92 60 116z', C.l2.f, 4) + L('M57 112Q46 108 41 98M63 112Q74 108 79 98', '#a8ff8a', 2.4) + bud(60, 116, 15, 18, 0, C.p2, { r: 5.5, hair: 0 }),
    () => tubes([[[base, [60, 128], [60, 110], [60, 96]], 7, 6]], '#5fe04a', '#2a9a3a') + fan(60, 118, 29, -68, 5, C.l2) + fan(60, 118, 29, 68, 5, C.l2) + fan(60, 104, 24, -34, 5, C.l2) + fan(60, 104, 24, 34, 5, C.l2) + bud(60, 104, 24, 32, 0, C.p2, { r: 6.5, hair: 0 }),
    () => tubes([[[base, [60, 128], [60, 90], [60, 70]], 8, 6]], '#5fe04a', '#2a9a3a') + fan(60, 120, 40, -72, 5, C.l2) + fan(60, 120, 40, 72, 5, C.l2) + fan(60, 98, 36, -52, 5, C.l2) + fan(60, 98, 36, 52, 5, C.l2) + bud(40, 116, 22, 28, -20, C.p2, { r: 6.2, hair: 0 }) + bud(80, 116, 22, 28, 20, C.p2, { r: 6.2, hair: 0 }) + bud(60, 100, 38, 52, 0, C.p2, { r: 8.5 }),
    k => { const [g, s] = ripe(k, '#8aff5a', [[14, 34, 8], [106, 26, 8], [12, 84, 5]]); return g + tubes([[[[74, 124], [118, 128], [116, 96], [98, 88]], 10, 7]], C.p2.f, C.p2.d) + tubes([[[base, [60, 128], [60, 110], [60, 90]], 9, 8]], '#5fe04a', '#2a9a3a') + fan(60, 106, 46, -66, 5, C.l2) + fan(60, 106, 46, 66, 5, C.l2) + fan(60, 124, 34, -88, 5, C.l2) + fan(60, 124, 34, 88, 5, C.l2) + bud(32, 124, 31, 36, -14, C.p2, { leaf: 0, r: 8 }) + bud(88, 124, 31, 36, 14, C.p2, { leaf: 0, r: 8 }) + bud(60, 132, 34, 34, 0, C.p2, { leaf: 0, r: 8.5 }) + G('translate(60 62) scale(1.14)', H.p2(k)) + s; }],
  p3: [
    () => tubes([[[base, [58, 116], [58, 92], [76, 95]], 6, 5]], '#9a6ad8', '#5f34a0') + fan(59, 116, 24, -75, 3, C.l3) + bud(80, 92, 17, 25, 168, C.p3, { r: 5.4, hair: 0 }),
    () => tubes([[[base, [54, 112], [54, 68], [80, 74]], 7, 6]], '#9a6ad8', '#5f34a0') + fan(57, 114, 34, -104, 5, C.l3) + fan(57, 118, 30, 100, 5, C.l3) + fan(60, 84, 32, -60, 5, C.l3) + bud(86, 70, 25, 40, 170, C.p3, { r: 6.6, hair: 0 }),
    () => tubes([[[base, [56, 100], [52, 64], [70, 58]], 8, 7]], '#9a6ad8', '#5f34a0') + fan(58, 104, 42, -118, 5, C.l3) + fan(60, 106, 40, 118, 5, C.l3) + fan(58, 78, 36, -80, 5, C.l3) + fan(64, 68, 34, 74, 5, C.l3) + bud(58, 96, 44, 58, 8, C.p3, { r: 9 }) + L('M47 70q5 5 10 0M63 71q5 5 10 1', O, 3.4),
    k => { const [g, s] = ripe(k, '#c98aff', [[10, 72, 6], [111, 74, 6]]); return g + tubes([[[base, [60, 130], [60, 100], [60, 90]], 10, 9]], '#9a6ad8', '#5f34a0') + fan(56, 100, 54, -122, 5, C.l3) + fan(64, 100, 54, 122, 5, C.l3) + fan(54, 88, 48, -84, 5, C.l3) + fan(66, 88, 48, 84, 5, C.l3) + G('translate(60 74) scale(1.16)', H.p3(k)) + nightcap(k) + Z(97, 46, .9) + Z(107, 22, 1.4) + s; }],
  p4: [
    k => tubes([[[base, [60, 128], [60, 118], [60, 110]], 6, 5]], '#c8dc3a', '#8aa018') + fan(60, 118, 20, -72, 3, C.l4) + fan(60, 118, 20, 72, 3, C.l4) + G('translate(60 103) scale(.36)', lemon(k, 1)),
    k => tubes([[[base, [60, 122], [60, 108], [60, 92]], 7, 5], [[[60, 122], [48, 118], [40, 112], [38, 104]], 6, 4], [[[60, 122], [72, 118], [80, 112], [82, 104]], 6, 4]], '#c8dc3a', '#8aa018') + fan(60, 116, 26, -98, 5, C.l4) + fan(60, 116, 26, 98, 5, C.l4) + fan(60, 104, 24, -30, 3, C.l4) + fan(60, 104, 24, 30, 3, C.l4) + G('translate(60 88) scale(.5)', lemon(k, 1)) + G('translate(37 100) scale(.3)', lemon(k, 1)) + G('translate(83 100) scale(.3)', lemon(k, 1)),
    k => tubes([[[base, [60, 122], [60, 98], [60, 72]], 8, 6], [[[60, 124], [34, 122], [26, 104], [25, 92]], 7, 5], [[[60, 124], [86, 122], [94, 104], [95, 92]], 7, 5]], '#c8dc3a', '#8aa018') + fan(60, 112, 34, -90, 5, C.l4) + fan(60, 112, 34, 90, 5, C.l4) + fan(60, 94, 36, -42, 5, C.l4) + fan(60, 94, 36, 42, 5, C.l4) + G('translate(60 64) scale(.82)', lemon(k, .6) + L('M-20 -4L-4 3M20 -4L4 3', O, 5.5) + L('M-9 16Q0 10 9 16', O, 4.5)) + G('translate(24 88) scale(.48) rotate(-14)', lemon(k, 1)) + G('translate(96 88) scale(.48) rotate(14)', lemon(k, 1)),
    k => { const [g, s] = ripe(k, '#fff86a', [[14, 40, 9], [106, 28, 7], [108, 128, 5]]); return g + tubes([[[base, [60, 122], [60, 110], [60, 88]], 9, 8], [[[60, 128], [34, 128], [22, 112], [21, 100]], 8, 6], [[[60, 128], [86, 128], [98, 112], [99, 100]], 8, 6]], '#c8dc3a', '#8aa018') + fan(60, 118, 40, -88, 5, C.l4) + fan(60, 118, 40, 88, 5, C.l4) + fan(58, 92, 50, -48, 7, C.l4) + fan(62, 92, 50, 48, 7, C.l4) + G('translate(26 104) scale(.52) rotate(-16)', lemon(k, 1)) + G('translate(94 104) scale(.52) rotate(16)', lemon(k, 1)) + G('translate(60 68) scale(1.16)', H.p4(k)) + s; }],
  p5: [
    k => shroom(k, 60, 112, 17, 24, 0, 0, 0),
    k => shroom(k, 82, 118, 13, 19, 8, 0, 0) + shroom(k, 56, 96, 25, 41, -3, 0, 0),
    k => shroom(k, 90, 108, 21, 29, 12, 0) + shroom(k, 27, 114, 17, 23, -10, 0) + shroom(k, 58, 74, 36, 62, -2, 0),
    k => { const [g, s] = ripe(k, '#ff7ad0', [[14, 28, 9], [108, 46, 8], [60, 10, 6]]); return g + shroom(k, 94, 106, 19, 31, 6, 0) + shroom(k, 26, 112, 17, 25, -6, 0) + shroom(k, 60, 66, 47, 71, 0, 1) + s; }],
  p6: [
    k => cactus(k, 1), k => cactus(k, 2), k => cactus(k, 3),
    k => { const [g, s] = ripe(k, '#6ae8ff', [[12, 30, 9], [104, 30, 7], [16, 118, 5]]); return g + cactus(k, 4) + s; }],
  p7: [
    k => tubes([[[base, [60, 128], [56, 118], [60, 108]], 9, 8], [[[60, 134], [48, 128], [44, 118], [36, 120]], 7, 3], [[[60, 134], [72, 128], [76, 118], [84, 120]], 7, 3]], '#4fe89c', '#1f9e78') + bigEye(k, 60, 102, 13, 0),
    k => tubes([[[[56, 134], [34, 130], [40, 104], [26, 104]], 10, 4], [[[64, 134], [86, 130], [80, 104], [94, 104]], 10, 4], [[base, [60, 120], [55, 104], [60, 92]], 12, 10]], '#4fe89c', '#1f9e78') + bigEye(k, 60, 84, 18, 0),
    k => tubes([[[base, [60, 116], [55, 90], [60, 74]], 16, 13]], '#4fe89c', '#1f9e78') + tents([[[[54, 132], [32, 136], [20, 120], [22, 102]], 14, 5, 1, 8, .8], [[[66, 132], [88, 136], [100, 120], [98, 102]], 14, 5, -1, 8, .8]], '#4fe89c', '#1f9e78') + bigEye(k, 60, 60, 24, .5),
    k => { const [g, s] = ripe(k, '#6dffb0', [[60, 9, 7], [111, 72, 6], [9, 72, 6]]); return g +
      tubes([[[[54, 124], [32, 104], [34, 60], [20, 40]], 12, 7], [[[66, 124], [88, 104], [86, 60], [100, 40]], 12, 7], [[base, [60, 116], [54, 100], [60, 80]], 22, 18]], '#4fe89c', '#1f9e78') +
      tents([[[[52, 131], [26, 138], [8, 122], [12, 100]], 17, 6, 1, 10, .9], [[[68, 131], [94, 138], [112, 122], [108, 100]], 17, 6, -1, 10, .9]], '#4fe89c', '#1f9e78') +
      bigEye(k, 19, 31, 12, 1) + bigEye(k, 101, 31, 12, .5) + G('translate(60 66) scale(1.16)', H.p7(k)) + s; }],
  p8: [
    k => tubes([[[base, [60, 128], [60, 118], [60, 108]], 6, 5]], '#2fc47a', '#0f7a4e') + fan(60, 116, 24, -66, 3, C.g8) + fan(60, 116, 24, 66, 3, C.g8) + bud(60, 116, 15, 25, 0, C.p8, { r: 5, hair: 0 }) + gem(k, 60, 90, 6, '#ff4560', '#b81440'),
    k => tubes([[[base, [60, 128], [60, 118], [60, 100]], 7, 6]], '#2fc47a', '#0f7a4e') + fan(60, 118, 32, -76, 5, C.g8) + fan(60, 118, 32, 76, 5, C.g8) + bud(48, 114, 18, 32, -26, C.p8, { r: 6.2, hair: 0 }) + bud(72, 114, 18, 32, 26, C.p8, { r: 6.2, hair: 0 }) + bud(60, 116, 24, 46, 0, C.p8, { r: 7.6, hair: 0 }),
    k => tubes([[[base, [60, 128], [60, 118], [60, 90]], 8, 7]], '#2fc47a', '#0f7a4e') + fan(60, 118, 44, -80, 5, C.g8) + fan(60, 118, 44, 80, 5, C.g8) + fan(60, 98, 42, -58, 5, C.g8) + fan(60, 98, 42, 58, 5, C.g8) + bud(42, 110, 27, 50, -24, C.p8, { r: 8 }) + bud(78, 110, 27, 50, 24, C.p8, { r: 8 }) + bud(60, 112, 34, 74, 0, C.p8, { r: 9.4 }) + gem(k, 60, 34, 7, '#ff4560', '#b81440'),
    k => { const [g, s] = ripe(k, '#ffe45a', [[24, 26, 8], [98, 22, 8], [112, 78, 5]]); return g + tubes([[[base, [60, 128], [60, 118], [60, 100]], 10, 9]], '#2fc47a', '#0f7a4e') + fan(58, 108, 52, -70, 7, C.g8) + fan(62, 108, 52, 70, 7, C.g8) + fan(60, 122, 38, -96, 5, C.g8) + fan(60, 122, 38, 96, 5, C.g8) + G('translate(60 72) scale(1.17)', H.p8(k)) + s; }]
};
const nightcap = k => k.S('M35 48Q36 12 62 14Q84 18 86 48Q60 34 35 48z', '#ff5fb0', '#c22a80', { w: 4.5, dx: -5, dy: -2, x: P('M50 10L62 8L70 46L56 46z', '#fff3d6') }) +
  k.S('M66 14Q40 -2 22 12Q12 22 14 38Q20 44 26 38Q26 26 38 26Q44 24 50 20z', '#ff5fb0', '#c22a80', { w: 4.5, dx: -3, dy: -3, x: P('M44 0L34 2L30 32L42 30z', '#fff3d6') }) +
  k.S(ell(19, 42, 8), '#fff', '#c9b8e8', { w: 4, dx: -2, dy: -2 }) + k.S('M33 44Q60 28 88 44Q92 50 87 55Q60 40 34 55Q29 50 33 44z', '#fff', '#c9b8e8', { w: 4.5, dx: -1, dy: -3 });
const lemon = (k, det) => k.S('M-37 4Q-33 0 -29 -4Q-20 -24 0 -24Q20 -24 29 -4Q33 0 37 4Q33 9 29 11Q20 28 0 28Q-20 28 -29 11Q-33 9 -37 4z', '#f4ef3f', '#c4ae12', { w: 6 + det * 3, x: L('M-20 -6Q-14 -16 -2 -17', '#ffffc4', 5) + P(ell(18, 14, 2) + ell(10, 20, 2) + ell(22, 4, 2) + ell(-14, 18, 2), '#c4ae12') });
function cactus(k, s) {
  const f = '#4fd8ff', d = '#1f86d6';
  if (s === 1) return k.S('M42 138Q36 106 60 105Q84 106 78 138z', f, d, { w: 4, x: L('M49 122Q49 112 58 110', '#d9f8ff', 3) + crater(68, 126, 3.5) }) + spikes([[43, 122, -80], [77, 122, 80], [51, 109, -30], [69, 109, 30]]);
  if (s === 2) return k.S('M80 126Q92 126 91 112Q90 104 84 104Q77 104 78 112L77 114z', f, d, { w: 4 }) + k.S('M42 138Q36 82 60 80Q84 82 78 138z', f, d, { w: 4, x: L('M49 106Q48 92 58 86', '#d9f8ff', 3.4) + crater(68, 100, 4) + crater(52, 122, 4.5) + crater(70, 126, 3) }) + spikes([[41, 104, -80], [41, 122, -90], [79, 98, 75], [51, 84, -30], [69, 84, 30]]);
  const arm = (m, y) => { const x = a => 60 + m * a; return k.S(`M${x(14)} ${y + 22}Q${x(48)} ${y + 24} ${x(48)} ${y - 6}Q${x(48)} ${y - 18} ${x(39)} ${y - 18}Q${x(29)} ${y - 18} ${x(30)} ${y - 5}Q${x(30)} ${y + 3} ${x(14)} ${y + 2}z`, f, d, { w: 4.5, x: L(`M${x(39) - 4} ${y - 4}V${y - 10}`, '#d9f8ff', 3) }); };
  if (s === 3) return arm(-1, 92) + arm(1, 80) + k.S('M39 138Q34 42 60 40Q86 42 81 138z', f, d, { w: 4.5, dx: -5, x: L('M47 74Q46 54 57 47', '#d9f8ff', 4) + crater(71, 64, 5) + crater(52, 90, 5.5) + crater(70, 110, 5) + crater(49, 122, 4) }) + spikes([[39, 68, -80], [38, 120, -90], [81, 64, 75], [82, 116, 90], [50, 44, -30], [70, 44, 30], [13, 88, -80], [107, 76, 80]]) + P(ell(60, 38, 7, 8), '#ff7de0', 4) + P(ell(58, 35, 3, 3.6), '#ffc9f4');
  return arm(-1, 94) + arm(1, 82) + flower(k, 21, 77, 12) + flower(k, 99, 65, 12) + spikes([[12, 94, -85], [108, 82, 85]]) +
    k.S('M34 139Q26 36 60 34Q94 36 86 139z', f, d, { w: 5, dx: -6, x: L('M38 68Q38 48 50 41', '#d9f8ff', 4.4) + crater(74, 48, 5.5) + crater(46, 107, 6.5) + crater(72, 116, 6) + crater(54, 127, 4) + crater(77, 100, 3.5) }) +
    spikes([[32, 62, -80], [31, 90, -88], [33, 116, -92], [88, 62, 80], [89, 90, 88], [87, 116, 92], [45, 39, -32], [75, 39, 32]]) + flower(k, 60, 30, 19) +
    G('translate(60 77) scale(1.28)', P(ell(-10, 0, 5, 6.6), O) + P(ell(10, 0, 5, 6.6), O) + P(ell(-11.5, -2.5, 2), '#fff') + P(ell(8.5, -2.5, 2), '#fff') + P(ell(-8.5, 3, 1), '#fff') + P(ell(11.5, 3, 1), '#fff') + P('M-6 9Q0 20 6 9z', '#7a1f5a', 3) + P(ell(-18, 9, 4, 2.6), '#ff8ad0') + P(ell(18, 9, 4, 2.6), '#ff8ad0'));
}

/* ---------- pots: 120x70, rim top y=6, base y=66 ---------- */
const soil = (cx, cy, rx, ry) => P(ell(cx, cy, rx, ry), '#4a2a1c', 4) + P(ell(cx - 2, cy + 2, r1(rx * .86), r1(ry * .66)), '#6b3f26') + P(ell(cx - rx * .4, cy + 1, 2.4, 1.6) + ell(cx + rx * .35, cy + 2, 2.8, 1.8) + ell(cx + 1, cy + 3, 2, 1.3), '#9a6a40');
const POT = {
  p1: k => k.S('M88 14Q92 -3 108 4Q118 10 110 24Q104 30 95 22z', '#cfd8e6', '#8a96b0', { w: 4, dx: -3, dy: -3, x: L('M99 10Q105 8 107 15', '#fff', 2.4) }) +
    k.S('M27 14L29 58Q60 72 91 58L91 47Q84 39 91 31L93 14z', '#d3dcea', '#8290ac', { w: 4.5, dx: -7, dy: 0, x: L('M28 21Q60 32 92 21M29 57Q60 68 91 57', '#8290ac', 2.6) + P('M28 25Q60 36 91 25L91 31Q84 39 91 47L90 52Q60 64 29 52z', '#35a8ff') + P('M78 32h14v24h-14z', '#1f6fd0') }) +
    P('M44 36Q60 41 76 36Q78 45 76 53Q60 58 44 53Q42 45 44 36z', '#fff3d6', 3.4) + P(ell(60, 47, 7.5, 6.5), '#ff4545', 2.8) + P(ell(57, 45, 2, 1.5), '#ffc0b0') + P('M54 40L60 43L66 40L62 38L60 35L58 38z', '#3aa83a', 2.2) +
    P('M29 26L45 30Q43 40 32 40Q27 34 29 26z', '#fff3d6', 3.4) + L('M33 31Q37 34 40 33', '#e0c090', 2) +
    soil(60, 13, 32, 7.5) + L('M29 11Q34 6 46 5', '#fff', 2.4),
  p2: k => k.S('M24 12L30 60Q31 66 38 66H82Q89 66 90 60L96 12z', '#e23a3a', '#a01a34', { w: 4.5, dx: -7, dy: 0, x: L('M33 22L36 56', '#ff8a7a', 4) }) +
    k.S('M36 28Q60 34 84 28L81 58Q60 63 39 58z', '#ffe9b8', '#e8b868', { w: 3.6 }) + k.S('M46 46Q47 35 58 35Q69 35 69 45Q68 55 57 56Q47 55 46 46z', '#8a4a22', '#5a2a12', { w: 3.4, dx: -3, dy: -3 }) + L('M66 37Q59 42 58 46Q57 51 50 53', '#3a1608', 3) + L('M72 40q5 -2 3 -6M75 48q5 -2 3 -6', '#a01a34', 2.6) +
    k.S('M20 6H100V13Q98 20 92 20H28Q22 20 20 13z', '#ff5a4a', '#a01a34', { w: 4.5 }) + soil(60, 11, 32, 5.5),
  p3: k => L('M26 16Q8 34 16 52Q22 62 34 58', O, 8) + L('M26 16Q8 34 16 52Q22 62 34 58', '#c8d2e4', 3) +
    k.S('M26 13L32 60Q60 71 88 60L94 13z', '#eef2fa', '#9aa6c2', { w: 4.5, dx: -8, dy: 0, x: L('M31 48Q60 59 89 48', '#9aa6c2', 2.6) }) +
    k.S('M26 13H94L92 26Q90 38 85 36Q81 34 81 27Q79 24 76 27L75 47Q74 55 68 54Q63 53 63 46V33Q60 28 57 33L56 40Q54 45 49 43Q46 41 46 35V28Q43 25 40 29L39 52Q37 59 32 56z', '#a45bff', '#6a2cc4', { w: 3.6, dx: -3, dy: -3, x: L('M33 24V44M68 32V44', '#dcb8ff', 3) }) +
    P(ell(104, 62, 9, 4), '#a45bff', 3.6) + P(ell(102, 61, 3, 1.3), '#dcb8ff') + P(ell(60, 13, 35, 8), '#eef2fa', 4.5) + soil(60, 13, 28, 4.8),
  p4: k => k.S('M22 46Q14 52 16 60Q12 66 20 67H30Q35 64 32 58Q38 54 38 46z', '#ffc21a', '#c97a0a', { w: 4 }) + k.S('M98 46Q106 52 104 60Q108 66 100 67H90Q85 64 88 58Q82 54 82 46z', '#ffc21a', '#c97a0a', { w: 4 }) + P(ell(22, 57, 1.8) + ell(97, 57, 1.8), '#fff3a8') +
    k.S('M12 14Q14 40 26 50Q32 55 44 55H76Q88 55 94 50Q106 40 108 14z', '#ffffff', '#b4c4e0', { w: 4.5, dx: -6, dy: -5, x: L('M22 24Q24 36 31 42', '#e8f0ff', 5) + P('M70 22Q80 26 79 33Q77 40 71 36', 'none') }) +
    P(ell(60, 34, 9), '#8fdcff', 3.4) + P(ell(57, 31, 2.6), '#fff') + P(ell(74, 42, 5), '#8fdcff', 3) + P(ell(48, 44, 4), '#8fdcff', 3) + P(ell(72.5, 40.5, 1.4) + ell(47, 43, 1.2), '#fff') +
    k.S('M10 5H110Q117 5 117 12Q117 19 110 19H10Q3 19 3 12Q3 5 10 5z', '#fff', '#b4c4e0', { w: 4.5, dy: -4, dx: 0 }) + soil(60, 11.5, 36, 5) +
    k.S('M99 20V9Q99 1 107 1Q115 1 115 9V13H109V10Q109 7 107 7Q105 7 105 10V20z', '#ffc21a', '#c97a0a', { w: 3.6, dx: -2, dy: -2 }),
  p5: k => k.S('M22 12Q24 30 18 44L18 56H112Q116 44 104 38Q90 35 84 26L82 12z', '#ff4f8a', '#c01f5c', { w: 4.5, dx: -3, dy: -4, x: P('M14 34Q28 32 34 58H14z', '#5b2a86') + P('M112 36Q88 36 86 58H118z', '#fff3d6') + P('M104 44h10v14h-10z', '#e0c090') }) +
    P('M88 57Q88 42 98 37', 'none', 3.4) + P('M34 57Q32 40 20 36', 'none', 3.4) + k.S(ell(45, 38, 10), '#fff3d6', '#e0c090', { w: 3.4, dx: -2, dy: -2 }) + P(star(45, 38.5, 6.5), '#ffc21a', 2.2) +
    k.S('M66 17L82 15L88 27L99 36L90 44Q74 38 66 17z', '#fff3d6', '#e0c090', { w: 3.4 }) + L('M66 22L82 17M71 30L86 24M79 37L92 29', O, 7) + L('M66 22L82 17M71 30L86 24M79 37L92 29', '#fff', 3.2) +
    k.S('M14 54H112Q118 54 117 60Q116 66 108 66H20Q12 66 12 60Q12 54 14 54z', '#ffffff', '#b9c3d6', { w: 4.5, dx: 0, dy: -5, x: L('M10 58.500H120', '#35d6ff', 2.6) }) + L('M24 24L30 24M22 30h8', '#ff9abf', 2.4) + P('M58 57', 'none') +
    k.S('M18 6H84Q90 6 90 12Q90 19 84 19H22Q15 19 15 12Q15 6 18 6z', '#ff7aa8', '#c01f5c', { w: 4.5 }) + soil(53, 11.5, 29, 5) + k.S('M100 46L110 49L107 56L98 54z', '#7bd4ff', '#3a9ad0', { w: 3 }),
  p6: k => L('M97 30L110 14', O, 7) + L('M97 30L110 14', '#c8d2e4', 2.6) + P(ell(111, 12, 5.5), '#ff4545', 3.6) + P(ell(109.5, 10.5, 1.7), '#ffc0b8') +
    k.S('M22 12Q12 26 16 42Q22 62 44 66H76Q98 62 104 42Q108 26 98 12z', '#ffffff', '#a9b8dc', { w: 4.5, dx: -6, dy: -5 }) + k.S(rr(8, 27, 14, 22, 6), '#ff8a2b', '#c0501a', { w: 4 }) + k.S(rr(98, 27, 14, 22, 6), '#ff8a2b', '#c0501a', { w: 4 }) +
    k.S('M32 24H88Q96 26 95 38Q92 54 74 57H46Q28 54 25 38Q24 26 32 24z', '#ffb01a', '#d9620a', { w: 4.5, dx: -3, dy: -4, x: P('M24 24H60L42 58H24z', '#ffd65a') + P('M66 24H76L58 58H48z', '#ffe9a0') + P(ell(80, 44, 4, 3.4), '#d9620a') + P(ell(70, 50, 2, 1.6), '#d9620a') }) +
    k.S('M20 5H100Q106 5 106 11Q106 18 100 18H20Q14 18 14 11Q14 5 20 5z', '#e4ecff', '#8a9cc8', { w: 4.5 }) + soil(60, 11, 35, 5),
  p7: k => P('M34 50L22 67H98L86 50z', k.lin([[0, '#6dffb0', .95], [1, '#6dffb0', .15]])) +
    k.S('M38 48Q40 60 60 60Q80 60 82 48z', '#5b6a9a', '#38426e', { w: 4 }) +
    k.S('M4 34Q8 22 34 18H86Q112 22 116 34Q112 50 60 52Q8 50 4 34z', '#c9d4f4', '#7684b8', { w: 4.5, dx: -2, dy: -8, x: P('M4 36Q30 46 60 46Q90 46 116 36Q112 50 60 52Q8 50 4 36z', '#8a5bd6') + L('M16 30Q22 25 34 23', '#fff', 3.6) }) +
    [[20, 35, '#ffe45a'], [40, 39.5, '#ff5fb0'], [60, 41, '#6dffb0'], [80, 39.5, '#ff5fb0'], [100, 35, '#ffe45a']].map(([x, y, c]) => P(ell(x, y, 5.2, 4.6), c, 3.4) + P(ell(x - 1.5, y - 1.4, 1.5), '#fff')).join('') +
    k.S('M30 14Q30 26 60 27Q90 26 90 14z', '#8af0d0', '#3aa89a', { w: 4 }) + P(ell(60, 13, 32, 7.5), '#d8fff0', 4.5) + soil(60, 13, 25, 4.4),
  p8: k => k.S('M9 4H32Q35 4 35 8V38Q35 42 31 42H12Q8 42 8 38z', '#ffd23a', '#d9800a', { w: 4.5, x: L('M14 12V30', '#fff6c0', 3.6) }) + k.S('M7 3H36Q39 3 39 7Q39 12 36 12H7Q4 12 4 7Q4 3 7 3z', '#ffe06a', '#d9800a', { w: 4 }) + L('M12 18h8', O, 6.5) + L('M12 18h8', '#ff4560', 2.6) +
    k.S('M28 18Q28 42 50 48L46 58Q36 61 36 66H90Q90 60 80 57L78 49Q104 42 106 18z', '#ffc21a', '#d9800a', { w: 4.5, dx: -6, dy: -3, x: L('M38 26Q42 36 52 41', '#fff6c0', 4.5) }) +
    k.S('M30 5H102Q113 5 113 13Q113 22 102 22H30Q22 22 22 13Q22 5 30 5z', '#ff4f8a', '#b01850', { w: 4.5, dy: -4 }) + soil(66, 12, 34, 5) +
    P('M58 45L55 33L62 37L67 29L72 37L79 33L76 45z', '#fff3a8', 3.4) + P(ell(67, 41, 2.4), '#ff4560', 2)
};

/* ---------- product bags ---------- */
const BAG = { p1: ['#f6ffd8', '#b9d07a', '#6f8f2e'], p2: ['#eaffe0', '#8fdc84', '#2f9e2f'], p3: ['#f6ecff', '#c09cf0', '#7a3fc9'], p4: ['#fffde0', '#e8d468', '#e0a80a'], p5: ['#fff0fa', '#f4a0d0', '#e0389a'], p6: ['#eefbff', '#8accf0', '#1f86d6'], p7: ['#eafff5', '#8adcbc', '#22a07a'], p8: ['#fffbe4', '#f0c86a', '#d9700a'] };
const HP = { p1: [50, 62, 1.02], p2: [50, 63, .98], p3: [50, 61, .92], p4: [50, 69, .88], p5: [50, 59, .82], p6: [50, 66, .92], p7: [50, 61, 1.02], p8: [50, 64, .8] };
const bag = (k, p) => {
  const [f, s, z] = BAG[p], [x, y, q] = HP[p];
  return G('translate(2.5 3) rotate(-5 50 50) scale(.95)', k.S('M17 14H83L85 26Q82 32 85 40Q91 66 86 88Q84 95 76 95H24Q16 95 14 88Q9 66 15 40Q18 32 15 26z', f, s, { w: 5.5, dx: -5, dy: -5, x: k.glow(50, 60, 40, '#ffffff', .75) }) + G(`translate(${x} ${y}) scale(${q})`, H[p](k, 0)) +
    k.S('M15 5H85Q89 5 89 10V21Q89 26 85 26H15Q11 26 11 21V10Q11 5 15 5z', z, O, { w: 5.5, dy: 0, dx: 0, x: P('M8 4H92V12H8z', '#ffffff55') }) + L('M20 17H80', '#fff', 3.4) +
    L('M23 40Q19 58 21 78', '#ffffffcc', 5) + P(ell(22.5, 87, 2.6), '#ffffffcc'));
};

/* ---------- export ---------- */
export const PLANTS = {};
for (let i = 1; i <= 8; i++) {
  const p = 'p' + i;
  for (let s = 0; s < 4; s++) PLANTS[`${p}_${s + 1}`] = sprite(`${p}_${s + 1}`, 120, 140, k => PL[p][s](k));
  PLANTS['pot_' + p] = sprite('pot_' + p, 120, 70, k => POT[p](k));
  PLANTS['bag_' + p] = sprite('bag_' + p, 100, 100, k => bag(k, p));
}
