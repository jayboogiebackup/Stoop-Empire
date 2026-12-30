// Cutscene-only props and sets. Characters, logo, plants and icons come from the other art modules.
const O = '#1d1030';
const n = v => +v.toFixed(1);
// outlined shape / flat shape / line
const p = (d, f, w = 5) => `<path d="${d}" fill="${f}" stroke="${O}" stroke-width="${w}"/>`;
const s = (d, f, o) => `<path d="${d}" fill="${f}"${o ? ` opacity="${o}"` : ''}/>`;
const l = (d, c = O, w = 4, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${o ? ` opacity="${o}"` : ''}/>`;
const c = (x, y, r, f, w = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${w ? ` stroke="${O}" stroke-width="${w}"` : ''}/>`;
const e = (x, y, rx, ry, f, w = 0, o) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${w ? ` stroke="${O}" stroke-width="${w}"` : ''}${o ? ` opacity="${o}"` : ''}/>`;
const r = (x, y, w, h, q, f, sw = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"${sw ? ` stroke="${O}" stroke-width="${sw}"` : ''}/>`;
const g = (inner, t = '') => `<g stroke-linejoin="round" stroke-linecap="round"${t ? ` transform="${t}"` : ''}>${inner}</g>`;
const A = (w, h, ...parts) => ({ w, h, svg: g(parts.join('')) });
const rep = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
// Deterministic noise so the art never changes between loads.
const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// Toon cloud: one shared outline, scalloped shade on the lower right, crescent highlights.
const cloud = (list, fill, shade, hi, sw = 5) =>
  list.map(([x, y, q]) => c(x, y, q + sw, O, 0)).join('') +
  list.map(([x, y, q]) => c(x, y, q, shade, 0)).join('') +
  list.map(([x, y, q]) => c(n(x - q * .1), n(y - q * .13), n(q * .87), fill, 0)).join('') +
  (hi ? list.map(([x, y, q]) => q < 13 ? '' : l(`M${n(x - q * .66)} ${n(y - q * .2)}A${n(q * .66)} ${n(q * .66)} 0 0 1 ${n(x - q * .12)} ${n(y - q * .7)}`, hi, n(q * .15))).join('') : '');

const bush = (x, y, k, f = '#2f9e2f', d = '#1f6f3a', h = '#7be04c') =>
  g(cloud([[-26, -14, 17], [26, -14, 17], [0, -26, 23], [0, -8, 20]], f, d, h), `translate(${x} ${y}) scale(${k})`);

const flower = (x, y, col) => c(x, y, 5.5, col, 3) + c(x, y, 1.8, '#fff3d6', 0);

// ---------- suburb ----------
const farHouse = (x, y, k, body, roof, lit) => g(
  s('M-44 0V-52H44V0Z', body) + s('M-56-50L-26-92H26L56-50Z', roof) + s('M20-80V-104H34V-74Z', roof) +
  r(-30, -38, 22, 20, 2, lit ? '#ffd35c' : '#2a1245', 0) + (lit ? l('M-19-38V-18M-30-28H-8', body, 3) : '') + r(10, -36, 18, 36, 2, '#2a1245', 0),
  `translate(${x} ${y}) scale(${k})`);

const suburb_back = A(520, 190,
  s('M0 190V120Q60 84 130 108T270 96T400 104T520 92V190Z', '#3c1d63'),
  farHouse(70, 172, 1, '#4d2a7d', '#3a1c60', 1), farHouse(452, 174, 1.05, '#4d2a7d', '#3a1c60', 0), farHouse(262, 160, .8, '#46256f', '#341857', 1),
  g(cloud([[0, 0, 22], [18, 14, 18], [-18, 14, 18]], '#3a2f74', '#2f2560', null, 0), 'translate(158 128)'),
  g(cloud([[0, 0, 24], [20, 16, 18], [-20, 16, 18]], '#3a2f74', '#2f2560', null, 0), 'translate(366 126)'),
  s('M0 190V168Q130 150 260 166T520 160V190Z', '#2f2560'));

const fence = (x0, x1, y) => {
  let out = r(x0, y - 34, x1 - x0, 8, 2, '#e6d3f5', 4) + r(x0, y - 16, x1 - x0, 8, 2, '#e6d3f5', 4);
  for (let x = x0 + 4; x < x1 - 10; x += 20) out += p(`M${x} ${y}V${y - 42}L${x + 7} ${y - 51}L${x + 14} ${y - 42}V${y}Z`, '#fff3ff', 4) + s(`M${x + 9} ${y - 2}V${y - 44}L${x + 12} ${y - 41}V${y - 2}Z`, '#c5a9e0');
  return out;
};
// lawn top is y=60 in this sprite: house base goes there
const yard = A(520, 420,
  fence(-6, 130, 66), fence(392, 526, 66),
  p('M-10 60Q130 48 260 56T530 58V210H-10Z', '#3fb552'),
  s('M-10 62Q130 50 260 58T530 60V74Q400 62 260 70T-10 76Z', '#7be04c'),
  rep(26, i => { const x = 8 + i * 20 + rnd(i) * 9, y = 92 + rnd(i + 50) * 90; return x > 262 && x < 352 ? '' : l(`M${n(x)} ${n(y)}l-4-9M${n(x + 1)} ${n(y)}l1-12M${n(x + 3)} ${n(y)}l5-8`, '#23893f', 3.5); }),
  p('M282 58H330L356 210H262Z', '#e2c6a8'),
  s('M314 60H328L353 208H334Z', '#b9937f'),
  l('M280 88H332M275 124H338M269 164H346', '#a67f74', 4),
  p('M-10 206H530V242H-10Z', '#b8a8cf'), s('M-10 230H530V240H-10Z', '#8d7cad'),
  l('M60 208V228M170 208V228M280 208V228M390 208V228M490 208V228', '#8d7cad', 4),
  p('M-10 242H530V430H-10Z', '#4a3a6b'), s('M-10 246H530V258H-10Z', '#33264f'),
  rep(5, i => r(i * 112 + 4, 326, 66, 12, 3, '#ffd35c', 0)),
  flower(28, 100, '#ff3d9a'), flower(50, 118, '#ffc21a'), flower(462, 104, '#ff8a2b'), flower(486, 122, '#ff3d9a'));

const house = A(320, 316,
  // chimney
  p('M222 74V20H254V90Z', '#c9566b'), s('M242 22H252V84L242 78Z', '#93344f'), r(216, 10, 44, 16, 4, '#e8788a'),
  l('M224 42H238M232 58H250', '#93344f', 3),
  // wall with a real window hole
  `<path fill-rule="evenodd" d="M40 140H284V306H40ZM62 172V264H190V172Z" fill="#ffe2a8"/>`,
  s('M262 140H284V306H262ZM40 140H284V158H40Z', '#e9b26d'),
  l('M42 186H60M42 212H60M42 238H60M192 176H206M192 186H200M264 200H282M264 226H282M264 252H282M42 284H200', '#e9b26d', 4),
  l('M40 140V306H284V140', O, 6),
  // roof
  p('M14 154L66 44Q70 38 78 38H246Q254 38 258 44L310 154Q312 162 302 162H22Q12 162 14 154Z', '#ff5a4f', 6),
  s('M258 44L309 154Q311 160 302 160H262L236 40H246Q254 40 258 44Z', '#cc3350'),
  s('M20 146H306L309 155Q310 160 302 160H22Q14 160 17 153Z', '#cc3350'),
  l('M62 68Q74 80 86 68T110 68M136 68Q148 80 160 68T184 68M48 98Q60 110 72 98T96 98M210 98Q222 110 234 98T258 98M38 126Q50 138 62 126T86 126M148 130Q160 142 172 130T196 130', '#cc3350', 4),
  l('M76 48H160', '#ff9c85', 6),
  // attic window
  c(160, 98, 23, '#fff3d6'), c(160, 98, 14, '#7a4fc0', 4), l('M160 84V112M146 98H174', O, 4), l('M150 92Q152 88 157 87', '#c9a9ff', 3),
  // window frame and flower box
  `<path fill-rule="evenodd" d="M54 164H198V272H54ZM66 176V260H186V176Z" fill="#fff" stroke="${O}" stroke-width="5"/>`,
  p('M50 266H202V292Q202 296 197 296H55Q50 296 50 292Z', '#a9643c'), s('M52 284H200V291Q200 294 197 294H55Q52 294 52 291Z', '#7c4230'),
  g(cloud([[0, 0, 9], [16, -4, 10], [34, 0, 9], [54, -3, 10], [74, 0, 9], [94, -4, 10], [112, 0, 9]], '#5fd43a', '#2f9e2f', null, 4), 'translate(70 266)'),
  flower(78, 260, '#ff3d9a'), flower(104, 258, '#ffc21a'), flower(132, 260, '#ff3d9a'), flower(162, 257, '#fff'), flower(182, 262, '#ffc21a'),
  // door, light, step
  p('M212 306V206Q212 184 236 184T260 206V306Z', '#fff3d6'), p('M220 306V208Q220 192 236 192T252 208V306Z', '#35a7ff', 4),
  s('M244 196Q250 200 250 210V304H242V196Z', '#1c6fd0'), c(236, 218, 8, '#ffd35c', 4), c(244, 256, 3.5, '#ffc21a', 3),
  p('M204 300H268V314H204Z', '#c9b8dd'), p('M264 196h14l4 18h-22z', '#ffd35c', 4));

// Interior sits in the window hole (128×96), a little oversized.
const kitchen = A(150, 116,
  s('M0 0H150V116H0Z', '#ffcf55'), s('M0 0H150V12H0Z', '#f0a63c'),
  l('M0 34H150M0 54H150M20 34V54M46 34V54M72 34V54M98 34V54M124 34V54', '#f2b444', 2.5),
  r(8, 14, 30, 24, 3, '#c9566b', 3), l('M8 26H38', O, 3), r(118, 14, 28, 20, 3, '#c9566b', 3),
  l('M76 0V12', O, 3), p('M62 22Q64 10 76 10T90 22Z', '#ff5a4f', 3), e(76, 24, 8, 4, '#fff7c9'),
  s('M62 26H90L112 116H40Z', '#fff7c9', .45));
const kcounter = A(150, 30, p('M58 6H154V34H58Z', '#5cc6b3', 4), r(54, 2, 100, 9, 3, '#fff3d6', 3.5));

const tree = A(150, 220,
  p('M64 214Q70 170 66 128H86Q82 170 92 214Z', '#8a4b3a'), s('M78 130H84Q80 170 89 212H78Z', '#5f2f34'),
  cloud([[74, 46, 36], [38, 84, 32], [112, 84, 32], [76, 100, 36], [74, 78, 34]], '#2f9e52', '#1b6b48', '#6bd65a'),
  c(48, 74, 7, '#ff4545', 4), c(98, 58, 7, '#ff4545', 4), c(88, 106, 7, '#ff4545', 4));

const mailbox = A(80, 100,
  p('M36 96V52H46V96Z', '#8a4b3a'), p('M10 56V32Q10 14 28 14H56Q72 14 72 32V56Z', '#35d6ff'), s('M12 46H70V54H12Z', '#1896c4'),
  p('M10 56V32Q10 14 26 14T42 32V56Z', '#7feaff', 4), l('M20 34H32', O, 4), p('M58 34V6H72V18H62V34Z', '#ff4545', 4));

// ---------- kitchen close-up ----------
const kwall = A(460, 720,
  s('M0 0H460V720H0Z', '#ffbf4a'),
  rep(6, i => s(`M${i * 80} 0h40V720h-40Z`, '#ffca62')), '<g transform="translate(0 160)">',
  // moonlit window
  r(286, 60, 124, 132, 8, '#fff3d6'), r(300, 74, 96, 104, 4, '#33175c'), c(366, 104, 15, '#fff3d6', 0), c(360, 100, 13, '#33175c', 0),
  c(318, 96, 2, '#fff', 0), c(336, 128, 2.5, '#fff', 0), c(320, 152, 2, '#fff', 0), c(378, 150, 2, '#fff', 0),
  l('M348 74V178M300 126H396', O, 4), p('M278 188H418V202H278Z', '#fff3d6'),
  p('M284 58Q300 100 288 176H276V58ZM412 58Q396 100 408 176H420V58Z', '#ff5a4f'), r(268, 48, 160, 14, 6, '#c9566b'),
  // shelf
  r(34, 154, 136, 13, 4, '#a9643c'), p('M50 167v14l12-14zM154 167v14l-12-14z', '#7c4230', 4),
  p('M46 154V118Q46 112 52 112H74Q80 112 80 118V154Z', '#ff3d9a'), r(44, 102, 38, 13, 4, '#fff3d6'), s('M70 118H77V151H70Z', '#b81f72'), c(61, 134, 7, '#fff3d6', 0),
  p('M92 154V126H124V154Z', '#35d6ff'), p('M124 132h8q6 0 6 7t-6 7h-8', 'none'), s('M114 128H121V151H114Z', '#1896c4'),
  p('M140 154l5-26h12l5 26z', '#d98a4e', 4), p('M151 128q-14-6-12-20q12 2 12 14q0-18 10-22q6 14-7 26z', '#5fd43a', 4),
  // tiles behind the counter
  s('M0 330H460V560H0Z', '#8fe0d0'), l('M0 330H460', O, 5),
  rep(4, i => l(`M0 ${376 + i * 46}H460`, '#63c2b1', 4)),
  rep(24, i => { const row = Math.floor(i / 6), x = (i % 6) * 84 + (row % 2 ? 42 : 0); return l(`M${x} ${332 + row * 46}v42`, '#63c2b1', 4); }), '</g>');

const counter = A(460, 460,
  p('M-10 24H470V470H-10Z', '#c9566b'), s('M-10 40H470V56H-10Z', '#93344f'),
  r(22, 78, 200, 330, 12, '#e06f80'), r(238, 78, 200, 330, 12, '#e06f80'),
  l('M40 98H200M256 98H416', '#f59aa3', 5), r(190, 126, 14, 56, 7, '#ffd35c'), r(256, 126, 14, 56, 7, '#ffd35c'),
  p('M-10 6H470V34H-10Z', '#fff3d6'), s('M-10 24H470V32H-10Z', '#d9b996'), l('M10 13H200', '#fff', 4));

// Microwave: `micro_in` (cavity) then plate/burrito, then `micro` with a hole on top.
const micro_in = A(320, 210, s('M24 34H216V166H24Z', '#5a3b1e'), s('M24 34H216V60H24Z', '#3a2413'), s('M24 146H216V166H24Z', '#7a5228'));
const micro = A(320, 210,
  p('M34 196h30v12h-30zM256 196h30v12h-30z', '#3a2f55'),
  `<path fill-rule="evenodd" d="M26 8H294Q310 8 310 24V184Q310 200 294 200H26Q10 200 10 184V24Q10 8 26 8ZM44 40Q34 40 34 50V150Q34 160 44 160H196Q206 160 206 150V50Q206 40 196 40Z" fill="#e9eef8" stroke="${O}" stroke-width="6"/>`,
  s('M13 176H307V184Q307 197 294 197H26Q13 197 13 184Z', '#a9b3cf'), s('M296 12Q307 14 307 26V184Q307 196 294 197H290V12Z', '#a9b3cf'),
  l('M28 18H200', '#fff', 6),
  `<path fill-rule="evenodd" d="M36 26H204Q220 26 220 42V158Q220 174 204 174H36Q20 174 20 158V42Q20 26 36 26ZM46 42Q36 42 36 52V148Q36 158 46 158H194Q204 158 204 148V52Q204 42 194 42Z" fill="#4b4470" stroke="${O}" stroke-width="5"/>`,
  s('M56 46H84L50 154H40Q38 152 38 148V96Z', '#fff', .2), s('M98 46H110L76 154H64Z', '#fff', .2),
  r(228, 24, 66, 32, 6, '#1d1030', 4),
  rep(6, i => r(230 + (i % 3) * 23, 66 + Math.floor(i / 3) * 21, 17, 15, 4, ['#ff8a2b', '#fff3d6', '#fff3d6'][i % 3], 3.5)),
  c(261, 176, 9, '#5fd43a', 4), r(208, 62, 11, 76, 5.5, '#dfe5f5', 4));

const plate = A(160, 26, p('M20 14H140L120 24H40Z', '#7fb6d9', 4), e(80, 11, 74, 8, '#c8ecff', 4), l('M24 10Q50 5 84 5', '#fff', 3));

const foil = 'M12 40Q8 22 22 14L70 10L112 12Q124 24 120 42Q122 58 110 66L66 70L22 66Q8 56 12 40Z';
const burritoBody = bite => [
  // tortilla end
  bite
    ? p('M96 14H122Q134 12 136 18Q126 24 132 32Q122 36 130 44Q122 50 134 58Q130 66 122 66H96Z', '#ffd9a0') + s('M120 20Q128 22 124 32Q116 38 124 46Q118 54 126 60L112 62V18Z', '#a9502d') + c(120, 28, 4, '#5fd43a', 0) + c(118, 42, 4, '#ff4545', 0) + c(120, 54, 4, '#ffd35c', 0)
    : p('M96 14H132Q156 18 156 40T132 66H96Z', '#ffd9a0') + s('M100 54H150Q146 64 132 64H100Z', '#e8a765') + l('M122 24Q134 22 142 32', '#fff0cf', 4) + c(140, 46, 3, '#c97f45', 0) + c(128, 38, 2.5, '#c97f45', 0),
  // foil wrap
  p('M22 12L38 16L58 9L78 15L100 8L112 16L106 28L114 40L106 52L112 64L96 72L76 66L56 72L38 65L20 68L6 54L12 40L6 26Z', '#d7deee'),
  s('M8 54L30 48L52 56L76 48L106 54L111 63L96 70L76 64L56 70L38 63L21 66Z', '#97a2c4'),
  s('M24 15L38 19L34 34L14 38L10 27Z', '#fff'), s('M58 12L74 17L70 32L52 30Z', '#fff'), s('M84 40L100 34L104 41L92 52Z', '#fff'),
  l('M38 18L34 36L52 30L58 12M34 36L30 48L52 56L70 34L78 17M70 34L84 40L100 10M84 40L76 48', '#7f8bb0', 3)
].join('');
const burrito = A(164, 80, burritoBody(false));
const burrito_bite = A(164, 80, burritoBody(true));

const sticker = A(140, 160,
  r(6, 6, 128, 148, 12, '#ffd21f', 6), r(14, 14, 112, 132, 7, '#fff3d6', 0),
  g(burritoBody(false), 'translate(24 42) scale(.56)'),
  `<circle cx="70" cy="64" r="43" fill="none" stroke="${O}" stroke-width="18"/><path d="M41 35L99 93" stroke="${O}" stroke-width="18"/>`,
  `<circle cx="70" cy="64" r="43" fill="none" stroke="#ff4545" stroke-width="10"/><path d="M41 35L99 93" stroke="#ff4545" stroke-width="10"/>`);

const chips = A(108, 120,
  p('M14 20L26 12L38 20L50 12L62 20L74 12L86 20L80 62L88 108L74 114L62 107L50 114L38 107L26 114L12 108L20 62Z', '#ff3d9a'),
  s('M74 14L85 21L79 62L86 107L74 112L66 60Z', '#b81f72'), c(48, 62, 20, '#ffd35c', 4), p('M36 66Q46 48 60 58Q56 74 36 66Z', '#ff8a2b', 3.5), l('M28 26L32 52', '#ff9ccb', 5),
  rep(3, i => p(`M${76 - i * 2} ${62 + i * 14}h16q8 0 8 7t-8 7h-16q-7 0-7-7t7-7z`, '#a5653c', 4)), s('M80 98h14q2 5-4 5h-12z', '#7f4628'));
const chip = A(34, 28, p('M4 18Q12 2 30 8Q28 24 4 18Z', '#ffc21a', 4), s('M10 19Q22 20 27 11Q26 22 10 19Z', '#ff8a2b'));

// ---------- explosion ----------
const starPath = (cx, cy, pts, R, q, jag = .16) => {
  let d = '';
  for (let i = 0; i < pts * 2; i++) {
    const a = i / (pts * 2) * Math.PI * 2 - Math.PI / 2, m = (i % 2 ? q : R) * (1 - jag * rnd(i + pts));
    d += `${i ? 'L' : 'M'}${n(cx + Math.cos(a) * m)} ${n(cy + Math.sin(a) * m)}`;
  }
  return d + 'Z';
};
const burst = A(400, 400, p(starPath(200, 200, 15, 192, 124), '#ff4545', 8), s(starPath(200, 200, 15, 160, 104), '#ff8a2b'), s(starPath(200, 200, 13, 126, 80), '#ffd21f'), s(starPath(200, 200, 11, 84, 52), '#fffbe0'));
const kaboom_plate = A(340, 190, p(starPath(170, 95, 17, 100, 74, .1).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${n(170 + (x - 170) * 1.66)} ${n(95 + (y - 95) * .92)}`), '#ff4545', 7),
  s(starPath(170, 95, 17, 88, 64, .1).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${n(170 + (x - 170) * 1.66)} ${n(95 + (y - 95) * .92)}`), '#ffd21f'));

const mush_cap = A(360, 240,
  cloud([[60, 150, 44], [300, 150, 44], [104, 98, 52], [256, 98, 52], [180, 74, 62], [120, 166, 42], [240, 166, 42], [180, 160, 50]], '#ff8a2b', '#d9402f', '#ffd35c', 6),
  g(cloud([[-52, 0, 20], [50, 2, 20], [0, -6, 30], [-26, 14, 20], [26, 16, 20]], '#ffd21f', '#ff9c1f', '#fff3b8', 0), 'translate(180 120)'),
  // it is, technically, smiling
  e(160, 112, 8, 12, O), e(202, 112, 8, 12, O), c(157, 107, 3, '#fff', 0), c(199, 107, 3, '#fff', 0), l('M164 134Q181 150 198 134', O, 6));
const mush_stem = A(180, 260,
  cloud([[46, 226, 34], [134, 226, 34], [90, 232, 40], [66, 176, 30], [114, 176, 30], [72, 126, 28], [110, 126, 28], [90, 80, 34], [90, 40, 34], [90, 170, 36]], '#ff9c3a', '#d9402f', '#ffd35c', 6),
  g(cloud([[0, 0, 16], [4, 34, 18], [-4, 72, 18], [0, 108, 20]], '#ffd21f', '#ffb01f', null, 0), 'translate(90 74)'));
const mush_ring = A(420, 90, cloud([[40, 52, 24], [380, 52, 24], [84, 46, 30], [336, 46, 30], [136, 52, 28], [284, 52, 28], [186, 50, 32], [236, 50, 32]], '#ffd9a0', '#c98a6a', '#fff3d6', 5));

const puff = (f, d, h) => A(100, 92, cloud([[28, 54, 21], [70, 54, 22], [48, 34, 25], [50, 62, 21]], f, d, h));

const fr_roof = A(190, 120, p('M12 98L58 16L170 26L182 74L150 82L142 102L112 90L88 108L62 92L36 106Z', '#ff5a4f', 6), s('M14 96L22 82L176 60L180 73L149 80L141 99L112 87L88 105L62 89L36 103Z', '#cc3350'), l('M58 40Q70 52 82 40T106 42M118 46Q130 58 142 46M46 66Q58 78 70 66', '#cc3350', 4), l('M66 24L120 28', '#ff9c85', 6));
const fr_wall = A(120, 110, p('M10 22L52 10L104 18L112 56L92 68L98 96L58 102L42 86L14 92L20 58Z', '#ffe2a8', 6), s('M100 20L109 55L89 66L95 93L58 99L44 85L82 74L84 22Z', '#e9b26d'), l('M20 34H70M24 54H66M22 74H50', '#e9b26d', 4));
const fr_door = A(80, 150, p('M8 144V34Q8 8 40 8T72 34V144Z', '#35a7ff', 6), s('M56 14Q69 20 69 36V141H56Z', '#1c6fd0'), c(38, 46, 13, '#ffd35c', 4), c(58, 88, 5, '#ffc21a', 4), l('M20 78V128M20 78H44M20 128H44V78', '#1c6fd0', 4));
const fr_sofa = A(180, 110, p('M26 56V26Q26 10 44 10H136Q154 10 154 26V56Z', '#5fd43a', 6), s('M120 13H136Q151 13 151 26V54H120Z', '#2f9e2f'), l('M90 14V54', '#2f9e2f', 4), p('M8 46Q8 34 22 34T36 48V66H144V48Q144 34 158 34T172 46V92H8Z', '#5fd43a', 6), s('M11 76H169V89H11Z', '#2f9e2f'), p('M20 92h14v12h-14zM146 92h14v12h-14z', '#8a4b3a', 4), p('M54 30l18 4l-2 20l-20-2z', '#ff3d9a', 4));
const fr_plank = A(110, 40, p('M8 12L22 8L98 12L88 20L104 28L20 34L8 26L18 20Z', '#a9643c'), l('M30 18H76M36 26H64', '#7c4230', 3.5));
const fr_tv = A(110, 100, l('M40 20L26 4M62 20L80 4', O, 5), r(8, 20, 94, 66, 10, '#8a4b3a', 6), r(18, 30, 58, 46, 8, '#8fe0ff', 5), s('M24 36H44L30 70H24Z', '#fff', .6), c(89, 42, 5, '#ffd35c', 3.5), c(89, 60, 5, '#ffd35c', 3.5), p('M22 86v8h10v-8zM78 86v8h10v-8z', '#5f2f34', 4));
const toilet = A(150, 170,
  p('M92 14H138Q144 14 143 22L138 84H98L90 22Q90 14 92 14Z', '#fff', 6), s('M126 17H140L135 81H122Z', '#b9c8ea'), r(86, 6, 60, 15, 6, '#fff', 5), r(104, 30, 16, 8, 4, '#ffc21a', 4),
  p('M46 118Q56 136 52 160H122Q118 128 134 96L60 96Z', '#fff', 6), s('M108 100H130Q116 128 119 157H100Q104 128 108 100Z', '#b9c8ea'),
  p('M14 86H136Q138 112 106 122H56Q22 118 14 86Z', '#fff', 6), s('M22 106Q60 114 134 98Q128 116 106 119H56Q34 117 22 106Z', '#b9c8ea'),
  p('M8 76H138Q144 76 144 84T138 92H14Q4 92 4 84T8 76Z', '#ffb3d3'), p('M84 76Q64 40 82 12Q96 12 100 26L104 76Z', '#ffb3d3'), l('M90 24Q82 42 92 64', '#ffd9ea', 4));
const duck = A(90, 80, p('M10 44Q18 52 32 42Q22 14 46 10Q70 10 68 32Q84 40 78 58Q72 74 42 74T10 44Z', '#ffd21f'), s('M14 54Q40 66 77 52Q76 72 42 71Q20 70 14 54Z', '#ff9c1f'), p('M66 24l18 4q0 10-18 8z', '#ff8a2b', 4), c(54, 24, 4, O, 0), l('M40 46Q52 58 60 46', O, 4));

// ---------- crater ----------
const crater = A(520, 420,
  p('M-10 60Q40 48 84 58L104 40L130 62L160 50Q260 70 352 50L380 64L408 40L430 58Q480 48 530 60V430H-10Z', '#6b4a3f', 6),
  s('M-10 62Q40 50 84 60L104 44L130 65L160 54Q260 72 352 54L380 67L408 44L430 60Q480 50 530 62V80Q470 66 420 80Q360 70 260 90Q160 70 100 80Q50 66-10 80Z', '#3fb552'),
  e(260, 150, 206, 84, '#4a2f38', 6), e(260, 160, 184, 70, '#33203a'), e(260, 172, 150, 52, '#241533'),
  s('M62 134Q90 74 260 72T458 134Q420 92 260 90T62 134Z', '#8a5f4a'),
  // scorch rays
  rep(12, i => { const a = Math.PI * (.08 + i / 11 * .84), x = 260 + Math.cos(a) * 208, y = 152 + Math.sin(a) * 86, x2 = 260 + Math.cos(a) * (252 + rnd(i) * 40), y2 = 152 + Math.sin(a) * (112 + rnd(i + 9) * 36); return s(`M${n(x - 12)} ${n(y)}L${n(x2)} ${n(y2)}L${n(x + 12)} ${n(y)}Z`, '#33203a'); }),
  // stones, plank, embers
  p('M70 222l18-16l26 6l6 18l-24 10z', '#9a7a86'), s('M98 238l20-9l-5-14l-10 2z', '#6b4a63'),
  p('M394 240l12-20l26 2l12 18l-22 12z', '#9a7a86'), s('M424 250l18-9l-9-15l-8 1z', '#6b4a63'),
  p('M120 280l14-8l14 8l-8 12h-14z', '#9a7a86', 4), p('M350 300l14-8l14 8l-8 12h-14z', '#9a7a86', 4), p('M200 336l10-7l12 6l-6 11h-12z', '#9a7a86', 4),
  g(p('M8 12L22 8L98 12L88 20L104 28L20 34L8 26L18 20Z', '#5f3a38'), 'translate(376 96) rotate(-24)'),
  g(p('M8 12L22 8L98 12L88 20L104 28L20 34L8 26L18 20Z', '#5f3a38'), 'translate(50 104) rotate(16)'),
  c(150, 178, 5, '#ff8a2b', 0), c(330, 196, 4, '#ff8a2b', 0), c(372, 164, 5, '#ffd21f', 0), c(196, 200, 3.5, '#ffd21f', 0));
const lone_door = A(110, 180, p('M6 176V30Q6 4 54 4T102 30V176H88V34Q88 18 54 18T20 34V176Z', '#fff3d6', 5), p('M20 174V36Q20 20 54 20T88 36V174Z', '#35a7ff'), s('M72 25Q86 28 86 38V172H72Z', '#1c6fd0'), c(54, 56, 12, '#ffd35c', 4), c(76, 104, 5, '#ffc21a', 4), l('M28 124l14 8l-6 10l12 10', O, 4), p('M0 170H110V178H0Z', '#c9b8dd', 4));
const letter = A(170, 130, p('M10 12L160 6L164 118L8 124Z', '#fffdf2', 5), s('M10 108L163 102V116L10 122Z', '#d5c9e6'), r(20, 18, 30, 26, 5, '#35a7ff', 4), l('M27 31L33 37L43 25', '#fff', 5), l('M60 24H140M60 38H118', '#8d7cad', 6), l('M22 60H146M22 74H138M22 88H146', '#c5b6dc', 5));
const envelope = A(120, 84, p('M8 10H112V76H8Z', '#fffdf2'), s('M10 64H110V74H10Z', '#d5c9e6'), l('M10 12L60 48L110 12', O, 4.5), c(60, 48, 9, '#ff4545', 4));

// ---------- alley ----------
const brickRow = (x0, x1, y0, y1, a, b, line) => {
  let out = s(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`, a);
  for (let y = y0 + 6, k = 0; y < y1 - 20; y += 26, k++) for (let x = x0 - (k % 2) * 28; x < x1; x += 56) {
    const q = rnd(x * 3 + y * 7);
    if (q > .55) { const X = Math.max(x + 3, x0), X2 = Math.min(x + 51, x1); if (X2 - X > 8) out += r(n(X), y, n(X2 - X), 19, 4, q > .85 ? line : b, 0); }
  }
  return out;
};
const alley = A(480, 700,
  // far slice of sky and city between the walls
  s('M0 0H480V700H0Z', '#2a1a55'),
  s('M150 560V230H200V170H236V250H262V200H310V560Z', '#3d2874'),
  rep(16, i => rnd(i + 3) > .35 ? r(162 + (i % 4) * 36, 270 + Math.floor(i / 4) * 52, 12, 18, 2, rnd(i) > .5 ? '#ffd35c' : '#6a4aa8', 0) : ''),
  // left wall
  brickRow(0, 164, 0, 566, '#6a3568', '#7f4378', '#94527f'), l('M164 0V566', O, 6), s('M146 0H161V566H146Z', '#4b2355'),
  r(28, 90, 82, 104, 6, '#4b2355'), r(38, 100, 62, 84, 3, '#ffd35c', 4), l('M69 100V184M38 142H100', O, 4), s('M42 104H64V138Z', '#fff3b8'), p('M20 194H118V208H20Z', '#94527f'),
  p('M76 100h20v26q-10 8-20 0z', '#c9566b', 3),
  // right wall
  brickRow(316, 480, 0, 566, '#573068', '#6a3d78', '#7d4b86'), l('M316 0V566', O, 6), s('M319 0H334V566H319Z', '#3b2055'),
  // fire escape
  r(352, 74, 84, 98, 6, '#3b2055'), r(362, 84, 64, 78, 3, '#35285f', 4), l('M394 84V162M362 122H426', O, 4),
  l('M338 178H456M338 214H456M346 178V214M366 178V214M386 178V214M406 178V214M426 178V214M446 178V214', O, 9), l('M338 178H456M338 214H456M346 178V214M366 178V214M386 178V214M406 178V214M426 178V214M446 178V214', '#8a7ac0', 3.5),
  l('M362 216V380M388 216V380M362 244H388M362 272H388M362 300H388M362 328H388M362 356H388', O, 9), l('M362 216V380M388 216V380M362 244H388M362 272H388M362 300H388M362 328H388M362 356H388', '#8a7ac0', 3.5),
  // ground
  p('M-10 562H490V710H-10Z', '#594a80', 6), s('M-10 566H490V578H-10Z', '#40335f'),
  // dumpster
  p('M340 580V470H470V580Z', '#2f9e6a', 6), s('M340 548H470V577H340ZM448 474H468V577H448Z', '#1c6b4f'), p('M330 474L340 446H474L484 474Z', '#3fbf80', 6), l('M362 500V552M392 500V552M422 500V552', '#1c6b4f', 5),
  p('M356 450q6-26 30-22q12-14 28 0q22-2 22 22z', '#4b4470', 5), l('M376 440q6-8 16-6', '#7f76ad', 4), c(356, 584, 8, '#3a2f55', 5), c(454, 584, 8, '#3a2f55', 5),
  // lamp
  p('M126 250h40v10h-40z', '#4b4470', 4), p('M156 256h34l10 26h-54z', '#ff8a2b', 5), e(173, 284, 22, 6, '#fff7c9', 4));
const laundry = A(480, 700,
  l('M118 246Q240 296 340 236', O, 4),
  p('M170 266l24 8l22 2l22-1l2 20l-14 2v36l-42-2v-36l-14-4z', '#ff3d9a', 4.5), p('M262 274h20v34h10v12h-22q-8 0-8-8z', '#fff3d6', 4.5), p('M294 266h20v32h10v12h-22q-8 0-8-8z', '#fff3d6', 4.5), s('M262 292h20v6h-20zM294 284h20v6h-20z', '#ff4545'));
const alley_floor = A(480, 420,
  s('M0 0H480V420H0Z', '#594a80'),
  l('M40 44H120M260 30H330M330 96H440M90 134H200M20 220H110M280 200H380M160 300H260M360 320H450M60 370H140', '#6a5a94', 6),
  l('M150 60l16 14l-6 16l18 12M400 160l-14 16l10 18M70 280l18 10l-4 18', '#40335f', 5),
  e(92, 92, 66, 17, '#40335f'), e(92, 90, 62, 14, '#7fb0ff'), s('M42 88Q70 76 110 78Q70 84 60 94Z', '#d6ecff'),
  e(390, 130, 56, 14, '#40335f'), e(390, 128, 52, 11, '#7fb0ff'), s('M350 126Q372 117 402 119Q372 124 366 130Z', '#d6ecff'),
  e(220, 250, 90, 20, '#40335f'), e(220, 248, 86, 17, '#7fb0ff'), s('M150 244Q190 232 240 234Q190 240 178 250Z', '#d6ecff'));
const trashcan = A(90, 120, p('M14 34H76L70 114H20Z', '#a9b3cf', 5.5), s('M60 36H73L67 111H56Z', '#6f7ba6'), l('M30 46L33 102M46 46V102', '#6f7ba6', 5));
const trashlid = A(90, 34, p('M6 30Q8 12 45 12T84 30Z', '#c8d0e6', 5.5), s('M10 28Q40 24 80 28L81 29H8Z', '#6f7ba6'), p('M34 12Q36 4 45 4T56 12', 'none', 5));
const catEyes = A(60, 40, p('M8 38L6 8L20 18H40L54 8L52 38Z', '#4b4470', 4.5), e(21, 27, 6, 7, '#ffe14a'), e(39, 27, 6, 7, '#ffe14a'), e(21, 27, 2, 6, O), e(39, 27, 2, 6, O));

// Front-on refrigerator box lying on its side, open end facing us.
const box_back = A(260, 190, p('M34 30H226V182H34Z', '#7a4a3a', 6), s('M37 33H223V74H37Z', '#5a3134'), s('M37 150H223V179H37Z', '#8f5a40'), l('M37 150L60 128H200L223 150', '#5a3134', 4));
const box_front = A(260, 190,
  p('M34 30L8 6H252L226 30Z', '#e8b06a', 6), s('M200 9H246L224 27H190Z', '#c98a48'),
  p('M34 30L8 6V166L34 182Z', '#d99c56', 6), p('M226 30L252 6V166L226 182Z', '#c07f42', 6),
  `<path fill-rule="evenodd" d="M30 28H230V186H30ZM46 44V170H214V44Z" fill="#e8b06a" stroke="${O}" stroke-width="6"/>`,
  s('M33 173H227V183H33ZM217 34H227V183H217Z', '#c98a48'), l('M40 36H150', '#ffd59a', 5), p('M116 26H144V44H116Z', '#ffe7b8', 4));
const box_flap = A(180, 130, p('M8 8H172V122H8Z', '#e8b06a', 6), s('M11 104H169V119H11ZM154 11H169V119H154Z', '#c98a48'), l('M18 18H110', '#ffd59a', 5),
  p('M66 84V44H56L80 22L104 44H94V84Z', '#a9502d', 4), l('M116 84V44M128 84V44M108 52L116 42L122 50L128 42L136 52', '#a9502d', 6));

// ---------- pocket junk ----------
const lint = A(70, 60, cloud([[24, 34, 14], [44, 32, 15], [34, 22, 13], [34, 40, 13]], '#c5b6dc', '#8d7cad', '#fff', 4.5), l('M12 20q-8-6-2-12M56 46q10 4 6 10M44 14q6-8 12-4', O, 3.5));
const button = A(70, 70, c(35, 35, 28, '#35a7ff', 5.5), `<path d="M35 9A26 26 0 0 1 35 61A32 32 0 0 0 35 9Z" fill="#1c6fd0"/>`, `<circle cx="35" cy="35" r="17" fill="none" stroke="#1c6fd0" stroke-width="4"/>`, c(28, 28, 3.6, O, 0), c(42, 28, 3.6, O, 0), c(28, 42, 3.6, O, 0), c(42, 42, 3.6, O, 0), l('M16 24Q20 16 28 13', '#bfe6ff', 5));
const seed = A(80, 96, p('M40 6Q70 34 68 60Q64 90 40 90T12 60Q10 34 40 6Z', '#b8e04a', 6), s('M42 10Q67 36 65 60Q61 87 40 87Q30 87 24 81Q52 76 50 44Q48 24 42 10Z', '#6fae2c'), l('M40 12Q30 40 38 84', '#4b7a22', 5), l('M22 50Q24 34 33 26', '#f4ffc4', 6), c(20, 62, 3.5, '#f4ffc4', 0), s('M50 52l6 6M54 66l4 2', O));
const can = A(120, 118, p('M20 18V96Q20 110 60 110T100 96V18Z', '#c8d0e6', 6), s('M80 22H97V96Q97 104 80 106Z', '#8792b8'), p('M20 42Q60 54 100 42V84Q60 96 20 84Z', '#ff5a4f', 5), s('M80 50Q92 48 97 46V82Q90 86 80 88Z', '#cc3350'), c(54, 68, 12, '#ffd35c', 4), e(60, 18, 40, 10, '#e9eef8', 5.5), e(60, 19, 30, 5.5, '#5f3a38'), l('M28 58V78', '#ff9c85', 5), p('M96 12q18-14 20 2q-2 12-16 8z', '#e9eef8', 5));
const crate = A(200, 110, p('M10 12H190V104H10Z', '#a9643c', 6), s('M13 86H187V101H13ZM172 15H187V101H172Z', '#7c4230'), l('M12 42H188M12 72H188', O, 4.5), p('M26 12H46V104H26ZM154 12H174V104H154Z', '#c97f45', 5), c(36, 26, 3, O, 0), c(36, 90, 3, O, 0), c(164, 26, 3, O, 0), c(164, 90, 3, O, 0));

// ---------- finale + skip town ----------
const tower = (x, w, h, f, d, lit, seedN, top = '') => {
  let out = s(`M${x} 400V${400 - h}H${x + w}V400Z`, f) + s(`M${x + w * .72} 400V${400 - h}H${x + w}V400Z`, d) + top;
  const cols = Math.floor((w - 14) / 18);
  for (let i = 0; i < cols; i++) for (let j = 0; j < Math.floor((h - 20) / 26); j++) if (rnd(seedN + i * 7 + j * 13) > .42) out += r(n(x + 9 + i * 18), 400 - h + 14 + j * 26, 9, 14, 1.5, lit, 0);
  return out;
};
const skyline = (a, b, a2, b2, lit) => A(560, 400,
  tower(10, 60, 170, a, b, lit, 1), tower(90, 54, 250, a, b, lit, 2, s('M114 154L117 104L120 154Z', a)), tower(168, 70, 200, a, b, lit, 3), tower(252, 50, 306, a, b, lit, 4, s('M252 96L277 52L302 96Z', a) + s('M275 56L277 16L279 56Z', a)),
  tower(318, 72, 220, a, b, lit, 5), tower(404, 56, 270, a, b, lit, 6, s('M416 132V112H448V132Z', a)), tower(480, 70, 180, a, b, lit, 7),
  tower(-10, 70, 90, a2, b2, lit, 8), tower(52, 66, 134, a2, b2, lit, 9), tower(130, 58, 104, a2, b2, lit, 10), tower(196, 74, 146, a2, b2, lit, 11), tower(286, 60, 112, a2, b2, lit, 12), tower(352, 70, 150, a2, b2, lit, 13), tower(436, 56, 108, a2, b2, lit, 14), tower(500, 70, 136, a2, b2, lit, 15));

const heli = A(240, 130,
  p('M150 58L226 38L232 50L162 84Z', '#2f4fb8'), p('M212 14L230 12L236 50L222 52Z', '#ffc21a'),
  l('M50 116H150M70 100V114M128 100V114', O, 6),
  p('M22 72Q22 30 84 30H128Q168 34 166 70Q162 100 112 102H64Q22 100 22 72Z', '#3f6be8', 6), s('M24 80Q80 90 164 78Q156 99 112 99H64Q30 98 24 80Z', '#27419c'),
  p('M26 70Q28 38 76 36V74H27Z', '#9be9ff'), s('M36 58Q40 44 60 41L48 70H34Z', '#fff', .7), r(90, 44, 26, 24, 5, '#9be9ff'), p('M128 52l5 10l11 1l-8 8l2 11l-10-5l-10 5l2-11l-8-8l11-1z', '#ffc21a', 4),
  r(92, 12, 14, 20, 3, '#4b4470'), p('M44 98h20v14h-20z', '#ffd35c', 4));
const car = A(200, 90, p('M10 66V48Q12 40 30 38L58 14Q62 10 70 10H120Q128 10 134 16L156 38Q188 40 192 54V66Z', '#ff3d9a', 6), s('M13 54H189V63H13Z', '#b81f72'), p('M54 38L70 20H92V38ZM102 20H120L138 38H102Z', '#2a1245', 4), c(50, 68, 17, '#2a2140'), c(50, 68, 7, '#c8d0e6', 3), c(152, 68, 17, '#2a2140'), c(152, 68, 7, '#c8d0e6', 3), p('M184 46h8v10h-8z', '#ffd35c', 3), p('M8 46h8v10h-8z', '#ff4545', 3));
const sign = A(320, 330, p('M54 130H72V324H54ZM248 130H266V324H248Z', '#8a94b8'), s('M64 132H70V322H64ZM258 132H264V322H258Z', '#5b6590'), r(6, 8, 308, 164, 16, '#1fae5a', 7), `<rect x="17" y="19" width="286" height="142" rx="9" fill="none" stroke="#fff" stroke-width="5"/>`, s('M10 146Q160 166 310 146V158Q310 168 300 168H20Q10 168 10 158Z', '#12813f', .55), p('M70 172h22v10h-22zM228 172h22v10h-22z', '#c8d0e6', 4));
const barrier = A(240, 70, p('M20 34H34V68H20ZM140 34H154V68H140Z', '#6f7ba6'), p('M-10 12H250V24L-10 24Z', '#c8d0e6'), p('M-10 26H250V40H-10Z', '#a9b3cf'), l('M0 17H250', '#fff', 3));

const rubble = A(260, 90,
  p('M6 84Q20 50 52 46L70 28L98 40L124 22L150 40L180 26L206 46Q240 52 254 84Z', '#5a3a40', 6), s('M10 82Q60 64 130 68T250 82Z', '#3a2433'), l('M40 58Q52 50 64 52M150 50L172 42', '#8a5f4a', 5),
  g(p('M0 0H44V20H0Z', '#ff7a5a', 4.5) + s('M2 12H42V18H2Z', '#c4443c'), 'translate(82 40) rotate(-14)'), g(p('M0 0H44V20H0Z', '#ff7a5a', 4.5) + s('M2 12H42V18H2Z', '#c4443c'), 'translate(168 48) rotate(20)'), g(p('M0 0H40V18H0Z', '#ff7a5a', 4.5) + s('M2 11H38V16H2Z', '#c4443c'), 'translate(34 60) rotate(8)'));
const moon = A(120, 120, c(60, 60, 50, '#fff3d6', 6), `<path d="M78 14A50 50 0 0 1 60 107A47 47 0 0 1 28 97A62 62 0 0 0 78 14Z" fill="#e8c9a0"/>`, c(44, 44, 8, '#e8c9a0', 0), c(66, 70, 11, '#d9b48c', 0), c(38, 72, 5, '#e8c9a0', 0), l('M20 52Q24 32 40 22', '#fff', 5));
const sun = A(180, 180, c(90, 90, 78, '#ffd21f', 7), `<path d="M118 20A78 78 0 0 1 60 158A74 74 0 0 0 150 130A78 78 0 0 0 118 20Z" fill="#ff9c1f"/>`, l('M28 78Q34 46 62 30', '#fff7c9', 9));
const street = A(480, 260, p('M-10 8H490V270H-10Z', '#7a4a7e', 6), s('M-10 12H490V26H-10Z', '#ffb074'), l('M60 30L30 90M190 30L176 90M300 30L312 90M420 30L452 90M-10 90H490', '#5b3468', 5), s('M-10 92H490V270H-10Z', '#6b3f74'), l('M100 92L60 180M250 92V180M390 92L430 180M-10 180H490', '#5b3468', 5));
const mote = A(60, 60, `<path d="M30 4Q33 27 56 30Q33 33 30 56Q27 33 4 30Q27 27 30 4Z" fill="#fffbe0" stroke="${O}" stroke-width="4"/>`);

export const CUTSCENE_ART = {
  cs_rubble: rubble, cs_moon: moon, cs_sun: sun, cs_street: street, cs_twinkle: mote,
  cs_suburb: suburb_back, cs_yard: yard, cs_house: house, cs_kitchen: kitchen, cs_kcounter: kcounter, cs_tree: tree, cs_mailbox: mailbox,
  cs_kwall: kwall, cs_counter: counter, cs_micro_in: micro_in, cs_micro: micro, cs_plate: plate, cs_burrito: burrito, cs_burrito_bite: burrito_bite,
  cs_sticker: sticker, cs_chips: chips, cs_chip: chip,
  cs_burst: burst, cs_kaboom: kaboom_plate, cs_mushcap: mush_cap, cs_mushstem: mush_stem, cs_mushring: mush_ring,
  cs_puff_fire: puff('#ff9c1f', '#e0482f', '#ffe27a'), cs_puff_smoke: puff('#7b6a96', '#53446f', '#a899c2'), cs_puff_dust: puff('#fff3d6', '#d2b6a0', '#fff'),
  cs_fr_roof: fr_roof, cs_fr_wall: fr_wall, cs_fr_door: fr_door, cs_fr_sofa: fr_sofa, cs_fr_plank: fr_plank, cs_fr_tv: fr_tv, cs_toilet: toilet, cs_duck: duck,
  cs_crater: crater, cs_lonedoor: lone_door, cs_letter: letter, cs_envelope: envelope,
  cs_alley: alley, cs_laundry: laundry, cs_alleyfloor: alley_floor, cs_trashcan: trashcan, cs_trashlid: trashlid, cs_cat: catEyes, cs_boxback: box_back, cs_boxfront: box_front, cs_boxflap: box_flap,
  cs_lint: lint, cs_button: button, cs_seed: seed, cs_can: can, cs_crate: crate,
  cs_skydawn: skyline('#d9577f', '#c2416f', '#8d3a7c', '#742c6b', '#ffd98a'), cs_skynight: skyline('#3d2874', '#33205f', '#2f1c5a', '#26154a', '#ffd35c'),
  cs_heli: heli, cs_car: car, cs_sign: sign, cs_barrier: barrier
};
