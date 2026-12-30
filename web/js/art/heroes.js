// Jay, his gear, the beat cop and Pablo. Everything Jay wears is drawn from one shared rig so overlays line up exactly.
const K = '#1d1030';
let OW = 5.5, PRE = '', N = 0;
const cid = () => `${PRE}_c${N++}`;
const J = 'stroke-linejoin="round" stroke-linecap="round"';
const p = (d, fill, w = OW) => `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${w}" ${J}/>`;
const f = (d, fill, o = 1) => `<path d="${d}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const l = (d, col = K, w = OW, o = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" ${J}${o < 1 ? ` opacity="${o}"` : ''}/>`;
const e = (x, y, rx, ry, fill, w = 0, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w ? ` stroke="${K}" stroke-width="${w}"` : ''}${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
const g = (t, s) => `<g transform="${t}">${s}</g>`;
// closed shape: flat fill, clipped inner shading, outline on top. `open` = stroke path if the outline should not close.
const sh = (d, base, inner = '', w = OW, open = d) => {
  const c = cid();
  return `<clipPath id="${c}"><path d="${d}"/></clipPath><path d="${d}" fill="${base}"/><g clip-path="url(#${c})">${inner}</g>${w ? l(open, K, w) : ''}`;
};
// rounded tube with outline and a crisp crescent of shade on the lower right
const tube = (d, w, base, shade, off = .13, ow = OW) => (ow ? l(d, K, w + ow * 2) : '') + l(d, shade, w) + g(`translate(${-w * off} ${-w * off})`, l(d, base, w * (1 - off * 2.2)));

// several tubes fused into one silhouette (hands): one outline, one shade pass, one light pass
const union = (list, c, ow = OW, off = 2.2) => list.map(([d, w]) => l(d, K, w + ow * 2)).join('') + list.map(([d, w]) => l(d, c.s, w)).join('') +
  g(`translate(${-off * .55} ${-off * .55})`, list.map(([d, w]) => l(d, c.b, w - off)).join(''));

let SK = { b: '#ae693d', s: '#854829', h: '#d08f58' };
const HAIR = { b: '#54301f', s: '#38200f', h: '#7d4c30' };
const HOOD0 = { b: '#ffbc1f', s: '#e58a10', h: '#ffdc66', r: '#d97a0c', d: '#b8620a' };
const JOG = { b: '#3a324c', s: '#262035', h: '#554a6c' };
const CAP = { b: '#332c42', s: '#1f1a2b', h: '#5a4f73', u: '#ffc21a' };

/* ---------------------------------------------------------------- head */
const FACE = 'M66 50 C64 82 66 101 80 112 C89 120 103 124 114 124 C127 124 138 117 143 106 C147 97 147 89 146 80 C145 72 145 64 143 54 Z';
const LOCS_L = [['M56 60 C40 74 42 94 33 110', 11.5], ['M70 74 C66 100 72 120 66 137', 11], ['M60 62 C46 82 54 104 47 128', 12.5]];
const LOCS_R = [['M142 62 C158 78 152 96 158 112', 11], ['M138 84 C148 98 143 110 146 123', 10]];
const loc = ([d, w], c = HAIR) => tube(d, w, c.b, c.s, .16, 3.6) + `<path d="${d}" fill="none" stroke="${c.s}" stroke-width="${w * .7}" stroke-dasharray="2.200 8.500" stroke-dashoffset="-16"/>` + g('translate(-2.600 -1)', `<path d="${d}" fill="none" stroke="${c.h}" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="5 5.700" stroke-dashoffset="-20"/>`);
const under = list => list.map(([d, w]) => l(d, K, w + OW * 2)).join('');
const bead = (x, y, r = 0) => `<rect x="${x - 7}" y="${y - 3.5}" width="14" height="7" rx="2.500" fill="#ffc21a" stroke="${K}" stroke-width="3" transform="rotate(${r} ${x} ${y})"/>`;
const locsBack = c => under(LOCS_R) + LOCS_R.map(x => loc(x, c)).join('');
const locsSide = (c, list = LOCS_L) => under(list) + list.map(x => loc(x, c)).join('') + bead(49.5, 112, 4);
const NEAR_LOCS = LOCS_L.slice(1), locOuter = () => under([LOCS_L[0]]) + loc(LOCS_L[0]); // a raised arm passes in front of the outermost loc
const ear = (s = SK) => sh('M78 79 C68 71 58 78 60 89 C61 100 70 104 78 99 Z', s.b, f('M58 92 C66 98 72 98 80 94 L80 106 L58 106 Z', s.s), OW * .9, 'M78 79 C68 71 58 78 60 89 C61 100 70 104 78 99') + l('M74 85 C68 82 65 88 69 93', s.s, 3.2) +
  e(67, 102, 4.8, 4.8, '#ffc21a', 3) + e(65.8, 100.6, 1.6, 1.6, '#fffbe6');

const EYE_L = [101, 85.5], EYE_R = [130, 84.5];
// k = how far the upper lid drops (0 wide open .. 1 closed)
const eye = ([x, y], rx, ry, { px = 2.5, py = 1, r = 7.4, k = .22, tilt = 0 } = {}) => {
  const c = cid(), ly = y - ry + ry * 2 * k, d = `M${x - rx} ${y} A${rx} ${ry} 0 1 1 ${x + rx} ${y} A${rx} ${ry} 0 1 1 ${x - rx} ${y} Z`;
  const lidD = `M${x - rx - 4} ${ly - tilt + 2} Q${x} ${ly - 4} ${x + rx + 4} ${ly + tilt + 2}`;
  return `<clipPath id="${c}"><path d="${d}"/></clipPath><g clip-path="url(#${c})">` + f(d, '#fff') + f(`M${x - rx} ${y - ry} h${rx * 2} v${ry * 2 * k + 3} h${-rx * 2} Z`, '#cfcbe6') +
    e(x + px, y + py, r, r * 1.12, '#5a2c17') + e(x + px, y + py + .5, r * .62, r * .7, '#140809') + f(`M${x + px - r * .7} ${y + py + r * .5} Q${x + px} ${y + py + r * 1.2} ${x + px + r * .7} ${y + py + r * .5} Q${x + px} ${y + py + r * .9} ${x + px - r * .7} ${y + py + r * .5} Z`, '#a5633a') +
    e(x + px - r * .34, y + py - r * .4, r * .38, r * .4, '#fff') + e(x + px + r * .42, y + py + r * .38, r * .18, r * .18, '#fff') +
    (k > 0 ? f(lidD + ` V${y - ry - 6} H${x - rx - 4} Z`, SK.s) + l(lidD, K, 3.4) : '') + `</g>` + l(d, K, 3);
};
const shut = ([x, y], rx, dir = -1, w = 5) => l(`M${x - rx} ${y + 2 - dir * 2} Q${x} ${y + dir * 13} ${x + rx} ${y + 2 - dir * 2}`, K, w);
const LIP = 'M104 104 C113 109 126 107 136 97';
const teethD = 'M104 104 C113 109 126 107 136 97 C137 101 136 104 134 106 C126 112 114 113 107 109.500 Z';
const smirk = l('M134.500 95.500 C137 95.500 138.800 97 139 99', K, 3.6);
const MOUTHS = {
  grin: () => sh('M104 104 C113 109 126 107 136 97 C137.500 105 132 112 123 114 C114 115.500 107 111 104 104 Z', '#fff', f('M100 108 C114 115 128 112 140 100 L140 120 L100 120 Z', '#d6d3ea'), 4) + smirk,
  open: () => sh('M103 102 C113 108 126 106 137 96 C140 108 134 119 123 120.500 C112 121.500 105 113 103 102 Z', '#6b1330', e(122, 120, 10, 6.5, '#ff6f86') + f(teethD, '#fff') + l('M104 103 C113 108 126 106 136 96', '#fff', 5), 4) + smirk
};
Object.assign(MOUTHS, {
  yell: () => sh('M107 106 C108 100 130 98 133 104 C137 116 130 125 121 125 C112 125 105 116 107 106 Z', '#6b1330', e(121, 125, 9, 7, '#ff6f86') + f('M104 98 H136 V105.500 C126 108 116 108 104 108 Z', '#fff'), 4),
  frown: () => l('M107 114 C112 105 126 103 134 108', K, 4.6) + l('M114 119 C118 117 122 116.500 126 117', SK.s, 3),
  wobble: () => l('M106 110 C109 105 112 105 115 109 C118 113 121 112 123.500 108 C126 104 129 104 133 107', K, 4.4)
});
const nose = (s = SK) => f('M115.500 89 C122 89 126 94 125 98 C124 102 113 102 110.500 98.500 C109.500 96 113 95.500 114.500 92 Z', s.s) + f('M116 88.500 C121.500 88.500 125 92 124 95.500 C123 98.500 115 99 112 97 C111.500 95 114.500 94.500 115 92 Z', s.b) + e(119.500, 92.500, 2.8, 2.1, s.h, 0, 20);
const goatee = c => f('M109 119 C109 115.500 114 117.500 119 117.500 C124 117.500 129 114 129.500 117 C130 123 125 128.500 118.500 128.500 C112.500 128.500 109 124 109 119 Z', c || '#331c11');
const EXPR = {
  idle: { eyes: () => eye(EYE_L, 12, 13.5, { k: .15, tilt: 2, px: 2.4 }) + eye(EYE_R, 9.8, 12.8, { px: 1.2, r: 6.8, k: .13, tilt: -2 }), brows: 'M89 71 C95 65 104 65 111 70|M121 67 C126 61 134 61 139 66', mouth: 'grin' },
  blink: { eyes: () => shut([101, 86], 12, 1) + shut([130, 85], 10, 1), brows: 'M89 73 C95 68 104 68 111 72|M123 68 C128 63 136 63 141 67', mouth: 'grin' },
  sell: { eyes: () => shut([101, 88], 12) + eye(EYE_R, 10, 13.5, { px: 1.2, r: 7, k: .05 }), brows: 'M89 75 C95 70 104 70 111 74|M121 66 C126 59 134 59 139 64', mouth: 'open' },
  cheer: { eyes: () => shut([101, 89], 12.5, -1, 5.4) + shut([130, 88], 10.5, -1, 5.4), brows: 'M89 71 C95 64 104 64 111 69|M121 67 C126 61 134 61 139 66', mouth: 'open' },
  shock: { eyes: () => eye([100, 85], 14, 16, { k: 0, r: 4.6, px: 1 }) + eye([131, 84], 11, 15, { k: 0, r: 4.2, px: 1 }), brows: 'M86 66 C92 58 102 57 109 62|M122 60 C127 55 135 55 140 60', mouth: 'yell' },
  sad: { eyes: () => eye([101, 88], 12, 12.5, { k: .26, tilt: -4, py: 2.5, px: 1 }) + eye([130, 87], 9.8, 12, { k: .26, tilt: 4, py: 2.5, px: .5, r: 6.8 }) + sh('M88 101 C94 108 94 114 88 115 C82 115 81 108 88 101 Z', '#8fe6ff', e(91, 112, 4, 3, '#35b6e8') + e(86.500, 109, 1.3, 1.8, '#fff'), 3), brows: 'M88 77 C94 73 102 69 110 68|M122 67 C129 68 135 71 140 75', mouth: 'frown' },
  soot: { eyes: () => eye([100, 86], 13, 14, { k: 0, r: 5, px: 1 }) + eye([130, 85], 10.5, 13.5, { k: .3, tilt: 1, r: 4.6, px: 1 }), brows: 'M89 69 L98 66 M103 66 L108 68|M124 66 L139 68', mouth: 'wobble' }
};
const faceBase = (s = SK) => sh(FACE, s.b, f('M56 50 L150 50 L150 72 C120 66 90 68 58 78 Z', s.s) + f('M150 84 C146 104 128 116 100 114 C86 113 72 104 64 92 L60 130 L150 130 Z', s.s) + e(92, 104.5, 7, 3.6, s.h, 0, -8), OW);
const features = x => { const q = EXPR[x]; return goatee() + q.eyes() + nose() + g('translate(-1.500 1.500)', MOUTHS[q.mouth]()) + q.brows.split('|').map(d => l(d, '#2a160c', 5.6)).join(''); };

/* hats sit on one shared band line so any face item tucks under any hat */
const CROWN_LOGO = (x, y, k, c = '#ffc21a') => g(`translate(${x} ${y}) rotate(4) scale(${k})`, `<path d="M-14 9 L-16 -7 L-7 0 L0 -11 L7 0 L16 -7 L14 9 Z" fill="${c}" stroke="${K}" stroke-width="3.500" ${J}/><path d="M-12 5 L12 5" stroke="#fff3d6" stroke-width="2.500" ${J}/>`);
const DOME = 'M56 66 C52 40 68 20 98 19 C128 18 146 34 147 58 C120 54 86 56 56 66 Z';
const TILT = 'rotate(-7 76 62) translate(0 -1)';
const cap = (c = CAP, logo = CROWN_LOGO(118, 39, 1.05)) => g(TILT,
  sh(DOME, c.b, f('M50 70 C60 54 100 48 150 52 L150 70 Z', c.s) + f('M150 20 C136 30 138 48 142 60 L160 60 Z', c.s) + l('M92 18 C84 30 82 44 84 58', c.s, 3) + l('M66 44 C69 34 77 28 86 26', c.h, 5)) +
  e(98, 18, 6, 3.8, c.h, 4) + logo +
  sh('M80 63 C96 52 126 46 148 48 C164 50 175 57 174 63 C173 69 158 68 144 67 C122 65 100 66 84 69 C78 69 77 66 80 63 Z', c.b, f('M70 74 C100 58 140 58 180 62 L180 80 L70 80 Z', c.u) + l('M92 59 C112 52 134 50 150 52', c.h, 3)));
// bare head: locs swept from a side part over the crown
const TOP_LOCS_ALL = [['M108 32 C128 28 143 42 145 60', 11.5], ['M102 31 C78 22 60 44 61 68', 12.5], ['M110 33 C122 33 132 40 136 50', 12], ['M102 32 C86 28 72 44 72 63', 12.5], ['M108 34 C118 38 124 44 127 52', 12], ['M102 34 C92 34 83 44 84 57', 12.5], ['M103 35 C98 38 95 44 97 51', 12]];
const hairTop = (c = HAIR, TOP_LOCS = TOP_LOCS_ALL) => g('translate(0 5.500) scale(1 .91)', under(TOP_LOCS) + f('M62 60 C62 36 80 28 104 28 C130 28 142 42 142 60 L112 58 L92 58 L62 64 Z', c.s) + TOP_LOCS.map(x => loc(x, c)).join(''));

const head = (x, { hat = cap(), locs } = {}) => locsBack() + faceBase() + locsSide(HAIR, locs) + ear() + features(x) + hat;
const HEADMASK = near => `<path d="${FACE}" fill="#000" stroke="#000" stroke-width="${OW - 1.2}"/>` + [...near, ...LOCS_R].map(([d, w]) => l(d, '#000', w + OW * 2 - 1.2)).join('');
const SAD = 'translate(3 7) rotate(5 104 124)'; // how far the head droops in jay_sad
const behindHead = (s, near = LOCS_L, tilt = '') => `<mask id="${PRE}_m" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="260"><rect width="200" height="260" fill="#fff"/>${tilt ? g(tilt, HEADMASK(near)) : HEADMASK(near)}</mask><g mask="url(#${PRE}_m)">${s}</g>`;

/* ---------------------------------------------------------------- body */
const TORSO = 'M76 124 C62 128 57 138 57 152 C58 170 59 184 62 198 C84 205 118 205 138 198 C141 184 143 168 143 152 C143 138 138 128 124 124 Z';
const cuff = (d, c, w = 8) => l(d, K, w + OW * 1.9) + l(d, c, w);
const torso = (HOOD = HOOD0) => sh(TORSO, HOOD.b,
  f('M150 120 L128 126 C134 150 132 176 122 206 L150 206 Z', HOOD.s) + f('M56 188 C84 196 116 196 146 188 L146 210 L56 210 Z', HOOD.r) +
  [70, 80, 90, 100, 110, 120, 130].map(x => l(`M${x} 196 L${x} 203`, HOOD.d, 2.5)).join('')) +
  l('M60 189 C84 196 116 196 140 189', K, 3.5) +
  sh('M74 187 C76 176 81 168 87 164 L117 164 C123 168 126 177 127 187 C111 191 91 191 74 187 Z', HOOD.b, f('M112 160 C118 170 120 180 118 194 L132 194 L130 160 Z', HOOD.s) + l('M84 173 C86 170 88 168 90 168', HOOD.h, 3.5), 4);
// hood roll, black tee and drawstrings: drawn after the arms so shoulders tuck underneath
const collar = (HOOD = HOOD0, strings = 1) => sh('M58 132 C60 118 84 114 104 114 C126 114 144 120 146 132 C138 145 122 149 104 149 C86 149 68 145 58 132 Z', HOOD.b, f('M54 132 C76 145 126 146 150 128 L150 156 L54 156 Z', HOOD.s) + l('M66 133 C70 137 76 139 81 140.500', HOOD.h, 4), 5) +
  p('M86 124 C92 140 122 140 128 124 Z', '#2b2438', 4) + (strings ?
  tube('M92 146 C91 152 91 156 92 161', 4, '#fff', '#d0d0e8', .13, 3.4) + tube('M117 146 C119 150 119.500 153 119 157', 4, '#fff', '#d0d0e8', .13, 3.4) : '');
// d runs shoulder top -> wrist -> armpit. Every arm is shoulder joint -> elbow -> wrist with about 32 + 26 units of bone.
const ARMS = {
  idleL: { d: 'M74 128 C53 132 40 154 38 183 L62 187 C64 171 69 161 76 152', sd: 'M80 140 C62 150 56 168 54 192 L80 192 Z', hl: 'M50 154 C47 161 45 167 44.500 173', cuff: 'M41 186 L59 189', q: ['M48 140 Q64 140 80 152', 'M40 158 Q54 158 70 168', 'M36 172 Q50 173 66 180'] },
  idleR: { d: 'M126 128 C146 126 170 138 180 154 C184 161 181 167 176 172 L158 191 L141 175.500 L153 163 C150 158 142 153 133 151', sd: 'M186 150 C180 166 164 176 150 184 L160 196 L190 176 Z M128 144 C140 146 152 152 158 162 L148 172 L124 156 Z', hl: 'M143 136 C151 138 159 142 165 147.500', cuff: 'M156.500 191 L143 178.500', q: ['M150 128 Q142 142 136 154', 'M170 138 Q158 148 152 162', 'M184 166 Q168 166 154 160', 'M172 180 Q162 174 148 168'] },
  sellR: { d: 'M126 128 C141 130 149 141 151 156 L160 152 L169 172 L147 182 C135 187 126 182 123 172 C121 165 120 158 119 151', sd: 'M112 168 C130 178 150 172 172 160 L176 180 L140 194 L112 184 Z', hl: 'M137 137 C141 141 143 146 144.500 151', cuff: 'M160.500 154.500 L167.500 170', q: ['M150 140 Q134 144 118 156', 'M152 158 Q138 164 122 172', 'M152 154 Q156 168 150 186'] },
  cheerL: { d: 'M74 128 C64 131 55 131 49 127 C44 122 40 114 37 105 L14.500 110 C16 129 24 147 38 155 C49 161 62 163 74 162', sd: 'M14 130 C26 146 44 154 74 161 L74 170 L20 170 Z', hl: 'M31 117 C33 125 37 131 42 135', cuff: 'M16.500 108.500 L35 104.500', q: ['M16 130 Q32 130 46 122', 'M28 150 Q38 142 48 128', 'M52 164 Q52 148 60 128'] },
  cheerR: { d: 'M126 128 C136 131 145 131 151 127 C156 122 160 114 163 105 L185.500 110 C184 129 176 147 162 155 C151 161 138 163 126 162', sd: 'M186 104 C180 130 164 150 126 161 L126 170 L190 170 Z', hl: 'M168 116 C166 124 162 130 157 134', cuff: 'M183.500 108.500 L165 104.500', q: ['M184 130 Q168 130 154 122', 'M172 150 Q162 142 152 128', 'M148 164 Q148 148 140 128'] },
  downR: { d: 'M126 128 C147 132 160 154 162 183 L138 187 C136 171 131 161 124 152', sd: 'M152 140 C155 156 152 172 146 192 L172 192 L168 140 Z', hl: 'M139 142 C143 148 146 154 147.500 160', cuff: 'M141 189 L159 186', q: ['M152 140 Q136 140 120 152', 'M160 158 Q146 158 130 168', 'M164 172 Q150 173 134 180'] }
};
const arm = (k, s = HOOD0) => { const a = ARMS[k]; return sh(a.d + ' Z', s.b, f(a.sd, s.s) + (s.quilt ? a.q.map(d => l(d, K, 3.2)).join('') : '') + l(a.hl, s.h, s.shine || 4) + (s.shine ? l(a.hl, '#fffbe6', 2) : ''), OW, a.d) + cuff(a.cuff, s.r, s.cw || 8); };
const HO = 4.6; // hand outline
// Every hand is palm + four fingers + thumb. Viewer's-left hands as drawn; mirror for the other side.
const HANDS = {
  // hanging from the wrist (origin), fingers down, thumb on the body's front side
  down: (c = SK) => union(DOWN, c, HO) + l('M-4.900 14 V20 M-.1 14.500 V21.500 M4.500 14 V20', K, 2.1) + tube(DOWN_THUMB, 6.4, c.b, c.s, .13, 3.4),
  // resting on the hip: wrist = origin, fingers point left across the hip, thumb tucked behind
  hip: (c = SK) => union([['M0 0 L-7 0', 18], ['M-8 -6.800 L-15.500 -6.500', 5.8], ['M-8 -2.200 L-19 -2', 5.8], ['M-8 2.500 L-19 2.700', 5.8], ['M-8 7 L-15.500 7', 5.8]], c, HO) + l('M-13 -4.300 H-20 M-13 .3 H-21.500 M-13 4.900 H-20', K, 2.1),
  // raised, palm to us: origin = palm centre, thumb towards the head
  open: (c = SK) => union(OPEN, c, HO) + l('M-6 5 C-2 8 3 7 6 2', c.s, 2.6)
};
const DOWN = [['M-.5 0 L-.5 8', 18], ['M-7.300 9 L-7 16.500', 5.8], ['M-2.600 9 L-2.400 19.500', 5.8], ['M2.200 9 L2.200 19.500', 5.8], ['M6.700 9 L6.500 16', 5.8]], DOWN_THUMB = 'M7.500 0 C12.500 3 13.500 7 11.500 12';
const OPEN = [['M-1 2 L1 2', 19], ['M-6.500 -3 L-10.500 -12.500', 6.4], ['M-2.500 -5 L-4 -18', 6.4], ['M2 -5 L3 -18.500', 6.4], ['M6 -3 L9.500 -14.500', 6.4], ['M5 6 L15 -.5', 6.8]];
const nug = (x, y, r, b = '#5fd43a', s = '#2f9e2f') => sh(`M${x - r} ${y + r * .3} C${x - r * 1.2} ${y - r * .5} ${x - r * .4} ${y - r * 1.2} ${x} ${y - r} C${x + r * .7} ${y - r * 1.2} ${x + r * 1.3} ${y - r * .3} ${x + r} ${y + r * .3} C${x + r} ${y + r} ${x - r * .8} ${y + r * 1.1} ${x - r} ${y + r * .3} Z`, b, e(x + r * .6, y + r * .7, r, r * .8, s) + e(x - r * .3, y - r * .4, r * .25, r * .2, '#c9ff8f'), 2.6);
const baggie = () => sh('M-15 -18 L15 -18 C16 -6 16 8 15 17 C6 20 -6 20 -15 17 C-16 8 -16 -6 -15 -18 Z', '#dff4ff', nug(6, 0, 6) + nug(-6, 1, 6.5) + nug(-7, 12, 6.5) + nug(6, 12, 7) + f('M15 -20 L10 -8 L10 22 L20 22 L20 -20 Z', '#9ecbe8', .55) + l('M-10.500 -8 L-10.500 10', '#fff', 3), 4.6) + sh('M-16 -20 L16 -20 L16 -12 L-16 -12 Z', '#ff3d9a', f('M-20 -15 H20 V-10 H-20 Z', '#c21f74'), 4);
const FOOT_R = 121, FOOT_L = 72; // sole centres of both feet, shared by every shoe
const legs = () => {
  const leg = (dx) => g(`translate(${dx} 0)`, sh('M-15 192 C-16 208 -17 222 -15 234 L11 234 C14 222 15 208 15 192 Z', JOG.b, f('M5 190 C8 205 6 220 2 236 L20 236 L20 190 Z', JOG.s) + f('M-20 192 H20 V203 C6 208 -8 208 -20 203 Z', JOG.s) + l('M-8.500 196 C-10 210 -10 222 -9 234', '#ffc21a', 5)));
  return leg(77.5) + leg(122.5);
};
const SHOE = 'M-17 -25 C-10 -21 2 -21 9 -25 C12 -17 22 -15 27 -10 C31 -6 31 0 30 0 L-19 0 C-22 -8 -21 -18 -17 -25 Z';
const shoe = (x) => g(`translate(${x} 249)`, sh(SHOE, '#ffffff', f('M14 -26 L8 -8 L34 -8 L34 4 L-24 4 L-24 -8 L0 -8 Z', '#cdcfe8') + f('M-14 -26 C-6 -20 4 -20 12 -26 L12 -20 C4 -15 -8 -15 -18 -20 Z', '#cdcfe8') + f('M-24 -7 H34 V2 H-24 Z', '#fff') + f('M-24 -3 H34 V4 H-24 Z', '#cdcfe8') + f('M-20 -19 L-10 -17 L-12 -8 L-24 -8 Z', '#ffc21a')) + l('M-18 -7.500 L28 -7.500', K, 3) + l('M4 -19 L9 -15.500 M0 -15.500 L5 -12', K, 2.6));
const shoes = () => shoe(FOOT_R) + shoe(FOOT_L);

const flip = s => g('translate(200 0) scale(-1 1)', s);
const HAND_L = 'translate(49 190) rotate(4)', HAND_UP = 'translate(22.500 91) rotate(-5)';
// Bag held up like a phone: palm behind it, thumb over the near edge, four fingertips curling round the far edge.
const sellBag = 'translate(172 140) rotate(5)';
const bagPalm = (c = SK) => union([['M-6 26 L-4 17', 17], ['M-8 18 L8 14', 15]], c, HO);
const bagGrip = (c = SK) => [-4.500, 1, 6.500, 11.500].map((y, i) => tube(`M${[16.5, 17.5, 17.5, 16][i]} ${y} L10 ${y + .5}`, 5.6, c.b, c.s, .13, 3)).join('') + tube('M-13 17 C-16 10 -14 4 -9 -1', 7, c.b, c.s, .13, 3.6);
const POSE = {
  idle: st => g(HAND_L, HANDS.down()) + arm('idleL', st) + g('translate(145 186) rotate(-24)', HANDS.hip()) + arm('idleR', st),
  sell: st => g(HAND_L, HANDS.down()) + arm('idleL', st) + g(sellBag, bagPalm() + g('translate(0 -8)', baggie()) + bagGrip()) + arm('sellR', st),
  cheer: st => g(HAND_UP, HANDS.open()) + arm('cheerL', st) + flip(g(HAND_UP, HANDS.open())) + arm('cheerR', st),
  down: st => g(HAND_L, HANDS.down()) + arm('idleL', st) + flip(g(HAND_L, HANDS.down())) + arm('downR', st)
};
const body = (pose, h) => legs() + shoes() + torso(h) + pose + collar(h);
POSE.blink = POSE.idle;

/* ---------------------------------------------------------------- hats (all share TILT and the cap's band line) */
const dollar = (x, y, k, c = K) => g(`translate(${x} ${y}) scale(${k})`, l('M5 -5 C3 -8 -5 -8 -5 -3.500 C-5 1 5 -1 5 3.500 C5 8 -4 8 -6 5 M0 -10 L0 10', c, 3));
const spark = (x, y, r, c = '#fff') => f(`M${x} ${y - r} Q${x + r * .16} ${y - r * .16} ${x + r} ${y} Q${x + r * .16} ${y + r * .16} ${x} ${y + r} Q${x - r * .16} ${y + r * .16} ${x - r} ${y} Q${x - r * .16} ${y - r * .16} ${x} ${y - r} Z`, c);
const HATS = {
  cap: () => cap({ b: '#ff4545', s: '#c01f3a', h: '#ff9a8c', u: '#fff3d6' }, CROWN_LOGO(118, 38, 1.15)),
  beanie: () => g(TILT, sh('M52 62 C46 36 68 18 101 18 C134 18 154 36 150 62 Z', '#35b845', f('M124 8 C136 26 140 44 138 66 L160 66 L160 8 Z', '#1f8436') + [66, 82, 98, 114, 130].map((x, i) => l(`M${100 + (x - 98) * .5} 18 C${x - 2} 26 ${x} 40 ${x} 60`, '#1f8436', 3)).join('') + l('M62 44 C65 35 72 29 80 25', '#8df07c', 5)) +
    sh('M90 17 C87 12 90 8 94 8.500 C97 5 104 5 107 8.500 C112 8 115 13 112 17 C114 22 109 25 105 23.500 C101 26 96 26 94 23 C90 24 88 21 90 17 Z', '#fff3d6', e(108, 22, 11, 7, '#dcc49b'), 4.6) +
    sh('M50 54 C76 46 124 44 151 50 C156 52 157 66 152 69 C126 62 78 64 53 74 C46 72 45 57 50 54 Z', '#5fd43a', f('M40 68 C80 56 124 56 160 64 L160 80 L40 80 Z', '#35a92f') + [60, 72, 84, 130, 142].map(x => l(`M${x} 48 L${x} 72`, '#2b8f2b', 2.6)).join('')) +
    e(107, 52, 15, 15, '#ffc21a', OW * .9) + `<path d="M97 60 A13 13 0 0 0 119 57" fill="none" stroke="#e08a12" stroke-width="3.500" stroke-linecap="round"/>` + dollar(107, 52, .9)),
  durag: () => l('M58 58 C44 62 34 72 18 72', K, 9 + OW * 2) + l('M58 60 C46 72 42 88 26 98', K, 9 + OW * 2) + l('M58 58 C44 62 34 72 18 72', '#5a1fb0', 9) + l('M58 60 C46 72 42 88 26 98', '#8a3ff0', 9) + l('M52 63 C44 73 38 84 28 92', '#b98aff', 2.6) + g(TILT,
    sh('M52 66 C46 32 68 16 100 16 C134 16 153 34 150 66 C124 56 84 58 52 66 Z', '#8a3ff0', f('M130 12 C140 28 142 46 140 70 L160 70 L160 12 Z', '#5a1fb0') + l('M104 16 C112 28 114 42 113 58', '#5a1fb0', 3.5) + l('M90 17 C76 28 70 42 68 60 M126 22 C132 34 134 46 133 58', '#6d2bd0', 3) + l('M62 44 C65 34 72 27 80 23', '#c9a2ff', 5.5)) +
    sh('M50 62 C80 50 124 48 151 56 L151 69 C124 60 80 62 52 74 Z', '#a665ff', f('M40 72 C80 58 124 56 160 66 L160 80 L40 80 Z', '#6d2bd0'), OW) + p('M60 57 C52 56 47 62 50 69 C54 74 62 73 65 67 C67 62 65 58 60 57 Z', '#8a3ff0', 4)),
  cone: () => g(TILT, sh('M56 60 C64 46 74 38 82 24 C85 19 86 15 88 12 C91 7 111 7 114 12 C116 15 118 19 121 24 C129 38 140 46 148 60 Z', '#ff7a1a', f('M68 24 C84 31 118 31 134 24 L144 36 C120 45 82 45 58 36 Z M52 50 C80 59 124 59 154 50 L156 66 L48 66 Z', '#fff') + f('M112 4 C115 24 122 44 128 66 L170 66 L134 4 Z', '#7a2140', .32) + l('M92 14 L88 21 M79 38 L74 44', '#ffd0a6', 4.5)) +
    sh('M43 57 C76 64 128 62 158 52 L163 66 C128 77 76 79 41 73 Z', '#4a4163', f('M30 69 C76 75 128 73 174 60 L174 90 L30 90 Z', '#2b2440') + l('M52 63.500 C64 65.500 78 66 92 65.500', '#8579a8', 3.5))),
  crown: () => g(TILT, sh('M50 60 L43 26 L66 41 L79 17 L100 39 L122 18 L134 41 L158 29 L151 60 Z', '#ffc21a', f('M122 10 L133 40 L128 66 L170 66 L170 0 Z', '#e08a12') + f('M79 17 L91 46 L100 39 Z M43 26 L54 52 L66 41 Z', '#e08a12') + l('M52 38 L55 50', '#fff3c4', 4)) +
    sh('M50 53 C76 45 124 43 151 49 C156 52 156 65 152 68 C124 60 80 62 52 72 C46 70 46 56 50 53 Z', '#ffd84a', f('M40 66 C80 55 124 53 160 61 L160 82 L40 82 Z', '#e08a12')) +
    e(80, 57, 5, 5, '#35d6ff', 3.6) + e(105, 54, 7, 6.5, '#ff3d9a', 3.6) + e(131, 55, 5, 5, '#5fd43a', 3.6) + e(103, 51.5, 2, 1.6, '#fff') + e(43, 24, 5.5, 5.5, '#ff4545', 4) + e(79, 15, 5.5, 5.5, '#35d6ff', 4) + e(122, 16, 5.5, 5.5, '#ff4545', 4) + e(158, 27, 5.5, 5.5, '#35d6ff', 4))
};

/* ---------------------------------------------------------------- face */
const LENS_L = 'M84 76 C94 73 108 73 116 76 C118 88 113 100 101 100.500 C89 101 83 90 84 76 Z', LENS_R = 'M120.500 76 C128 73 137 72 143 74 C144 86 140 97 131 98 C122 98 119 88 120.500 76 Z';
const TX = s => g('translate(-1.500 1.500)', s);
const FACES = {
  shades: () => l('M66 84 L84 79', K, 6.5) + l('M114 79 Q118 76 122 79', K, 6) + [LENS_L, LENS_R].map((d, i) => sh(d, '#ff8a2b', f(i ? 'M110 88 L150 82 L150 102 L110 102 Z' : 'M78 90 L122 86 L122 104 L78 104 Z', '#ff3d9a') + l(i ? 'M127 77 L122 90' : 'M95 77 L88 93', '#ffe9a8', 4.5) + l(i ? 'M133 77 L127 93' : 'M103 77 L95 97', '#ffe9a8', 2.2), 5)).join('') + l('M84 76 C94 73 108 73 116 76 M120.500 76 C128 73 137 72 143 74', K, 7),
  patch: k => (k ||= 1, l('M67 68 L88 78 M114 77 L143 66', K, 5) + g(`translate(${101 * (1 - k)} ${87 * (1 - k)}) scale(${k})`, sh('M86 76 C94 72 108 72 116 76 C118 90 112 101 101 102 C90 101 84 90 86 76 Z', '#3a324c', f('M112 70 C112 86 106 96 90 98 L100 106 L122 100 L122 70 Z', '#241e33') + l('M91 80 C95 78 99 77.500 103 77.500', '#6b5f8a', 3), 5) + g('translate(101 88) scale(.42)', `<path d="M-14 9 L-16 -7 L-7 0 L0 -11 L7 0 L16 -7 L14 9 Z" fill="#ffc21a"/>`))),
  grill: () => TX(sh('M104.500 104.500 C113 109 126 107 135.500 97.500 C136 101 135 104.500 133 107 C126 112 114 113 108 110 Z', '#ffc21a', f('M100 110 C112 113 126 111 138 101 L138 118 L100 118 Z', '#e08a12') + l('M110 107 L111.500 113 M116 108 L117 113.500 M122.500 107.500 L123.500 113 M128.500 104.500 L130 111', '#8a4b08', 2) + l('M108 107.500 L109 108 M119 108.500 L120 108.500', '#fff', 2), 0) + l(LIP, K, 4)) + spark(129, 104, 7.5) + spark(110, 113, 4),
  skimask: () => { const c = cid(), out = 'M60 72 C74 63 112 60 145 61 C147 72 148 90 144 106 C138 119 128 126.500 114 126.500 C102 126.500 88 122 78 114 C66 114 58 104 57 90 C56 82 57 76 60 72 Z', h1 = 'M86 78 C90 68 108 68 117 72 C126 67 137 68 141 75 C145 86 141 98 133 100 C126 102 121 97 116 99 C108 104 95 104 89 98 C84 93 83 85 86 78 Z', h2 = 'M101 109 C104 101 114 103 121 103 C128 101 135 95 139 99 C142 108 137 121 122 122.500 C108 123 100 117 101 109 Z';
    return `<clipPath id="${c}"><path d="${out} ${h1} ${h2}" clip-rule="evenodd"/></clipPath><path d="${out} ${h1} ${h2}" fill-rule="evenodd" fill="#ff5fae"/><g clip-path="url(#${c})">` + f('M150 60 L150 130 L70 130 L64 112 C90 122 130 122 141 92 C143 80 142 70 141 58 Z', '#d42a80') + [66, 74, 82].map(x => l(`M${x} 66 C${x - 3} 84 ${x} 100 ${x + 8} 116`, '#e8408f', 2.4)).join('') + l('M65 80 C64 88 65 94 68 99', '#ffb3d8', 4) + '</g>' + l(out) + l(h1, K, 7) + l(h2, K, 7) + l(h1, '#fff3d6', 2.4) + l(h2, '#fff3d6', 2.4); },
  laser: (beam = 1) => (beam ? f('M138 80 L200 72 L200 100 L138 92 Z', '#ff4545', .35) + f('M138 82.500 L200 79 L200 93 L138 89.500 Z', '#ff4545', .8) + f('M138 84.500 L200 83.500 L200 88.500 L138 87.500 Z', '#fff') : '') + sh('M58 79 L86 77 L86 93 L59 91 Z', '#4a4163', f('M50 86 L90 86 L90 96 L50 96 Z', '#2b2440') + l('M62 83 L80 81.500', '#7d7199', 2.5), 5) +
    sh('M82 76 C84 69 94 68 114 70 C128 67 142 67 145 72 C149 82 148 94 143 99 C134 104 124 98 117 100 C108 106 90 106 84 100 C79 94 79 84 82 76 Z', '#c9cfe6', f('M150 66 L150 110 L78 110 L78 98 C100 104 136 100 144 66 Z', '#8a90b5') + l('M88 74 C94 72 100 72 106 73', '#fff', 3), 5.5) +
    [['M88 80 C94 76 106 76 112 79 C114 88 110 97 101 98 C91 98 86 90 88 80 Z', 0], ['M121 78 C127 75 136 75 141 77 C143 86 140 94 132 95 C124 95 119 88 121 78 Z', 31]].map(([d, x]) => sh(d, '#ff2f45', e(104 + x, 96, 15, 9, '#b0102f') + e(101 + x * .97, 87, 5, 4.6, '#ffd0c8') + e(101 + x * .97, 87, 2.4, 2.2, '#fff') + l(`M${92 + x} 86 L${95 + x} 80`, '#ffb0a8', 3), 4)).join('') + e(75, 85, 3.2, 3.2, '#5fd43a', 3)
};

/* ---------------------------------------------------------------- neck. icon = closed loop, worn = open U hanging off the hood */
const worn = 'M66 130 C72 150 88 160 102 160 C118 160 136 150 146 122', looped = 'M102 152 C78 152 66 138 66 124 C66 108 82 100 102 100 C122 100 138 108 138 124 C138 138 126 152 102 152 Z';
const dash = (d, col, w, a, o = 0) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-dasharray="${a}" stroke-dashoffset="${o}"/>`;
const PEND = [102, 162];
const NECKS = {
  string: d => tube(d, 4.5, '#f4f1ff', '#bdb8d8', .13, 4) + dash(d, '#ff4545', 4.5, '3.500 9') + g(`translate(${PEND[0]} ${PEND[1]})`, tube('M-2 -1 C-14 -12 -19 0 -3 1', 3.6, '#f4f1ff', '#bdb8d8', .13, 3.4) + tube('M2 -1 C14 -12 19 0 3 1', 3.6, '#f4f1ff', '#bdb8d8', .13, 3.4) + tube('M-2 2 L-7 13', 3.6, '#f4f1ff', '#bdb8d8', .13, 3.4) + tube('M2 2 L8 12', 3.6, '#f4f1ff', '#bdb8d8', .13, 3.4) + l('M-6.500 12 L-7.500 14.500 M7.500 11 L9 13.500', '#35d6ff', 3.8) + e(0, 0, 4.5, 4.5, '#f4f1ff', 3.4)),
  clock: d => tube(d, 5.5, '#8a90b5', '#5d6288', .13, 4.4) + dash(d, '#d4d8ee', 3, '5 5') + g(`translate(${PEND[0]} ${PEND[1] - 1})`, e(0, 0, 19, 19, '#ff4545', OW) + `<path d="M-6 17.500 A18.500 18.500 0 0 0 17 -7" fill="none" stroke="#b81f38" stroke-width="4"/>` + e(0, 0, 13.5, 13.5, '#fffaf0', 3.4) + l('M0 -10 V-8 M0 10 V8 M10 0 H8 M-10 0 H-8', '#ff4545', 2.4) + l('M0 1 L0 -6.500 M0 1 L5.500 3.500', K, 3) + e(0, 1, 2, 2, '#ff4545') + l('M-14.500 -8 C-13 -11 -11 -13 -8 -14.500', '#ffb0a8', 2.8)),
  goldchain: d => tube(d, 10, '#ffd02e', '#d98a0c', .13, 4.6) + dash(d, '#8a4b08', 10, '2.200 6.500') + g('translate(-1.500 -2)', dash(d, '#fff6c9', 3, '3.200 5.500', -3.5)) + g(`translate(${PEND[0]} ${PEND[1] + 3})`, sh('M-12 -9 L12 -9 L15 -2 L0 14 L-15 -2 Z', '#ffc21a', f('M4 -12 L20 -12 L20 4 L0 18 L6 -2 Z', '#e08a12'), 4.4) + f('M-8 -5 L8 -5 L10 -2 L0 9 L-10 -2 Z', '#b8f2ff') + f('M2 -5 L8 -5 L10 -2 L0 9 L4 -2 Z', '#35d6ff') + spark(-6, -4, 6)),
  pretzel: d => tube(d, 4.5, '#ff4545', '#b81f38', .13, 4) + dash(d, '#fff', 4.5, '4 7') + g(`translate(${PEND[0]} ${PEND[1] + 1})`, (() => { const z = 'M-5 13 C-22 6 -21 -14 -9 -13 C1 -12 5 2 10 11 M5 13 C22 6 21 -14 9 -13 C-1 -12 -5 2 -10 11'; return l(z, K, 7 + 8.4) + l(z, '#a85414', 7) + g('translate(-.8 -.9)', l(z, '#d9822b', 4.8)) + [[-15, -5], [-10, -13], [-13, 6], [0, -5], [10, -13], [15, -5], [13, 6], [-4, 5], [5, 5]].map(([x, y]) => `<rect x="${x - 1.4}" y="${y - 1.4}" width="2.800" height="2.800" rx=".6" fill="#fff" transform="rotate(20 ${x} ${y})"/>`).join(''); })()),
  disco: d => tube(d, 5.5, '#d9defa', '#8a90b5', .13, 4.4) + dash(d, '#5d6288', 5.5, '2 5') + g(`translate(${PEND[0]} ${PEND[1] + 1})`, p('M-5 -19 H5 V-13 H-5 Z', '#8a90b5', 3.6) + sh('M-18 0 A18 18 0 1 1 18 0 A18 18 0 1 1 -18 0 Z', '#c8d2ff',
    [[-14, -9, '#fff'], [-5, -9, '#ff9ad0'], [4, -9, '#fff'], [13, -3, '#8a7be0'], [-14, 0, '#8fefff'], [-5, 0, '#fff'], [4, 0, '#b9a8ff'], [-14, 8, '#b9a8ff'], [-5, 9, '#ff3d9a'], [4, 9, '#6f62c4'], [12, 7, '#6f62c4'], [-5, -17, '#8fefff'], [4, -17, '#ffc21a'], [13, -11, '#ff9ad0']].map(([x, y, c]) => f(`M${x - 4} ${y - 4} h8 v8 h-8 Z`, c)).join('') + l('M-18 -4.500 Q0 -1 18 -4.500 M-18 4.500 Q0 9 18 4.500 M-14 -12.500 Q0 -10 14 -12.500 M-14 12.500 Q0 17 14 12.500 M0 -18 V18 M-9 -18 Q-14 0 -9 18 M9 -18 Q14 0 9 18', '#5a5490', 1.6))) + spark(PEND[0] - 12, PEND[1] - 11, 9) + spark(PEND[0] + 15, PEND[1] + 9, 7, '#fff3a8')
};

/* ---------------------------------------------------------------- fits: st = sleeve palette, body(), neck() */
const HOODPATH = 'M58 132 C60 118 84 114 104 114 C126 114 144 120 146 132 C138 145 122 149 104 149 C86 149 68 145 58 132 Z';
const BAG = { b: '#45435c', s: '#2a283b', h: '#a9abc9' }, PUF = { b: '#9a45f5', s: '#6420b8', h: '#d3a6ff', r: '#4a1690', quilt: 1 }, TUX = { b: '#62cdf5', s: '#2f93cc', h: '#c4f1ff', r: '#fff', cw: 6 }, GLD = { b: '#ffd93b', s: '#d18a0e', h: '#fff3b0', r: '#fff', cw: 6, shine: 7 };
const lapel = (c, s) => sh('M78 128 L104 172 L98 184 C84 174 72 158 66 138 Z', c, f('M96 150 L110 178 L92 190 Z', s), 4) + sh('M130 128 L104 172 L110 184 C124 174 136 158 142 138 Z', c, f('M144 128 L128 150 L106 178 L116 190 L150 150 Z', s), 4);
const suit = (c, shirt, front) => sh(TORSO, c.b, f('M150 120 L132 126 C136 150 134 176 126 206 L150 206 Z', c.s) + f('M84 126 L126 126 L104 178 Z', shirt) + front) + l('M104 180 L103 201', K, 4);
const FITS = {
  garbage: { st: HOOD0, body: () => sh('M76 124 C62 128 56 138 55 152 C56 170 57 186 58 199 L66 208 L73 202 L82 210 L90 203 L101 211 L109 203 L119 209 L126 202 L135 207 L142 199 C143 184 145 168 145 152 C145 138 138 128 124 124 Z', BAG.b, f('M150 120 L130 126 C138 150 130 176 122 214 L152 214 Z', BAG.s) + f('M66 214 L76 184 L84 214 Z M96 214 L104 180 L112 214 Z', BAG.s) + l('M66 150 C64 162 68 170 65 182', BAG.h, 5) + l('M80 158 L74 176 M94 162 L92 178', BAG.h, 3) + l('M112 158 C116 168 112 176 116 188', '#6f6d8c', 3.5)) + g('translate(101 181) rotate(-20)', p('M-13 -5 H13 V5 H-13 Z', '#cdd2e8', 3.4) + l('M-7 -5 V5 M6 -5 V5', '#9aa0c0', 2)),
    neck: () => sh(HOODPATH, BAG.b, f('M54 134 C76 147 126 148 150 128 L150 156 L54 156 Z', BAG.s) + l('M72 128 L78 142 M88 132 L90 146 M122 132 L119 146 M134 128 L130 142', K, 3) + l('M64 131 C67 135 70 137 73 138', BAG.h, 4), 5) + p('M86 124 C92 140 122 140 128 124 Z', '#2b2438', 4) + tube('M103 146 C88 134 80 150 101 149', 4.5, '#ff4545', '#b81f38', .13, 3.4) + tube('M105 146 C120 134 128 150 107 149', 4.5, '#ff4545', '#b81f38', .13, 3.4) + e(104, 147.5, 4.5, 4.5, '#ff4545', 3.4) },
  apron: { st: HOOD0, body: () => torso() + sh('M78 142 L130 142 C131 152 134 158 141 162 L143 197 C120 209 82 209 58 198 L58 163 C70 158 77 152 78 142 Z', '#fffaf0', f('M150 140 L128 140 C134 160 130 186 122 212 L150 212 Z', '#d9d2e6') + f('M50 192 C84 203 116 203 150 190 L150 214 L50 214 Z', '#ff4545') + f('M122 198 C130 198 140 196 150 190 L150 214 L120 214 Z', '#b81f38'), 4.8),
    lips: 1, neck: () => collar(HOOD0, 0) + tube('M82 146 L79 134', 5, '#ff4545', '#b81f38', .13, 3.4) + tube('M127 146 L131 133', 5, '#ff4545', '#b81f38', .13, 3.4) },
  puffer: { st: PUF, body: () => sh('M76 124 C62 128 55 137 56 150 C53 158 54 166 57 170 C54 178 55 186 59 189 C57 194 58 200 63 203 C84 208 118 208 137 203 C143 200 144 194 142 189 C146 184 146 176 143 170 C147 164 146 156 144 150 C144 137 138 128 124 124 Z', PUF.b, f('M150 120 L128 126 C136 150 132 176 122 210 L152 210 Z', PUF.s) + ['M54 164 Q100 176 148 164 L148 171 Q100 183 54 171 Z', 'M54 183 Q100 196 148 183 L148 190 Q100 202 54 190 Z'].map(d => f(d, PUF.s)).join('') + l('M54 171 Q100 183 148 171 M54 190 Q100 202 148 190', K, 4) + l('M65 156 Q74 161 84 162 M64 177 Q72 180 80 181', PUF.h, 4.5)) + l('M104 146 L104 206', K, 7) + l('M104 148 L104 204', '#ffc21a', 2.6),
    neck: () => sh('M57 132 C54 124 60 116 72 114 L136 114 C146 116 151 125 147 133 C140 147 122 151 104 151 C86 151 66 147 57 132 Z', PUF.b, f('M50 134 C76 148 126 149 154 128 L150 158 L54 158 Z', PUF.s) + l('M66 131 C72 137 80 140 88 141.500', PUF.h, 4.5), 5) + p('M86 124 C92 140 122 140 128 124 Z', '#2b2438', 4) + sh('M99 146 H109 L108 158 H100 Z', '#ffc21a', f('M105 140 H112 V162 H105 Z', '#e08a12'), 3.4) },
  tux: { st: TUX, body: () => suit(TUX, '#fff', [0, 1, 2, 3].map(i => l(`M94 ${146 + i * 9} q3.500 5 7 0 q3.500 5 7 0 q3.500 5 7 0`, '#b9c4e6', 2.6)).join('')) + lapel('#3a324c', '#231d30') + e(104, 188, 3, 3, '#ffc21a', 2.6) + sh('M122 166 L136 163 L136 168 L123 171 Z', '#ff3d9a', '', 3) + p('M125 165 L128 158 L131 162 L135 157 L136 163 Z', '#ff3d9a', 3),
    neck: () => sh('M66 131 C70 120 88 115 104 115 C122 115 138 120 142 131 L128 142 L104 134 L80 142 Z', '#fff', f('M104 134 L128 142 L150 130 L140 118 Z', '#cdd3ee'), 4.6) + p('M86 122 C92 134 122 134 128 122 Z', SK.s, 4) + sh('M103 141 L84 132 C81 138 81 148 84 154 L103 146 Z', '#ff3d9a', f('M80 146 L104 143 L104 158 L80 158 Z', '#c21f74'), 4) + sh('M105 141 L124 132 C127 138 127 148 124 154 L105 146 Z', '#ff3d9a', f('M104 143 L130 144 L130 158 L104 158 Z', '#c21f74'), 4) + p('M99 138 H109 V149 H99 Z', '#ff3d9a', 4) },
  goldsuit: { st: GLD, body: () => suit(GLD, '#5b2a86', f('M99 146 L109 146 L112 168 L104 178 L96 168 Z', '#35d6ff')) + f('M62 150 L74 146 L70 196 L62 194 Z', '#fff3b0') + f('M64 152 L68 151 L66 194 L63 193 Z', '#fffdf0') + f('M118 176 L128 170 L122 200 L114 201 Z', '#fff3b0', .85) + lapel('#ffc21a', '#c27a08') + e(104, 188, 3.4, 3.4, '#35d6ff', 2.8) + spark(76, 176, 9) + spark(132, 160, 7) + spark(126, 193, 5.5),
    neck: () => sh('M66 131 C70 120 88 115 104 115 C122 115 138 120 142 131 L128 143 L104 134 L80 143 Z', '#8a3ff0', f('M104 134 L128 143 L150 130 L140 118 Z', '#5a1fb0'), 4.6) + p('M86 122 C92 134 122 134 128 122 Z', SK.s, 4) + sh('M97 138 H111 L108 149 H100 Z', '#35d6ff', f('M105 134 H114 V152 H105 Z', '#1a9fd0'), 4) }
};
const lips = () => g('translate(93 166) rotate(-5)', sh('M-19 -1 C-14 -8 -7 -13 -4 -12 C-1.500 -11.500 0 -9.500 0 -9.500 C0 -9.500 1.500 -11.500 4 -12 C7 -13 14 -8 19 -1 C13 9 7 12 0 12 C-7 12 -13 9 -19 -1 Z', '#ff3d5a', f('M-20 2 C-10 8 10 8 20 0 L20 16 L-20 16 Z', '#c01f3a') + l('M-9 5 C-6 7 -4 7.500 -1 7.500', '#ff9db0', 2.6), 4) + l('M-16 -1 C-8 -3 -4 -1 0 0 C4 -1 8 -3 16 -1', K, 3.2));
const fit = (id, pose) => { const q = FITS[id]; const b = q.body() + (q.lips ? lips() : ''), a = POSE[pose](q.st); return behindHead((pose === 'cheer' && id !== 'puffer' ? a + b : b + a) + q.neck(), pose === 'cheer' ? NEAR_LOCS : LOCS_L, pose === 'down' ? SAD : ''); };

/* ---------------------------------------------------------------- feet, local origin = sole centre like shoe() */
const FEET = {
  sock: () => sh('M-19 -38 L11 -38 C11 -28 13 -22 20 -19 C31 -15 34 -8 32 -2 C31 2 28 3 24 3 L-14 3 C-23 3 -24 -6 -21 -16 C-19 -22 -19 -30 -19 -38 Z', '#fff3d6', f('M14 -40 C5 -34 5 -20 14 -12 C20 -8 28 -7 36 -8 L36 6 L-26 6 L-26 -2 C-6 0 16 0 14 -8 C2 -16 2 -30 5 -40 Z', '#dcc49b') + [-34, -25].map(y => f(`M-24 ${y} H16 V${y + 5} H-24 Z`, '#5fd43a')).join('') + f('M-26 -12 C-14 -14 -12 -4 -16 6 L-28 6 Z', '#ff4545') + l('M-13 -17 L-13 -11 M-16 -14 L-10 -14', '#b5985f', 2)) + sh('M22 -15 C28 -16 35 -12 35 -5 C35 1 30 4 25 2 C20 0 18 -12 22 -15 Z', SK.b, f('M18 0 L38 -3 L38 8 L18 8 Z', SK.s) + f('M29 -13 C34 -12 36 -8 36 -5 C33 -4 30 -5 28.500 -7 Z', '#ffd9b8'), 3.6) + l('M17 -14 L20 -11 M16.500 -1 L20 -3', '#b5985f', 2),
  croc: () => sh('M-17 -34 L9 -34 L10 -16 L-18 -16 Z', '#ff3d9a', f('M2 -36 H14 V-12 H2 Z', '#c21f74') + l('M-20 -28 H14', '#fff', 3)) + sh('M-19 -17 C-12 -13 -4 -17 2 -20 C14 -26 32 -16 32 -5 C33 0 32 2 30 2 L-20 2 C-24 -4 -23 -14 -19 -17 Z', '#5fd43a', f('M34 -14 C26 -4 8 -6 -26 -5 L-26 6 L38 6 Z', '#2f9e2f') + l('M4 -18 C10 -20 16 -19 20 -17', '#c9ff8f', 3)) + [[8, -12], [15, -13.5], [22, -11], [12, -7], [19, -7.5]].map(([x, y]) => e(x, y, 1.9, 1.7, K)).join('') + tube('M-18 -14 C-12 -20 -4 -20 1 -16', 4, '#a6f56f', '#5fb83a', .13, 3.2) + e(1, -15, 3, 3, '#ffc21a', 2.6),
  kick: () => sh('M-20 -38 C-12 -35 2 -35 10 -38 C11 -28 14 -22 22 -19 C31 -16 34 -8 33 1 L-21 1 C-24 -10 -22 -26 -20 -38 Z', '#ff2f5e', f('M12 -36 L6 -8 L38 -8 L38 4 L-26 4 L-26 -8 L0 -8 L4 -36 Z', '#b8123f') + f('M12 -24 C14 -16 20 -12 34 -8 L36 -24 Z', '#fff') + f('M20 -20 L16 -10 L36 -6 L36 -20 Z', '#cdcfe8') + f('M-26 -20 C-14 -20 -12 -12 -12 -6 L-26 -6 Z', '#fff') + f('M-26 -7 H38 V4 H-26 Z', '#fff') + f('M-26 -2.500 H38 V4 H-26 Z', '#cdcfe8') + l('M-14 -33 H4', '#ff9db0', 3)) + l('M-21 -7.500 L32 -7.500', K, 3) + l('M4 -29 L11 -27 M5 -23 L13 -20.500 M9 -17 L17 -15', '#fff', 3) + g('translate(-5 -18)', p('M-8 4 C-8 -4 0 -8 9 -9 C8 -6 6 -5 5 -4 C6 -4 6 -2 2 0 C3 1 0 4 -8 4 Z', '#ffc21a', 2.6)) + spark(28, -22, 6),
  skate: () => [-12, 1, 14, 26].map(x => e(x, 4, 5.3, 5.3, '#ff3d9a', 3.4) + e(x, 4, 2, 2, '#fff')).join('') + sh('M-18 -8 H31 L29 1 H-16 Z', '#cfd5f2', f('M-20 -3 H34 V4 H-20 Z', '#8a90b5'), 4) + sh('M-20 -40 C-12 -37 2 -37 9 -40 C10 -30 13 -25 21 -22 C30 -19 33 -12 32 -6 L-21 -6 C-24 -14 -22 -28 -20 -40 Z', '#35d6ff', f('M8 -40 L6 -14 L36 -14 L36 0 L-26 0 L-26 -10 L0 -10 L2 -40 Z', '#1593c4') + f('M-26 -20 C-10 -20 -4 -26 -2 -44 L-26 -44 Z', '#ff3d9a') + l('M-15 -33 L-14 -26', '#ffa6d4', 3) + l('M16 -20 C21 -19 25 -17 27 -14', '#c4f6ff', 3)) + l('M3 -31 L10 -29 M5 -25 L13 -22', '#fff', 3) + p('M-9 -21 L-1 -23 L-4 -17 L3 -18 L-8 -8 L-5 -14 L-11 -13 Z', '#ffe45c', 2.4),
  rocket: () => sh('M-15 -5 L-13 3 L-8 8 L-4 4 L0 10 L5 4 L10 9 L15 3 L20 8 L26 -5 Z', '#ff8a2b', f('M-9 -5 L-7 2 L-3 1 L0 5 L5 1 L9 4 L14 0 L19 2 L21 -5 Z', '#ffe45c'), 3.6) + sh('M-20 -10 L-31 -1 C-31 -12 -27 -20 -20 -25 Z', '#ffc21a', f('M-24 -10 L-34 2 L-20 2 Z', '#e08a12'), 4.4) + sh('M-20 -42 C-12 -39 2 -39 9 -42 C10 -32 14 -27 22 -24 C32 -20 34 -12 33 -4 L-21 -4 C-24 -14 -22 -30 -20 -42 Z', '#ff4545', f('M8 -42 L6 -14 L38 -14 L38 0 L-26 0 L-26 -10 L0 -10 L2 -42 Z', '#b81f38') + f('M-26 -44 H14 V-34 H-26 Z', '#cfd5f2') + f('M4 -44 H14 V-34 H4 Z', '#8a90b5') + f('M-26 -11 H38 V0 H-26 Z', '#cfd5f2') + f('M-26 -7 H38 V0 H-26 Z', '#8a90b5') + l('M18 -21 C23 -20 26 -18 28 -15', '#ffb0a8', 3)) + l('M-21 -34 H9 M-22 -11.500 H32', K, 3) + e(-6, -22, 6.5, 6.5, '#35d6ff', 3.6) + e(-8, -24, 2, 1.8, '#fff') + e(14, -15.500, 1.6, 1.6, '#fff')
};
const pair = k => g(`translate(${FOOT_R} 249)`, FEET[k]()) + g(`translate(${FOOT_L} 249)`, FEET[k]());
const FEET_WORN = { socks: () => g(`translate(${FOOT_L} 249)`, FEET.sock()), crocs: () => pair('croc'), kicks: () => pair('kick'), skates: () => pair('skate'), rockets: () => pair('rocket') };
const FEET_KEY = { socks: 'sock', crocs: 'croc', kicks: 'kick', skates: 'skate', rockets: 'rocket' };

/* ---------------------------------------------------------------- sprites */
export const HEROES = {};
const S = (id, w, h, fn, ow = 5.5) => { PRE = id; N = 0; OW = ow; HEROES[id] = { w, h, svg: fn() }; };
const POSES = ['idle', 'blink', 'sell', 'cheer'];
for (const x of POSES) {
  const up = x === 'cheer', locs = up ? NEAR_LOCS : LOCS_L;
  S(`jay_${x}`, 200, 260, () => (up ? locOuter() : '') + body(POSE[x]()) + head(x, { locs }));
  S(`jay_${x}_nohat`, 200, 260, () => (up ? locOuter() : '') + body(POSE[x]()) + head(x, { hat: hairTop(), locs }));
}
S('jay_shock', 200, 260, () => locOuter() + body(POSE.cheer()) + head('shock', { locs: NEAR_LOCS, hat: hairTop(HAIR, TOP_LOCS_ALL.slice(3)) + g('translate(9 -3) rotate(8 100 40) scale(.93 .9)', cap()) }));
S('jay_sad', 200, 260, () => body(POSE.down()) + g(SAD, head('sad')));
// bare-headed versions take whatever hat is equipped
S('jay_shock_nohat', 200, 260, () => locOuter() + body(POSE.cheer()) + head('shock', { locs: NEAR_LOCS, hat: hairTop() }));
S('jay_sad_nohat', 200, 260, () => body(POSE.down()) + g(SAD, head('sad', { hat: hairTop() })));
const puff = (x, y, r, c = '#8b84a3', h = '#b9b3cf') => sh(`M${x - r} ${y + r * .5} C${x - r * 1.7} ${y - r * .1} ${x - r * 1.1} ${y - r * 1.1} ${x - r * .4} ${y - r * .8} C${x - r * .1} ${y - r * 1.6} ${x + r * 1.1} ${y - r * 1.3} ${x + r * .9} ${y - r * .4} C${x + r * 1.7} ${y - r * .1} ${x + r * 1.4} ${y + r * .8} ${x + r * .7} ${y + r * .7} C${x + r * .3} ${y + r * 1.2} ${x - r * .7} ${y + r * 1.1} ${x - r} ${y + r * .5} Z`, h, e(x + r * .5, y + r * .5, r * 1.1, r * .7, c), 4);
S('jay_soot', 200, 260, () => {
  const H = { b: '#8a6a32', s: '#5e4527', h: '#b08c4a', r: '#4d3823', d: '#35281c' }, B = { b: '#3b2c2c', s: '#241a1f', h: '#5c4848' };
  const UP = [['M80 48 C70 38 64 32 52 30', 11], ['M88 44 C82 32 78 26 74 16', 11.5], ['M126 44 C134 34 138 28 148 24', 11], ['M116 42 C120 30 122 24 124 14', 11.5], ['M102 44 C100 32 102 22 98 12', 12]];
  const out = body(POSE.down(H), H) +
    [FOOT_L, FOOT_R].map(x => g(`translate(${x} 249)`, f(SHOE, '#1d1030', .5))).join('') + p('M68 176 L74 168 L78 175 L84 171 L82 182 L74 185 Z', '#2b2438', 3.4) + p('M108 195 L111 185 L116 190 L121 183 L123 194 Z', '#2b2438', 3.4) +
    under(LOCS_R) + LOCS_R.map(x => loc(x, B)).join('') + faceBase() + under(LOCS_L) + LOCS_L.map(x => loc(x, B)).join('') + ear() +
    under(UP) + UP.map(x => loc(x, B)).join('') + sh('M58 70 C56 48 76 38 104 38 C130 38 148 48 146 68 C134 60 120 62 112 56 C100 64 74 60 58 70 Z', B.b, f('M60 74 C76 58 100 66 112 58 C120 64 134 62 150 72 L150 52 L60 58 Z', B.s) + l('M74 52 C78 48 84 46 90 45', B.h, 3.5)) +
    UP.map(([d]) => { const [x, y] = d.split(' ').slice(-2).map(Number); return e(x, y, 4, 4, '#ff8a2b') + e(x - .5, y - .5, 2, 2, '#ffe45c'); }).join('') +
    // soot smudges, natural skin underneath
    sh(FACE, 'none', f('M70 104 C74 96 82 100 88 98 C96 97 97 106 91 109 C86 114 74 114 70 104 Z M136 90 C141 88 150 92 148 100 C144 108 136 106 135 100 C133 96 133 92 136 90 Z M92 58 C104 62 118 58 128 64 C126 72 116 70 112 74 C104 72 94 74 92 66 Z', '#4b3d47') + l('M80 90 L88 101 M85 88 L91 97', '#4b3d47', 2.6), 0) + features('soot') +
    puff(38, 16, 8) + puff(162, 14, 7) + e(156, 118, 0, 0, '#fff') + g('translate(162 116)', puff(0, 0, 8)) + e(149, 111, 2.6, 2.6, '#b9b3cf', 2.4);
  return out;
});
S('jay_head', 100, 100, () => g('translate(-11.500 2) scale(.61)', head('idle')), 6.6);
S('jay_hide', 200, 260, () => {
  const B = '#d99a55', D = '#a8662c', L = '#f2c184';
  const glow = (x, y, rx, ry) => e(x, y, rx, ry, '#fffbe0') + e(x + 3, y + .5, rx * .56, rx * .6, '#5a2c17') + e(x + 3, y + .5, rx * .32, rx * .36, '#140809') + e(x + .5, y - 2.5, 2.4, 2.4, '#fff');
  return g('translate(-6 1)', shoe(132) + shoe(70)) +
    g('translate(0 -9)', sh('M22 120 L52 102 L182 104 L154 122 Z', L, f('M84 98 L108 98 L96 126 L70 126 Z', '#efe2c4') + f('M130 98 L190 98 L160 126 L118 126 Z', '#e3ac68'), OW) +
    sh('M154 122 L182 104 L184 218 L157 239 Z', D, f('M150 140 L190 120 L190 126 L150 147 Z', '#8d5322') + l('M166 200 L176 192 M165 208 L172 202', '#7a4519', 3), OW) +
    sh('M22 120 L154 122 L157 239 L112 238 L104 233 L96 238 L20 239 Z', B, f('M20 218 L160 212 L160 244 L10 244 Z', '#bd7a38') + f('M138 118 L160 118 L160 244 L142 244 Z', '#bd7a38') + f('M70 118 L96 118 L95 140 L89 137 L84 141 L77 137 L70 140 Z', '#efe2c4') + l('M30 128 L62 128.500', L, 4) + l('M30 146 L30 176', L, 3.5) + l('M124 222 L134 218 M126 229 L138 224', '#8d5322', 3), OW) +
    l('M70 122 L70 139 L77 136.500 L84 140 L89 136.500 L95.500 139 L96 122', '#b79c6c', 2.4) +
    // hand hole
    sh('M50 152 C50 146 54 143 60 143 L122 143 C128 143 132 147 132 153 L132 166 C132 173 128 177 121 177 L60 177 C53 177 50 173 50 166 Z', '#160a24', e(91, 160, 40, 17, '#2f1a3f') + glow(76, 160, 11, 12) + glow(108, 160, 11, 12) + f('M60 140 H124 V151 C112 154 102 151 92 153 C82 151 70 154 60 150 Z', '#160a24') + l('M66 151 C72 149 80 150 86 153 M98 153 C104 150 112 149 118 151', '#7f4628', 3.6), OW) + l('M55 181 L126 181', L, 3) +
    // upside-down "this side up": bar on top, arrows pointing at the floor
    g('translate(62 208)', l('M-20 -17 H20', '#7a2f1a', 4.5) + f('M-13.500 -11 H-6.500 V3 H-1.500 L-10 14 L-18.500 3 H-13.500 Z M6.500 -11 H13.500 V3 H18.500 L10 14 L1.500 3 H6.500 Z', '#7a2f1a')) +
    g('translate(122 200) rotate(-12)', p('M-15 -6 H15 V6 H-15 Z', '#cdd2e8', 3.6) + l('M-9 -5 V5 M9 -5 V5', '#9aa0c0', 2)));
});

for (const id of Object.keys(HATS)) { S(`gear_${id}`, 200, 260, HATS[id]); }
for (const id of Object.keys(FACES)) S(`gear_${id}`, 200, 260, FACES[id]);
// durag tails and laser beams pass behind the raised hands
const hideBy = (m, s) => `<mask id="${PRE}_h" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="260"><rect width="200" height="260" fill="#fff"/>${m}</mask><g mask="url(#${PRE}_h)">${s}</g>`;
const behindHands = s => { const h = g(HAND_UP, OPEN.map(([d, w]) => l(d, '#000', w + HO * 2 - 1)).join('')) + `<path d="${ARMS.cheerL.d}" fill="#000"/>` + l(ARMS.cheerL.cuff, '#000', 17); return hideBy(h + flip(h) + [...NEAR_LOCS, ...LOCS_R].map(([d, w]) => l(d, '#fff', w + OW * 2 - 1)).join(''), s); };
S('gear_durag_cheer', 200, 260, () => behindHands(HATS.durag()));
S('gear_laser_cheer', 200, 260, () => behindHands(FACES.laser()));
// _cheer also dresses jay_shock: big enough for its wide eyes and yelling mouth
S('gear_shades_cheer', 200, 260, () => g('translate(-14.700 -11.400) scale(1.130)', FACES.shades()));
S('gear_patch_cheer', 200, 260, () => FACES.patch(1.14));
S('gear_grill_cheer', 200, 260, () => TX(sh('M103.500 100 C108 96.500 131 94.500 137 96 C141.500 110 134 127.500 121 127.500 C109 127.500 101 112 103.500 100 Z', '#6b1330', e(121, 126, 10, 7, '#ff6f86') +
  f('M98 92 H142 V104.500 C130 109 112 110 98 108 Z', '#ffc21a') + f('M98 105 C112 106.500 130 105.500 142 101 V104.500 C130 109 112 110 98 108 Z', '#e08a12') + l('M111 96 V108 M119.500 95 V108 M128 94 V107', '#8a4b08', 2) + l('M98 108 C112 110 130 109 142 104.500', K, 2.6), 4)) + spark(131, 101, 7.5) + spark(107, 107, 4));
const GRILL_SAD = 'M105 115 C109 103.500 127 100 136 107.500 C138 111 135 114.500 131.500 113.500 C125 110.500 115 113 110 118 C107 119.500 104 118 105 115 Z';
for (const id of Object.keys(NECKS)) S(`gear_${id}`, 200, 260, () => behindHead(NECKS[id](worn)));
for (const id of Object.keys(FITS)) { S(`gear_${id}`, 200, 260, () => fit(id, 'idle')); for (const x of ['sell', 'cheer', 'down']) S(`gear_${id}_${x}`, 200, 260, () => fit(id, x)); }
// tall shoes stand behind the hanging hand; when the arms are up there is no hand to mind
const handMask = () => g(HAND_L, [...DOWN.map(([d, w]) => l(d, '#000', w + HO * 2 - 1)), l(DOWN_THUMB, '#000', 12.4)].join(''));
for (const id of Object.keys(FEET_WORN)) {
  S(`gear_${id}`, 200, 260, () => hideBy(handMask(), FEET_WORN[id]())); S(`gear_${id}_cheer`, 200, 260, FEET_WORN[id]);
  S(`gear_${id}_down`, 200, 260, () => hideBy(handMask() + flip(handMask()), FEET_WORN[id]()));
}
// jay_sad: hats, face items and chains follow the drooping head
for (const id of Object.keys(HATS)) S(`gear_${id}_down`, 200, 260, () => g(SAD, HATS[id]()));
for (const id of Object.keys(FACES)) S(`gear_${id}_down`, 200, 260, () => g(SAD, id === 'grill' ? TX(sh(GRILL_SAD, '#ffc21a', f('M104 121 C112 110 126 107 138 113 L138 124 L104 124 Z', '#e08a12') + l('M112.500 106 L115 115 M119.500 103 L120.500 113 M127 102 L127 112', '#8a4b08', 2), 4)) + spark(129, 107, 6) : FACES[id]()));
for (const id of Object.keys(NECKS)) S(`gear_${id}_down`, 200, 260, () => behindHead(NECKS[id](worn), LOCS_L, SAD));

/* icons: same art, framed and re-weighted for 100x100 */
const at = (cx, cy, k, s) => g(`translate(${50 - cx * k} ${50 - cy * k}) scale(${k})`, s);
const HAT_BOX = { cap: [112, 41, .74], beanie: [101, 39, .84], durag: [80, 55, .65], crown: [101, 42, .7] };
for (const [id, b] of Object.entries(HAT_BOX)) S(`icon_gear_${id}`, 100, 100, () => at(...b, HATS[id]()), 6);
const FACE_BOX = { shades: [106, 87, 1.12], patch: [105, 85, 1.12], laser: [102, 87, .98] };
for (const [id, b] of Object.entries(FACE_BOX)) S(`icon_gear_${id}`, 100, 100, () => at(...b, FACES[id](0)), 5);
S('icon_gear_skimask', 100, 100, () => {
  const o = 'M57 70 C56 40 74 20 102 20 C132 20 149 40 148 72 C149 96 142 128 114 130 C100 130 84 124 74 114 C62 104 57 90 57 70 Z', a = 'M78 74 C86 62 106 64 110 76 C112 90 82 96 78 74 Z', b = 'M119 75 C122 64 138 62 141 73 C141 90 120 92 119 75 Z', m = 'M98 105 C106 100 126 98 132 102 C134 114 102 120 98 105 Z';
  return at(102, 75, .82, sh(o, '#ff5fae', f('M136 16 C146 60 142 104 78 122 L110 140 L160 110 L160 16 Z', '#d42a80') + [70, 84, 98, 112, 126].map(x => l(`M${102 + (x - 98) * .5} 20 C${x} 36 ${x} 50 ${x} 62`, '#e8408f', 3)).join('') + l('M67 58 C69 44 76 35 86 30', '#ffb3d8', 5.5)) + [a, b, m].map(d => l(d, K, 9) + sh(d, '#4d1236', '', 0) + l(d, '#fff3d6', 3.6)).join(''));
}, 6);
S('icon_gear_grill', 100, 100, () => {
  const o = 'M12 36 C30 28 42 30 50 34 C58 30 70 28 88 36 C92 40 90 46 88 50 C80 74 64 80 50 80 C36 80 20 74 12 50 C10 46 8 40 12 36 Z';
  return sh(o, '#8b2f3a', f('M0 56 H100 V90 H0 Z', '#6b1f33'), 5) + [[15, 14], [31, 18], [51, 18], [71, 14]].map(([x, w], i) => sh(`M${x} 41 C${x} 38 ${x + w} 38 ${x + w} 41 L${x + w - .5} ${i % 3 ? 62 : 57} C${x + w - 2} ${i % 3 ? 67 : 61} ${x + 2} ${i % 3 ? 67 : 61} ${x + .5} ${i % 3 ? 62 : 57} Z`, '#ffc21a', f(`M${x + w * .6} 36 h20 v34 h-20 Z M${x} 56 h30 v14 h-30 Z`, '#e08a12') + l(`M${x + 4} 44 V51`, '#fff6c9', 3), 3.4)).join('') + spark(78, 34, 13) + spark(26, 66, 8);
}, 5);
S('icon_gear_cone', 100, 100, () => sh('M22 80 L42 16 C44 10 56 10 58 16 L78 80 Z', '#ff7a1a', f('M30 38 C44 43 56 43 70 38 L76 54 C60 60 40 60 24 54 Z M18 68 C40 75 60 75 82 68 L86 90 L14 90 Z', '#fff') + f('M54 6 L62 90 L90 90 L62 6 Z', '#7a2140', .32) + l('M45 20 L42 30 M36 47 L33 57', '#ffd0a6', 4.5)) +
  sh('M12 76 L88 76 C92 78 95 86 93 91 L7 91 C5 86 8 78 12 76 Z', '#4a4163', f('M0 84 H100 V96 H0 Z', '#2b2440') + l('M17 80.500 H48', '#8579a8', 3.2)), 5);
for (const id of Object.keys(NECKS)) S(`icon_gear_${id}`, 100, 100, () => at(102, 137, 1.02, g('translate(0 -4)', l('M0 0', K, 0)) + NECKS[id](looped).replace(/translate\(102 (\d+)\)/g, (m, y) => `translate(102 ${y - 2})`)), 5);
for (const id of Object.keys(FITS)) S(`icon_gear_${id}`, 100, 100, () => { const q = FITS[id]; return at(100, 160, .74, q.body() + (q.lips ? lips() : '') + arm('idleL', q.st) + arm('downR', q.st) + q.neck()); }, 6);
const FEET_BOX = { socks: [6, -18, 1.45], crocs: [5, -16, 1.42], kicks: [6, -19, 1.42], skates: [6, -16, 1.4], rockets: [2, -17, 1.3] };
for (const [id, b] of Object.entries(FEET_BOX)) S(`icon_gear_${id}`, 100, 100, () => at(...b, FEET[FEET_KEY[id]]()), 3.8);

/* ---------------------------------------------------------------- beat cop, faces LEFT */
const BLUE = { b: '#3f7df0', s: '#2453b8', h: '#8db8ff' }, NAVY = { b: '#26397f', s: '#182459', h: '#4a63b8' }, PINK = { b: '#f7b08a', s: '#dd8262', h: '#ffd3b5' };
const badge = (x, y, k) => g(`translate(${x} ${y}) scale(${k})`, sh('M0 -11 L4 -6 L11 -7 L9 0 C9 6 5 10 0 13 C-5 10 -9 6 -9 0 L-11 -7 L-4 -6 Z', '#ffc21a', f('M1 -14 H14 V16 H1 Z', '#e08a12'), 3.6) + e(0, 0, 2.8, 2.8, '#fff3d6'));
const crumbs = a => a.map(([x, y, r]) => e(x, y, r, r * .85, '#fff')).join('');
const donut = (x, y, k, r = 0) => g(`translate(${x} ${y}) rotate(${r}) scale(${k})`, sh('M-17 1 A17 16 0 1 1 17 1 A17 16 0 1 1 -17 1 Z M-5 0 A5 4.600 0 1 0 5 0 A5 4.600 0 1 0 -5 0 Z', '#e0a052', f('M-20 6 C-8 14 10 14 20 2 L20 20 L-20 20 Z', '#b8742c'), 3.8) + sh('M-14 -1 C-15 -13 14 -14 14.500 0 C15 7 10 5 8 8 C5 11 3 6 0 8 C-3 11 -6 6 -8 8 C-12 10 -13.500 4 -14 -1 Z M-5 0 A5 4.600 0 1 0 5 0 A5 4.600 0 1 0 -5 0 Z', '#ff6fb5', l('M-9 -5 C-7 -8 -4 -9 -1 -9.500', '#ffc4e0', 3), 3) + l('M-9 2 L-10 5 M7 -7 L10 -6 M10 1 L9 4 M2 -8 L3 -6', '#fff3a8', 2.4) + l('M-3 7.500 L0 7 M-11 -3 L-9.500 -4', '#35d6ff', 2.4));
const copLegs = () => [128, 84].map(x => g(`translate(${x} 0)`, sh('M-17 196 C-17 212 -15 224 -13 236 L13 236 C15 224 17 212 17 196 Z', NAVY.b, f('M6 190 L4 240 L22 240 L22 190 Z M-20 190 H20 V212 H-20 Z', NAVY.s)) + sh('M17 226 C10 229 0 229 -6 226 C-10 232 -20 232 -26 238 C-30 243 -29 249 -28 249 L18 249 C21 241 20 232 17 226 Z', '#3a324c', f('M-30 243 H22 V252 H-30 Z', '#1f1a2b') + l('M-20 238 C-17 236 -14 235 -11 234.500', '#8579a8', 3.4)))).join('');
const BELLY = 'M70 126 C44 136 34 160 38 182 C41 200 62 210 104 210 C146 210 164 198 166 178 C168 152 158 134 134 126 Z';
const copBody = () => sh(BELLY, BLUE.b, f('M140 118 C158 150 146 188 96 200 L96 214 L176 214 L176 118 Z', BLUE.s) + l('M50 156 C46 164 46 172 48 179', BLUE.h, 5) + f('M30 186 C62 202 140 202 172 180 L172 214 L30 214 Z', '#3a324c') + f('M100 198 C140 199 160 190 172 182 L172 214 L100 214 Z', '#231d30')) + l('M39 187 C66 201 140 201 165 183', K, 4) +
  p('M76 192 L97 194.500 L97 207 L76 205 Z', '#ffc21a', 4) + l('M83 199 H90', K, 3) + l('M88 142 C84 158 82 174 82 190', BLUE.s, 3.6) + e(86.500, 158, 2.6, 2.6, '#fff3d6', 2.4) + e(83.500, 175, 2.6, 2.6, '#fff3d6', 2.4) +
  p('M84 128 L68 134 L74 147 L87 140 Z M88 128 L108 132 L104 146 L90 140 Z', BLUE.h, 4) + p('M82 137 L93 137 L91 145 L96 166 L87 174 L80 165 L84 145 Z', NAVY.b, 4) + badge(122, 156, 1.1) + crumbs([[60, 160, 2], [66, 166, 1.5], [58, 172, 1.4], [71, 157, 1.4], [104, 170, 1.6], [98, 178, 1.3], [70, 178, 1.7]]);
const copFace = look => {
  const keep = SK; SK = PINK;
  const o = sh('M52 66 C48 78 46 92 50 104 C54 120 74 130 98 130 C124 130 144 120 147 102 C149 88 147 74 143 60 Z', PINK.b, f('M150 50 L150 134 L60 134 C104 130 134 112 136 60 Z', PINK.s) + f('M44 56 H150 V72 C116 64 80 66 46 78 Z', PINK.s) + e(108, 104, 8, 5, '#ff8f7a', 0, -6)) +
    sh('M143 62 L126 66 C126 78 128 88 134 96 C140 94 146 88 147 80 Z', '#a85a2a', f('M138 60 L138 100 L150 100 L150 60 Z', '#7a3c18'), 4.4) + sh('M126 86 C134 79 144 84 143 94 C142 103 133 106 127 101 Z', PINK.b, f('M126 98 C134 100 140 96 146 90 L146 108 L126 108 Z', PINK.s), 5, 'M126 86 C134 79 144 84 143 94 C142 103 133 106 127 101') + l('M131 91 C135 89 137 92 134.500 96', PINK.s, 3) + l('M86 125 C98 129 112 127 120 121', PINK.s, 3.6);
  const eyes = look ? eye([98, 87], 16, 16, { px: -6, py: 2.5, r: 6.6, k: .3, tilt: -4 }) + eye([66, 88], 12, 15, { px: -4.5, py: 2, r: 6, k: .3, tilt: 5 }) + l('M85 77 C92 72 102 68 113 67 M76 78 C70 74 64 72 56 71', '#7a3c18', 7)
    : eye([95, 88], 11, 11.5, { px: -2.5, py: 1.5, r: 5.8, k: .32, tilt: 0 }) + eye([67, 89], 8.8, 11, { px: -2, py: 1.5, r: 5.4, k: .32, tilt: 0 }) + l('M84 75 C91 70 100 70 106 75 M74 76 C69 72 64 73 59 76', '#7a3c18', 6.5);
  SK = keep;
  const mo = sh('M76 107 C82 101 98 102 108 110 C113 114 119 113 122 110 C123 121 112 127 100 124 C90 123 82 121 76 118 C71 122 62 125 54 121 C46 118 45 110 47 107 C51 111 55 110 59 107 C64 102 72 102 76 107 Z', '#a85a2a', f('M44 114 C60 120 70 112 76 113 C90 122 112 120 124 108 L124 130 L44 130 Z', '#7a3c18') + l('M86 107 C92 107 97 109 101 112 M66 107 C63 108 61 110 59 111', '#d98a4a', 3), 5);
  return o + (look ? sh('M70 118 C74 115 82 116 85 119 C84 125 73 126 70 118 Z', '#6b1330', '', 4) : '') + eyes + mo + sh('M80 92 C88 92 90 104 83 108 C75 112 62 111 60 103 C59 95 70 91 80 92 Z', '#ff8f7a', f('M92 92 C88 104 76 106 58 102 L58 116 L92 116 Z', '#e0604f') + e(69, 98, 3.6, 2.6, '#ffd3c4'), 4.6) + crumbs([[60, 116, 1.8], [66, 113, 1.4], [92, 114, 1.9], [99, 118, 1.4], [86, 118, 1.3], [106, 116, 1.6]]) +
    // cap
    sh('M50 58 C34 48 36 32 52 26 C76 16 128 14 146 26 C160 34 158 48 146 56 Z', NAVY.b, f('M170 10 L170 64 L40 64 L40 48 C80 52 140 46 142 14 Z', NAVY.s) + l('M54 35 C64 29 76 27 86 26', NAVY.h, 5)) + sh('M50 52 C80 44 118 43 146 50 L147 63 C118 56 82 58 51 66 Z', '#3a324c', f('M100 40 L150 40 L150 70 L100 70 Z', '#231d30') + l('M50 60 C82 51 118 50 147 57', '#ffc21a', 3)) +
    sh('M50 60 C66 54 88 53 104 57 C102 66 84 68 64 71 C50 74 36 77 32 72 C30 67 40 63 50 60 Z', '#231d30', l('M42 68 C54 63 68 60 82 59.500', '#8579a8', 3.6)) + badge(80, 38, 1.15);
};
const copArm = (d, sd, hl, cf) => sh(d + ' Z', BLUE.b, f(sd, BLUE.s) + l(hl, BLUE.h, 4), OW, d) + cuff(cf, NAVY.b, 7);
// near arm: fist on the belt, elbow out
const copHip = () => g('translate(147 191) rotate(-14) scale(1.06)', HANDS.hip(PINK)) + copArm('M128 130 C156 126 182 148 181 170 C180 179 172 187 162 195 L147 177.500 C154 172 157 168 155 164 C151 158 144 154 137 152', 'M190 148 C182 172 164 180 144 184 L152 206 L194 196 Z', 'M150 138 C158 142 164 149 167 156', 'M160 195 L149 181');
// far arm: elbow down at the side, forearm coming up to the hand
const copFore = () => copArm('M74 128 C60 131 53 142 52 155 L46 152.500 L36 172 L56 183.500 C66 189 73 184 75 174 C77 166 78 159 78 151', 'M90 150 C78 160 70 172 32 160 L30 190 L90 196 Z', 'M65 139 C61 144 59 149 58.500 155', 'M45 155 L38 170');
const petal = (cx, cy, a, r0, r1) => { const t = a * Math.PI / 180, x = Math.cos(t), y = Math.sin(t); return `M${(cx + x * r0).toFixed(1)} ${(cy + y * r0).toFixed(1)} L${(cx + x * r1).toFixed(1)} ${(cy + y * r1).toFixed(1)}`; };
S('cop', 200, 260, () => copLegs() + copBody() + copHip() +
  // palm under the donut, four fingers curling round its far side, thumb over the near side
  union([['M42 166 L36 151', 17], ['M28 149 L42 147', 13]], PINK, HO) + donut(29, 126, 1.3, -12) +
  [158, 142, 126, 110].map(a => tube(petal(29, 126, a, 23, 14), 6, PINK.b, PINK.s, .13, 3)).join('') + tube('M47 151 C50 145 48 140 43 137', 7, PINK.b, PINK.s, .13, 3.6) + g('translate(3 4)', copFore()) +
  copFace(0));
S('cop_look', 200, 260, () => g('translate(17 0)', copLegs()) + g('translate(20 0) rotate(-9 106 214)', copBody() + copHip()) +
  // overhand police grip: barrel lies across the palm, four fingers fold down over it, thumb locks from the tail side
  union([['M54 173 L49 157', 17], ['M43 157 L55 157', 13]], PINK, HO) + g('translate(47 150) scale(1.12)', f('M-20 -11 L-37 -29 C-43 -10 -43 12 -37 31 L-20 11 Z', '#fff3a8', .55) + f('M-20 -7 L-36 -16 C-39 -4 -39 8 -36 18 L-20 7 Z', '#fffbe0', .75) + sh('M-20 -13 L-9 -7 L13 -6.500 L13 7 L-9 7 L-20 13 Z', '#4a4163', f('M-22 2 H30 V16 H-22 Z', '#2b2440') + l('M-6 -3 H9', '#8579a8', 2.6), 4.6) + p('M-20 -13 C-25 -8 -25 8 -20 13 C-17 8 -17 -8 -20 -13 Z', '#fff3a8', 4)) +
  [40, 45.700, 51.400, 57].map((x, i) => tube(`M${x} ${[141.5, 140.5, 140.5, 141.5][i]} L${x} ${[152, 154, 154, 152][i]}`, 6, PINK.b, PINK.s, .13, 3)).join('') + tube('M60 166 C66 160 64 153 58 155', 7, PINK.b, PINK.s, .13, 3.6) + g('translate(15 10)', copFore()) +
  g('translate(5 6) rotate(-7 100 120)', copFace(1)));

/* ---------------------------------------------------------------- Pablo, two wing frames, faces RIGHT */
const GREY = { b: '#a9afc9', s: '#767c9f', h: '#d9def2' };
const parcel = () => g('translate(59 82) rotate(-5)', sh('M-23 -10 L22 -11 L24 12 L-22 13 Z', '#d3965a', f('M12 -14 L30 -14 L30 16 L-26 16 L-26 7 L13 6 Z', '#9c6430') + l('M-17 7 L-17 3', '#f0c48c', 3), 4.6) + l('M0 -10.500 L1.500 12.500 M-21.500 3.500 L22.500 2.500', '#fff3d6', 3));
const claws = () => [[48, 73], [69, 72]].map(([x, y]) => { const t = [[-5, 7], [0.5, 9], [6, 6.500]]; return t.map(([a, b]) => l(`M${x} ${y} L${x + a} ${y + b}`, K, 8)).join('') + t.map(([a, b]) => l(`M${x} ${y} L${x + a} ${y + b}`, '#ff8a2b', 3.6)).join(''); }).join('');
const pabloBody = () => sh('M30 52 L4 46 L10 54 L2 58 L10 62 L6 69 L34 66 Z', GREY.s, f('M0 58 L36 60 L36 74 L0 74 Z', '#565b7e'), 4.6) +
  sh('M22 56 C26 44 46 40 60 40 C68 34 68 26 72 18 C80 6 104 8 107 24 C109 36 100 42 97 50 C94 66 78 76 56 75 C38 75 24 68 22 56 Z', GREY.b, f('M112 24 C104 40 96 34 92 50 C86 66 60 72 22 60 L22 80 L112 80 Z', GREY.s) + f('M64 38 C74 46 90 48 100 42 L98 54 C84 60 70 54 60 44 Z', '#3fbf8f') + f('M66 45 C76 52 88 54 98 49 L96 56 C84 62 74 58 64 50 Z', '#a35be0') + l('M34 52 C40 47 46 46 52 45.500', GREY.h, 3.6)) +
  sh('M78 16 L69 9 L78 10 L77 3.500 L85 8 L90 3.500 L92 12 Z', GREY.b, f('M84 0 L96 0 L96 14 L84 14 Z', GREY.s), 4, 'M78 16 L69 9 L78 10 L77 3.500 L85 8 L90 3.500 L92 12') + f('M76 19 C82 14 89 13 95 14 L91 9.500 L79 12 Z', GREY.b) +
  sh('M100 27 C108 25 116 29 117 35 C112 37 105 38 100 37 Z', '#ff8a2b', f('M96 32.500 L120 32.500 L120 42 L96 42 Z', '#c9551a'), 3.8) +
  e(85, 24, 10.5, 11, '#fff', 3.4) + e(88, 25, 5.2, 5.4, '#ff8a2b') + e(88.300, 25, 3.1, 3.3, '#140809') + e(86.800, 23, 1.7, 1.7, '#fff') + e(102, 20, 5.2, 5.6, '#fff', 3) + e(103.200, 20.600, 2.1, 2.2, '#140809') + 
  tube('M66 45 C74 54 88 56 98 50', 3.4, '#ffc21a', '#e08a12', .1, 2.8) + dash('M66 45 C74 54 88 56 98 50', '#8a4b08', 3.4, '1.300 3') + e(85, 59, 4.6, 4.6, '#ffc21a', 3) + e(83.800, 57.800, 1.3, 1.3, '#fffbe6');
const wing = (d, sd, feather, hl) => sh(d, GREY.b, f(sd, GREY.s) + l(feather, K, 3) + l(hl, GREY.h, 3.6));
S('pablo', 120, 100, () => parcel() + claws() + pabloBody() + wing('M66 54 C62 38 52 24 40 14 C32 8 22 3 16 4 C15 9 17 13 20 16 C14 15 10 16 9 19 C10 24 14 28 18 30 C14 31 12 33 13 36 C22 48 36 62 54 64 C62 64 67 60 66 54 Z', 'M8 18 C24 40 40 54 68 52 L68 70 L8 60 Z', 'M20 16 L32 25 M18 30 L31 37', 'M28 11 C36 16 44 24 50 33'), 4.3);
S('pablo2', 120, 100, () => parcel() + claws() + pabloBody() + wing('M66 52 C58 46 44 46 34 52 C24 59 14 72 9 86 C10 91 14 92 18 90 C17 95 21 97 25 95 C28 93 30 91 32 88 C33 92 37 92 40 90 C52 82 66 70 68 60 C69 56 68 54 66 52 Z', 'M72 56 C58 76 40 78 6 84 L10 100 L44 98 L74 70 Z', 'M18 90 L27 77 M32 88 L38 77', 'M36 56 C42 52 50 51 56 52'), 4.3);
