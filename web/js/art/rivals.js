// Rival bosses (face LEFT, 260x300, feet y=290) and crew (face RIGHT, 200x260, feet y=250) + crew head icons (100x100).
// Everything is built from a few sticker helpers: thick outline, flat fill, one shade shape, one rim highlight.
const K = '#1d1030', GOLD = '#ffc21a', WHITE = '#fffaf0';
let U = 'r', N = 0;                                   // current sprite id / clip counter => unique prefixed ids
const uid = () => `${U}_${N++}`;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dk = (c, t = .34) => mix(c, '#2a0f4a', t), lt = (c, t = .4) => mix(c, '#fff6dc', t);

const g = (t, ...c) => `<g transform="${t}">${c.join('')}</g>`;
const at = (x, y, s, r, ...c) => g(`translate(${x} ${y}) rotate(${r || 0}) scale(${s})`, ...c);
const p = (d, f, w = 5.5) => `<path d="${d}" fill="${f}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const s = (d, f, o = 1) => `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const l = (d, c = K, w = 4, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const el = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const rr = (x, y, w, h, r = 6) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z`;
const BIG = 'M-600-600H900V900H-600Z';
// b(): the core sticker shape. Shade = everything outside the shape shifted up-left, highlight = outside of shape shifted down-right.
const b = (d, f, o = {}) => {
  const { w = 5.5, sx = -8, sy = -6, hx = 4, hy = 4, sh = dk(f), hi = lt(f), inn = '', top = '' } = o, id = uid();
  const off = (x, y, c) => `<path transform="translate(${x} ${y})" d="${BIG}${d}" fill="${c}" fill-rule="evenodd"/>`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${f}"/><g clip-path="url(#${id})">${inn}${hi ? off(hx, hy, hi) : ''}${sh ? off(sx, sy, sh) : ''}${top}</g>` + p(d, 'none', w);
};
// un(): merged blobs with one outer outline
const un = (d, f, w = 5.5, extra = '') => `<path d="${d}" fill="${K}" stroke="${K}" stroke-width="${w * 1.8}" stroke-linejoin="round" stroke-linecap="round"/>` + s(d, f) + extra;
const clip = (d, ...c) => { const id = uid(); return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${c.join('')}</g>`; };

// ---- faces
const eye = (x, y, a, bb, o = {}) => {
  const { lx = 0, ly = 0, r = a * .56, iris = '#5b2a1e', lid = 0, la = 0, lc = '#e8a47c', low = 0, w = 5, white = '#ffffff', ring = 0 } = o;
  const d = el(x, y, a, bb), top = y - bb + 2 * bb * lid;
  return s(d, white) + clip(d,
    s(`M${x - a} ${y - bb}h${2 * a}v${bb * .55}q${-a} ${-bb * .3} ${-2 * a} 0Z`, '#c9bfe6'),
    s(el(x + lx, y + ly, r), iris), r > 5 ? s(el(x + lx, y + ly + r * .25, r * .8), lt(iris, .3)) : '', s(el(x + lx, y + ly, r * .6), K),
    s(el(x + lx - r * .35, y + ly - r * .4, Math.max(1.6, r * .32)), '#fff'),
    lid ? g(`rotate(${la} ${x} ${top})`, s(`M${x - a * 2} ${y - bb * 3}h${a * 4}V${top}h${-a * 4}Z`, lc), l(`M${x - a * 2} ${top}h${a * 4}`, K, w * .9)) : '',
    low ? s(`M${x - a} ${y + bb}v${-2 * bb * low}q${a} ${-bb * .3} ${2 * a} 0v${2 * bb * low}Z`, dk(lc, .15)) + l(`M${x - a} ${y + bb - 2 * bb * low}q${a} ${-bb * .3} ${2 * a} 0`, K, w * .6) : ''
  ) + p(d, 'none', w) + (ring ? l(`M${x - a * .7} ${y + bb + 5}q${a * .7} 5 ${a * 1.4} 0`, dk(lc, .3), 3) : '');
};
const brow = (x, y, w, h, r, c, f = 1) => g(`translate(${x} ${y}) rotate(${r}) scale(${f} 1)`, p(`M${-w} ${-h * .3}Q${-w * .2} ${-h * 1.3} ${w} ${-h * .5}Q${w * 1.05} ${h * .5} ${w * .7} ${h * .5}Q${-w * .2} ${-h * .1} ${-w * .8} ${h * .8}Q${-w * 1.2} ${h * .4} ${-w} ${-h * .3}Z`, c, 3.6));
// clenched teeth inside outline d (x0..x1, y0..y1)
const grit = (d, x0, x1, y0, y1, k, o = {}) => {
  let q = ''; for (let i = 1; i < k; i++) { const x = x0 + (x1 - x0) * i / k; q += `M${x} ${y0 - 9}L${x + (o.sk || 0)} ${y1 + 9}`; }
  return s(d, o.c || '#fffdf2') + clip(d, s(`M${x0 - 9} ${y1 - (y1 - y0) * .24}H${x1 + 9}V${y1 + 20}H${x0 - 9}Z`, '#cfc4e6'), o.gold != null ? s(`M${x0 + (x1 - x0) * o.gold / k} ${y0 - 9}h${(x1 - x0) / k}V${(y0 + y1) / 2}h${-(x1 - x0) / k}Z`, GOLD) : '', l(q, K, 2.6), l(`M${x0 - 9} ${(y0 + y1) / 2}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + (o.bow || 0)} ${x1 + 9} ${(y0 + y1) / 2}`, K, 3)) + p(d, 'none', 5);
};
const roar = (d, tongue, teeth = '') => s(d, '#5a0f2c') + clip(d, tongue ? s(tongue, '#ff6b81') : '', teeth ? p(teeth, '#fffdf2', 3) : '') + p(d, 'none', 5);

// ---- panic FX
const drop = (x, y, k = 1, r = 0) => at(x, y, k, r, p('M0 -13Q10 0 8 6Q5 13 0 13Q-5 13 -8 6Q-10 0 0 -13Z', '#7fe3ff', 4 / k), s('M-4 5Q-3 -1 0 -5Q-1 3 -1 8Q-4 8 -4 5Z', '#fff'));
const steam = (x, y, k = 1, r = 0, f = 1) => g(`translate(${x} ${y}) rotate(${r}) scale(${k * f} ${k})`, p('M0 0Q8 -10 16 -8Q18 -20 31 -17Q43 -19 43 -7Q54 -3 47 8Q43 18 31 13Q22 20 14 11Q6 12 0 0Z', '#ffffff', 4.5 / k), l('M27 5q7 4 13 -2', '#c9bfe6', 4 / k));
const vein = (x, y, k = 1, r = 0) => at(x, y, k, r, l('M-3 -11Q-2 -3 -11 -3M3 -11Q2 -3 11 -3M-3 11Q-2 3 -11 3M3 11Q2 3 11 3', K, 8 / k), l('M-3 -11Q-2 -3 -11 -3M3 -11Q2 -3 11 -3M-3 11Q-2 3 -11 3M3 11Q2 3 11 3', '#ff3040', 4 / k));
const spark = (x, y, k = 1, c = '#fff') => at(x, y, k, 0, s('M0 -11Q1.500 -1.500 11 0Q1.500 1.500 0 11Q-1.500 1.500 -11 0Q-1.500 -1.500 0 -11Z', c));

// ---- hands (native about 64 wide, constant outline). Every hand is built wrist-first, so the arm always enters the right end.
// f = 1: the character's right hand (screen left, body on the +x side); f = -1: the mirrored left hand.
// cap(): a finger, a rounded bar from (x1,y1) to (x2,y2)
const cap = (x1, y1, x2, y2, w) => { const L = Math.hypot(x2 - x1, y2 - y1), r = w / 2, n = v => +v.toFixed(2), a = -(y2 - y1) / L * r, c = (x2 - x1) / L * r; return `M${n(x1 + a)} ${n(y1 + c)}A${r} ${r} 0 0 1 ${n(x1 - a)} ${n(y1 - c)}L${n(x2 - a)} ${n(y2 - c)}A${r} ${r} 0 0 1 ${n(x2 + a)} ${n(y2 + c)}Z`; };
// hand(): places a hand and turns the top-left light into its own rotated/mirrored space
const hand = (x, y, k, r, c, f, draw) => {
  const a = r * Math.PI / 180, L = (u, v) => [(u * Math.cos(a) + v * Math.sin(a)) * f, v * Math.cos(a) - u * Math.sin(a)], [sx, sy] = L(-6, -6), [ix, iy] = L(-3, -3), [hx, hy] = L(3, 3.5);
  return g(`translate(${x} ${y}) rotate(${r}) scale(${k * f} ${k})`, draw((d, o = {}) => b(d, c, { w: 5.2 / k, sx, sy, hx, hy, ...o }), d => b(d, c, { w: 4.6 / k, sx: ix, sy: iy, hx: hx * .7, hy: hy * .7 }), (d, w = 3.8) => l(d, K, w / k)));
};
// hanging fist, back of the hand: wrist on top, knuckles down, thumb on the body side
const hang = (x, y, k, r, c, o = {}) => hand(x, y, k, r, c, o.f || 1, (B, F) =>
  [-23.5, 22.5, -8.5, 7].map(q => F(cap(q, 2, q, Math.abs(q) > 20 ? 21 : 25, 17))).join('') + (o.rings ? [-23.5, -8.5, 7, 22.5].map(q => p(rr(q - 7, 14, 14, 9, 3), GOLD, 3.4 / k) + s(rr(q - 4, 16, 4, 3, 1), '#fff')).join('') : '') +
  B('M-14 -40V-28Q-32 -21 -33 0Q-32 8 -24 8Q-17 8 -16 3Q-14 10 -8 10Q-1 10 0 4Q1 10 7 10Q14 10 15 3Q17 8 23 8Q31 8 32 0Q31 -21 14 -28V-40Z', { sh: null, top: s('M-40 -3Q-4 9 17 -4L20 -30H40V20H-40Z', dk(c, .24)) }) +
  B('M18 -20Q38 -20 42 -1Q43 12 36 18Q29 22 24 16Q21 11 25 5Q28 -1 22 -7Q15 -12 18 -20Z') + s('M29 10Q33 5 38 7Q37 14 31 16Q27 15 29 10Z', lt(c, .5)));
// relaxed open hand, back view: wrist on top, fingers down, thumb on the body side
const relax = (x, y, k, r, c, f = 1) => hand(x, y, k, r, c, f, (B, F, L) =>
  F('M12 -24Q30 -24 36 -8L41 8Q42 16 36 17Q30 18 27 11L20 -2Z') +
  B('M-13 -40V-28Q-28 -22 -30 -4L-31 17Q-30 26 -23 26Q-17 26 -15.500 20Q-15 33 -7.500 33Q0 33 0 25Q1 34 8 34Q15 34 15.500 22Q17 28 22 28Q29 27 29 19L28 -4Q27 -22 13 -28V-40Z') + L('M-15.500 20V1M0 25V0M15.500 22V1'));
// fist round a pole or handle, palm side: palm on the body side, fingers come round the outer side, thumb folds over them
const grip = (x, y, k, r, c, f = 1) => hand(x, y, k, r, c, f, (B, F) =>
  B('M-4 -22Q18 -30 28 -14L33 10Q31 28 14 29L-6 27Z') + [[21, -12, 4], [9, -15, 7], [-4, -15, 7], [-17, -12, 5]].map(([q, a, e]) => F(cap(a, q, e, q, 14.5))).join('') +
  B('M31 4Q30 -16 16 -26L6 -31Q-3 -34 -7 -27Q-9 -20 -1 -16L8 -10Q12 -4 13 6Q22 14 31 4Z', { w: 4.8 / k }) + s('M-4 -26Q-1 -30 4 -27L9 -24Q6 -19 1 -20Q-5 -22 -4 -26Z', lt(c, .5)));
// fist round a handle, back view: wrist on +x, fingers reach over the handle and curl away at -x, thumb behind
const gripB = (x, y, k, r, c, f = 1) => hand(x, y, k, r, c, f, (B, F, L) =>
  F(cap(8, -20, -12, -28, 14)) + B('M33 -14L20 -21Q8 -27 -10 -25Q-22 -24 -21 -14Q-27 -12 -26 -5Q-26 1 -22 2Q-26 5 -25 11Q-24 15 -20 16Q-22 19 -20 23Q-17 28 -8 28Q12 29 22 20L33 15Z') +
  L('M-21 -13H-3M-22 2H-3M-20 15H-4') + (k < .7 ? '' : L('M4 -19Q9 -14 5 -9M5 -5Q10 0 5 5M4 9Q8 14 3 19', 3)));
// clenched raised fist, palm side: wrist BELOW, fingers folded down from the top, thumb across from the body side
const fist = (x, y, k, r, c, f = 1) => hand(x, y, k, r, c, f, (B, F) =>
  B('M-30 -4Q-32 22 -14 29L-14 44H14V29Q33 22 32 -4Z') + [-23, -8, 8, 23].map((q, i) => F(cap(q, [-17, -21, -21, -18][i], q, [2, 4, 4, 2][i], 17))).join('') +
  B('M34 -4Q24 -9 12 -5L-6 1Q-16 6 -11 14Q-6 19 4 16L14 15Q18 24 30 18Q36 8 34 -4Z') + s('M-9 7Q-6 3 1 2Q3 7 -1 10Q-7 12 -9 7Z', lt(c, .5)));
// open palm to the viewer: wrist below, fingers up, thumb on the body side
const palm = (x, y, k, r, c, f = 1) => hand(x, y, k, r, c, f, (B, F, L) => {
  const d = cap(-15, 2, -24, -20, 13) + cap(-6, 0, -9, -31, 13.5) + cap(5, 0, 7, -32, 13.5) + cap(15, 2, 22, -23, 13) + cap(12, 14, 34, -2, 14) + 'M-21 0Q0 -12 21 0L20 14Q16 27 11 30V42H-11V30Q-19 24 -21 0Z';
  return un(d, c, 5 / k) + s('M20 6L20 14Q16 27 11 30V42H-4V32Q12 26 13 8Z', dk(c)) + L('M-14 -6L-13 -1M0 -11V-3M13 -6L12 -1', 3.6) + `<path d="M-9 14Q2 6 11 12" fill="none" stroke="${dk(c, .4)}" stroke-width="${2.6 / k}" stroke-linecap="round"/>`; });
// pointing: wrist on +x, index to -x, three fingers folded back, thumb up
const point = (x, y, k, r, c, f = 1) => hand(x, y, k, r, c, f, (B, F) =>
  F('M22 0L12 -28Q8 -36 1 -33Q-6 -30 -4 -22L2 0Z') + B('M-10 -10Q20 -16 24 -10L38 -9V17L24 20Q18 32 -4 30Q-16 20 -10 -10Z') + F(cap(-40, -5, 4, -6, 14)) + s('M-6 -10L8 -11L8 -2L-6 -2Z', c) + [[24, -8, 3], [15, -11, 6], [6, -11, 7]].map(([q, a, e]) => F(cap(a, q, e, q, 11))).join(''));
// holding something wide (half width w): holdBack goes behind the object, holdFront (thumb + fingertips) over it
const holdBack = (x, y, k, r, c, w, f = 1) => hand(x, y, k, r, c, f, (B, F) => B(`M${-w} -16H${w}Q${w + 20} -18 ${w + 26} -8V16Q${w + 12} 26 ${w - 10} 18H${-w}Z`));
const holdFront = (x, y, k, r, c, w, f = 1) => hand(x, y, k, r, c, f, (B, F) => [18, 6, -6, -18].map((q, i) => F(cap(-w - 4, q, -w + [3, 6, 6, 4][i], q, 13))).join('') +
  B(`M${w + 18} 12Q${w + 20} -10 ${w + 4} -14L${w - 14} -19Q${w - 24} -20 ${w - 24} -12Q${w - 24} -5 ${w - 15} -4L${w - 2} 0Q${w + 4} 6 ${w + 4} 14Z`, { w: 4.8 / k }) + s(`M${w - 20} -12Q${w - 19} -17 ${w - 12} -15L${w - 8} -14Q${w - 9} -8 ${w - 14} -8Q${w - 20} -8 ${w - 20} -12Z`, lt(c, .5)));
// shoe: heel at x+w, toe points to -x (f=-1 flips), sole on baseline y
const shoe = (x, y, w, h, c, sole = '#fffaf0', f = 1) => g(`translate(${x} ${y}) scale(${f} 1)`,
  b(`M${w * .38} ${-h}L${w * .98} ${-h}Q${w * 1.04} ${-h * .4} ${w} -5L0 -5Q-3 ${-h * .52} ${w * .22} ${-h * .6}Q${w * .36} ${-h * .66} ${w * .38} ${-h}Z`, c, { sx: -5, sy: -4 }), p(rr(-2, -8, w + 4, 8, 3.5), sole, 5));
const chain = (d, w = 8) => l(d, K, w + 7) + l(d, dk(GOLD, .3), w) + l(d, GOLD, w - 1.5) + `<path d="${d}" fill="none" stroke="#fff3b0" stroke-width="${w * .45}" stroke-linecap="round" stroke-dasharray="${w * .3} ${w * 1.1}"/>`;
const dollar = (x, y, k = 1, c = K) => at(x, y, k, 0, l('M6 -6Q0 -10 -5 -6Q-8 0 0 0Q8 1 5 6Q0 10 -6 6M0 -12V12', c, 3.4));

// ===================================================================== BOSSES
const B = {};
const fit = (k, dx, ...c) => g(`translate(${130 + dx} 290) scale(${k}) translate(-130 -290)`, ...c);

// Knuckles: a hoodie with fists
B.b1 = m => {
  const H = '#d3202f', sk = m ? '#d9725a' : '#c98a68', pants = '#4b4668';
  const eyes = m
    ? [[95, 84, 15, 17], [131, 83, 16, 18]].map(([x, y, a, c]) => s(el(x, y, a + 4, c + 4), '#a3261f') + s(el(x, y, a, c), '#ff7a1a') + s(el(x, y, a - 4, c - 4), '#ffe27a') + s(el(x - 3, y + 1, 4, 5), K)).join('') + l('M78 62L104 72M148 58L122 71', '#ff7a1a', 6)
    : l('M78 74L110 86Q106 97 94 96Q80 94 78 74ZM150 71L116 86Q121 98 134 97Q149 93 150 71Z', '#8f1f22', 7) + s('M78 74L110 86Q106 97 94 96Q80 94 78 74Z', '#ff7a1a') + s('M150 71L116 86Q121 98 134 97Q149 93 150 71Z', '#ff7a1a') + s('M84 81L104 88Q101 93 94 92Q86 90 84 81Z', '#ffe27a') + s('M144 79L122 88Q126 94 134 93Q143 90 144 79Z', '#ffe27a') + s(el(90, 88, 3), K) + s(el(131, 89, 3), K);
  return (m ? steam(176, 46, .9, -25) + steam(80, 34, .8, 20, -1) : '') +
    // legs
    b('M84 226L80 268L120 268L126 246L136 246L142 268L184 268L180 226Z', pants) + shoe(64, 290, 58, 28, '#33304a', '#8d86ab') + shoe(136, 290, 58, 28, '#33304a', '#8d86ab') +
    // back arm
    b('M176 118Q220 116 238 152Q248 178 240 204L200 208Q196 176 178 164Z', H) +
    // torso
    b('M58 136Q74 106 130 106Q188 106 204 136Q218 172 206 214Q204 236 192 244L74 244Q60 236 57 212Q46 170 58 136Z', H, { sx: -14, sy: -8 }) +
    b('M66 228Q130 240 200 228L196 248Q130 258 70 248Z', dk(H, .16), { hi: null }) + l('M86 236V248M106 239V251M128 240V252M150 239V251M172 237V249', K, 3) +
    b('M94 194L164 194L178 226Q130 236 82 226Z', dk(H, .1), { sx: -5, sy: -4 }) +
    // chain
    chain('M84 142Q96 186 118 188Q148 186 170 142', 10) + b(el(118, 194, 17), GOLD, { hi: '#fff3b0' }) + dollar(118, 194, 1) +
    // hood
    b('M64 98Q58 42 106 24Q132 2 150 18Q196 38 196 94Q196 130 172 144Q128 158 88 146Q66 128 64 98Z', H, { sx: -13, sy: -6 }) + l('M150 20Q166 40 170 64', dk(H, .45), 4) +
    b('M72 96Q70 48 114 40Q160 40 164 92Q164 126 146 140Q118 150 94 141Q73 126 72 96Z', dk(H, .2), { hi: lt(H, .25), sx: -5, sy: -3 }) +
    s('M79 94Q78 54 114 47Q152 48 156 92Q156 120 142 133Q118 141 98 135Q79 122 79 94Z', '#2a0a2c') +
    // jaw
    clip('M79 94Q78 54 114 47Q152 48 156 92Q156 120 142 133Q118 141 98 135Q79 122 79 94Z',
      s('M76 104Q92 112 112 104Q134 112 160 102V150H76Z', sk), s('M76 114Q92 118 104 112Q122 108 134 114Q146 118 160 110V150H76Z', '#8b8296'), s('M120 146Q144 140 150 112L170 112V150Z', '#665c78'),
      l('M86 124v1M92 131v1M100 136v1M140 122v1M146 116v1M134 130v1M124 136v1M112 138v1', '#4a415c', 3)) +
    p('M79 94Q78 54 114 47Q152 48 156 92Q156 120 142 133Q118 141 98 135Q79 122 79 94Z', 'none', 5) +
    eyes +
    b('M104 88Q112 92 114 102Q114 110 102 110Q88 110 90 101Q94 98 98 92Z', sk, { w: 4.5, sx: -5, sy: -3 }) +
    (m ? grit('M86 118Q108 110 138 116Q142 124 134 131Q108 138 92 130Q84 124 86 118Z', 86, 138, 114, 133, 6, { gold: 1 }) + drop(62, 62, 1, 20) + drop(204, 66, 1.1, -20) + drop(48, 92, .8, 30)
      : l('M92 124Q108 118 130 124L136 118', K, 5) + p('M100 121L104 129L109 121Z', GOLD, 3)) +
    l('M96 146Q92 160 94 170M140 148Q146 160 144 172', K, 9) + l('M96 146Q92 160 94 170M140 148Q146 160 144 172', '#fff3d6', 4) +
    // front arm punches forward
    b('M84 122Q50 116 32 142Q20 160 22 184L66 192Q72 172 90 160Z', H) +
    hang(44, 226, 1.2, m ? 8 : 4, sk, { rings: 1 }) + b('M14 178Q40 170 72 180L70 199Q42 192 16 197Z', dk(H, .2), { hi: null }) +
    hang(217, 229, 1.12, m ? -8 : -4, sk, { rings: 1, f: -1 }) + b('M194 186Q220 178 245 184L245 202Q220 198 194 204Z', dk(H, .2), { hi: null });
};

const pigeon = (x, y, k, m) => g(`translate(${x} ${y}) scale(${k})`,
  m ? b('M6 -22Q20 -56 44 -52Q40 -44 46 -40Q38 -34 40 -28Q30 -26 24 -10Z', '#7c86a8', { w: 5 / k }) : '',
  b('M-12 -34Q-10 -50 4 -50Q18 -49 18 -34Q20 -24 34 -12L52 4Q48 10 34 6Q20 14 4 8Q-14 0 -12 -34Z', '#a3aecb', { w: 5 / k }),
  s('M-11 -28Q4 -18 18 -28L20 -20Q4 -8 -11 -18Z', '#5fd4a4'), s('M-10 -20Q4 -11 20 -21L22 -17Q6 -4 -8 -13Z', '#c08be0'),
  m ? '' : b('M8 -16Q28 -16 46 2Q28 8 14 2Q4 -6 8 -16Z', '#7c86a8', { w: 4 / k }),
  p(m ? 'M-10 -40L-26 -46L-12 -34L-22 -28L-9 -30Z' : 'M-10 -39L-24 -34L-9 -31Z', '#ffb02e', 4 / k),
  s(el(0, -39, m ? 7 : 5.5), '#ff8a2b') + p(el(0, -39, m ? 7 : 5.5), 'none', 3 / k) + s(el(-1, -39, m ? 2 : 2.8), K), m ? '' : l('M-6 -45L6 -42', K, 4 / k),
  l('M4 8V16M14 8V16', K, 7 / k) + l('M4 8V16M14 8V16', '#ff7a5c', 3 / k));

// Red Vic: hair first, man second
B.b2 = m => {
  const J = '#e02a35', hair = '#ff4a2e', sk = m ? '#ff9f86' : '#ffd0a6', ln = '#2e2850';
  return fit(m ? .955 : .985, 0, (m ? steam(182, 66, .9, -10) : '') +
    b('M108 214L98 268L128 270L134 232L142 232L152 270L182 268L172 212Z', ln) + l('M104 252Q112 256 122 254M158 252Q168 254 176 250', lt(ln, .3), 3) +
    b('M66 284Q80 262 98 262L130 262L130 284Z', '#1f1a36', { hi: '#6b629a' }) + p('M64 283H132V290H64Z', '#8d5a34', 4) + b('M128 284Q138 262 152 262L186 262L186 284Z', '#1f1a36', { hi: '#6b629a' }) + p('M126 283H188V290H126Z', '#8d5a34', 4) +
    // back arm, hand resting on the hip
    b('M170 130Q216 128 222 166Q222 194 208 214L178 204Q188 188 176 170Z', J, { sx: -9 }) +
    // torso
    b('M98 134Q136 124 178 134L182 226Q138 236 92 226Z', '#f6f2ff') + s('M118 140L150 140L146 232L112 232Z', '#fff') +
    b('M96 130L84 226Q98 234 112 230L122 164L116 132Z', J) + b('M156 132L140 170L146 232Q168 234 190 226L182 132Z', J, { sx: -11 }) +
    p('M88 214L112 218L111 230Q98 234 84 226Z', dk(J, .3), 4) + p('M146 219L189 214L190 226Q168 234 146 231Z', dk(J, .3), 4) + l('M156 186L174 182', K, 4) + l('M156 189L174 185', '#ffd76a', 2.500) +
    relax(184, 224, .8, 24, sk, -1) + b('M184 187L216 199L208 219L175 208Z', dk(J, .25), { hi: null }) +
    // popped collar
    b('M156 118L186 106L186 142L146 174L150 146Z', J, { sx: -5 }) + b('M112 120L90 112L94 144L118 170L118 144Z', J, { sx: -5 }) +
    // neck
    b('M116 112L118 140Q132 152 146 140L148 112Z', dk(sk, .22), { hi: null }) + chain('M116 142Q130 164 148 142', 5) +
    // ear+head
    b(el(168, 92, 11, 14), sk) + l('M166 88Q172 92 166 98', K, 3) +
    b('M86 70Q84 56 128 54Q172 54 170 86Q170 112 148 128Q126 138 108 130Q88 118 86 92Z', sk, { sx: -10 }) +
    b('M158 70Q160 90 156 110L166 112Q176 96 174 66Z', hair, { sx: -4 }) +
    // eyes
    (m ? eye(104, 90, 14, 17, { r: 5, lx: -2, iris: '#1f8a5a', lc: sk }) + eye(139, 89, 16, 19, { r: 5, lx: -3, iris: '#1f8a5a', lc: sk }) + brow(102, 68, 15, 8, -24, dk(hair, .3)) + brow(142, 66, 17, 8, 20, dk(hair, .3), -1)
      : eye(103, 87, 13, 14, { lx: -4, ly: 1, iris: '#1f8a5a', lid: .3, la: 6, lc: mix(sk, '#d86a9a', .3) }) + eye(138, 87, 15, 16, { lx: -5, ly: 1, iris: '#1f8a5a', lid: .3, la: -4, lc: mix(sk, '#d86a9a', .3) }) + brow(102, 71, 14, 8, 8, dk(hair, .3)) + brow(141, 65, 17, 8, -14, dk(hair, .3), -1)) +
    b('M112 95Q92 99 86 107Q90 115 110 112Q119 109 117 102Z', sk, { w: 4.5, sx: -5, sy: -4 }) +
    (m ? grit('M100 118Q120 112 146 114Q148 124 138 130Q118 134 104 128Z', 100, 147, 114, 131, 6, { gold: 2 }) : p('M102 118Q124 124 146 112Q144 128 124 130Q108 130 102 118Z', '#fffdf2', 4.5) + s('M116 121L124 121L123 129L116 128Z', GOLD) + l('M102 120L78 126', K, 6) + l('M102 120L79 126', '#ffd98a', 2.500)) +
    p('M106 115Q98 120 94 114Q102 113 108 110Q116 114 124 109Q134 112 142 107Q138 118 124 116Q116 118 106 115Z', dk(hair, .45), 3) +
    // pompadour
    (m ? b('M170 74Q186 40 164 18Q168 8 158 -2Q150 8 142 8Q134 -4 120 2Q124 10 116 12Q98 0 84 12Q90 18 80 22Q58 14 46 32Q58 34 54 44Q38 50 42 68Q54 60 64 66Q66 78 82 80Q92 74 92 66Q128 74 170 74Z', hair, { sx: -12, sy: -9 }) + l('M150 60Q146 34 130 24M120 62Q110 40 92 32M88 62Q76 50 64 48', dk(hair, .4), 5) + drop(52, 92, 1, 25) + drop(70, 116, .8, 15) + drop(196, 30, 1.1, -30) + vein(156, 40, 1.1)
      : b('M170 76Q194 40 160 16Q118 -4 72 10Q30 22 38 52Q46 78 78 72Q96 76 98 64Q132 78 170 76Z', hair, { sx: -13, sy: -10 }) + l('M152 64Q156 34 118 26Q82 20 60 34Q50 44 58 54Q68 60 76 50M130 62Q128 44 108 42Q92 42 88 54', dk(hair, .4), 5) + l('M70 20Q96 10 124 13', '#ffd0b0', 6) + s(el(140, 18, 4, 3), '#ffd0b0')) +
    pigeon(199, 131, .95, m) +
    // front arm with comb
    g(`translate(30 158) rotate(${m ? -14 : -8})`, p(m ? 'M-9 -36L-3 -29L1 -37L7 -30L7 40L-9 40Z' : 'M-9 -70L7 -70L7 40L-9 40Z', '#35d6ff', 4.5), ...(m ? [] : [l('M-9 -62H-20M-9 -54H-20M-9 -46H-20M-9 -38H-20M-9 -30H-20', K, 7), l('M-9 -62H-19M-9 -54H-19M-9 -46H-19M-9 -38H-19M-9 -30H-19', '#35d6ff', 3)])) + (m ? g('translate(28 98) rotate(-30)', p('M-9 -18L7 -18L7 12L1 19L-3 11L-9 17Z', '#35d6ff', 4.5), l('M-9 -11H-20M-9 -2H-20M-9 7H-20', K, 7), l('M-9 -11H-19M-9 -2H-19M-9 7H-19', '#35d6ff', 3)) : '') +
    grip(30, 160, .86, -8, sk) + b('M94 134Q70 138 62 164L38 170Q36 198 54 212Q74 220 88 200L102 176Z', J) + b('M42 155L58 158L53 198L34 191Z', dk(J, .25), { hi: null }));
};
// Saint: angel wings from a cardboard box, halo from a coat hanger
B.b3 = m => {
  const W = '#fdfaff', S = '#b9b2e0', sk = m ? '#ff9c86' : '#f7c49a', hair = '#ffdc6b', card = '#c98f55';
  const wing = f => g(`translate(${f > 0 ? 176 : 90} 158) scale(${f} 1) rotate(${m ? 14 : 0}) scale(${m ? .92 : 1})`,
    b('M0 -14Q24 -62 74 -64Q82 -58 76 -48Q86 -44 78 -32Q86 -26 76 -14Q80 -4 68 2Q70 14 56 16Q54 28 38 26Q16 26 0 14Z', card, { hi: '#ecc189', sx: -7, sy: -6 }),
    l('M22 -30Q42 -44 66 -46M24 -14Q44 -26 66 -28M24 2Q42 -8 62 -10', dk(card, .4), 4), p('M46 -44L62 -34L56 -24L40 -34Z', '#e9e2f5', 3.500));
  const hal = m ? 'translate(150 24) rotate(28)' : 'translate(128 20) rotate(-5)';
  return fit(.93, 0, (m ? steam(196, 72, .85, -10) : '') + wing(1) + wing(-1) +
    // hanger halo
    l(m ? 'M166 72Q194 68 189 48' : 'M164 64Q186 46 172 20', K, 7) + l(m ? 'M166 72Q194 68 189 48' : 'M164 64Q186 46 172 20', '#aeb7cf', 3) +
    g(hal, l('M-46 0Q-46 -13 0 -13Q46 -13 46 0Q46 12 0 12Q-46 12 -46 0Z', K, 13), l('M-46 0Q-46 -13 0 -13Q46 -13 46 0Q46 12 0 12Q-46 12 -46 0Z', GOLD, 6), l('M-40 -4Q-30 -12 0 -13', '#fff3b0', 3.500), l('M2 -12L2 -22Q-2 -34 10 -36Q22 -34 18 -24', K, 12), l('M2 -12L2 -22Q-2 -34 10 -36Q22 -34 18 -24', GOLD, 5)) +
    // legs
    b('M96 232L92 270L126 270L132 244L138 244L146 270L180 270L176 232Z', W, { sh: S, hi: null }) + shoe(74, 290, 52, 24, '#ffffff', GOLD) + shoe(132, 290, 52, 24, '#ffffff', GOLD) +
    // jacket
    b('M84 142Q130 124 180 142Q194 190 204 250Q172 262 146 250L136 224L122 250Q92 260 62 248Q74 190 84 142Z', W, { sh: S, hi: null, sx: -13 }) +
    b('M106 134L128 216L156 134Z', '#ffd6f0', { sh: '#d79ad0', hi: null }) + p('M124 140L138 140L134 152L140 196L131 210L121 196L128 152Z', GOLD, 4) +
    b('M104 130L82 148L94 164L88 172L126 222L118 170Z', W, { sh: S, hi: null, sx: -5 }) + b('M158 130L184 148L170 164L176 172L132 222L146 170Z', W, { sh: S, hi: null, sx: -5 }) +
    s(el(150, 232, 3.5), K) + 
    b('M114 116L116 138Q132 150 148 138L150 116Z', dk(sk, .22), { hi: null }) +
    // head
    b(el(172, 92, 11, 13), sk) + l('M170 88Q176 92 170 98', K, 3) +
    b('M84 82Q80 48 128 46Q176 46 174 88Q172 116 150 130Q126 140 104 130Q84 116 84 82Z', sk, { sx: -10 }) +
    b('M92 66Q84 50 98 40Q126 24 158 38Q186 50 182 84L174 98Q164 92 164 76Q148 74 138 60Q116 72 92 66Z', hair, { sx: -9 }) + l('M112 44Q136 40 152 54Q160 62 164 74M104 54Q120 52 134 58', dk(hair, .35), 4) +
    (m ? l('M100 58Q82 48 78 62M106 52Q92 36 84 44', K, 9) + l('M100 58Q82 48 78 62M106 52Q92 36 84 44', hair, 4) : b('M96 58Q82 56 82 68Q92 74 104 64Z', hair, { w: 4.500 })) +
    s(el(94, 112, 10, 6), '#ff7f9c', .55) + s(el(154, 110, 11, 7), '#ff7f9c', .55) +
    (m ? eye(103, 90, 14, 16, { r: 4.5, lx: -2, iris: '#2b7bd0' }) + eye(139, 88, 17, 20, { r: 5, lx: -3, iris: '#2b7bd0' }) + l('M152 72L160 66M156 80L166 78', K, 3.500) + brow(100, 68, 14, 7, -22, '#d99a2e') + brow(142, 62, 16, 7, 18, '#d99a2e', -1) +
      grit('M94 116Q120 108 150 112Q154 122 142 130Q118 136 100 128Z', 94, 153, 109, 132, 7, { gold: 2 }) + drop(66, 74, 1, 20) + drop(204, 58, 1, -20) + drop(60, 104, .8, 30) + vein(160, 50, .95)
      : l('M90 91Q102 76 115 90', K, 6.500) + eye(140, 88, 16, 14, { lx: -5, ly: 1, r: 8, iris: '#2b7bd0', lid: .3, la: 5, lc: sk }) + brow(102, 72, 13, 6, 4, '#d99a2e') + brow(142, 68, 15, 6, -8, '#d99a2e', -1) +
      p('M92 110Q122 116 154 104Q152 128 128 131Q100 130 92 110Z', '#fffdf2', 5) + l('M106 114V126M119 115V130M132 113V130M143 110V124', '#cfc6ea', 2.500) + spark(92, 120, 1.5, K) + spark(92, 120, 1.05, '#ffffff')) +
    b('M114 95Q98 99 95 105Q98 112 114 110Q121 108 119 102Z', sk, { w: 4.500, sx: -4, sy: -3 }) +
    // beads
    'M100 150,96 164,97 178,103 191,113 201,152 200,161 190,167 177,168 163,163 149,124 208,138 208'.slice(1).split(',').map(q => { const [x, y] = q.split(' '); return p(el(+x, +y, 6.2), GOLD, 4) + s(el(+x - 1.8, +y - 2, 1.8), '#fff'); }).join('') + b('M131 208L137 220L150 221L140 230L143 243L131 236L119 243L122 230L112 221L125 220Z', GOLD, { hi: '#fff3b0', w: 5 }) +
    // arms: one hand on heart, other offers
    (m ? hang(58, 222, .8, 6, sk) + hang(196, 222, .8, -6, sk, { f: -1 }) + b('M90 144Q50 148 40 182L38 206L72 210Q78 190 100 176Z', W, { sh: S, hi: null }) + p('M37 196L74 200L73 211L36 207Z', GOLD, 4) + b('M176 144Q210 150 216 182L216 206L182 210Q184 188 172 172Z', W, { sh: S, hi: null, sx: -9 }) + p('M181 200L217 196L217 207L181 211Z', GOLD, 4)
      : holdBack(40, 208, .8, -6, sk, 26) + g('translate(36 196) rotate(-8)', b('M-20 -16L-14 -50L4 -46L2 -16Z', '#7ddc8a', { w: 4.5 }), b('M-4 -16L4 -56L22 -50L16 -16Z', '#a5eda6', { w: 4.5 }), dollar(9, -36, .7, '#2f7d44'), b('M-26 -22L26 -22L20 34L-20 34Z', GOLD, { hi: '#fff3b0', sx: -9 }), p(rr(-29, -28, 58, 11, 5), '#ffd95e', 5), b('M0 5Q-14 -5 -7 -12Q-3 -15 0 -9Q3 -15 7 -12Q14 -5 0 5Z', '#ff3d9a', { w: 4, sx: -3, sy: -3 })) + holdFront(40, 208, .8, -6, sk, 26) +
        b('M92 142Q66 146 64 182L66 198Q70 222 84 222Q100 216 102 196L108 168Z', W, { sh: S, hi: null }) + p('M66 188L76 188L78 222L68 220Z', GOLD, 4) +
        relax(152, 196, .8, 104, sk, -1) + b('M176 144Q212 150 218 184Q216 212 196 218L176 214L178 188Q188 186 180 172Z', W, { sh: S, hi: null, sx: -9 }) + p('M174 186L184 187L181 216L170 214Z', GOLD, 4)));
};

// Big Mona: gym owner, wall owner
B.b4 = m => {
  const sk = m ? '#cc6346' : '#b87148', hair = '#ff3d9a', R = '#e8243a', bk = '#2f2848', gl = '#ff3347';
  const braid = (x, y, r, f, n = 7) => { let o = ''; for (let i = n; i >= 0; i--) { const k = 1 - i * .045, yy = i * 17; o += g(`translate(${Math.sin(i * .55) * 7} ${yy}) scale(${k})`, b('M-13 -8Q0 -16 13 -8Q18 6 0 15Q-18 6 -13 -8Z', hair, { w: 5 / k, sx: -5, sy: -4 }), l('M-8 -4Q0 4 8 -5', dk(hair, .4), 3)); }
    const e = n * 17 + 14; return g(`translate(${x} ${y}) rotate(${r}) scale(${f} 1)`, g(`translate(${Math.sin(n * .55) * 7} ${e})`, b('M-6 0Q-14 14 -4 26Q0 20 2 28Q14 14 7 0Z', hair, { w: 5, sx: -4 })), o, g(`translate(${Math.sin(n * .55) * 7} ${e - 3})`, p(rr(-10, -4, 20, 9, 3), GOLD, 4))); };
  // glove: cuff on top, mitt hanging, thumb on the body side (f = 1 right hand); r = 180 raises it
  const glove = (x, y, k, r, f = 1) => hand(x, y, k, r, gl, f, B => { const up = Math.abs(r) > 90; return b('M-17 -46Q0 -42 17 -46L20 -20H-20Z', '#fff3f0', { w: 5.5 / k, hi: null }) + l('M-17 -34Q0 -30 17 -34', R, 5) + B('M-19 -26Q-36 -16 -35 8Q-32 35 0 36Q32 35 33 10Q34 -14 19 -26Q0 -31 -19 -26Z', { w: 5.5 / k }) + B('M14 -20Q36 -26 40 -4Q41 14 28 19Q17 20 16 9Q17 0 12 -6Q8 -16 14 -20Z', { w: 5 / k }) + l(up ? 'M12 28Q0 32 -14 27' : 'M-26 -8Q-24 -16 -16 -19', '#ffc2bd', 5); });
  return (m ? steam(176, 38, .95, -24) + steam(76, 38, .8, 20, -1) : '') +
    braid(m ? 92 : 86, 74, m ? 64 : 34, -1, m ? 3 : 4) +
    // legs
    b('M80 222Q72 246 80 272L122 272Q124 254 130 242Q136 254 140 272L182 272Q190 246 180 222Z', sk) + b('M78 212Q74 230 76 246L124 250L130 236L138 250L184 246Q186 230 182 212Z', bk, { hi: '#5d5488' }) + s('M78 230L86 248L78 248ZM182 230L175 248L184 248Z', R) +
    shoe(66, 290, 58, 32, R) + shoe(132, 290, 58, 32, R) + l('M92 266H112M94 273H112M158 266H178M160 273H178', '#fff', 4) +
    // back arm flexed high
    b('M180 120Q196 108 212 124L210 100L240 100Q258 140 244 166Q226 186 198 178Q180 172 174 156Z', sk, { sx: -9 }) + l('M212 124Q216 134 212 142M194 168Q214 172 228 158', dk(sk, .5), 4) + glove(224, 82, .92, 180) +
    // torso
    b('M66 128Q100 108 130 112Q164 108 196 128Q206 152 186 178Q178 198 182 216Q130 230 80 216Q84 196 74 178Q56 152 66 128Z', sk, { sx: -13 }) +
    b('M80 124L94 118Q98 152 130 154Q162 152 168 118L184 126Q188 142 192 152Q190 166 182 172Q130 184 78 172Q68 164 68 152Q76 142 80 124Z', bk, { hi: '#5d5488', sx: -11 }) + s('M71 160Q130 174 189 160L183 170Q130 182 77 170Z', R) + l('M71 160Q130 174 189 160', K, 3.500) + l('M118 134Q124 140 130 134', dk(sk, .5), 4) +
    l('M130 184V214M112 188Q108 196 112 202M148 188Q152 196 148 202M113 206Q120 210 126 206M147 206Q140 210 134 206', dk(sk, .5), 4) +
    b('M78 210Q130 222 184 210L184 224Q130 236 78 224Z', R, { sx: -6 }) + b(rr(114, 212, 28, 20, 5), GOLD, { hi: '#fff3b0', w: 4.500 }) + dollar(128, 222, .62) +
    b('M108 104L104 124Q130 144 156 124L152 104Z', dk(sk, .25), { hi: null }) +
    // head
    b(el(174, 86, 10, 13), sk) +
    b('M80 78Q78 42 128 40Q178 42 176 82Q174 114 152 130Q128 142 104 130Q82 112 80 78Z', sk, { sx: -10 }) +
    b('M78 78Q70 30 122 20Q184 20 184 74Q180 84 172 82Q164 58 138 48Q104 54 92 74Q86 84 78 78Z', hair, { sx: -9 }) + l('M136 46Q132 32 128 24M120 50Q104 42 98 32M108 56Q92 52 84 46M154 54Q162 42 160 32M166 66Q176 58 176 50', dk(hair, .42), 4) +
    b('M78 58Q124 30 182 58L182 70Q126 44 78 72Z', GOLD, { hi: '#fff3b0', w: 5, sx: 0, sy: -4 }) +
    l(el(179, 112, 12), K, 10) + l(el(179, 112, 12), GOLD, 4.500) + l('M80 100Q66 106 70 118Q78 126 84 116', K, 10) + l('M80 100Q66 106 70 118Q78 126 84 116', GOLD, 4.500) +
    s(el(94, 106, 9, 6), '#ff5b6e', .4) + s(el(158, 104, 10, 6), '#ff5b6e', .4) +
    (m ? eye(101, 86, 14, 16, { r: 5, lx: -2, iris: '#c07b1c' }) + eye(140, 84, 17, 18, { r: 5, lx: -3, iris: '#c07b1c' }) + brow(98, 68, 16, 9, 24, '#7a154f') + brow(142, 64, 18, 9, -24, '#7a154f', -1)
      : eye(101, 85, 14, 15, { lx: -4, ly: 1, iris: '#c07b1c', lid: .34, la: 10, lc: '#ff6fb3' }) + eye(140, 86, 17, 16, { lx: -5, ly: 2, iris: '#c07b1c', lid: .34, la: -8, lc: '#ff6fb3' }) + brow(98, 68, 15, 7, 4, '#7a154f') + brow(144, 58, 17, 7, -16, '#7a154f', -1)) +
    l('M156 78L167 72M157 84L168 81M88 80L81 76', K, 4.500) +
    b('M114 94Q101 98 99 103Q102 109 116 107Q123 104 120 99Z', sk, { w: 4.500, sx: -4, sy: -3 }) +
    (m ? p('M94 112Q122 102 150 108Q154 124 134 128Q108 131 98 124Q92 119 94 112Z', K, 13) + l('M94 112Q122 102 150 108Q154 124 134 128Q108 131 98 124Q92 119 94 112Z', '#ff3f8a', 8) + roar('M94 112Q122 102 150 108Q154 124 134 128Q108 131 98 124Q92 119 94 112Z', 'M106 130Q122 116 140 130Z', 'M96 104H152V113Q122 110 96 117Z') + drop(58, 58, 1, 25) + drop(202, 36, .95, -25) + drop(58, 92, .8, 40) + vein(156, 34, 1)
      : b('M98 114Q110 107 118 110Q130 106 148 102Q144 121 124 123Q106 123 98 114Z', '#ff3f8a', { w: 4.500, sx: -3, sy: -4 }) + l('M100 114Q124 117 147 103', K, 3.500) + s('M116 115Q132 113 142 108Q137 116 120 117Z', '#fff')) +
    // front arm: glove at you
    b('M76 122Q44 122 34 146Q30 168 44 182L74 184Q80 164 92 152Z', sk) + l('M54 142Q66 132 78 140', dk(sk, .5), 4) + glove(56, 222, 1.12, m ? 12 : 5) + (m ? '' : braid(177, 108, 11, 1, 5));
};

// Duke: the sea's landlord
B.b5 = m => {
  const sk = m ? '#e8674e' : '#f0a578', coat = '#27407f', be = '#e88a2c', st = '#e8324a', wood = '#b9793f';
  const belly = 'M70 148Q34 178 38 216Q48 260 122 262Q202 262 212 214Q214 172 184 146Z';
  let str = ''; for (let i = 0; i < 5; i++) str += `M40 ${168 + i * 20}Q120 ${190 + i * 22} 214 ${166 + i * 20}l0 10Q120 ${201 + i * 22} 40 ${178 + i * 20}Z`;
  // the shaft is drawn twice: hook behind the head, handle in front of the coat and down into the hand
  const anchor = g(`translate(${m ? 200 : 202} 130) rotate(${m ? 9 : 7}) scale(.92)`, l('M0 108V-66', K, 19), l('M-36 -52Q-28 -84 0 -84Q28 -84 36 -52', K, 21), l('M0 108V-80', '#8b95b5', 9), l('M-36 -52Q-28 -84 0 -84Q28 -84 36 -52', '#8b95b5', 11), l('M-2 104V-70M-32 -62Q-24 -84 0 -86', '#dfe5f5', 3), p('M-50 -48L-34 -66L-22 -44L-36 -38ZM50 -48L34 -66L22 -44L36 -38Z', '#8b95b5', 5));
  return '' +
    // anchor over shoulder
    anchor +
    // legs + plunger peg
    b('M136 240L140 268L182 268L184 236Z', '#e9dcc0') + shoe(132, 290, 56, 26, '#4a2a55') + b('M88 242L90 262L112 262L114 244Z', '#e9dcc0') + p('M94 258L96 276L108 276L110 258Z', wood, 5) + b('M80 288Q80 272 101 272Q122 272 122 288Z', '#e8324a', { w: 5.500, sx: -5 }) + p('M76 286H126V291H76Z', '#b81f3a', 4) +
    // coat back
    b('M88 162Q50 190 44 236Q60 250 82 246L176 250Q198 262 224 246Q216 190 178 162Z', coat, { sx: -10 }) +
    // belly
    g('translate(0 -9)', b(belly, '#fff6e6', { hi: null, sx: -14, sy: -8, sh: '#c9b2cf', inn: s(str, st) }) +
    
    b('M48 236Q124 262 204 232L196 250Q124 274 58 252Z', '#6b3b2a', { sx: -4 }) + b(rr(94, 240, 34, 26, 5), GOLD, { hi: '#fff3b0' }) + p(rr(104, 248, 14, 10, 2), '#6b3b2a', 3.500)) +
    // coat fronts
    b('M178 138Q222 180 232 246Q216 258 200 252Q208 184 162 150Z', coat, { sx: -8 }) + [[200, 222], [206, 240]].map(([x, y]) => p(el(x, y, 5), GOLD, 3.500)).join('') +
    // head
    b(el(174, 98, 11, 13), sk) + l(el(180, 116, 7), K, 8) + l(el(180, 116, 7), GOLD, 3.500) +
    b('M82 88Q82 60 128 58Q174 58 172 96Q170 130 128 132Q86 130 82 88Z', sk) +
    // beard
    b('M80 104Q92 112 106 108Q128 116 152 104Q168 104 172 88L180 92Q184 126 170 142Q168 158 154 160Q148 174 134 172Q124 184 112 172Q98 174 94 160Q80 158 80 142Q70 126 80 104Z', be, { sx: -9 }) + l('M96 128Q94 144 102 152M116 136Q114 152 122 162M138 134Q142 148 136 160M156 124Q160 138 154 148', dk(be, .4), 4) +
    p(rr(114, 164, 20, 9, 3), '#35d6ff', 4) +
    s(el(94, 100, 9, 6), '#ff4f4f', .5) + s(el(156, 98, 9, 6), '#ff4f4f', .5) +
    (m ? eye(103, 86, 14, 15, { r: 5, lx: -2, iris: '#2b7bd0' }) + eye(139, 85, 16, 17, { r: 5, lx: -3, iris: '#2b7bd0' }) + brow(100, 68, 15, 9, 16, be) + brow(142, 66, 17, 9, -18, be, -1)
      : eye(102, 84, 14, 14, { lx: -4, ly: 1, iris: '#2b7bd0', lid: .26, la: 12, lc: sk }) + l('M100 66Q140 72 176 104', K, 6) + b('M124 76Q142 68 158 80Q160 102 142 104Q124 100 124 76Z', '#3a2a5a', { hi: '#8272b5' }) + brow(99, 65, 15, 9, 8, be)) +
    b('M112 86Q94 92 92 102Q96 114 116 110Q126 106 122 96Z', mix(sk, '#ff4545', .35), { w: 5, sx: -6, sy: -5 }) + s(el(101, 98, 4, 3), '#fff', .8) +
    (m ? grit('M98 122Q122 112 148 116Q152 128 140 134Q118 140 102 134Z', 98, 150, 114, 137, 6, { gold: 3 }) + g('translate(168 66) rotate(20)', l('M-10 20Q-20 0 -8 -8', K, 5), b('M-18 -10Q0 -18 14 -6Q16 14 0 16Q-16 12 -18 -10Z', '#3a2a5a', { hi: '#8272b5' }))
      : l('M100 122Q122 134 146 118', K, 5.500) + p('M118 125L120 135L129 134L129 124Z', GOLD, 3.500)) +
    b('M112 106Q92 108 82 122Q96 128 116 116Q138 126 160 114Q146 104 124 105Z', lt(be, .12), { w: 4.500, sx: -3, sy: -4 }) +
    // hat
    b('M58 66Q46 40 72 34Q94 2 130 4Q168 2 186 32Q212 36 200 66Q178 50 130 52Q84 52 58 66Z', '#2b2350', { hi: '#6d61a8', sx: -9 }) + l('M62 58Q84 42 130 42Q176 42 196 58', K, 9) + l('M62 58Q84 42 130 42Q176 42 196 58', GOLD, 4.500) +
    // fishbone badge
    p('M94 24L108 24L116 14Q134 12 138 24Q134 36 116 34L108 24M94 24L86 16V32Z', '#fff6e6', 4) + l('M96 24H112M100 18V30M106 19V29', K, 3) + s(el(127, 22, 3), K) +
    // arms
    b('M180 142Q230 144 240 184Q242 208 228 216L214 212L214 184Q200 180 180 176Z', coat, { sx: -9 }) + clip('M150 132H260V300H150Z', anchor) + gripB(195, 190, .98, 8, sk) + p('M217 175L230 177L227 214L214 211Z', GOLD, 4.500) +
    hang(49, 236, .92, m ? 10 : 2, sk) + b('M80 144Q44 146 30 180Q26 200 34 212L66 210Q68 190 92 176Z', coat) + p('M30 204L68 202L68 215L32 218Z', GOLD, 4.500) + (m ? drop(56, 84, 1, 25) + drop(196, 88, .9, -25) + drop(48, 114, .8, 35) + vein(158, 24, 1) + steam(42, 40, .7, 10, -1) : '');
};

// Grit: chews gravel
B.b6 = m => {
  const sk = m ? '#d1624f' : '#c08a6a', ov = '#3d6f8f', sh = '#e8b13a', mt = '#a3adc6', dkm = '#66708f';
  const jaw = m ? 'translate(-4 19) rotate(5 120 130)' : 'translate(0 7)';
  let teeth = 'M74 122'; for (let i = 0; i < 8; i++) teeth += `L${80 + i * 12.5} ${(i % 2 ? 112 : 107)}L${86.5 + i * 12.5} 121`; teeth += 'L176 132H74Z';
  // drawn twice: head behind the hard hat, handle in front of the shoulder and down into the hand
  const pick = () => g(`translate(202 128) rotate(${m ? 12 : 10}) scale(.95)`, l('M0 112V-74', K, 19), l('M0 112V-74', '#b9793f', 9), l('M-3 108V-70', '#e6b27a', 3), b('M-60 -50Q-40 -86 0 -90Q36 -86 48 -46Q30 -66 13 -66L13 -56L-13 -56L-13 -66Q-36 -70 -60 -50Z', mt, { hi: '#eef2ff', sx: -4, sy: -7 }));
  return (m ? steam(182, 62, .95, -14) + steam(66, 62, .8, 12, -1) : '') +
    // pickaxe
    pick() +
    b('M82 226L76 268L122 268L128 246L134 246L140 268L186 268L180 226Z', ov) + shoe(60, 290, 62, 30, '#7a4a2c', '#33253f') + shoe(134, 290, 62, 30, '#7a4a2c', '#33253f') +
    b('M58 148Q74 114 130 114Q188 114 204 148Q212 182 200 214Q196 236 184 242L78 242Q64 236 60 212Q50 180 58 148Z', sh, { sx: -13 }) + l('M150 126L196 142M164 230L200 206', dk(sh, .3), 4) +
    b('M88 168L174 168L190 216Q188 240 180 246L82 246Q72 238 70 214Z', ov, { sx: -10 }) + p('M74 142L94 132L104 172L88 176Z', dk(ov, .15), 5) + p('M170 122L194 132L176 176L160 172Z', dk(ov, .15), 5) + p(el(95, 172, 7), GOLD, 4) + p(el(168, 172, 7), GOLD, 4) + b('M106 190L156 190L154 214Q132 224 108 214Z', dk(ov, .15), { hi: null, w: 4.500 }) + s('M118 190L122 178L132 174L142 180L144 190Z', '#8b95b5') + p('M118 190L122 178L132 174L142 180L144 190', 'none', 4) + p('M72 222L90 216L92 232L78 236Z', '#c8553d', 4) +
    // head
    b('M168 74Q184 70 186 86Q184 102 170 104Z', sk) +
    b('M76 92Q70 40 124 34Q178 36 178 92Q178 124 164 134L88 134Q76 122 76 92Z', sk, { sx: -11 }) + s('M94 52Q106 42 124 42Q118 50 104 58Z', '#ffe0c4', .9) + s(el(150, 122, 9, 6), '#5a4660', .35) + s(el(96, 48, 5, 3), '#5a4660', .3) + s(el(166, 106, 6, 5), '#5a4660', .35) +
    // headlamp
    b('M76 66Q124 40 178 62L180 74Q124 52 74 78Z', '#33304a', { hi: '#7d76a8', sx: 0, sy: -4 }) + b(rr(86, 34, 38, 32, 9), '#ffb02e', { w: 5 }) + b(el(101, 50, 12, 12), m ? '#8b88a5' : '#fffbd0', { w: 4.500, sh: m ? null : '#ffe27a', hi: null }) + (m ? l('M95 45L103 51L98 57', K, 3) : '') +
    // brow ridge + eyes
    (m ? eye(100, 91, 13, 14, { r: 4.5, lx: -2, iris: '#7a4a1c' }) + eye(137, 90, 15, 16, { r: 4.5, lx: -3, iris: '#7a4a1c' }) + b('M80 72Q92 66 116 79Q142 63 160 66Q162 76 152 76Q134 78 116 88Q96 80 82 82Z', '#6b4633', { w: 4.500 })
      : eye(99, 93, 13, 12, { lx: -4, ly: 1, r: 6.5, iris: '#7a4a1c', lid: .34, la: 14, lc: sk, ring: 1 }) + eye(137, 92, 15, 13, { lx: -5, ly: 1, r: 7, iris: '#7a4a1c', lid: .34, la: -14, lc: sk, ring: 1 }) + b('M80 75Q94 71 116 85Q142 69 160 71Q162 82 152 82Q134 84 116 93Q96 84 82 84Z', '#6b4633', { w: 4.500 })) +
    l('M146 36L158 48M150 48L156 36', dk(sk, .45), 3.500) +
    b('M108 96Q90 99 89 107Q94 114 110 112Q124 114 127 107Q123 98 108 96Z', sk, { w: 4.500, sx: -4, sy: -4 }) + s('M94 108q4 -3 7 1ZM112 108q4 -3 7 1Z', K) +
    (m ? s('M82 120H168V142H82Z', '#5a0f2c') + p('M84 118L90 128L96 118L102 128L108 118L114 128L120 118L126 128L132 118L138 128L144 118L150 128L156 118Z', '#fffdf2', 3.500) : '') +
    // metal jaw
    g(jaw, p(teeth, '#eef2ff', 4.500), b('M66 122Q120 134 182 118Q190 144 170 158Q122 174 82 160Q62 148 66 122Z', mt, { hi: '#eef2ff', sx: -9, sy: -9, sh: dkm }), l('M112 130V166M146 128V163', K, 3.500), [[78, 136], [98, 142], [128, 145], [160, 139]].map(([x, y]) => p(el(x, y, 4.500), '#dfe5f5', 3.500)).join(''), l('M84 152Q94 157 104 159', '#fff', 4)) + b(el(176, 116, 11), dkm, { hi: '#c8d0e6', w: 5 }) + l('M171 112L181 120', K, 4) +
    // arms
    b('M176 128Q232 126 244 172Q248 206 234 220L212 214L212 190Q196 184 178 180Z', sh, { sx: -10 }) + clip('M150 119H260V300H150Z', pick()) + gripB(192, 196, 1.08, 6, sk) + b('M211 180L228 182L225 220L207 216Z', dk(sh, .2), { hi: null, w: 5 }) +
    hang(48, 230, 1.12, m ? 10 : 3, sk) + b('M84 130Q44 126 30 158Q24 178 30 194L70 200Q74 180 94 168Z', sh) + b('M24 186Q46 180 76 194L72 210Q44 204 24 204Z', dk(sh, .2), { hi: null, w: 5 }) + s(el(34, 218, 5, 3), '#5a4660', .3) +
    (m ? drop(56, 96, 1, 25) + drop(206, 104, .9, -30) + spark(70, 158, 1.4, '#ffe27a') + spark(188, 140, 1.3, '#ffe27a') + at(56, 142, 1, 30, p('M-5 -8H5V-2H2V8H-2V-2H-5Z', '#dfe5f5', 3.500)) + vein(154, 44, 1) : '');
};

// The Judge
B.b7 = m => {
  const rb = '#4a2f7d', sk = m ? '#ff8f7a' : '#f3bfa0', wg = '#f4f0ff', ws = '#b7aede', wood = '#a8612f';
  const curl = (x, y, r) => b(el(x, y, r, r * .82), wg, { sh: ws, hi: null, w: 5, sx: -4, sy: -4 }) + l(`M${x + r * .4} ${y - r * .1}Q${x} ${y - r * .55} ${x - r * .35} ${y}Q${x - r * .1} ${y + r * .4} ${x + r * .15} ${y + r * .1}`, '#8e83c4', 3.500);
  const wig = g(m ? 'translate(14 -2) rotate(16 130 70)' : '',
    b('M72 96Q58 30 112 14Q138 -2 164 14Q206 34 190 104L170 100Q170 72 150 58Q136 48 124 56Q108 48 94 64Q86 78 90 100Z', wg, { sh: ws, hi: null, sx: -10 }), l('M130 12Q124 32 126 52M110 20Q98 34 96 56M152 18Q160 34 158 58', '#a79dd6', 4),
    curl(182, 66, 15), curl(186, 90, 16), curl(188, 115, 17), curl(186, 141, 17), curl(76, 72, 13), curl(72, 94, 14), curl(72, 118, 15), curl(76, 142, 15));
  return (m ? steam(206, 40, .9, -20) : '') +
    // gavel standing
    g(`translate(${m ? 207 : 218} 200) rotate(${m ? 6 : 2})`, l('M0 84V-110', K, 21), l('M0 84V-110', wood, 11), l('M-3 80V-100', '#e0a063', 3), g('translate(-2 -124) scale(.86)', b(rr(-44, -28, 80, 56, 10), wood, { hi: '#e0a063', sx: -8, sy: -10 }), b(rr(-52, -32, 18, 64, 6), GOLD, { hi: '#fff3b0' }), b(rr(24, -32, 18, 64, 6), GOLD, { hi: '#fff3b0' }), m ? l('M-6 -28L4 -12L-8 0L6 14L-2 28', K, 5) : '')) +
    shoe(76, 290, 46, 20, '#2b2350', GOLD) + shoe(136, 290, 46, 20, '#2b2350', GOLD) +
    // robe
    b('M86 142Q130 122 178 142Q204 200 212 268Q174 284 130 276Q84 284 44 268Q58 200 86 142Z', rb, { sx: -14 }) + l('M92 200Q82 240 78 272M168 196Q178 236 178 272M150 230Q154 254 152 274', dk(rb, .45), 5) +
    b('M108 140L104 268Q124 276 144 272L148 140Z', '#ff4a5e', { sx: -7 }) + [[150], [190], [216], [242]].slice(1).map(([y]) => p(el(125, y, 5), GOLD, 3.500)).join('') +
    // jabot
    b('M104 138Q128 130 152 138Q154 154 144 158Q152 170 140 176Q136 190 126 192Q114 188 114 176Q102 170 110 158Q100 152 104 138Z', '#fffdf8', { sh: '#c9bfe6', hi: null }) + l('M112 156Q128 164 144 156M114 174Q128 180 140 174', '#b7aede', 4) +
    (m ? '' : '') +
    // head
    (m ? b('M84 84Q80 40 128 38Q172 40 170 90Q170 128 148 142Q124 150 104 142Q84 128 84 84Z', sk, { sx: -9 }) + s('M96 56Q108 46 122 46Q114 54 102 62Z', '#fff', .7) + wig.replace('', '') : wig + b('M88 86Q88 56 108 54Q124 48 142 54Q168 60 168 92Q170 126 148 142Q124 150 104 142Q86 126 88 86Z', sk, { sx: -8 }) + b('M84 78Q86 48 112 46Q124 38 140 46Q174 52 174 86Q160 70 142 68Q124 62 108 68Q94 70 84 78Z', wg, { sh: ws, hi: null, sy: -4, sx: -3 }) + l('M112 48Q108 58 110 66M140 48Q144 58 142 66', '#a79dd6', 3.500)) +
    l('M94 124Q98 134 94 140M156 120Q152 132 158 138', dk(sk, .35), 4) + s(el(96, 118, 8, 6), '#ff6b7e', .5) + s(el(154, 116, 9, 6), '#ff6b7e', .5) +
    (m ? eye(106, 94, 14, 16, { r: 4.5, lx: -2, iris: '#3b7f4a' }) + eye(142, 93, 16, 18, { r: 4.5, lx: -3, iris: '#3b7f4a' }) + brow(102, 74, 15, 9, 20, '#d9d2f2') + brow(146, 70, 17, 9, -22, '#d9d2f2', -1)
      : eye(106, 95, 13, 13, { lx: -4, ly: 0, r: 7, iris: '#3b7f4a', lid: .3, la: 6, lc: mix(sk, '#9a6aa8', .3), ring: 1 }) + l(el(142, 97, 18), K, 11) + s(el(142, 97, 18), '#dff6ff') + eye(142, 98, 14, 13, { lx: -5, ly: 2, r: 7, iris: '#3b7f4a', lid: .34, la: -6, lc: mix(sk, '#9a6aa8', .3), w: 4 }) + l(el(142, 97, 18), GOLD, 5) + s('M130 88L138 82L134 96Z', '#fff', .8) + l('M156 110Q172 136 158 160Q150 168 146 164', K, 6) + l('M156 110Q172 136 158 160Q150 168 146 164', GOLD, 2.500) + brow(103, 80, 14, 9, 6, '#d9d2f2') + brow(146, 74, 17, 9, -16, '#d9d2f2', -1)) +
    b('M113 102Q88 106 78 117Q79 129 98 125Q112 127 122 119Q124 108 113 102Z', mix(sk, '#ff6b6b', .22), { w: 5, sx: -5, sy: -5 }) + s(el(88, 113, 4, 2.500), '#fff', .8) +
    (m ? grit('M96 132Q120 124 144 126Q148 136 138 141Q116 146 102 143Z', 96, 146, 126, 144, 6) + g('translate(56 92) rotate(-20)', l(el(0, 0, 15), K, 11), s(el(0, 0, 15), '#dff6ff'), l(el(0, 0, 15), GOLD, 5), s('M-8 -8L0 -12L-6 4Z', '#fff'), l('M6 14Q8 86 62 92', K, 6), l('M6 14Q8 86 62 92', GOLD, 2.500))
      : l('M102 136Q122 126 142 134L146 130', K, 5.500) + l('M112 144Q122 141 130 144', dk(sk, .35), 3.500)) +
    // arms
    grip(m ? 221 : 225, 200, .95, 4, sk, -1) + b('M174 144Q204 150 214 178L208 220Q190 222 178 208Q184 186 168 170Z', rb, { sx: -9 }) + p('M200 175L214 178L209 223L195 219Z', '#fffdf8', 5) +
    (m ? fist(36, 160, .82, -16, sk) + b('M88 144Q66 148 58 174L34 190Q38 216 54 224Q76 232 90 208L100 172Z', rb) + p('M22 188L52 172L60 188L32 208Z', '#fffdf8', 5)
      : point(46, 200, .92, 4, sk) + b('M88 144Q66 150 60 182L66 224Q80 226 92 208L100 172Z', rb) + p('M66 180L80 178L84 222L70 224Z', '#fffdf8', 5)) + (m ? drop(66, 56, 1, 25) + drop(18, 104, .85, 35) + drop(60, 34, .8, 15) : '');
};

// Crown: there is one chair
B.b8 = m => {
  const suit = '#2c2547', sk = m ? '#d98474' : '#dba888', fur = '#7a2fc0', er = '#fff6ea', es = '#c9b9e0';
  const spots = a => a.map(([x, y, r]) => at(x, y, .9, r, s('M0 -6Q4 0 0 6Q-4 0 0 -6Z', K))).join('');
  const crown = g(m ? 'translate(18 4) rotate(17 130 50)' : '',
    b('M82 62L70 8L96 30L108 -14L126 24L146 -26L156 26L182 0L176 62Q128 48 82 62Z', GOLD, { hi: '#fff3b0', sx: -9, sy: -7 }), l('M76 24L86 50M108 4L112 36M147 -8L146 34', '#fff3b0', 4),
    b('M80 56Q128 40 178 56L176 72Q128 56 82 72Z', '#ffb000', { hi: '#fff3b0', sx: 0, sy: -5 }), b('M116 46L128 38L140 46L128 62Z', '#ff3d9a', { w: 4, hi: '#ffd0ea', sx: -5, sy: -4 }), p(el(97, 58, 5), '#35d6ff', 3.500), p(el(160, 58, 5), '#35d6ff', 3.500), [[70, 8], [108, -14], [146, -26], [182, 0]].map(([x, y]) => p(el(x, y, 6), '#ff3d9a', 4) + s(el(x - 2, y - 2, 1.800), '#fff')).join(''), m ? l('M158 30L150 42L162 50L154 66', K, 4.500) : '');
  return fit(.895, 0, (m ? steam(196, 100, .85, -8) : '') +
    // cape back
    b('M82 150Q50 200 18 276Q36 292 54 280Q74 294 92 282L172 282Q190 294 206 280Q226 292 246 274Q210 200 180 150Z', fur, { sx: -12 }) + l('M60 214Q46 246 40 274M80 230Q70 256 70 276M196 214Q210 246 216 272M182 236Q190 256 190 276', dk(fur, .45), 5) + s('M70 190Q52 226 44 252Q60 232 74 204Z', lt(fur, .3), .8) +
    // legs
    b('M102 218L96 272L126 272L132 234L138 234L146 272L176 272L168 218Z', suit, { hi: '#6d61a0' }) + shoe(74, 290, 52, 20, '#17102b', GOLD) + shoe(128, 290, 52, 20, '#17102b', GOLD) +
    // body
    b('M92 150Q130 138 172 150Q176 184 172 228Q132 240 96 228Q86 190 92 150Z', suit, { hi: '#6d61a0', sx: -10 }) + b('M112 146L130 208L150 146Z', '#f6f0ff', { hi: null }) + b('M124 150L138 150L135 160L142 192L131 206L121 192L128 160Z', '#a43df0', { w: 4, sx: -3 }) + p('M112 144L94 166L108 172L104 180L131 214L120 172Z', '#443a6b', 4.500) + p('M150 144L168 166L154 172L158 180L131 214L142 172Z', '#443a6b', 4.500) + s(el(134, 222, 3.500), GOLD) + chain('M112 206Q100 222 104 226', 3) +
    // fur collar
    b('M96 134Q78 128 70 142Q56 144 58 160Q46 172 58 184Q62 196 76 190Q90 194 94 180Q106 174 104 160Q116 156 118 146Z', er, { sh: es, hi: null }) + b('M148 134Q172 126 184 140Q200 142 200 158Q212 170 202 184Q196 196 182 190Q168 194 164 180Q152 174 154 160Q142 156 142 146Z', er, { sh: es, hi: null }) + spots([[78, 146, 20], [64, 160, 40], [92, 152, -10], [168, 146, 10], [186, 154, -20], [176, 164, 10], [98, 166, 10]]) +
    b('M116 122L116 146Q130 156 146 146L146 122Z', dk(sk, .25), { hi: null }) +
    // head: long & sharp
    b('M168 86Q184 78 184 94Q180 108 168 108Z', sk) +
    b('M86 72Q84 56 128 54Q174 54 172 90Q170 116 150 132Q136 150 118 148Q102 142 94 122Q84 100 86 72Z', sk, { sx: -11 }) + s('M158 96Q156 116 142 126Q158 122 168 104Z', dk(sk, .35), .7) +
    b('M164 58Q178 64 176 92L166 94Q160 84 162 72Z', '#2a1f45', { w: 4.500, hi: null }) + b('M88 66Q92 58 104 58L102 70L88 80Z', '#2a1f45', { w: 4.500, hi: null }) +
    (m ? eye(104, 92, 14, 15, { r: 4.5, lx: -2, iris: '#b13dff' }) + eye(141, 90, 16, 18, { r: 4.5, lx: -3, iris: '#b13dff' }) + brow(100, 74, 15, 8, 22, '#2a1f45') + brow(144, 71, 17, 8, -22, '#2a1f45', -1)
      : eye(103, 91, 14, 13, { lx: -4, ly: 0, r: 7.5, iris: '#b13dff', lid: .3, la: 12, lc: mix(sk, '#5a2a86', .45), ring: 1 }) + eye(141, 90, 16, 14, { lx: -5, ly: 0, r: 8, iris: '#b13dff', lid: .3, la: -12, lc: mix(sk, '#5a2a86', .45), ring: 1 }) + brow(100, 80, 15, 8, 14, '#2a1f45') + brow(146, 72, 18, 8, -22, '#2a1f45', -1)) +
    b('M115 95Q98 106 92 114Q98 120 113 117Q121 114 120 106Z', sk, { w: 4.500, sx: -4, sy: -3 }) +
    b('M112 140Q122 136 134 138Q128 158 114 160Q108 150 112 140Z', '#2a1f45', { w: 4.500, hi: '#6d61a0' }) +
    (m ? grit('M98 122Q122 114 150 114Q154 126 142 133Q116 140 102 134Z', 98, 152, 115, 136, 7, { gold: 4 })
      : p('M100 124Q126 130 154 110Q152 130 130 134Q108 136 100 124Z', '#fffdf2', 5) + s('M124 128L133 126L132 133L124 134Z', GOLD) + l('M150 106Q158 106 159 112', K, 4)) + crown +
    // scepter + arms
    hang(190, 228, .8, -4, '#8b45d6', { f: -1 }) + b('M166 156Q200 162 208 194L206 212L172 212Q176 196 160 184Z', suit, { hi: null, sx: -7 }) + p('M170 203L208 202L208 214L171 215Z', er, 4.500) +
    g(`translate(46 214) rotate(${m ? -22 : -4})`, l('M0 74V-52', K, 16), l('M0 74V-52', GOLD, 7), l('M-2 70V-50', '#fff3b0', 2.500), b('M-18 -72L-10 -88H10L18 -72L0 -50Z', '#35d6ff', { hi: '#e2fbff', sx: -5, sy: -5 }), l('M-18 -72H18M-6 -72L0 -52L6 -72L0 -87Z', K, 3)) +
    grip(46, 206, .86, m ? -14 : -4, '#8b45d6') + b('M98 156Q74 162 66 188L62 194L66 222Q84 228 96 212L108 186Z', suit, { hi: '#6d61a0' }) + p('M62 188L74 187L78 223L66 225Z', er, 4.500) +
    (m ? drop(66, 78, 1, 25) + drop(56, 112, .85, 35) + drop(210, 72, .9, -25) : ''));
};

// Discount rival: a coat full of regret
B.rival = m => {
  const sk = m ? '#f59a7c' : '#f2c290', tr = '#19b7a8', coat = '#b98a52', lin = '#7d3d8f', hair = '#5a3a2a';
  return g(m ? '' : '',
    (m ? steam(140, 40, .7, -14) : '') +
    b('M76 194L70 232L96 232L102 208L106 208L112 232L138 232L132 194Z', tr) + l('M82 200L78 230M128 200L132 230', '#fff', 4) + shoe(54, 250, 44, 20, '#ff5fae') + shoe(104, 250, 44, 20, '#ff5fae') +
    // coat back + opened flap with junk
    b('M72 128Q58 176 60 212Q100 222 156 212Q154 170 138 128Z', coat, { sx: -10 }) +
    b('M80 130Q42 122 12 140Q4 184 14 220Q46 232 78 216Z', lin, { sh: dk(lin, .3), hi: null }) + l('M20 146Q46 134 74 138', lt(lin, .25), 3) +
    // junk
    (m ? '' : p(rr(20, 148, 20, 26, 4), '#5fd43a', 4) + s(rr(24, 157, 12, 10, 2), '#fff3d6') + p(rr(22, 143, 16, 7, 2), '#ff4545', 3.500)) + p(el(58, 158, 10), GOLD, 4) + p(el(58, 158, 5.500), '#fff', 2.500) + l('M58 158V154M58 158H61', K, 2) + l('M56 146L56 141M56 170V178', K, 7) + l('M56 146L56 141M56 170V178', '#ff8a2b', 3) +
    p('M22 192Q32 182 44 192L52 185V201L44 195Q32 204 22 192Z', '#35d6ff', 3.500) + s(el(29, 191, 1.800), K) + (m ? '' : b('M58 188H72L70 208H60Z', '#fff', { w: 3.500, sh: '#c9bfe6', hi: null }) + s('M59 194H71V200H60Z', '#ff3d9a')) + p('M30 210Q34 205 40 210Q44 216 36 219Q28 217 30 210Z', '#ff8a2b', 3.500) +
    // tracksuit
    b('M76 130Q102 120 134 130Q142 164 136 200Q104 210 74 200Q68 164 76 130Z', tr, { sx: -9 }) + l('M100 128V204', K, 4) + p('M97 138H103V146H97Z', GOLD, 2.500) + s('M74 168Q104 178 139 166L138 178Q104 190 74 180Z', '#ff5fae') + l('M74 168Q104 178 139 166M74 180Q104 190 138 178', K, 3) +
    l('M88 128Q92 158 104 160Q118 156 122 128', K, 6) + l('M88 128Q92 158 104 160Q118 156 122 128', '#ffe27a', 3) + b(rr(95, 156, 18, 22, 3), '#fffdf2', { w: 4, hi: null }) + s(el(104, 164, 3.500), '#c9803f') + l('M99 173H109', '#8e83c4', 2.500) +
    b('M130 128Q152 134 158 170Q164 200 160 216Q144 224 132 218Q146 180 126 148Z', coat, { sx: -7 }) +
    b('M92 108L92 130Q104 140 120 130L118 108Z', dk(sk, .25), { hi: null }) + b('M82 126L92 116L102 136L92 144ZM122 116L134 126L122 144L108 136Z', dk(tr, .15), { w: 4.500, hi: null }) +
    // head: long weasel
    b(el(142, 78, 13, 15), sk) + l('M140 72Q148 78 140 86', K, 3) +
    b('M66 64Q66 32 104 30Q142 32 142 72Q140 104 116 118Q98 124 84 114Q68 98 66 64Z', sk, { sx: -8 }) +
    b('M126 52Q150 48 146 74L136 76Q128 66 126 52Z', hair, { w: 4.500 }) + l('M146 72Q160 80 152 92', K, 10) + l('M146 72Q160 80 152 92', hair, 5) +
    (m ? eye(84, 72, 12, 15, { r: 4, lx: -1, iris: '#7a4a1c' }) + eye(113, 71, 14, 17, { r: 4, lx: -2, iris: '#7a4a1c' }) + brow(80, 52, 12, 6, -24, hair) + brow(116, 49, 14, 6, 22, hair, -1)
      : eye(84, 71, 12, 13, { lx: -3, ly: 1, r: 5.5, iris: '#7a4a1c', lid: .36, la: -6, lc: mix(sk, '#a06a9a', .3), ring: 1 }) + eye(113, 73, 14, 14, { lx: -6, ly: 1, r: 6, iris: '#7a4a1c', lid: .32, la: 6, lc: mix(sk, '#a06a9a', .3), ring: 1 }) + brow(82, 58, 12, 6, -6, hair) + brow(116, 54, 14, 6, -12, hair, -1)) +
    b('M96 79Q62 83 54 92Q58 104 78 98Q98 98 104 90Q104 80 94 76Z', mix(sk, '#ff6b5a', .3), { w: 5, sx: -5, sy: -5 }) + s(el(65, 90, 4, 2.500), '#fff', .8) +
    (m ? grit('M78 104Q98 98 122 98Q124 110 114 114Q94 118 84 114Z', 78, 124, 99, 116, 5) : p('M78 102Q102 106 124 94Q122 112 102 114Q84 114 78 102Z', '#5a0f2c', 4.500) + p('M84 103L96 104L95 114L86 112ZM97 104L108 102L107 112L97 114Z', '#fff6cf', 3)) + l('M80 100Q74 104 68 102M100 98Q108 98 114 92', K, 3.500) +
    // visor
    b('M64 50Q62 20 102 16Q144 18 144 54Q104 38 64 50Z', '#ff5fae', { sx: -7 }) + b('M70 42Q36 38 24 52Q40 60 74 54Q108 44 144 54L144 46Q106 32 70 42Z', '#ffd23a', { sx: -3, sy: -4 }) + l('M118 20Q124 30 122 40', dk('#ff5fae', .4), 3.500) + p('M94 20L106 20L104 33L93 34Z', '#fff', 3) + l('M102 23L96 31', '#ff4545', 2.200) + s(el(97, 25, 1.600), '#ff4545') + s(el(101, 30, 1.600), '#ff4545') +
    // hands
    (m ? palm(168, 150, .66, 14, sk, -1) + b('M130 132Q152 138 156 164L176 170L176 184Q160 206 142 200Q128 186 124 154Z', coat, { sx: -6 }) + p('M155 165L177 169L176 180L153 175Z', dk(coat, .25), 4)
      : b('M112 190Q116 186 118 180L128 180Q130 186 134 190Q140 212 134 216Q122 220 110 216Q106 208 112 190Z', '#dff6e6', { w: 4, hi: '#fff', sh: '#a9d8c0' }) + s(el(120, 208, 7, 5), '#5a9a3a') + s(el(127, 205, 4), '#7a6a2a') + gripB(122, 178, .6, -4, sk) + b('M130 132Q160 138 164 170Q164 192 150 196L140 188L144 172Q132 168 124 156Z', coat, { sx: -6 }) + p('M137 166L147 167L147 192L136 189Z', dk(coat, .25), 4)) +
    grip(23, 146, .62, 4, sk) + b('M82 128Q56 128 40 136L38 160Q58 162 84 158Z', coat, { hi: lt(coat, .35) }) + p('M36 134L47 132L46 162L35 161Z', dk(coat, .25), 4) +
    (m ? at(40, 226, 1, 60, p(rr(-10, -13, 20, 26, 4), '#5fd43a', 4), s(rr(-6, -4, 12, 10, 2), '#fff3d6'), p(rr(-8, -18, 16, 7, 2), '#ff4545', 3.500)) + at(20, 236, .9, -30, b('M-7 -10H7L5 10H-5Z', '#fff', { w: 3.500, sh: '#c9bfe6', hi: null })) + drop(46, 34, .9, 20) + drop(160, 40, .9, -25) + drop(36, 72, .7, 30) + drop(168, 66, .7, -30) : ''));
};
// ===================================================================== CREW
// each returns layers so the head icon can reuse the exact same head. icon = [centreX, centreY, scale] of the crop
const C = {};
const blush = (x, y, c = '#ff5b6e', o = .45, a = 10) => s(el(x, y, a, a * .62), c, o);
const leaf = (x, y, k, r, c = '#5fd43a', w = k < .7 ? 2.6 : 3.6) => at(x, y, k, r, un('M0 2Q-9 -14 0 -34Q9 -14 0 2ZM-1 1Q-19 -6 -25 -25Q-6 -20 -1 1ZM1 1Q19 -6 25 -25Q6 -20 1 1ZM-1 1Q-15 9 -27 0Q-12 -10 -1 1ZM1 1Q15 9 27 0Q12 -10 1 1Z', c, w / k), l('M0 0V-22M0 0L-15 -15M0 0L15 -15', dk(c, .3), 2));
const cash = (x, y, k, r) => at(x, y, k, r, b(rr(-12, -24, 24, 48, 3), '#8be08d', { w: 4 / k, hi: '#d5f7c9', sx: -4, sy: -4 }), s(el(0, 0, 7, 9), '#d5f7c9'), dollar(0, 0, .6, '#2f7d44'));

C.c1 = () => {
  const sk = '#a5683f', hd = '#ff8a2b', bk = '#22b8e8', wheel = (x, y) => l(el(x, y, 22), K, 18) + l(el(x, y, 22), '#4b4668', 7) + l(`M${x - 14} ${y - 14}L${x + 14} ${y + 14}M${x + 14} ${y - 14}L${x - 14} ${y + 14}M${x} ${y - 20}V${y + 20}M${x - 20} ${y}H${x + 20}`, '#d9d2f2', 2.200) + p(el(x, y, 5), GOLD, 4);
  const tube = (d, w = 7, c = bk) => l(d, K, w + 9) + l(d, c, w) + l(d, lt(c, .6), w * .28);
  return { icon: [98, 60, .84],
    back: palm(27, 81, .63, -8, sk) + b('M60 144Q14 146 13 112L38 106Q42 118 68 114Z', hd) + p('M11 104L37 98L40 109L14 115Z', dk(hd, .15), 4.5) + wheel(44, 221) + wheel(160, 221) + b('M92 180Q74 200 70 232L92 236Q98 210 116 196Z', dk('#4a63c9', .25), { hi: null }) + shoe(104, 248, 40, 20, '#ff4545', '#fffaf0', -1),
    body: tube('M44 221L78 184L98 224ZM78 188L140 184M98 224L140 186') + tube('M160 221L142 172L136 146') + tube('M68 176H92', 9, '#5b2a86') +
      b('M66 170Q60 196 84 202L112 200Q116 212 106 226L124 232Q138 208 132 192Q126 176 104 172Z', '#4a63c9') + b('M104 214L98 232L118 238L126 222Z', sk, { w: 5 }) + shoe(92, 248, 40, 20, '#ff4545', '#fffaf0', 1).replace('scale(1 1)', 'translate(42 0) scale(-1 1)') +
      b('M52 122Q76 100 118 108Q140 122 136 156Q134 182 104 188Q68 192 54 176Q42 150 52 122Z', hd, { sx: -9 }) + b('M74 152Q100 160 126 150L124 172Q100 182 78 174Z', dk(hd, .12), { hi: null, w: 4.500 }) + s(el(90, 140, 4, 3), '#c9551f') + s(el(98, 145, 2.500, 2), '#c9551f') + l('M92 116Q92 126 90 132M112 116Q114 126 116 132', K, 7) + l('M92 116Q92 126 90 132M112 116Q114 126 116 132', '#fff3d6', 3),
    head: b(el(54, 72, 9, 12), sk) + b('M56 66Q54 34 100 32Q148 32 148 72Q150 112 104 114Q56 112 56 66Z', sk, { sx: -8 }) + b('M58 56Q58 88 68 92Q74 76 72 54Z', '#2a1a30', { w: 4, hi: null }) + blush(80, 92) + blush(140, 90, '#ff5b6e', .45, 8) +
      eye(98, 70, 15, 17, { lx: 4, ly: 1, r: 9.500, iris: '#5a3216' }) + eye(131, 70, 12.500, 15, { lx: 3, ly: 1, r: 8.500, iris: '#5a3216' }) + brow(96, 48, 13, 6, -8, '#2a1a30', 1) + brow(134, 49, 11, 6, 10, '#2a1a30', -1) +
      roar('M88 90Q112 98 140 88Q138 110 114 110Q92 110 88 90Z', 'M98 110Q112 96 128 108Z', 'M86 84H142V93Q112 101 88 95Z') + b(el(119, 84, 8, 6), sk, { w: 4.500, sx: -3, sy: -3, hx: 2, hy: 2 }) +
      b('M58 46Q60 6 102 6Q142 6 144 44L158 56Q160 66 148 62Q104 40 52 66Q38 70 42 58Z', '#a4e03a', { sx: -8 }) + l('M58 46Q100 28 144 44', K, 4.500) + l('M60 40Q100 22 142 38', '#ff3d9a', 6) + leaf(100, 28, .55, 4, '#2f9e2f'),
    front: tube('M130 154L178 148') + hang(153, 153, .58, -8, sk, { f: -1 }) + b('M110 114Q150 108 164 128L162 138L144 140Q126 150 104 140Z', hd, { sx: -6 }) + p('M139 129L163 125L165 136L141 140Z', dk(hd, .15), 4.5) };
};

C.c2 = () => {
  const sk = '#f3c3a4', dr = '#8d5bd6', hr = '#e6e0f7', pu = '#e8328a';
  const flower = (x, y, k, c) => at(x, y, k, 0, [0, 72, 144, 216, 288].map(a => g(`rotate(${a})`, s(el(0, -6, 4, 5), c))).join(''), s(el(0, 0, 3.500), '#fff3d6'));
  const D = 'M66 158Q84 146 112 156Q132 190 134 226Q92 242 38 228Q46 188 66 158Z';
  const pearls = [[60, 142], [66, 151], [75, 157], [85, 160], [96, 161], [107, 159], [117, 154], [124, 146]].map(([x, y]) => p(el(x, y, 6), '#fffdf8', 4) + s(el(x + 1.500, y + 1.500, 2.500), '#c9bfe6')).join('');
  return { icon: [92, 96, .77],
    back: shoe(94, 250, 40, 18, '#ff8fb8', '#fff', -1) + shoe(134, 250, 40, 18, '#ff8fb8', '#fff', -1),
    body: b(D, dr, { sx: -9, inn: [[62, 180, 1, '#ffd76a'], [90, 176, 1, '#ff8fc4'], [54, 208, 1.1, '#ff8fc4'], [82, 206, 1.1, '#ffd76a'], [110, 200, 1, '#8ff0d0'], [70, 226, 1, '#8ff0d0'], [100, 226, 1, '#ff8fc4'], [124, 222, .9, '#ffd76a']].map(a => flower(...a)).join('') }) + l('M42 220Q92 234 132 218', '#fff', 4) + b('M78 134L78 152Q94 160 110 152L110 134Z', dk(sk, .25), { hi: null }) + pearls,
    head: b(el(92, 38, 20, 17), hr, { sh: '#ada2d6' }) + l('M80 34Q92 26 102 36Q96 46 86 42', '#9d91cc', 3.500) + b('M42 96Q34 48 92 46Q148 48 142 92Q146 118 128 126L58 128Q40 118 42 96Z', hr, { sh: '#ada2d6', sx: -8 }) +
      b(el(54, 104, 9, 11), sk) + p(el(53, 120, 5), '#fffdf8', 4) + b('M56 96Q56 66 98 66Q136 68 136 100Q136 138 100 140Q58 138 56 96Z', sk, { sx: -7 }) +
      b('M50 88Q54 62 78 62Q102 54 124 64Q140 72 138 88Q126 74 110 76Q92 82 80 78Q62 78 50 88Z', hr, { sh: '#ada2d6', hi: null }) + l('M76 64Q74 70 78 76M104 60Q104 68 110 74', '#9d91cc', 3) +
      blush(72, 118, '#ff5b8e', .5) + blush(130, 116, '#ff5b8e', .5, 7) + l('M66 128Q70 132 76 132M126 128Q122 132 118 132', dk(sk, .3), 3) +
      b('M62 88L54 78Q74 80 100 90Q104 90 108 90Q126 82 148 78L138 90Q138 112 122 112Q108 112 104 98L100 98Q96 114 80 114Q62 112 62 88Z', '#2b1d4a', { hi: '#ff5fae', sh: null, w: 5, hx: 0, hy: 4 }) + s('M70 94L82 92L74 106ZM114 94L124 92L117 104Z', '#fff', .85) + l('M56 92L62 94', K, 5) + s(el(59, 81, 2.200), '#ffe27a') + s(el(143, 81, 2.200), '#ffe27a') +
      b(el(107, 112, 7, 5.500), sk, { w: 4, sx: -3, sy: -3, hx: 2, hy: 2 }) + b('M90 124Q98 119 104 122Q112 119 122 120Q120 132 104 132Q94 132 90 124Z', '#ff2f6d', { w: 4, sx: -2, sy: -3 }) + l('M91 124Q106 128 121 121', K, 3),
    front: // the purse hangs on the far forearm, near hand on the clasp
      b('M106 152Q132 152 160 170L176 176L170 194L112 190Z', dk(dr, .15), { hi: null }) + g('translate(0 6)', l('M116 184Q116 140 146 140Q178 140 178 184', K, 15) + l('M116 184Q116 140 146 140Q178 140 178 184', GOLD, 6) + leaf(134, 178, 1.05, -14) + leaf(164, 178, .9, 18) + cash(150, 166, .8, 6) +
      b('M100 178Q146 168 192 178Q202 214 194 236Q146 248 98 236Q92 208 100 178Z', pu, { sx: -10, sy: -8 }) + b('M98 178Q146 166 194 178L196 194Q146 184 96 194Z', GOLD, { hi: '#fff3b0', sy: -5, sx: 0 }) + b(el(146, 190, 9), GOLD, { hi: '#fff3b0', w: 5 }) + l('M112 206L108 226M122 210Q146 214 172 210', lt(pu, .45), 3.500)) +
      '' +
      relax(124, 200, .56, -92, sk) + b('M58 164Q42 180 56 200Q80 212 106 208L106 190Q84 188 76 176Z', dr, { sx: -5 }) + p('M98 189L108 189L108 210L98 210Z', '#fff', 4) };
};

C.c3 = () => {
  const sk = '#c98352', ct = '#e8323f';
  const taco = (x, y, k, r) => at(x, y, k, r, un('M-20 -6Q-22 -14 -14 -14Q-12 -22 -4 -19Q2 -25 8 -19Q16 -20 16 -13Q23 -12 20 -5Z', '#5fd43a', 4.500 / k), s(el(-8, -13, 4), '#ff4545'), s(el(7, -14, 4), '#ff4545'), b('M-25 6Q-24 -16 0 -16Q24 -16 25 6Q24 10 20 10L-20 10Q-24 10 -25 6Z', '#ffc552', { w: 5 / k, sx: -4, sy: -5 }), s(el(-8, 0, 1.800), '#c9801f'), s(el(4, -6, 1.800), '#c9801f'), s(el(10, 3, 1.800), '#c9801f'));
  return { fit: .965, icon: [92, 60, .8],
    back: '',
    body: b('M66 116Q92 106 118 116Q126 146 124 190L60 190Q58 146 66 116Z', '#ffffff', { sh: '#b9b2e0', hi: null }) + b('M74 128L110 128L118 190L66 190Z', '#2fae62', { sx: -6 }) + l('M77 130L77 120M107 130L107 120', K, 9) + l('M77 130L77 120M107 130L107 120', '#2fae62', 4) + b('M80 98L78 118Q92 130 106 118L106 98Z', dk(sk, .25), { hi: null }),
    head: b(el(58, 76, 9, 12), sk) + b('M60 64Q60 40 94 40Q130 40 130 68Q130 90 122 104Q112 118 96 118Q78 116 70 102Q60 86 60 64Z', sk, { sx: -8 }) + b('M58 60Q58 78 64 84Q72 72 76 54Z', '#2a1a30', { w: 4, hi: null }) + blush(76, 90, '#ff5b4e', .4, 8) +
      eye(94, 68, 13, 15, { lx: 4, ly: 0, r: 8, iris: '#3f7a35', lid: .2, la: 6, lc: dk(sk, .18) }) + eye(121, 68, 11, 13, { lx: 3, ly: 0, r: 7, iris: '#3f7a35', lid: .2, la: -6, lc: dk(sk, .18) }) + brow(92, 49, 13, 7, -10, '#2a1a30') + brow(123, 48, 10, 7, 14, '#2a1a30', -1) +
      p('M82 98Q104 104 126 94Q122 112 102 111Q88 110 82 98Z', '#fffdf2', 4.500) + s('M100 101L108 101L107 109L101 110Z', GOLD) +
      b('M108 74Q124 78 128 86Q124 94 110 92Q100 88 104 80Z', sk, { w: 4.500, sx: -3, sy: -4, hx: 3, hy: 3 }) +
      p('M110 94Q100 90 90 97Q78 104 70 94Q68 88 74 87Q74 94 82 92Q96 82 110 90Q122 84 132 90Q138 92 138 86Q144 88 141 94Q134 102 124 97Q116 94 110 94Z', '#2a1a30', 3) +
      // taco hat
      un('M52 34Q46 18 60 16Q62 4 76 8Q84 -2 96 5Q108 -2 114 8Q128 4 130 16Q142 18 136 34Z', '#5fd43a', 5, s(el(74, 16, 6), '#ff4545') + s(el(100, 12, 6), '#ff4545') + s(el(122, 18, 5), '#ff4545') + s('M84 14L92 8L94 18Z', '#ffe27a')) + b('M44 50Q46 16 94 16Q142 16 146 50Q146 57 138 56Q94 44 52 57Q44 58 44 50Z', '#ffc552', { sx: -7, sy: -7 }) + [[66, 36], [84, 28], [108, 34], [124, 40], [92, 40]].map(([x, y]) => s(el(x, y, 2.500), '#c9801f')).join(''),
    front: // cart
      p(el(46, 232, 16), '#4b4668', 5.500) + p(el(46, 232, 6), GOLD, 4) + p(el(154, 232, 16), '#4b4668', 5.500) + p(el(154, 232, 6), GOLD, 4) +
      b(rr(14, 172, 172, 58, 9), ct, { sx: -9 }) + p('M14 188H186V198H14Z', GOLD, 4) + taco(100, 214, .8, 0) + s('M30 206H56V211H30ZM30 216H48V221H30ZM144 206H170V211H144ZM152 216H170V221H152Z', '#ff9a8f') +
      b(rr(6, 162, 188, 15, 6), '#fff3d6', { sh: '#d3b9c9', sx: 0, sy: -5, hi: null }) +
      // sauces
      b('M28 162V144Q28 138 34 136L36 124H42L44 136Q50 138 50 144V162Z', '#5fd43a', { w: 4.500, sx: -4 }) + leaf(39, 158, .42, 0, '#fff3d6') + taco(148, 154, .72, 0) +
      
      relax(61, 164, .62, 6, sk) + b('M70 118Q46 124 44 150L78 154Q78 142 84 136Z', '#fff', { sh: '#b9b2e0', hi: null }) + b('M144 152Q148 128 152 112L170 114Q172 140 164 156Z', sk, { sx: -5 }) + b('M112 118Q134 116 142 134L170 142Q172 160 158 162Q128 164 112 148Z', '#fff', { sh: '#b9b2e0', hi: null }) + taco(164, 80, 1.05, 8) + grip(162, 100, .7, 8, sk, -1) + spark(188, 60, .9, '#fff') + spark(136, 58, .6, '#ffe27a') };
};

C.c4 = () => {
  const sk = '#e8b48c', W = '#ffffff', S = '#b5bfe6', cone = '#e8a24a';
  return { icon: [92, 68, .78],
    back: b('M58 196L56 236L90 236L94 210L100 210L104 236L138 236L134 196Z', W, { sh: S, hi: null }) + shoe(98, 250, 46, 20, '#33304a', '#fff', -1) + shoe(146, 250, 46, 20, '#33304a', '#fff', -1),
    body: b('M48 134Q70 118 96 118Q126 118 144 134Q152 168 142 206Q96 216 52 206Q40 168 48 134Z', W, { sh: S, hi: null, sx: -10 }) + l('M98 140V206', '#8f9ad0', 3.500) + [156, 174, 192].map(y => p(el(104, y, 3.500), '#ff5fae', 3)).join('') +
      b('M98 134L78 122Q72 134 78 146ZM98 134L118 122Q124 134 118 146Z', '#ff3d6e', { w: 4.500, sx: -3, sy: -3 }) + p(el(98, 134, 6), '#ff3d6e', 4.500),
    head: b(el(46, 82, 10, 13), sk) + b('M50 56Q52 38 92 38Q136 38 138 58L142 98Q140 122 122 126L68 126Q50 122 48 100Z', sk, { sx: -9, inn: s('M40 98Q70 105 96 100Q124 105 150 98V130H40Z', '#b8957f') }) + l('M62 110v1M72 116v1M82 119v1M128 114v1M120 120v1M134 106v1', '#5d4a66', 3) + b('M46 58Q46 76 54 82Q62 72 62 52Z', '#6b4430', { w: 4, hi: null }) +
      eye(88, 78, 15, 14, { lx: 1, ly: 1, r: 6, iris: '#4a90c9', lid: .38, la: 0, lc: dk(sk, .16), ring: 1 }) + eye(121, 78, 13, 13, { lx: 1, ly: 1, r: 5.500, iris: '#4a90c9', lid: .38, la: 0, lc: dk(sk, .16), ring: 1 }) + b('M70 60Q88 54 106 61Q120 55 134 60L133 68Q120 65 106 70Q88 64 71 69Z', '#6b4430', { w: 4 }) +
      b('M108 78Q118 88 120 96Q112 104 100 99Q98 92 104 88Z', sk, { w: 4.500, sx: -4, sy: -4 }) + l('M84 112H126', K, 6) + l('M92 119H112', '#5d4a66', 3) + l('M66 84L74 100M66 94L74 90', dk(sk, .5), 3.500) +
      b('M46 48L54 12Q94 2 132 12L142 48Q94 36 46 48Z', W, { sh: S, hi: null }) + s('M49 38Q94 26 139 38L141 46Q94 34 47 46Z', '#ff5fae') + p('M46 48L54 12Q94 2 132 12L142 48Q94 36 46 48Z', 'none', 5.500) + l('M49 36Q94 24 139 36', K, 3.500) + p('M84 20L104 20L94 38Z', cone, 3.500) + b('M82 20Q82 8 94 7Q106 8 106 20Q94 24 82 20Z', '#ff9ad0', { w: 3.500, sx: -3, sy: -3 }),
    front: hang(44, 216, .78, 4, sk) + b('M54 134Q28 144 24 178L24 200L62 200Q60 180 70 168Z', W, { sh: S, hi: null }) + l('M25 191H61', '#8f9ad0', 3) +
      g('translate(167 150) rotate(6)', b('M-19 -10L-1 68H1L19 -10Z', cone, { hi: '#ffd08a', sx: -6 }), l('M-13 2L8 18M-6 24L12 2M-14 -8L12 12', dk(cone, .4), 2.500), b('M-24 -10Q-32 -26 -18 -32Q-20 -48 -6 -52Q-8 -66 8 -74Q6 -62 14 -54Q22 -46 17 -34Q32 -28 25 -10Q0 0 -24 -10Z', '#ffb3dc', { hi: '#fff', sx: -7, sy: -6 }), l('M-17 -30Q0 -22 17 -34M-6 -51Q4 -46 13 -54', dk('#ffb3dc', .35), 4), leaf(-2, -56, .62, -24)) +
      grip(165, 182, .84, 6, sk, -1) + b('M130 134Q150 140 154 164L148 198Q124 194 118 172Z', W, { sh: S, hi: null }) + l('M145 160L139 194', '#8f9ad0', 3) };
};

C.c5 = () => {
  const sk = '#d99a6c', hr = '#35d6ff', ph = '#ff3d9a', dkc = '#3a2a66';
  const disc = (x, y) => p(el(x, y, 19, 11), '#17102b', 4.500) + l(el(x, y, 12.500, 7), '#6d61a0', 1.800) + p(el(x, y, 6, 3.600), x < 100 ? '#a4e03a' : '#ff8a2b', 2.500);
  return { fit: .9, icon: [100, 62, .74],
    back: b('M62 190L54 234L92 236L98 208L104 208L110 236L148 234L138 190Z', '#5b2a86') + s('M58 222L94 224L93 230L57 228ZM108 224L146 222L147 228L109 230Z', '#a4e03a') + shoe(100, 250, 50, 22, '#fffaf0', '#a4e03a', -1) + shoe(154, 250, 50, 22, '#fffaf0', '#a4e03a', -1),
    body: b('M60 132Q78 118 100 118Q124 118 142 132Q150 168 142 200Q100 210 58 200Q50 166 60 132Z', '#2f2a4d', { hi: '#6d61a0', sx: -9 }) + s('M94 142L112 142L104 156L116 156L92 180L98 162L86 162Z', '#ffe27a'),
    head: b('M50 74Q26 60 24 38Q36 44 44 40Q30 18 38 0Q52 14 62 12Q62 -12 80 -24Q86 -4 98 -2Q108 -22 130 -20Q124 -4 130 6Q148 -4 166 6Q152 16 154 28Q172 32 176 48Q158 50 150 70Z', hr, { sx: -9, sy: -8 }) + l('M44 40L54 50M62 12L70 28M98 -2L98 14M130 6L122 20M154 28L142 36', dk(hr, .4), 4) +
      b('M56 74Q54 46 100 44Q146 46 146 78Q146 112 118 124Q100 128 84 122Q58 110 56 74Z', sk, { sx: -8 }) + b('M54 68Q58 40 100 40Q142 42 148 68Q138 58 130 62Q124 50 114 60Q104 48 94 60Q82 50 76 64Q64 58 54 68Z', hr, { hi: null, sx: -3, sy: -4 }) +
      // visor
      b('M70 66Q110 58 150 68Q154 88 142 94Q108 98 74 92Q66 80 70 66Z', '#17102b', { hi: '#ff3d9a', sh: null }) + [[82, 10], [91, 18], [100, 12], [109, 20], [118, 14], [127, 19], [136, 9]].map(([x, h], i) => s(`M${x - 3} ${90 - h}h6V90h-6Z`, ['#a4e03a', '#ffe27a', '#ff8a2b', '#ff3d9a', '#c05bff', '#35d6ff', '#a4e03a'][i])).join('') + s('M76 70L88 68L80 80Z', '#fff', .7) +
      b(el(120, 98, 7, 5.500), sk, { w: 4.500, sx: -3, sy: -3, hx: 2, hy: 2 }) + roar('M92 104Q114 108 136 100Q134 120 114 120Q98 120 92 104Z', 'M102 122Q112 108 130 118Z', 'M90 98H138V106Q114 113 92 109Z') +
      // phones
      l('M74 50Q78 36 88 30M98 42Q98 32 104 26M122 46Q122 36 118 30', dk(hr, .4), 4) + l('M56 72Q44 14 100 12Q142 14 148 48', K, 17) + l('M56 72Q44 14 100 12Q142 14 148 48', ph, 7) + l('M56 46Q66 18 98 14', lt(ph, .6), 2.500) + b('M42 60Q46 54 62 56Q74 60 74 80Q74 102 60 104Q46 106 42 98Q34 80 42 60Z', ph, { sx: -5 }) + b(el(58, 80, 10, 15), '#2f2a4d', { hi: '#6d61a0', w: 4.500 }) + s('M60 70L53 82L58 82L55 91L64 78L59 78Z', '#ffe27a'),
    front: l('M68 124L50 172M132 124L154 172', K, 12) + l('M68 124L50 172M132 124L154 172', '#a4e03a', 5) +
      b('M30 172L170 172L184 204Q100 214 16 204Z', dkc, { hi: '#8272b5', sx: -4, sy: -5 }) + b('M16 204Q100 214 184 204L182 220Q100 230 18 220Z', '#5b2a86', { hi: null }) + [[34, '#a4e03a'], [48, '#ffe27a'], [152, '#35d6ff'], [166, '#ff3d9a']].map(([x, c]) => p(el(x, 214, 4.200), c, 3)).join('') + l('M78 219H122', '#35d6ff', 5) + disc(62, 189) + disc(138, 189) + l('M94 182V200M106 182V200', K, 5) + p(rr(90, 184, 8, 6, 1.500), '#fff', 2.500) + p(rr(102, 192, 8, 6, 1.500), '#fff', 2.500) +
      relax(47, 190, .56, -22, sk) + relax(153, 190, .56, 22, sk, -1) + b('M64 134Q34 136 26 160Q24 174 32 182L50 176Q52 164 72 158Z', '#2f2a4d', { hi: '#6d61a0' }) + b('M138 134Q166 136 174 160Q176 174 168 182L150 176Q148 164 130 158Z', '#2f2a4d', { hi: '#6d61a0' }) + p('M24 168L52 164L53 176L28 182Z', '#a4e03a', 4) + p('M176 168L148 164L147 176L172 182Z', '#a4e03a', 4) +
      l('M182 110V84L196 80V104', K, 9) + l('M182 110V84L196 80V104', '#ffe27a', 4) + p(el(178, 111, 6, 5), '#ffe27a', 4) + p(el(192, 105, 6, 5), '#ffe27a', 4) + l('M14 122V100L24 98', K, 9) + l('M14 122V100L24 98', '#a4e03a', 4) + p(el(10, 123, 6, 5), '#a4e03a', 4) };
};

C.c6 = () => {
  const sk = '#f0b088', bl = '#3a66d6', nv = '#26305f', hr = '#7a4a2a';
  return { fit: .97, icon: [96, 64, .77],
    back: b('M56 200L56 236L92 236L96 214L102 214L106 236L142 236L140 200Z', nv, { hi: '#6474b5' }) + shoe(100, 250, 48, 20, '#1f1a36', '#6b629a', -1) + shoe(150, 250, 48, 20, '#1f1a36', '#6b629a', -1),
    body: b('M52 136Q72 120 98 120Q126 120 142 136Q160 170 152 206Q98 220 48 206Q38 170 52 136Z', bl, { sx: -11 }) + l('M100 136V198', dk(bl, .4), 3.500) + p('M100 170Q92 180 100 190Q108 180 100 170Z', sk, 3.500) + p('M98 132L106 132L112 158L103 168L94 158Z', nv, 4.500) + b('M100 128L78 118L74 134L92 146ZM102 128L124 118L128 134L112 146Z', bl, { w: 4.500, hi: null }) +
      g('rotate(-10 72 158)', b('M72 144L77 150L86 150L83 160L72 172L61 160L58 150L67 150Z', GOLD, { hi: '#fff3b0', w: 4, sx: -4, sy: -3 }), s(el(72, 157, 3), dk(GOLD))) + b('M46 200Q98 214 154 200L152 216Q98 228 48 216Z', '#33253f', { hi: '#7d6a92' }) + b(rr(88, 203, 24, 18, 4), GOLD, { hi: '#fff3b0', w: 4.500 }) +
      // donut where the holster goes
      g('translate(142 218)', p('M-12 -12H12V8Q0 16 -12 8Z', '#33253f', 4), b(el(0, -10, 13), '#e8a24a', { w: 4.500, sx: -3, sy: -3 }), s(el(0, -10, 9.500), '#ff8fc4'), p(el(0, -10, 3.500), '#7a3a5a', 3), l('M-6 -14l2 -2M5 -16l2 2M6 -6l-2 3M-6 -6l1 2', '#fff', 2.200)),
    head: b(el(50, 82, 10, 13), sk) + b('M54 74Q54 44 98 42Q144 44 144 78Q148 116 120 126Q98 132 74 124Q50 112 54 74Z', sk, { sx: -8 }) + b('M50 62Q50 82 58 86Q66 74 66 54Z', hr, { w: 4, hi: null }) + blush(74, 104, '#ff5b4e', .45) + l('M84 126Q104 134 122 124', dk(sk, .35), 3.500) +
      eye(95, 70, 14, 15, { lx: 4, ly: -1, r: 8, iris: '#4a7a3a', lid: .16, la: 0, lc: dk(sk, .15) }) + l('M114 73Q125 62 137 72', K, 6) +
      // shades slid down
      b('M74 84Q90 78 108 83Q110 80 114 83Q130 78 146 82Q146 100 132 101Q118 101 113 90L110 90Q106 104 92 104Q76 103 74 84Z', '#2b1d4a', { hi: null, sh: '#4c3a86', sx: -6, sy: 8 }) + s('M81 87L93 85L86 97ZM121 86L131 84L125 95Z', '#fff', .75) + l('M74 86L56 80', K, 5) + l('M76 84Q92 79 107 83', GOLD, 2.500) + l('M116 83Q130 79 143 82', GOLD, 2.500) +
      b(el(116, 98, 10, 8), mix(sk, '#ff6b5a', .25), { w: 4.500, sx: -4, sy: -4 }) + p('M86 116Q110 124 138 112Q134 126 114 126Q94 126 86 116Z', '#fffdf2', 4) + s('M118 119L125 118L124 125L118 125Z', GOLD) + b('M116 104Q132 102 142 112Q136 120 118 114Q100 122 82 116Q92 102 116 104Z', hr, { w: 4.500, sx: -3, sy: -3 }) + [[96, 111], [124, 109], [132, 113]].map(([x, y]) => s(el(x, y, 1.600), '#ffb3dc')).join('') +
      // cap
      g('translate(0 -8)', b('M42 40Q38 12 96 8Q156 10 154 38Q152 48 142 50L56 52Q44 50 42 40Z', nv, { hi: '#6474b5', sx: -9 }) + b('M54 46Q98 34 144 44L144 58Q98 48 56 60Z', '#1f1a36', { hi: null }) + b('M66 56Q110 46 146 54Q164 62 166 70Q132 62 72 68Q64 64 66 56Z', '#1f1a36', { hi: '#8d86ab', w: 5 }) + b('M100 14L106 22L116 22L112 32L100 42L88 32L84 22L94 22Z', GOLD, { hi: '#fff3b0', w: 4.500, sx: -4, sy: -3 }) + dollar(100, 27, .55)),
    front: hang(46, 216, .76, 4, sk) + b('M56 138Q30 148 26 182L28 198L64 198Q62 180 74 168Z', bl) + p('M26 188L64 188L64 201L28 201Z', dk(bl, .3), 4) + holdBack(162, 162, .66, 4, sk, 34, -1) +
      g('translate(160 142) rotate(6)', cash(-10, -26, .95, -10), cash(10, -28, .95, 8), b('M-28 -18L28 -18L28 26L-28 26Z', '#fff3d6', { sh: '#d3b98f', hi: null }), l('M-28 -18L0 6L28 -18', K, 4), p(el(0, 8, 6), '#ff4545', 3.500)) +
      holdFront(162, 162, .66, 4, sk, 34, -1) + b('M134 138Q146 146 140 160L140 186Q120 190 114 172Z', bl) + p('M130 160L141 161L140 188L128 187Z', dk(bl, .3), 4) };
};

C.c7 = () => {
  const sk = '#ffc08a', hr = '#ffd95e', pk = '#ff9ec4', W = '#ffffff', S = '#b5c4ea';
  return { fit: .95, dx: -2, icon: [94, 68, .74],
    back: b('M60 198L58 222L92 222L98 208L104 208L110 222L142 222L138 198Z', '#ff8f7a') + b('M68 220L70 238H86L86 220ZM116 220L118 238H134L132 220Z', sk, { w: 5 }) + shoe(102, 250, 46, 19, '#a8612f', '#fff', -1) + shoe(152, 250, 46, 19, '#a8612f', '#fff', -1) + l('M84 240L92 242M134 240L142 242', '#fff', 3) +
      // far half of the inflatable
      b('M10 168Q30 154 100 154Q160 154 188 156L176 190L30 192Z', '#d5e2f7', { hi: null, sh: '#9db0dc' }),
    body: b('M56 134Q74 120 98 120Q124 120 142 134Q150 168 142 206Q98 214 56 206Q48 168 56 134Z', W, { sh: S, hi: null, sx: -9 }) + l('M102 142V164', '#8f9ad0', 3.500) + s(el(106, 150, 2.200), '#8f9ad0') + s(el(106, 160, 2.200), '#8f9ad0'),
    head: b(el(50, 78, 9, 12), sk) + b('M54 66Q54 42 96 40Q140 42 140 72L144 96Q148 124 122 132Q110 136 98 130Q76 128 64 110Q54 92 54 66Z', sk, { sx: -8 }) + l('M122 122Q118 126 122 130', dk(sk, .4), 4) + b('M46 64Q48 84 58 90Q68 76 68 52Z', hr, { w: 4.500 }) + blush(80, 98, '#ff6b5a', .45) +
      eye(96, 76, 14, 14, { lx: 5, ly: 0, r: 8, iris: '#2fa8d8', lid: .26, la: 4, lc: dk(sk, .14) }) + eye(126, 76, 12, 13, { lx: 4, ly: 0, r: 7.500, iris: '#2fa8d8', lid: .26, la: -4, lc: dk(sk, .14) }) + 
      b('M112 80Q128 86 130 94Q124 100 112 98Q104 94 107 88Z', sk, { w: 4.500, sx: -3, sy: -4 }) + p('M82 102Q112 110 142 98Q142 120 116 121Q92 120 82 102Z', '#ffffff', 5) + l('M97 108V118M109 110V121M121 109V120M132 106V116', '#c9d2ee', 2.500) + spark(140, 118, 1.350, K) + spark(140, 118, .95) +
      b('M58 56Q52 36 74 38Q98 30 122 42Q138 46 136 58Q120 50 106 52Q94 64 76 56Q66 52 58 56Z', hr, { sx: -4, sy: -5 }) +
      // captain hat
      b('M44 30Q40 4 94 -2Q150 2 150 28Q148 40 138 42L54 46Q44 42 44 30Z', W, { sh: S, hi: null, sx: -9 }) + b('M52 38Q96 26 142 36L142 50Q96 40 54 54Z', '#26305f', { hi: null }) + b('M64 50Q108 40 142 48Q160 54 162 62Q130 54 70 62Q62 58 64 50Z', '#1f1a36', { hi: '#8d86ab', w: 5 }) + l('M54 46Q96 34 142 43', GOLD, 3) +
      b('M112 56Q132 52 144 60Q150 72 142 80Q138 68 128 66Q118 66 112 56Z', hr, { w: 4.500, sx: -3, sy: -3 }) + p(el(98, 22, 11), GOLD, 4) + l('M98 14V29M92 18H104M90 24Q92 30 98 30Q104 30 106 24', '#26305f', 3),
    front: // sweater
      b('M54 142Q52 124 76 120L96 134L120 120Q146 124 146 142Q126 138 110 148L98 146L86 148Q70 136 54 142Z', pk, { sx: -4 }) + b('M92 142L78 178L92 184L102 150Z', pk, { sx: -4 }) + b('M104 142L122 176L108 184L98 150Z', pk, { sx: -4 }) + p(rr(90, 134, 18, 16, 6), pk, 5) + s('M80 170L95 175L92 184L78 178ZM119 169L105 176L108 184L122 176Z', '#ff5fae') +
      // near half of the yacht
      b('M4 168Q100 184 196 154Q190 196 160 208Q100 216 34 208Q12 196 4 168Z', '#fdfdff', { sh: '#9db0dc', hi: null, sx: -4, sy: -10 }) + clip('M4 168Q100 184 196 154Q190 196 160 208Q100 216 34 208Q12 196 4 168Z', s('M0 178Q100 196 200 164V174Q100 206 0 188Z', '#ff4545')) + p('M4 168Q100 184 196 154Q190 196 160 208Q100 216 34 208Q12 196 4 168Z', 'none', 5.500) + [44, 70, 126, 150].map((x, i) => p(el(x, 199 - (i > 1 ? 1 : 0), 4.500), '#35d6ff', 3.500)).join('') + l('M14 168V130', K, 9) + l('M14 168V130', '#d9d2f2', 3) + p('M14 128L38 136L14 146Z', '#ff4545', 4.500) + b(el(96, 194, 6, 4), '#9db0dc', { w: 3.500, hi: null }) +
      relax(38, 184, .6, 6, sk) + b('M62 138Q30 140 20 172L52 176Q56 164 76 162Z', W, { sh: S, hi: null }) + 
      // shaka
      hand(176, 98, .72, 2, sk, -1, (B, F) => F(cap(-14, -6, -31, -33, 13)) + F(cap(12, 8, 36, -16, 15)) + B('M-21 -10Q-2 -18 18 -8L24 6Q22 24 12 28V54H-12V28Q-22 18 -21 -10Z') + s(cap(13, 6, 24, -4, 11), sk) + [[-7, 11], [5, 12], [16, 11]].map(([q, e]) => F(cap(q, -14, q - 1, e - 6, 13))).join('')) + b('M138 138Q160 140 166 122L188 126Q186 164 138 162Z', W, { sh: S, hi: null }) };
};

C.c8 = () => {
  const mt = '#8fa3c9', sh = '#5a678f', rd = '#ff4f5e', scr = '#12323a', on = '#7dff9a';
  const coil = d => l(d, K, 19) + l(d, '#c8d4ee', 10) + `<path d="${d}" fill="none" stroke="${sh}" stroke-width="10" stroke-dasharray="3 5"/>`;
  const claw = (x, y, r, k = 1) => at(x, y, k, r, b('M-10 0Q-26 -12 -18 -30L-8 -34Q-12 -20 -2 -14L2 -14Q12 -20 8 -34L18 -30Q26 -12 10 0Z', rd, { w: 5 / k, sx: -4 }), p(rr(-12, -8, 24, 14, 4), '#c8d4ee', 5 / k));
  return { fit: .925, icon: [98, 56, .74],
    back: coil('M46 150Q16 156 20 186') + claw(20, 194, 180, .82) + b(rr(62, 210, 26, 24, 4), sh, { hi: null }) + b(rr(110, 210, 26, 24, 4), sh, { hi: null }) + b('M40 250Q38 230 62 230H88Q96 232 94 250Z', rd, { sx: -5 }) + b('M104 250Q102 230 124 230H150Q164 234 162 250Z', rd, { sx: -5 }) + l('M40 249H94M104 249H162', K, 6),
    body: b(rr(44, 122, 110, 94, 12), mt, { hi: '#dfe8fb', sh, sx: -12, sy: -9 }) + p(rr(76, 112, 42, 16, 4), sh, 5) + [[54, 132], [143, 132], [54, 206], [143, 206]].map(([x, y]) => s(el(x, y, 3), K)).join(''),
    head: // antenna
      l('M98 24Q92 10 100 0', K, 11) + l('M98 24Q92 10 100 0', '#c8d4ee', 4) + b(el(101, -2, 9), rd, { w: 5 }) + spark(116, -10, .7, '#fff') +
      p(rr(30, 54, 18, 36, 5), rd, 5.500) + p(rr(150, 54, 16, 36, 5), rd, 5.500) + b(rr(42, 20, 112, 94, 16), mt, { hi: '#dfe8fb', sh, sx: -10, sy: -8 }) +
      b(rr(56, 32, 90, 58, 12), scr, { hi: null, sh: '#1d4d52', sx: 6, sy: 6 }) + s('M78 44H96V50H102V66H96V72H78V66H72V50H78Z', on) + s('M116 44H130V50H136V66H130V72H116V66H110V50H116Z', on) + s('M86 52H98V64H86ZM123 52H133V64H123Z', scr) + s('M88 53h5v5h-5ZM125 53h4v4h-4Z', '#e8fff0') + s('M86 78H92V82H122V78H128V74H134V80H128V85H122V88H92V85H86Z', on) +
      s('M62 40H72L62 54ZM76 38H80L62 64V59Z', '#fff', .3) + l('M70 98V106M80 98V106M90 98V106M100 98V106', K, 4.500) + p(el(122, 102, 5), GOLD, 4) + p(el(138, 102, 5), rd, 4),
    front: chain('M62 118Q70 148 98 150Q128 148 136 118', 9) + b('M86 146H112V166Q98 176 86 166Z', GOLD, { hi: '#fff3b0', w: 5 }) + dollar(99, 157, .72) +
      // vending slot
      b(rr(62, 176, 60, 32, 6), '#1f1a36', { hi: null, sh: null }) + g('translate(92 194)', b('M-13 -10Q0 -5 13 -10L16 14H-16Z', '#dff6ff', { w: 4, hi: '#fff', sh: '#a9c8e8', sx: -4 }), leaf(0, 11, .5, 0)) + s('M64 178H120V184H64Z', '#4c4478') + p(rr(62, 176, 60, 32, 6), 'none', 5) + p('M58 206H126L130 216H54Z', rd, 5) + p(rr(130, 180, 14, 20, 3), '#ffe27a', 4) + l('M137 185V194', K, 4) +
      coil('M152 146Q186 148 178 112') + g('translate(180 70) rotate(10) scale(1.12)', b('M-15 -14Q0 -8 15 -14L18 16H-18Z', '#dff6ff', { w: 4.500, hi: '#fff', sh: '#a9c8e8', sx: -4 }), leaf(0, 6, .6, 0)) + claw(176, 104, 6, .88) };
};
// ===================================================================== BUILD
const RIVALS = {};
const put = (id, w, h, fn) => { U = id; N = 0; RIVALS[id] = { w, h, svg: fn() }; };
for (const id of Object.keys(B)) { const [w, h] = id === 'rival' ? [200, 260] : [260, 300]; put(id, w, h, () => B[id](false)); put(id + '_mad', w, h, () => B[id](true)); }
for (const id of Object.keys(C)) {
  put(id, 200, 260, () => { const c = C[id](), k = c.fit || 1; return g(`translate(${100 + (c.dx || 0)} 250) scale(${k}) translate(-100 -250)`, c.back, c.body, c.head, c.front); });
  put(id + '_head', 100, 100, () => { const { icon: [x, y, k], body, head } = C[id](); return clip('M0 0H100V100H0Z', g(`translate(50 50) scale(${k}) translate(${-x} ${-y})`, body, head)); });
}
export const RIVALS_ART = RIVALS;
