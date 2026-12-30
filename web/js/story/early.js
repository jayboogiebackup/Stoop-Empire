// Story, part one: the alley and the park. Script in STORY.md, shared pieces in kit.js, player in cutscene.js.
import { clamp, lerp, seg, inn, out, io, back, boing, spring, rand, noise, movingBox, INK, CREAM, TAU } from '../cutscene.js';
import { has, register } from '../sprites.js';
import { HEROES } from '../art/heroes.js';
import { view, path, put, actor, walk, squash, lob, say, word, card, place, moonlit, bench, tinCan, sirens, tint, torch, tempo } from './kit.js';

// ---------- props ----------
const st = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const limb = (d, c, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 12}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const SK = '#a5653c', SK2 = '#7d4627', HI = '#c4854f', MO = '#8a5533', MO2 = '#6b3d22', OR = '#ff8a2b', YE = '#ffbc1f', YE2 = '#d97f0c';
const spokes = [0, 45, 90, 135].map(a => `<path d="M0 -20 V20" transform="rotate(${a})" stroke="#d8d4f2" stroke-width="2.500"/>`).join('');
export const EARLY_ART = {
  st_wheel: { w: 66, h: 66, svg: `<g transform="translate(33 33)"><circle r="24.500" fill="none" stroke="${INK}" stroke-width="15"/><circle r="24.500" fill="none" stroke="#4a4668" stroke-width="7"/>${spokes}<circle r="4.500" fill="${INK}"/></g>` },
  st_table: { w: 240, h: 124, svg: `<g ${st}><path d="M22 100 L18 120 M218 100 L222 120" stroke-width="10"/><path d="M16 18 L10 106 C30 114 46 100 64 108 C84 116 100 100 120 108 C140 116 158 100 176 108 C194 114 212 102 230 106 L224 18 Z" fill="#ff4545"/><path d="M52 20 L46 104 M188 20 L194 104" stroke="#c01f3a" stroke-width="16"/><rect x="5" y="5" width="230" height="17" rx="6" fill="#fff3d6"/></g>` },
  // Mo (left, orange) and Jay (right, yellow) shake on it
  st_shake: { w: 420, h: 220, svg: `<g stroke-linejoin="round" stroke-linecap="round">${limb('M-30 190 L120 112', MO, 44)}${limb('M-30 190 L82 132', OR, 62)}<path d="M66 98 L104 164" stroke="${INK}" stroke-width="32"/><path d="M66 98 L104 164" stroke="#e06a12" stroke-width="20"/>
    <path d="M118 78 C140 50 176 44 204 56 L222 118 C200 142 150 150 122 134 Z" fill="${MO}" stroke="${INK}" stroke-width="6"/>
    ${limb('M450 190 L300 112', SK, 44)}${limb('M450 190 L338 132', YE, 62)}<path d="M354 98 L316 164" stroke="${INK}" stroke-width="32"/><path d="M354 98 L316 164" stroke="${YE2}" stroke-width="20"/>
    <path d="M306 84 C284 54 244 50 212 62 C188 72 170 90 160 110 C152 126 164 142 182 140 C222 150 276 154 302 138 Z" fill="${SK}" stroke="${INK}" stroke-width="6"/><path d="M290 82 C268 64 236 64 214 74" fill="none" stroke="${HI}" stroke-width="7"/>
    <path d="M196 116 C186 118 176 124 172 132 M222 110 C214 114 208 120 206 128" fill="none" stroke="${SK2}" stroke-width="5"/>
    ${[[178, 138], [204, 146], [230, 149], [256, 146]].map(([x, y]) => `<path d="M${x} ${y + 12} C${x - 2} ${y - 4} ${x + 4} ${y - 14} ${x + 10} ${y - 20}" fill="none" stroke="${INK}" stroke-width="29"/><path d="M${x} ${y + 12} C${x - 2} ${y - 4} ${x + 4} ${y - 14} ${x + 10} ${y - 20}" fill="none" stroke="${MO}" stroke-width="18"/><path d="M${x + 6} ${y - 14} l5 -7" stroke="#d8a27c" stroke-width="7"/>`).join('')}
    ${limb('M150 72 C176 46 204 44 232 62', MO, 21)}${limb('M276 66 C252 40 222 34 196 44', SK, 21)}<path d="M206 42 l-10 3" stroke="#e0ab84" stroke-width="8"/></g>` },
  // one fist, one palm, one message
  st_fists: { w: 420, h: 230, svg: `<g stroke-linejoin="round" stroke-linecap="round">${limb('M450 226 L330 140', YE, 66)}<path d="M352 104 L312 172" stroke="${INK}" stroke-width="34"/><path d="M352 104 L312 172" stroke="${YE2}" stroke-width="22"/>
    <path d="M318 96 C306 70 270 50 238 56 L214 150 C236 182 292 184 316 158 Z" fill="${SK}" stroke="${INK}" stroke-width="6"/>
    ${limb('M-30 226 L92 140', YE, 66)}<path d="M66 104 L108 172" stroke="${INK}" stroke-width="34"/><path d="M66 104 L108 172" stroke="${YE2}" stroke-width="22"/>
    <path d="M104 92 C116 66 160 54 196 60 C226 64 236 86 236 116 C236 150 222 168 190 170 C154 174 116 170 106 152 Z" fill="${SK}" stroke="${INK}" stroke-width="6"/><path d="M122 88 C140 74 168 70 188 74" fill="none" stroke="${HI}" stroke-width="8"/>
    <path d="M196 88 C208 90 214 94 218 100 M196 112 C208 112 214 116 220 122 M192 136 C204 136 212 140 216 146" fill="none" stroke="${SK2}" stroke-width="6"/>
    ${limb('M142 140 C160 128 176 124 196 126', SK, 24)}
    ${[[74, 0], [98, 6], [122, 6], [146, -2]].map(([y, d]) => limb(`M292 ${y - 8} C262 ${y - 16} 236 ${y - 12} ${222 - d} ${y}`, SK, 19)).join('')}</g>` },
  st_cart: { w: 200, h: 130, svg: `<g ${st}><circle cx="44" cy="106" r="17" fill="#4a4668"/><circle cx="156" cy="106" r="17" fill="#4a4668"/><circle cx="44" cy="106" r="4" fill="#ffc21a" stroke-width="3"/><circle cx="156" cy="106" r="4" fill="#ffc21a" stroke-width="3"/><path d="M14 36 H184 V96 C184 101 181 104 176 104 H22 C17 104 14 101 14 96 Z" fill="#e8323f"/><path d="M16 56 H182" stroke-width="15" stroke-linecap="butt"/><path d="M17 56 H181" stroke="#ffc21a" stroke-width="8" stroke-linecap="butt"/><rect x="8" y="24" width="182" height="15" rx="5" fill="#fff3d6"/><path d="M78 96 C78 70 118 70 118 96 Z" fill="#ffc04a"/><path d="M82 78 C86 66 110 66 114 78" fill="none" stroke="#5fd43a" stroke-width="6"/><path d="M30 74 H52 M30 86 H44 M146 74 H168 M154 86 H168" stroke="#ff9a8c" stroke-width="5"/></g>` }
};
// Jay asleep on a bench, lying along x: seat top is y = 100. His own sleeping head on its side, then a body two and a half heads long
const JB = HEROES.jay_blink_nohat?.svg || '', JHEAD = JB.slice(Math.max(0, JB.lastIndexOf('<clipPath', JB.indexOf('d="M66 50 C64 82'))));
const upShoe = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(.72)"><g stroke-linejoin="round" stroke-linecap="round" stroke="${INK}"><path d="M-17 -25 C-10 -21 2 -21 9 -25 C12 -17 22 -15 27 -10 C31 -6 31 0 30 0 L-19 0 C-22 -8 -21 -18 -17 -25 Z" fill="#fff" stroke-width="7"/><path d="M-19 -18 L-10 -17 L-12 -9 L-20 -9 Z" fill="#ffc21a" stroke="none"/><path d="M-18 -7.500 H28 M4 -19 L9 -15 M0 -15 L5 -11" fill="none" stroke-width="3.500"/></g></g>`;
Object.assign(EARLY_ART, {
  st_bench2: { w: 336, h: 132, svg: `<g ${st}>${[62, 274].map(x => `<path d="M${x} 6 V96" stroke-width="14"/><path d="M${x} 8 V94" stroke="#5a6180" stroke-width="5"/>`).join('')}${[[10, '#c9803f', '#a35f2c'], [36, '#c9803f', '#a35f2c'], [80, '#d99150', '#a35f2c']].map(([y, c, d]) => `<rect x="20" y="${y}" width="296" height="20" rx="5" fill="${c}"/><path d="M26 ${y + 16} H310" stroke="${d}"/><path d="M40 ${y + 6} H120 M200 ${y + 6} H226" stroke="#e8a868" stroke-width="3.500"/>`).join('')}${[28, 308].map(x => `<path d="M${x} 62 V126" stroke-width="15"/><path d="M${x} 62 V125" stroke="#5a6180" stroke-width="6"/><rect x="${x - 20}" y="50" width="40" height="13" rx="5" fill="#7c86a8"/>`).join('')}</g>` },
  st_sleep: { w: 300, h: 150, svg: `<g ${st}><path d="M24 80 C40 72 76 78 98 74 C108 80 108 96 102 101 C78 104 44 104 22 101 C16 94 18 84 24 80 Z" fill="#fff3d6" stroke-width="5.500"/><path d="M30 96 C52 99 80 99 98 95" stroke="#d9c6a4" stroke-width="4" fill="none"/>
    <path d="M232 76 C246 78 260 74 276 76 L276 96 L254 98 H232 Z" fill="#3a324c" stroke-width="5"/></g>${upShoe(287, 82, -76)}${upShoe(268, 86, -97)}
    <g ${st}><path d="M90 66 C98 56 112 50 130 50 L170 54 L170 101 L96 101 C88 92 86 76 90 66 Z" fill="#ffbc1f" stroke-width="5.500"/><path d="M96 97 C112 98 126 98 130 96" stroke="#e58a10" stroke-width="6" fill="none"/></g>
    <g transform="translate(17 16) scale(.62) translate(0 165) rotate(-90)">${JHEAD}</g>
    <g ${st}><path d="M88 62 C96 58 102 68 100 82 C98 92 90 90 88 82 C86 76 85 66 88 62 Z" fill="#ffbc1f" stroke-width="5"/></g>` },
  // the near arm, asleep too: shoulder at (30, 16), hanging over the edge of the seat
  st_sleeparm: { w: 60, h: 90, svg: `<g stroke-linecap="round" stroke-linejoin="round" fill="none"><g stroke="${INK}"><path d="M27 62 V68" stroke-width="22"/><path d="M21 70 V75 M26 70 V79 M31 70 V78" stroke-width="13"/><path d="M34 63 L37 70" stroke-width="13"/></g><path d="M27 62 V68" stroke="#ae693d" stroke-width="12"/><path d="M21 70 V75 M26 70 V79 M31 70 V78 M34 63 L37 70" stroke="#ae693d" stroke-width="4.500"/>
    <path d="M30 17 C24 28 25 40 27 52" stroke="${INK}" stroke-width="32"/><path d="M30 17 C24 28 25 40 27 52" stroke="#e58a10" stroke-width="21"/><path d="M29 16 C23 28 23 40 24.500 51" stroke="#ffbc1f" stroke-width="15"/><path d="M16 57 L38 55" stroke="${INK}" stroke-width="15"/><path d="M16 57 L38 55" stroke="#d97a0c" stroke-width="6"/></g>` }
});
register(EARLY_ART);

// ---------- staging ----------
const FEET = S => S.mid + 196;
const top = (V, x, y, k = 1, h = 236) => V(x, y - h * k);      // where a bubble's tail should end: just above a head
const HOME_ART = ['cs_crate', 'cs_puff_dust', 'cs_puff_smoke', 'cs_twinkle'], HOME_EXT = ['bg_box', 'home_box', 'pot_p1', 'p1_2', 'jay_idle', 'jay_blink', 'jay_sell', 'jay_shock', 'jay_sad'];
// the alley as the game shows it: the box on the left, the can on its crate on the right. j = shake of the ground (0..1)
function home(S, t, { night = 0, j = 0, box = true, can = true, y = FEET(S) } = {}) {
  place(S, 'box', y, { night });
  if (box) S.ext('home_box', 100, y - 14, 1.02, { ay: 214 / 220, sy: 1 + j * .06, sx: 1 - j * .05 });
  if (can) canAt(S, t, 326, y - 18, j);
}
const canAt = (S, t, x, y, j = 0) => { S.spr('cs_crate', x, y, .62, { ay: 1 }); tinCan(S, x, y - 62 - Math.abs(j) * 26, .72, { plant: 'p1_2', sway: Math.sin(t * 3) * .04, rot: j * .16 }); };
function sleeve(S, x0, y0, x1, y1, w = 34, col = '#ffbc1f') { const { ctx } = S; ctx.lineCap = 'round'; for (const [q, c] of [[w + 10, INK], [w, col]]) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } }
const puffs = (S, x, y, n = 8, k = 1) => { for (let i = 0; i < n; i++) { const a = Math.PI + (i + .5) / n * Math.PI; S.emit('cs_puff_dust', x + Math.cos(a) * 20 * k, y, { vx: Math.cos(a) * rand(90, 190) * k, vy: Math.sin(a) * rand(20, 80) * k, drag: 4, s0: .2 * k, s1: rand(.4, .6) * k, life: rand(.4, .65), rot: rand(6) }); } };
const spray = (S, x, y, n, cols, v = 260, o = {}) => { for (let i = 0; i < n; i++) { const a = rand(TAU), q = rand(.4, 1) * v; S.emit('dot', x, y, { vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * .4, g: 700, s0: rand(.5, 1.1), life: rand(.5, .9), col: cols[i % cols.length], layer: 1, ...o }); } };
const shine = (S, x, y, n, R, layer = 1) => { for (let i = 0; i < n; i++) { const a = rand(TAU), q = rand(.3, 1) * R; S.emit('cs_twinkle', x + Math.cos(a) * q, y + Math.sin(a) * q, { vy: -20, s0: .1, s1: rand(.4, .8), life: rand(.4, .8), delay: rand(.3), vr: 2, layer }); } };
const burst = (S, t, a, b, x = 180, y = S.H / 2) => { S.fill(a); S.rays(x, y, 900, 16, t * .5, b, 1); };
// one slanted comic panel; draw() works in screen space, clipped
function panel(S, y0, y1, slant, draw) {
  const { ctx } = S, edge = () => { ctx.beginPath(); ctx.moveTo(-140, y0 + slant); ctx.lineTo(500, y0 - slant); ctx.lineTo(500, y1 - slant); ctx.lineTo(-140, y1 + slant); ctx.closePath(); };
  ctx.save(); edge(); ctx.save(); ctx.clip(); draw(); ctx.restore(); edge(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
}

// ---------- MO: best friend, worst bike ----------
// the front wheel comes off at WX,WY of his sprite; without it the bike rests on the bare fork
const mo = (S, x, y, k, o = {}, wheel = true) => {
  if (wheel) return actor(S, 'c1', x, y, k, o);
  const { ctx } = S;
  ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(k * (o.flip ? -1 : 1) * (o.sx ?? 1), k * (o.sy ?? 1)); ctx.translate(-100, -250);
  ctx.save(); ctx.beginPath(); ctx.rect(-60, -60, 340, 380); ctx.moveTo(139, 200); ctx.arc(160, 228, 40, -2.1, 2.1); ctx.closePath(); ctx.clip('evenodd');
  S.ext('c1', 100, 250, 1, { ay: 250 / 260 }); ctx.restore();
  ctx.lineCap = 'round'; for (const [w, c] of [[13, INK], [6.5, '#25b6e8']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(146, 190); ctx.lineTo(162, 232); ctx.stroke(); }
  ctx.restore();
};
const NOSE = .17;                                                 // tilt when the bare fork is on the ground
const moDown = (S, x, y, k, o = {}) => mo(S, x, y + 3 * k, k, { ...o, rot: NOSE + (o.rot || 0) }, false);
const moRide = {
  id: 'mo_ride', dur: 2.9, music: 'cutscene', art: HOME_ART, ext: [...HOME_EXT, 'c1', 'st_wheel'],
  cues: [[.15, 'pigeon', { pitch: 16, vol: .4 }], [.62, 'pigeon', { pitch: 17, vol: .7 }], [1.05, 'pigeon', { pitch: 19 }], [1.72, S => { S.sfx('bignote'); S.sfx('pop'); S.shake(4); }], [2.05, 'whoosh'], [2.1, 'crate_shake'], [2.5, S => { S.sfx('tap'); S.shake(7); }], [2.55, 'whoosh']],
  tick(S, t, s, dt) { s.a = (s.a || 0) - dt; if (t > 1.8 && t < 2.6 && s.a < 0) { s.a = .035; const [x] = moAt(t); S.emit('line', x + 48, FEET(S) + 20, { vx: -rand(120, 300), vy: -rand(40, 200), g: 500, s0: 1.4, s1: .4, life: .35, col: '#ffd21f' }); } },
  draw(S, t, s) {
    const y = FEET(S), [x, up] = moAt(t), fall = t > 1.72, trip = seg(t, 2.5, 2.9);
    s.V = view(S, 1.05 + seg(t, 2.4, 2.9) * .12, 180, S.H / 2 + 20);
    home(S, t, { can: false });
    const jolt = boing(t - 1.95, .1, 3, 6);
    actor(S, t > 1.8 ? 'jay_shock' : 'jay_idle', 280, y + 4 - (t > 1.8 ? Math.abs(boing(t - 1.92, 60, 1.6, 4)) : 0), .9, { flip: true, sx: 1 + jolt, sy: 1 - jolt });
    S.parts(0);
    if (t > .95) mo(S, x, y + 22 - up - trip * 30 * 1.4, .94, { rot: fall ? NOSE * seg(t, 1.72, 1.8) + inn(trip) * .9 : Math.sin(t * 13) * .055 }, !fall);
    if (fall) { const q = t - 1.72, wx = 112 + q * 250 + q * q * 120; put(S, 'st_wheel', wx, y - 2 + Math.min(0, -Math.abs(Math.sin(q * 7)) * 34 * Math.exp(-q * 1.5)), .98, { rot: q * 13 }); }
    S.parts(1); canAt(S, t, 40, y + 104);
  },
  over(S, t, s) {
    const y = FEET(S) - 200;
    word(S, 'squeak', 62, y + 40, t - .15, { size: 26, hold: .5, rot: .08, col: CREAM }); word(S, 'SQUEAK', 84, y, t - .62, { size: 36, hold: .5 }); word(S, 'SQUEEEAK', 148, y - 46, t - 1.05, { size: 44, hold: .62, rot: -.06, col: '#ff8a2b' });
    if (t > 1.72) word(S, 'TINK.', 180, y - 40, t - 1.72, { size: 44, hold: .75, col: '#7feaff' });
  }
};
const moAt = t => [t < 1.72 ? lerp(-130, 62, seg(t, .95, 1.72)) : lerp(62, 128, out(seg(t, 1.72, 2.5))) + seg(t, 2.5, 2.9) * 24, 0];
const moAir = {
  id: 'mo_air', dur: 2.8, music: 'cutscene', art: [...HOME_ART, 'cs_burst'], ext: ['bg_box', 'c1', 'k2', 'k2_happy', 'bag_p1', 'fx_bill', 'st_wheel'],
  cues: [[0, 'smooth'], [1.3, 'whoosh'], [1.62, 'sell'], [1.7, 'whoosh'], [2, 'cash_big', { vol: .6 }], [2.36, S => { S.sfx('explosion', { vol: .6 }); S.sfx('crate_shake'); S.shake(20); S.flash(.5); puffs(S, 112, FEET(S) + 20, 12, 1.5); spray(S, 112, FEET(S), 10, ['#4a4668', '#25b6e8', '#d8d4f2'], 420); }], [2.7, 'bignote']],
  draw(S, t, s) {
    const y = FEET(S), k = t / 2.3, land = t > 2.36, slow = 1 - seg(t, 2.2, 2.36);
    s.V = view(S, 1.12, 180, S.H / 2 + 24, -.03 * slow);
    place(S, 'box', y); tint(S, '#1b0c3a', .55 * slow);
    if (slow > 0) S.rays(120, y - 170, 900, 18, t * .12, '#ffd21f', .2 * slow);
    const pay = t > 1.62;
    actor(S, pay ? 'k2_happy' : 'k2', 282, y + 4, .92, { sy: 1 + Math.sin(t * 3) * .01, ...(land ? squash(t - 2.36, .06) : {}) });
    // everything Mo owned, in the air, unhurried
    const mx = lerp(96, 116, k), my = y - 92 - Math.sin(clamp(k) * Math.PI) * 74 + inn(seg(t, 2.2, 2.36)) * 96;
    if (!land) {
      put(S, 'st_wheel', 206 + t * 9, y - 292 + t * 26, .9, { rot: t * 1.6 });
      S.ctx.save(); S.ctx.translate(mx, my); S.ctx.rotate(lerp(.5, 2.55, k)); mo(S, 0, 120, .92, {}, false); S.ctx.restore();
    }
    const hand = [286 - 74, y - 116];
    lob(S, 'bag_p1', seg(t, 1.1, 1.62), mx + 34, my + 26, ...hand, 44, .42, { spin: 4 }); lob(S, 'fx_bill', seg(t, 1.66, 2.14), ...hand, mx + 20, my + 10, 60, .4, { spin: 5 });
    S.parts(0);
    if (land) { const q = seg(t, 2.36, 2.62); if (q < 1) S.spr('cs_burst', 112, y - 40, .3 + out(q) * .75, { rot: t, sx: 1 - inn(q), sy: 1 - inn(q) }); if (q > .5) moDown(S, 112, y + 18, .94, squash(t - 2.5, .16)); }
    S.parts(1); S.parts(0);
  },
  over(S, t, s) {
    const y = FEET(S);
    say(S, 'One bag?', ...s.V(150, y - 214), t - .2, { dx: -30, dy: -64, hold: 1.7 });
    say(S, 'Sure.', ...top(s.V, 276, y, .92), t - .78, { dx: 18, hold: 1.2 });
    if (t > 2.38) word(S, 'CRUNCH!', 124, y - 292, t - 2.38, { size: 52, col: '#ff8a2b' });
  }
};
const moTalk = {
  id: 'mo_talk', dur: 3.2, music: 'cutscene', art: [...HOME_ART, 'cs_boxflap'], ext: [...HOME_EXT, 'c1'],
  cues: [[.15, 'pop'], [1.65, 'pop'], [2.55, 'crate_shake'], [2.82, S => { S.sfx('plant'); S.shake(9); puffs(S, 182, FEET(S) + 96, 8, 1.2); }]],
  draw(S, t, s) {
    const y = FEET(S), hit = t - 2.82, f = seg(t, 2.5, 2.82), j = boing(hit, .5, 3, 7);
    s.V = view(S, 1.06, 180, S.H / 2 + 20);
    place(S, 'box', y); S.ext('home_box', 104, y - 34, 1.04, { ay: 214 / 220, sy: 1 - Math.max(0, seg(t, 2.4, 2.5) - f) * .04 });
    const jx = 284;
    moDown(S, 78, y + 26, .98, { rot: Math.sin(t * 5) * .012, sy: 1 + Math.sin(t * 9) * .008 });
    actor(S, t > 1.95 && t < 2.1 || t > 3.02 && t < 3.3 ? 'jay_blink' : 'jay_idle', jx, y + 16, .98, { flip: true, sx: 1 + boing(t - 1.65, .05), sy: 1 - boing(t - 1.65, .05) - Math.abs(j) * .04 });
    if (t > 2.45) S.spr('cs_boxflap', lerp(176, 182, f), lerp(y - 430, y + 84, inn(f)), .95, { rot: f < 1 ? f * 3.4 - .3 : 3.1 + boing(hit, .1, 4, 7), sy: lerp(.9, .5, f) });
    S.parts(0);
  },
  over(S, t, s) {
    const y = FEET(S);
    say(S, 'Heard you live in a box now.', ...top(s.V, 84, y + 26, .98, 246), t - .15, { dx: 40, dy: -122 });
    say(S, "It's a studio.", ...top(s.V, 272, y + 16, .98, 236), t - 1.65, { dx: 8, dy: -44 });
  }
};
const moDeal = {
  id: 'mo_deal', dur: 2.9, music: 'cutscene', art: ['cs_twinkle', 'cs_chips', 'cs_chip'], ext: ['st_shake', 'c1', 'st_wheel'],
  cues: [[.05, 'whoosh'], [.24, S => { S.sfx('buy_big'); S.sfx('sting'); S.shake(13); S.flash(.5); shine(S, 180, S.H * .46, 12, 150); }], [1.05, 'whoosh'], [1.2, 'pop'], [1.4, 'sting', { vol: .5 }], [1.75, 'harvest'], [2.05, 'harvest'], [2.35, 'harvest'], [2.62, S => { S.sfx('bignote'); S.shake(4); }]],
  tick(S, t, s) { for (const a of [1.75, 2.05, 2.35]) if (t > a && !s[a]) { s[a] = 1; spray(S, 190, S.H * .5 - 40, 5, ['#ffc21a', '#ff8a2b'], 160); } },
  draw(S, t, s) {
    const { ctx } = S, cy = S.H * .46;
    if (t < 1.05) {
      const k = inn(seg(t, .02, .24)), hit = t - .24, pump = hit > 0 ? Math.sin(hit * 15) * 18 * Math.exp(-hit * 2.2) : 0; s.V = view(S);
      burst(S, t, '#ff3d9a', '#ff78b8', 180, cy);
      ctx.save(); ctx.translate(180, cy + pump + (1 - k) * 120); ctx.rotate(pump * .003); const z = .95 * (1 + spring(hit, 3, 9) * (hit > 0 ? .1 : 0));
      if (k < 1) { ctx.scale(z, z); for (const d of [-1, 1]) { ctx.save(); ctx.translate(d * (1 - k) * 220, 0); ctx.beginPath(); ctx.rect(d < 0 ? -300 : 0, -200, 300, 400); ctx.clip(); S.ext('st_shake', 0, 0, 1); ctx.restore(); } }
      else S.ext('st_shake', 0, 0, z);
      ctx.restore(); S.parts(1); return;
    }
    const q = t - 1.05, y = Math.min(S.H * .5 + 190, S.H - 170); s.V = view(S, 1 + Math.max(0, .3 - q) * .6, 180, S.H / 2);
    burst(S, t, '#ff8a2b', '#ffb25a', 180, cy);
    const munch = t > 1.75 ? Math.sin(t * 26) * .02 : 0;
    moDown(S, 150, y, 1.42, { sx: 1 + munch, sy: 1 - munch, rot: Math.sin(t * 4) * .015 });
    // the wheel has opinions about where it lives
    const w = seg(t, 1.5, 2.3), f = seg(t, 2.35, 2.62); put(S, 'st_wheel', lerp(420, 316, out(w)), y - 14 + inn(f) * 22, 1.45, { rot: -w * 9 + Math.sin(t * 14) * .1 * (1 - f) * w, sy: lerp(1, .3, inn(f)) });
    for (const a of [1.45, 1.75, 2.05]) { const c = seg(t, a, a + .3); if (c > 0 && c < 1) S.spr('cs_chip', lerp(286, 184, c), lerp(y - 262, y - 204, c), 1.3, { rot: c * 6 }); }
    const cx = 306, cb = y - 236 + Math.sin(t * 12) * 3; sleeve(S, cx + 40, cb + 34, 420, cb + 70); S.spr('cs_chips', cx, cb, 1.05, { rot: -.25 + Math.sin(t * 12) * .06 });
    S.parts(1);
  },
  over(S, t, s) {
    if (t < 1.05) return;
    say(S, 'I work for snacks.', 150, Math.min(S.H * .5 - 176, S.H - 536), t - 1.25, { dx: -4, dy: -62 });
    card(S, t - 1.2, 'MO', 'Best friend. Worst bike.', { col: '#2f9e2f', y: S.H - 96 });
  }
};


// ---------- DAVE: 40% oregano ----------
const FLAKES = ['#3f8f3a', '#5fae3a', '#2f6e34'];
const junk = [['ing_banana', -88], ['ing_cola', -52], ['ing_battery', 50], ['ing_pickle', 86]];
function stall(S, x, y, j, k = 1) {                               // table with stock; j = rattle
  const { ctx } = S; ctx.save(); ctx.translate(x, y); ctx.scale(k * (1 + j * .3), k * (1 - j * .3));
  S.ext('st_table', 0, 0, 1, { ay: 120 / 124 }); S.text('SALE', 0, -54, 44, '#fff3d6', 12);
  for (const [id, dx] of junk) S.ext(id, dx, -112 - Math.abs(j) * 160 * (1 + noise(dx)), .36, { ay: .92, rot: j * 3 * noise(dx + 1) });
  ctx.restore();
}
const daveSlam = {
  id: 'dave_slam', dur: 2.7, music: 'street', art: HOME_ART, ext: [...HOME_EXT, 'k1', 'k4', 'rival', 'st_table', ...junk.map(j => j[0])],
  cues: [[.1, 'customer_in'], [.62, 'whoosh'], [.82, S => { S.sfx('explosion', { vol: .5 }); S.sfx('crate_shake'); S.shake(22); puffs(S, 232, FEET(S) + 44, 14, 1.5); }], [1.18, 'pop'], [1.5, 'pop'], [2.3, S => { S.sfx('bignote'); }]],
  draw(S, t, s) {
    const y = FEET(S), hit = t - .82, j = boing(hit, .3, 3.5, 6), f = inn(seg(t, .6, .82));
    s.V = view(S, 1.04 + boing(hit, .05, 2, 5), 180, S.H / 2 + 14);
    home(S, t, { j, can: false });
    // a customer on his way to Jay, who changes his mind
    const flee = seg(t, .82, 1.3), kx = lerp(lerp(440, 290, out(seg(t, 0, .7))), 520, inn(flee));
    if (flee < 1) walk(S, 'k1', kx, y - 6 - Math.abs(boing(hit, 60, 1.4, 4)), .82, t * 4, { flip: hit > .12 });
    if (t > 1.15) { const up = back(seg(t, 1.15, 1.42), 1.6), { ctx } = S; ctx.save(); ctx.beginPath(); ctx.rect(-100, -300, 700, y + 300 - 60); ctx.clip(); actor(S, 'rival', 250, y + 24 + (1 - up) * 230, .98, { sy: 1 + Math.sin(t * 8) * .008, rot: Math.sin(t * 5) * .02 }); ctx.restore(); }
    if (f > 0) stall(S, 246, lerp(-140, y + 44, f), j, .96);
    actor(S, hit > 0 && t < 2.1 ? 'jay_shock' : t > 2.1 ? 'jay_idle' : 'jay_sell', 70, y + 20 - (hit > 0 ? Math.abs(boing(hit, 70, 1.6, 4)) : 0), .92, { sx: 1 + j * .4, sy: 1 - j * .4 });
    S.parts(0);
  },
  over(S, t, s) {
    const y = FEET(S);
    if (t > .84) word(S, 'SLAM!', 236, y - 214, t - .84, { size: 64, hold: .5, col: '#ff8a2b' });
    say(S, 'This block has a sale on.', ...top(s.V, 242, y + 18, .98, 236), t - 1.5, { dx: -24, dy: -76 });
  }
};
const daveMe = {
  id: 'dave_me', dur: 2.65, music: 'street', art: ['cs_puff_dust'], ext: ['rival', 'rival_mad', 'st_table', ...junk.map(j => j[0])],
  cues: [[0, S => { S.sfx('sting'); S.shake(10); }], [.3, S => { S.sfx('crit'); S.shake(8); }], [1.3, 'whoosh', { vol: .5 }], [1.6, 'whoosh', { vol: .7 }], [2.02, S => {
    S.sfx('explosion', { vol: .4 }); S.sfx('pop'); S.shake(20); const y = S.H * .52 - 40;
    for (let i = 0; i < 70; i++) { const a = Math.PI + rand(-.7, .7), v = rand(300, 1000); S.emit('dot', 150, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.6, g: 120, s0: rand(.8, 2.4), life: rand(.5, .75), col: FLAKES[i % 3], layer: 1, pop: false }); }
  }]],
  draw(S, t, s) {
    const y = S.H * .52 + 210, inh = io(seg(t, 1.25, 1.95)), blow = seg(t, 2, 2.08), { ctx } = S;
    s.V = view(S, 1 + spring(t, 3, 9) * .12 + inh * .05, 180, S.H / 2);
    burst(S, t, '#7a2fd0', '#9a4ff0', 180, y - 240);
    const z = 1.45, tw = inh * (1 - blow) * Math.sin(t * 60) * .012;
    // the big intake, then all of it comes out
    actor(S, t > 1.3 ? 'rival_mad' : 'rival', 190 + inh * 24 * (1 - blow) - blow * 34 * Math.exp(-(t - 2) * 3), y, z, { sx: 1 + tw, sy: 1 + inh * .05 * (1 - blow) - blow * .1 * Math.exp(-(t - 2) * 6), rot: inh * .13 * (1 - blow) - blow * .2 * Math.exp(-(t - 2) * 2.5) });
    S.parts(1);
  },
  over(S, t) {
    const y = S.H * .52 + 210;
    say(S, 'ME.', 160, y - 346, t - .3, { size: 58, hold: .82, dx: -46, dy: -78 });
    if (t > 1.3 && t < 2.02) say(S, t < 1.62 ? 'ah...' : 'AH...', 172, y - 350, t < 1.62 ? t - 1.3 : t - 1.62, { size: t < 1.62 ? 26 : 38, dx: -46, dy: -50 });
    if (t > 2.02) word(S, 'CHOO!', 128, y - 356, t - 2.02, { size: 84, col: '#7be04a' });
    card(S, t - .1, 'DISCOUNT DAVE', '40% oregano. So far.', { col: '#1fa7a0', hold: 1.85, y: S.H - 96 });
  }
};
const daveCrack = {
  id: 'dave_crack', dur: 3.6, music: 'boss', art: HOME_ART, ext: [...HOME_EXT, 'rival', 'rival_mad', 'st_table', 'st_fists', ...junk.map(j => j[0])],
  cues: [[.5, 'pop'], [1.6, S => { S.sfx('whoosh'); S.sfx('boss_in'); S.shake(7); }], [2.02, S => { S.sfx('whoosh'); }], [2.22, S => { S.sfx('crit'); S.sfx('tap'); S.shake(16); }], [2.44, 'tap'], [2.8, S => { S.sfx('whoosh'); S.shake(5); }], [3.05, 'pop']],
  tick(S, t, s) { if (t < 1.5 && Math.random() < .35) S.emit('dot', rand(-20, 200), S.mid - 240, { vx: rand(-20, 20), vy: 120, g: 60, s0: rand(.5, 1.2), life: 2, col: FLAKES[Math.floor(rand(3))], layer: 1 }); },
  draw(S, t, s) {
    const y = FEET(S), { ctx } = S, z = 1.1 + inn(seg(t, 1.42, 1.62)) * 1.6;
    s.V = view(S, z, lerp(180, 96, seg(z, 1.1, 2.7)), lerp(S.H / 2 + 14, y - 160, seg(z, 1.1, 2.7)));
    home(S, t, { can: false });
    actor(S, 'rival', 270, y + 24, .94, { sy: 1 + Math.sin(t * 6) * .01 }); stall(S, 264, y + 44, 0, .94);
    // Jay, seasoned
    actor(S, t % 1.2 > .55 && t % 1.2 < .7 ? 'jay_blink' : 'jay_idle', 82, y + 20, 1, {}, () => { for (let i = 0; i < 26; i++) { const a = i / 26, x = 40 + noise(i + 4) * 120, yy = [24, 60, 140, 175][i % 4] + noise(i + 20) * 14 + (i % 4 === 0 ? Math.abs(x - 100) * .3 : 0); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, yy, 6, 0, TAU); ctx.fill(); ctx.fillStyle = FLAKES[i % 3]; ctx.beginPath(); ctx.arc(x, yy, 3.600, 0, TAU); ctx.fill(); } });
    S.parts(1);
  },
  over(S, t, s) {
    const y = FEET(S), { ctx } = S, H = S.H;
    say(S, "That's oregano.", ...top(s.V, 90, y + 20, 1), t - .5, { hold: .95, dx: 34 });
    if (t < 1.6) return;
    const a = out(seg(t, 1.6, 1.74)), b = out(seg(t, 2.02, 2.16)), c = out(seg(t, 2.8, 2.94)), y1 = H * .34, y2 = H * .7, off = 430;
    ctx.save(); ctx.translate((1 - a) * -off, 0); panel(S, -90, y1, 16, () => { burst(S, t, '#ff3d9a', '#ff78b8', 180, y1 / 2); actor(S, 'jay_idle', 120, y1 * .5 + 640, 3.9 + (t - 1.6) * .1); }); ctx.restore();
    if (b > 0) { const h = t - 2.22, q = h > 0 ? Math.sin(h * 40) * 8 * Math.exp(-h * 6) : 14 * (1 - seg(t, 2.1, 2.22)); ctx.save(); ctx.translate((1 - b) * off, 0); panel(S, y1, y2, 16, () => { burst(S, -t, '#ffc21a', '#ffe27a', 180, (y1 + y2) / 2); S.ext('st_fists', 180 + q, (y1 + y2) / 2 + 26, .92, { rot: q * .004 }); }); ctx.restore(); if (h > 0) word(S, 'CRACK!', 236, y1 + 44, h, { size: 58, col: '#ff4545' }); }
    if (c > 0) { ctx.save(); ctx.translate((1 - c) * -off, 0); panel(S, y2, H + 90, 16, () => { burst(S, t, '#1fa7a0', '#4fd0c6', 180, H * .86); actor(S, 'rival_mad', 236 + Math.sin(t * 70) * 1.5, H + 262, 2, {}); }); ctx.restore(); say(S, 'Gulp.', 190, H * .85, t - 3.05, { dx: -106, dy: -6, size: 34 }); }
  }
};

// ---------- FIVE-O: nice box ----------
const boxTop = (S, x, y, k, o) => movingBox(S, x, y, k, 0, o);
// the hand-hole in jay_hide: 'shut' = lids down, 'empty' = nobody home
function hole(S, x, y, k, what, o = {}) {
  const { ctx } = S; ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(k * (o.sx ?? 1), k * (o.sy ?? 1)); ctx.translate(-100, -250); ctx.fillStyle = '#2a163e';
  if (what === 'empty') { ctx.beginPath(); ctx.roundRect(53, 144, 78, 28, 8); ctx.fill(); }
  else for (const ex of [75, 107]) { ctx.beginPath(); ctx.ellipse(ex, 157, 14, 14, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e8c9a0'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ex, 153, 9, .5, 2.64); ctx.stroke(); }
  ctx.restore();
}
const fiveDive = {
  id: 'five_dive', dur: 2.05, music: 'cop', art: HOME_ART, ext: [...HOME_EXT, 'jay_hide', 'jay_cheer'],
  cues: [[.02, 'cop_warn'], [.5, S => { S.sfx('pop'); S.shake(4); }], [.95, 'whoosh'], [1.42, S => { S.sfx('hide'); S.shake(12); puffs(S, 200, FEET(S) + 32, 10, 1.2); }], [1.85, 'tap', { vol: .5 }]],
  draw(S, t, s) {
    const y = FEET(S) + 26, x = 200, k = 1.02, hit = t - 1.42, f = seg(t, .98, 1.42);
    s.V = view(S, 1.06, 180, S.H / 2 + 16);
    home(S, t, { night: .62, can: false }); sirens(S, t, .3); canAt(S, t, 318, FEET(S) - 6);
    const jump = Math.sin(seg(t, .5, .85) * Math.PI) * 34, cr = seg(t, .86, .98);
    if (hit < 0) actor(S, t > .5 ? 'jay_shock' : 'jay_sell', x, y - jump + f * 40, k * lerp(1, .84, inn(f)), { sx: 1 + cr * .12, sy: (1 - cr * .24) * lerp(1, .8, f) });
    if (t > .9) { const fy = lerp(y - 520, y, inn(f)); const rot = (1 - f) * -.5; if (hit > 0) boxTop(S, x, y, k, squash(hit, .2)); else { const { ctx } = S; ctx.save(); ctx.translate(x, fy); ctx.rotate(rot); ctx.beginPath(); ctx.rect(-140, -260, 280, 238); ctx.clip(); boxTop(S, 0, 0, k); hole(S, 0, 0, k, 'empty'); ctx.restore(); } }
    S.parts(0);
  },
  over(S, t) { word(S, '!', 208, FEET(S) - 262, t - .5, { size: 90, hold: .5, col: '#ff4545', rot: .06 }); word(S, 'WEE-OO', 90, S.mid - 170, t - .1, { size: 34, hold: .7, col: '#7feaff', rot: .06 }); word(S, 'WEE-OO', 254, S.mid - 226, t - .6, { size: 42, hold: .7, col: '#ff8a9a' }); }
};
const fiveBeam = {
  id: 'five_beam', dur: 4.4, music: 'none', art: [...HOME_ART, 'cs_trashcan'], ext: [...HOME_EXT, 'jay_hide', 'cop', 'cop_look'],
  cues: [[.05, 'tap', { vol: .5 }], [.35, 'tap', { vol: .6 }], [.65, 'tap', { vol: .7 }], [.95, 'whoosh', { vol: .4 }], [1.95, S => { S.sfx('sting'); S.shake(4); }], [3.3, 'pop'], [3.42, 'bignote', { vol: .4 }], [3.9, 'tap', { vol: .6 }], [4.2, 'tap', { vol: .5 }], [4.5, 'tap', { vol: .4 }]],
  draw(S, t, s) {
    const y = FEET(S) + 26, lean = io(seg(t, 2, 3.1)), gone = seg(t, 3.7, 4.5), found = t > 1.9, { ctx } = S;
    const z = lerp(1.04, 1.26, lean) - seg(t, 3.7, 4.2) * .2; s.V = view(S, z, lerp(180, 168, lean), lerp(S.H / 2 + 14, y - 130, lean));
    home(S, t, { night: .66, box: false, can: false }); canAt(S, t, 40, FEET(S) - 6);
    const bx = 128, k = 1.02; boxTop(S, bx, y, k, { sy: 1 + (found ? Math.sin(t * 50) * .003 : 0) });
    if ([2.35, 2.6, 3.05].some(a => t > a && t < a + .11)) hole(S, bx, y, k, 'shut');
    const cx = gone > 0 ? lerp(280, 470, gone) : lerp(470, 284, out(seg(t, 0, .85))) - lean * 6, ck = .98, away = gone > 0;
    // torch hand is at (22,155) in his sprite
    const hx = cx - 84 * ck, hy = y - 97 * ck;
    const [tx, ty] = path(t, [[.8, 40, y - 100], [1.35, 44, y - 40], [1.9, bx - 14, y - 98], [2, bx - 12, y - 97]]);
    if (!away) walk(S, 'cop_look', cx, y + 4, ck, seg(t, 0, .85) * 4, { rot: -lean * .05 }); 
    if (!away && t > .6) torch(S, hx, hy, found ? bx - 12 : tx, found ? y - 97 : ty, found ? 62 : 50, .5 * seg(t, .6, .8));
    if (away) walk(S, 'cop', cx, y + 4, ck, gone * 5, { flip: true });
    S.parts(0);
  },
  over(S, t, s) {
    const y = FEET(S) + 26;
    if (t > 2.1 && t < 3.25) for (let i = 0; i < 3; i++) { const q = t - 2.25 - i * .28; if (q > 0) { const [px, py] = s.V(236 + i * 22, y - 262); const { ctx } = S; ctx.beginPath(); ctx.arc(px, py - 14 - Math.abs(boing(q, 20, 2, 5)), 8, 0, TAU); ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke(); ctx.fill(); } }
    say(S, 'Nice box.', ...top(s.V, lerp(276, 430, seg(t, 3.7, 4.5)), y, .98), t - 3.2, { dx: -20, size: 32, hold: 1.2 });
  }
};
const fiveSigh = {
  id: 'five_sigh', dur: 3.3, music: 'moody', art: HOME_ART, ext: [...HOME_EXT, 'jay_hide', 'pablo', 'pablo2'],
  cues: [[.35, S => { S.sfx('smooth'); const y = FEET(S); for (let i = 0; i < 7; i++) S.emit('cs_puff_dust', 170 + rand(-20, 20), y - 160, { vx: rand(-60, 60), vy: rand(-110, -50), drag: 1.5, s0: .15, s1: rand(.3, .5), life: rand(.7, 1), delay: i * .04 }); }], [.95, 'pop'], [1.3, 'tap'], [1.62, 'tap'], [1.98, S => { S.sfx('pigeon'); S.shake(3); }], [2.3, 'pop'], [2.42, 'bignote', { vol: .4 }]],
  draw(S, t, s) {
    const y = FEET(S) + 26, sig = Math.sin(seg(t, .1, .35) * Math.PI / 2) * (1 - seg(t, .35, .45)), sag = Math.sin(seg(t, .38, .95) * Math.PI);
    const st1 = seg(t, 1.05, 1.35), st2 = seg(t, 1.4, 1.68), steps = st1 + st2, x = 160 + steps * 32, k = 1.12, land = t - 1.98;
    s.V = view(S, 1.12, 180, y - 140);
    home(S, t, { night: .62, box: false, can: false }); canAt(S, t, 40, FEET(S) - 6);
    const l = boing(land, .1, 3, 6), sy = 1 + sig * .07 - sag * .13 - l, sx = 1 - sig * .03 + sag * .07 + l;
    walk(S, 'jay_hide', x, y, k, steps, { sx, sy: sy - (t > 2.3 ? boing(t - 2.3, .06) : 0), rock: 1.3 });
    if (t > .38 && t < .98) hole(S, x, y, k, 'shut', { sx, sy });
    // Pablo needs somewhere to sit
    if (t > 1.6) { const f = out(seg(t, 1.6, 1.98)), top = y - 152 * k * sy; put(S, f < 1 && Math.floor(t * 16) % 2 ? 'pablo2' : 'pablo', lerp(-60, x + 6, f), lerp(top - 220, top, f), .62, { ay: .93, sy: 1 + l }); }
    S.parts(0);
  },
  over(S, t, s) { say(S, 'phew', ...s.V(150, FEET(S) - 140), t - .4, { hold: .7, size: 25, dx: -40, dy: -62 }); say(S, 'Nice bird.', 372, FEET(S) - 290, t - 2.3, { dx: -90, dy: -74, size: 30 }); }
};

// ---------- KNUCKLES ----------
const STEPS = [.35, 1, 1.6];
const b1Steps = {
  id: 'b1_steps', dur: 2.5, music: 'none', art: HOME_ART, ext: ['bg_box', 'pot_p1', 'p1_2', 'k1', 'k4', 'k8', 'k3'],
  cues: STEPS.map((a, i) => [a, S => { S.sfx('explosion', { vol: .3 + i * .15 }); S.sfx('crate_shake'); S.shake(7 + i * 6); const y = S.H * .74; spray(S, 180, y - 78, 6 + i * 4, ['#7a4a3a', '#5a3328'], 180 + i * 60); }]),
  draw(S, t, s) {
    const { ctx } = S, y = S.H * .74, j = STEPS.reduce((m, a, i) => m + Math.max(0, Math.sin(seg(t, a, a + .34) * Math.PI)) * (.35 + i * .3), 0), sh = io(seg(t, 1.05, 2.4));
    s.V = view(S, 1 + t * .02);
    ctx.save(); ctx.translate(180, y); ctx.scale(1.9, 1.9); ctx.translate(-180, -y); place(S, 'box', y - 30); ctx.restore();
    // everyone remembers an appointment
    ['k1', 'k4', 'k3', 'k8'].forEach((id, i) => { const a = 1.05 + i * .1, q = inn(seg(t, a, a + .75)), side = i % 2 ? 1 : -1, x = [70, 292, 20, 345][i]; walk(S, id, x + side * q * 330, y - 52 - (i > 1 ? 26 : 0) - (t < a ? j * 26 : 0), i > 1 ? .78 : .92, q > 0 ? t * 7 + i : 0, { flip: side > 0 && q > 0 }); });
    // the can jumps with every step, the water in the puddle rings
    ctx.lineWidth = 5; for (const a of STEPS) { const q = seg(t, a, a + .7); if (q > 0 && q < 1) { ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#ffe2b0'; ctx.beginPath(); ctx.ellipse(180, y + 14, 90 + q * 190, (90 + q * 190) * .2, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } }
    const last = STEPS.filter(a => a <= t).pop() ?? -9, sq = squash(t - last - .34, .12);
    tinCan(S, 180, y + 16 - j * 60, 1.9, { plant: 'p1_2', rot: Math.sin(t * 9) * j * .12, sway: Math.sin(t * 40) * .08 * Math.min(1, j * 2) + .02, ...sq });
    S.parts(1);
    // something very wide walks in front of the sun
    if (sh > 0) { ctx.save(); ctx.globalAlpha = .6 * sh; ctx.fillStyle = '#160a36'; ctx.translate(180, y + 60 + (1 - sh) * 420); ctx.beginPath(); ctx.moveTo(-300, 500); ctx.lineTo(-300, -190); ctx.bezierCurveTo(-250, -350, -170, -370, -112, -372); ctx.bezierCurveTo(-130, -540, -60, -600, 4, -628); ctx.bezierCurveTo(70, -600, 134, -540, 112, -372); ctx.bezierCurveTo(170, -370, 250, -350, 300, -190); ctx.lineTo(300, 500); ctx.fill(); ctx.restore(); }
  },
  over(S, t) { STEPS.forEach((a, i) => word(S, 'BOOM', [92, 262, 180][i], S.H * [.26, .2, .16][i], t - a, { size: [44, 58, 84][i], hold: i < 2 ? .6 : 9, col: ['#fff3d6', '#ffd21f', '#ff4545'][i] })); }
};
// the far end of the alley: a slot of evening, and the park beyond it
function exit(S, y, k = 1) {
  const { ctx } = S; ctx.save(); ctx.translate(180, y); ctx.scale(k, k); ctx.translate(-180, -y);
  ctx.save(); ctx.beginPath(); ctx.rect(52, -400, 256, y + 398); ctx.clip(); place(S, 'bench', y - 18, { k: .82, x: 176 }); ctx.restore();
  for (const d of [-1, 1]) {
    ctx.save(); ctx.translate(180, 0); ctx.scale(d, 1);
    ctx.fillStyle = '#7a3a66'; ctx.beginPath(); ctx.moveTo(-126, -400); ctx.lineTo(-126, y - 14); ctx.lineTo(-420, y + 230); ctx.lineTo(-420, -400); ctx.fill();
    ctx.fillStyle = '#5c2b58'; ctx.beginPath(); ctx.moveTo(-126, -400); ctx.lineTo(-126, y - 14); ctx.lineTo(-146, y + 3); ctx.lineTo(-146, -400); ctx.fill();
    ctx.strokeStyle = '#94507a'; ctx.lineWidth = 9; ctx.lineCap = 'butt'; ctx.beginPath(); for (let i = 0; i < 26; i++) { const x = -160 - noise(i + d) * 130, q = y - 60 - i * 34; ctx.moveTo(x, q); ctx.lineTo(x - 34, q + 3); } ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-126, -400); ctx.lineTo(-126, y - 14); ctx.lineTo(-420, y + 230); ctx.stroke(); ctx.restore();
  }
  ctx.fillStyle = '#6a4478'; ctx.beginPath(); ctx.moveTo(54, y - 14); ctx.lineTo(306, y - 14); ctx.lineTo(600, y + 230); ctx.lineTo(600, y + 700); ctx.lineTo(-240, y + 700); ctx.lineTo(-240, y + 230); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(54, y - 14); ctx.lineTo(306, y - 14); ctx.stroke();
  ctx.strokeStyle = '#5a3868'; ctx.lineWidth = 4; ctx.beginPath(); for (const q of [26, 78, 158, 270]) { ctx.moveTo(-300, y + q); ctx.lineTo(660, y + q); } for (let i = -4; i < 5; i++) for (let q = 0; q < 4; q++) { const a = [-12, 26, 78, 158][q], b = [26, 78, 158, 270][q], u = i + (q % 2) * .5; ctx.moveTo(180 + u * (62 + a * .5), y + a); ctx.lineTo(180 + u * (62 + b * .5), y + b); } ctx.stroke();
  ctx.fillStyle = 'rgba(255,214,130,.3)'; ctx.beginPath(); ctx.moveTo(54, y - 12); ctx.lineTo(306, y - 12); ctx.lineTo(400, y + 420); ctx.lineTo(-40, y + 420); ctx.fill();
  ctx.restore();
}
const b1Block = {
  id: 'b1_block', dur: 3.2, music: 'boss', art: HOME_ART, ext: ['bg_bench', 'b1'],
  cues: [[.35, 'whoosh'], [.75, S => { S.sfx('explosion', { vol: .6 }); S.shake(18); puffs(S, 180, S.mid + 224, 14, 1.8); }], [1, S => S.sfx('boss_in')], [1.36, S => { S.sfx('sting'); S.shake(12); }], [1.6, 'pop']],
  draw(S, t, s) {
    const y = S.mid + 90, f = inn(seg(t, .4, .75)), hit = t - .75, by = y + 128;
    s.V = view(S, lerp(1.14, 1, out(seg(t, 0, .5))) + boing(hit, .05, 2, 5) + Math.max(0, hit) * .015, 180, S.H / 2);
    exit(S, y);
    if (t > .35) {
      const k = 1.3; S.glow(180, by - 200, 280, '255,214,120', .75 * f);
      actor(S, 'b1', 180, lerp(-60, by, f), k, hit > 0 ? squash(hit, .1) : { sy: 1.08 });
      // backlit: he is most of the view now
      if (t < 1.3) tint(S, '#160a36', .25 * f * (1 - seg(t, .95, 1.3)));
    }
    S.parts(0);
  },
  over(S, t, s) { say(S, 'Nobody leaves my alley.', ...top(s.V, 172, S.mid + 218, 1.3, 288), t - 1.6, { dy: -66 }); card(S, t - 1.2, 'KNUCKLES', 'Ash Street. All of it.', { col: '#d3202f' }); }
};
const b1Peek = {
  id: 'b1_peek', dur: 4.3, music: 'boss', art: ['cs_twinkle'], ext: ['bg_bench', 'b1', 'b1_mad', 'jay_idle', 'jay_blink', 'jay_sad'],
  cues: [[.3, 'whoosh', { vol: .4 }], [.62, 'tap'], [1.1, 'whoosh', { vol: .4 }], [1.42, 'tap'], [1.75, 'pop'], [2.45, 'pop'], [3.1, S => { S.sfx('rare'); shine(S, 180, S.H * .36, 14, 130); }]],
  draw(S, t, s) {
    const y = S.mid + 60, z = 1, look = t > 3.05;
    s.V = view(S, z, 180, S.H / 2);
    if (look) {                                                     // what Jay sees
      const q = t - 3.05; S.ctx.save(); S.ctx.translate(180, S.H * .4); S.ctx.scale(1.05 + q * .06, 1.05 + q * .06); S.ctx.translate(-180, -S.H * .4); place(S, 'bench', S.H * .74, { k: 1.36, x: 196 }); S.ctx.restore();
      S.glow(210, S.H * .74 - 270, 260, '255,246,190', .25); S.parts(1);
      // two shoulders to look between
      const e = out(seg(t, 3.05, 3.5)); actor(S, 'b1', 390 + (1 - e) * 90, S.H + 230, 2.2, { rot: .05 }); actor(S, t > 3.9 && t < 4.02 ? 'jay_blink' : 'jay_idle', 66 - (1 - e) * 120, S.H + 270, 1.9, {}); return;
    }
    exit(S, y);
    const by = y + 120, lean = path(t, [[.25, 0], [.6, -1], [1.05, -1], [1.4, 1], [3, 1]]), block = path(t, [[.42, 0], [.66, -1], [1.22, -1], [1.46, 1], [3, 1]], out);
    actor(S, 'b1', 196 + block * 52, by, 1.12, { rot: block * .05, ...squash(t - (t < 1.2 ? .64 : 1.44), .05) });
    // Jay cranes his neck: sheared from the feet, so they stay put
    const { ctx } = S; ctx.save(); ctx.translate(150, by + 112); ctx.transform(1, 0, -lean * .32, 1, 0, 0); actor(S, 'jay_idle', 0, 0, .98, { sy: 1 + Math.abs(lean) * .05 }); ctx.restore();
  },
  over(S, t, s) {
    const y = S.mid + 60; if (t > 3.05) { word(S, 'A PARK.', 176, S.H * .17, t - 3.5, { size: 54, rot: -.04 }); return; }
    say(S, "What's back there?", ...s.V(160, y + 58), t - 1.75, { dx: -100, dy: -30, max: 80, size: 25, hold: 1.28 }); say(S, 'Nothing.', ...top(s.V, 240, y + 120, 1.12, 288), t - 2.4, { dx: -20, dy: -46, hold: .64 });
  }
};


// ---------- the park ----------
const PARK_ART = ['cs_puff_dust', 'cs_twinkle', 'cs_moon', 'st_pigeon', 'st_pigeon2'], PARK_EXT = ['bg_bench', 'home_bench', 'pablo', 'pablo2', 'st_hat'];
const parkHome = (S, y, x = 96) => S.ext('home_bench', x, y - 10, 1.05, { ay: 214 / 220 });
// Pablo with his feet on (x, y); wears Jay's cap when it is his turn
function pablo(S, x, y, k, { hat = false, flap = 0, ...o } = {}) {
  const { ctx } = S; ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(k * (o.flip ? -1 : 1) * (o.sx ?? 1), k * (o.sy ?? 1));
  S.ext(flap && Math.floor(flap * 14) % 2 ? 'pablo' : 'pablo2', 0, 0, 1, { ay: .93 });
  if (hat) S.ext('st_hat', 27, -88, .56, { rot: -.06 }); ctx.restore();
}
const bird = (S, x, y, k, t, i, o = {}) => { const p = Math.max(0, Math.sin(t * (5 + noise(i) * 4) + i * 9)); put(S, 'st_pigeon', x, y, k, { ay: 66 / 72, rot: p > .55 ? .5 * (p - .55) / .45 : 0, flip: noise(i + 7) > .5, ...o }); };

// ---------- PEARL: forty years ----------
const purse = (S, x, y, k, a, t) => {                             // something in there wants out: redraw the purse area, swollen
  if (a <= 0) return; const { ctx } = S, w = Math.sin(t * 31) * a;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(48, -8); ctx.rotate(w * .05); ctx.scale(1.03 + a * .06 + w * .05, 1.02 + a * .05 - w * .05); ctx.translate(-148, -242);
  ctx.beginPath(); ctx.ellipse(150, 206, 50, 54, 0, 0, TAU); ctx.clip(); S.ext('c2', 100, 250, 1, { ay: 250 / 260 }); ctx.restore();
};
const pearlFeed = {
  id: 'pearl_feed', dur: 3.5, music: 'cutscene', art: PARK_ART, ext: [...PARK_EXT, 'c2', 'jay_idle', 'jay_shock'],
  cues: [[.1, 'pigeon', { vol: .5 }], [.6, 'crate_shake', { vol: .5 }], [.95, 'pop'], [1.2, 'crate_shake', { vol: .6 }], [2, 'crate_shake'], [2.3, S => { S.sfx('pigeon'); S.sfx('pop'); S.shake(3); }], [2.45, 'pop']],
  tick(S, t, s, dt) { s.a = (s.a || 0) - dt; if (s.a < 0) { s.a = .5; const y = FEET(S); for (let i = 0; i < 4; i++) S.emit('dot', 128, y - 60, { vx: rand(20, 150), vy: rand(-150, -60), g: 620, s0: rand(.35, .6), life: 1, col: '#ffe2a8', floor: y + 60, pop: false }); } },
  draw(S, t, s) {
    const y = FEET(S), px = 92, k = .98, a = Math.max(Math.sin(seg(t, .55, .85) * Math.PI), Math.sin(seg(t, 1.15, 1.5) * Math.PI), seg(t, 1.95, 2.2) * (t < 2.3 ? 1.4 : 0));
    s.V = view(S, 1.06 + seg(t, 0, 3.5) * .05, 180, S.H / 2 + 24); place(S, 'bench', y); parkHome(S, y, 92);
    actor(S, t > 2.3 ? 'jay_shock' : 'jay_idle', 284, y + 10, .94, { flip: true, ...squash(t - 2.3, .08), rot: t < 2.3 ? -.05 * seg(t, .5, .9) : 0 });
    actor(S, 'c2', px, y + 26, k, { sy: 1 + Math.sin(t * 2.2) * .01 }); purse(S, px, y + 26, k, a, t);
    if (t > 2.3) { const u = back(seg(t, 2.3, 2.5), 2.4), { ctx } = S; ctx.save(); ctx.beginPath(); ctx.rect(0, -100, 400, y + 26 - 64 * k + 100); ctx.clip(); pablo(S, px + 50, y + 26 + 16 * k - u * 60, .76, {}); ctx.restore(); }
    for (let i = 0; i < 6; i++) bird(S, 120 + i * 40 + noise(i) * 14, y + 62 + (i % 3) * 22, .62, t, i);
    S.parts(0);
  },
  over(S, t, s) {
    const y = FEET(S);
    say(S, "Ma'am, your purse is moving.", ...top(s.V, 282, y + 10, .94), t - .95, { dx: -24, dy: -116 });
    say(S, 'It does that.', ...top(s.V, 78, y + 26, .98, 226), t - 2.45, { dx: 20, dy: -40 });
  }
};
const LINE = ['k4', 'k1'], SPOT = [166, 250], SOLD = [1.05, 1.6];
const pearlLine = {
  id: 'pearl_line', dur: 3, music: 'cutscene', art: PARK_ART, ext: [...PARK_EXT, 'c2', 'jay_sell', 'jay_idle', 'jay_sad', ...LINE, ...LINE.map(k => k + '_happy'), 'bag_p1', 'bag_p2', 'fx_bill'],
  cues: [[.05, 'customer_in'], ...SOLD.flatMap((a, i) => [[a, 'whoosh', { vol: .5 }], [a + .28, 'sell', { combo: i * .4 }], [a + .5, 'pop', { vol: .5 }]]), [2.5, 'sad']],
  draw(S, t, s) {
    const y = FEET(S), px = 40, inn1 = seg(t, 0, .95), step = inn1 < 1 ? inn1 * 7 : 0;
    s.V = view(S, .92, 180, S.H / 2 + 24); place(S, 'bench', y); parkHome(S, y, 70);
    // Jay thinks they are here for him. They walk straight past, and now he is last in line.
    LINE.forEach((id, i) => { const q = lerp(440 + i * 90, SPOT[i], out(inn1)), sold = t > SOLD[i] + .3; walk(S, sold ? id + '_happy' : id, q, y + 26, .74, step + i, sold ? squash(t - SOLD[i] - .3, .08) : {}); });
    actor(S, t < .75 ? 'jay_sell' : t < 2.45 ? 'jay_idle' : 'jay_sad', 342, y + 36, .8, { flip: t > .75, sy: 1 - boing(t - .75, .08), ...(t > 2.45 ? squash(t - 2.45, .08) : {}) });
    actor(S, 'c2', px, y + 38, .9, { sy: 1 + Math.sin(t * 2.2) * .01, rot: -.05 * seg(t, .2, .8) });      // she is looking at the pigeons
    LINE.forEach((id, i) => { const a = SOLD[i], hx = SPOT[i] - 26, hy = y - 42; lob(S, i % 2 ? 'bag_p2' : 'bag_p1', seg(t, a, a + .3), px + 46, y - 34, hx, hy, 90 + i * 34, .42); lob(S, 'fx_bill', seg(t, a + .2, a + .5), hx, hy, px + 46, y - 28, 70 + i * 30, .4); });
    for (let i = 0; i < 3; i++) bird(S, 40 + i * 110, y + 108 + (i % 2) * 18, .66, t, i + 20);
    S.parts(0);
  },
  over(S, t, s) { const y = FEET(S); SOLD.forEach((a, i) => word(S, 'FWIP', [150, 236][i], y - [214, 236][i], t - a, { size: 34 + i * 4, hold: .5, col: ['#fff3d6', '#ffd21f', '#ff8a2b'][i], rot: [-.1, .06, -.08][i] })); }
};
const pearlMove = {
  id: 'pearl_move', dur: 2.8, music: 'cutscene', art: PARK_ART, ext: ['c2', 'jay_idle', 'jay_shock'],
  cues: [[0, S => { S.sfx('sting'); S.shake(6); }], [.2, 'pop'], [1.62, 'whoosh', { vol: .5 }], [1.86, S => { S.sfx('crit'); S.sfx('tap'); S.shake(16); shine(S, 250, S.H * .5, 6, 50); }], [2, 'whoosh'], [2.55, S => { S.sfx('crate_shake'); S.shake(6); }]],
  draw(S, t, s) {
    const y = S.H * .5 + 200, wind = io(seg(t, 1.55, 1.78)), hip = inn(seg(t, 1.78, 1.86)), hit = t - 1.86; s.V = view(S);
    burst(S, t, '#a94fd6', '#bf74e4', 150, y - 180);
    const f = hit > 0 ? hit : 0;
    actor(S, hit > 0 ? 'jay_shock' : 'jay_idle', 296 + f * 330, y + 6 - f * 620 + f * f * 260, 1.2, { flip: true, rot: f * 7 });
    actor(S, 'c2', 118 - wind * 26 * (1 - hip) + hip * 44 * Math.exp(-f * 3), y + 10, 1.42, { rot: -wind * .1 * (1 - hip) + hip * .16 * Math.exp(-f * 4), sy: 1 - wind * .05 * (1 - hip) });
    S.parts(1);
  },
  over(S, t) {
    const y = S.H * .5 + 200;
    say(S, 'Forty years, sweetie. Move over.', 116, y - 318, t - .2, { dx: 44, dy: -74, max: 230 });
    if (t > 1.88) word(S, 'BUMP!', 280, y - 60, t - 1.88, { size: 54, hold: .8, col: '#ffd21f' });
    card(S, t - .5, 'GRANDMA PEARL', 'Nobody searches the purse.', { col: '#7a2fa8', y: S.H - 90 });
  }
};

// ---------- FLACO: the green sauce ----------
// Flaco without his cart: top half of the sprite, an apron, and legs that really run
function flacoRun(S, x, y, k, t, lean = .2) {
  const { ctx } = S, hipY = -62, ph = t * 15, bob = Math.abs(Math.sin(ph)) * 7;
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.scale(k, k); ctx.lineCap = ctx.lineJoin = 'round';
  for (const [d, col] of [[Math.PI, '#d5d0ea'], [0, '#fff']]) {
    const a = Math.sin(ph + d), lift = Math.max(0, Math.cos(ph + d)), hx = 6, hy = hipY - bob, fx = hx + a * 44, fy = -10 - lift * 30, kx = (hx + fx) / 2 + 16 * lift + 5, ky = (hy + fy) / 2;
    for (const [w, c] of [[34, INK], [22, col]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(kx, ky, fx, fy); ctx.stroke(); }
    ctx.save(); ctx.translate(fx + 6, fy + 2); ctx.rotate(a < 0 ? .5 * lift + .2 : 0); ctx.fillStyle = '#3a3350'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(3, 0, 19, 11, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  ctx.translate(-88, -250 - bob);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(62, 150); ctx.lineTo(56, 196); ctx.quadraticCurveTo(92, 212, 126, 196); ctx.lineTo(118, 150); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.rect(30, -20, 180, 186); ctx.moveTo(30, 166); ctx.clip(); S.ext('c3', 100, 250, 1, { ay: 250 / 260 }); ctx.restore();
  ctx.fillStyle = '#2fae62'; ctx.beginPath(); ctx.moveTo(74, 150); ctx.lineTo(70, 200); ctx.quadraticCurveTo(92, 208, 114, 200); ctx.lineTo(108, 150); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2fae62'; ctx.fillRect(77, 140, 29, 20);
  const sw = Math.sin(ph) * 12; for (const [w, c] of [[26, INK], [15, '#a5653c']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(56, 160); ctx.lineTo(50 + sw, 184); ctx.stroke(); }
  ctx.restore();
}
const SLOPE = .36;
const flacoHill = {
  id: 'flaco_hill', dur: 2.5, music: 'cutscene', art: PARK_ART, ext: ['bg_bench', 'c3', 'st_cart', 'ing_hotsauce', 'ic_star'],
  cues: [[0, 'whoosh'], [.3, 'crate_shake'], [.5, 'pop'], [.95, S => { S.sfx('crate_shake'); S.shake(8); }], [1.3, 'whoosh'], [1.6, S => { S.sfx('crate_shake'); S.shake(8); }], [2.1, 'whoosh']],
  tick(S, t, s, dt) { s.a = (s.a || 0) - dt; if (s.a < 0) { s.a = .07; S.emit('cs_puff_dust', 44, S.mid + 120, { vx: rand(-260, -160), vy: rand(-130, -60), s0: .14, s1: .36, life: .5, rot: rand(6) }); } },
  draw(S, t, s) {
    const { ctx } = S, d = t * 420, bump = Math.max(Math.sin(seg(t, .9, 1.2) * Math.PI), Math.sin(seg(t, 1.55, 1.85) * Math.PI)), gx = 180, gy = S.mid + 176;
    s.V = view(S, 1.04, 180, S.H / 2, Math.sin(t * 9) * .008); place(S, 'bench', S.mid + 330 - t * 34, { x: 236 - t * 40, k: 1.5 });
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(SLOPE);
    ctx.fillStyle = '#7fb23f'; ctx.fillRect(-600, 0, 1300, 1000); ctx.fillStyle = '#a8d455'; ctx.fillRect(-600, 0, 1300, 16); ctx.fillStyle = INK; ctx.fillRect(-600, -5, 1300, 6);
    ctx.strokeStyle = '#4d7f2f'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 26; i++) { const x = 460 - (noise(i) * 900 + d) % 900, y = 40 + noise(i + 9) * 420; ctx.moveTo(x - 8, y - 9); ctx.lineTo(x, y); ctx.lineTo(x + 8, y - 9); } ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 9; i++) { const x = 440 - (noise(i + 30) * 900 + d * 1.6) % 900; ctx.fillRect(x, -60 - noise(i + 3) * 150, 60, 5); }
    const cx = lerp(20, 84, seg(t, 0, 2.4)) + inn(seg(t, 2.1, 2.7)) * 300, h = bump * 46;
    S.ext('st_cart', cx, 3 - h, 1.14, { ay: 123 / 130, rot: bump * -.14 + Math.sin(t * 34) * .018 });
    for (let i = 0; i < 3; i++) { const a = .95 + i * .33, q = t - a; if (q > 0 && q < .9) S.ext('ing_hotsauce', cx - 20 - q * 240, -120 - q * 330 + q * q * 560, .42, { rot: q * 9 }); }
    ctx.restore();
    const fx = gx - 122 + seg(t, 2.1, 2.7) * 90, fy = gy - 122 * Math.tan(SLOPE) + seg(t, 2.1, 2.7) * 90 * Math.tan(SLOPE); flacoRun(S, fx - 6, fy, .94, t, .24);
    S.parts(0);
  },
  over(S, t, s) { say(S, 'STOP THAT TACO!', ...top(s.V, 92, S.mid + 124, .94, 262), t - .5, { dx: 34, dy: -52, max: 260, hold: 1.8 }); }
};
const flacoStop = {
  id: 'flaco_stop', dur: 3.1, music: 'cutscene', art: PARK_ART, ext: [...PARK_EXT, 'c3', 'st_cart', 'jay_shock', 'jay_idle', 'jay_sell'],
  cues: [[0, 'whoosh'], [.3, 'cop_warn', { vol: .3 }], [.8, 'tap'], [.86, 'quest', { vol: .7 }], [1.02, 'whoosh'], [1.36, S => { S.sfx('plant'); S.shake(7); puffs(S, 142, FEET(S) + 26, 8, 1); }], [1.7, 'pop'], [2.6, S => { S.sfx('ripe'); shine(S, 148, FEET(S) - 150, 5, 30); }]],
  tick(S, t, s, dt) { s.a = (s.a || 0) - dt; if (t < .75 && s.a < 0) { s.a = .03; S.emit('line', cartX(t) - 50, FEET(S) + 22, { vx: -rand(160, 380), vy: -rand(40, 200), g: 500, s0: 1.4, s1: .4, life: .35, col: '#ffd21f' }); } },
  draw(S, t, s) {
    const y = FEET(S), x = cartX(t), stop = t - .84, jump = seg(t, 1.02, 1.36), on = t > 1.36;
    s.V = view(S, 1.06 + seg(t, .84, .95) * .02 + seg(t, 1.6, 3) * .05, 180, S.H / 2 + 24); place(S, 'bench', y); parkHome(S, y, 60);
    actor(S, t < 1.36 ? 'jay_shock' : 'jay_idle', 302, y + 26, .92, { flip: true, rot: t < 1.1 ? .06 : 0, sy: t < .84 ? 1.03 : 1 });
    if (!on) {
      if (t > .7) { const fx = lerp(-90, 142, seg(t, .7, 1.36)), h = Math.sin(jump * Math.PI) * 120; if (jump <= 0) flacoRun(S, fx, y + 20, .8, t); else { const { ctx } = S; ctx.save(); ctx.beginPath(); ctx.rect(-200, -200, 800, y + 26 - 78 + 200); ctx.clip(); flacoRun(S, fx, y + 20 - h, .84, 1.02, jump * TAU); ctx.restore(); } }
      S.ext('st_cart', x, y + 28, .92, { ay: 123 / 130, rot: stop > 0 ? 0 : .03 + Math.sin(t * 40) * .01, sx: 1 + (stop > 0 ? boing(stop, .05) : 0) });
    } else actor(S, 'c3', 142, y + 26, .92, squash(t - 1.36, .14));
    S.parts(0); S.parts(1);
  },
  over(S, t, s) {
    const y = FEET(S); if (t > .86) word(S, 'ding.', 206, y - 100, t - .86, { size: 34, hold: .6, col: CREAM });
    say(S, 'Ask me for the green sauce.', ...top(s.V, 136, y + 26, .92, 242), t - 1.7, { dx: 20, dy: -72 });
  }
};
const cartX = t => lerp(-420, 142, out(seg(t, 0, .84)));
const QUEUE = ['k1', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8', 'k9', 'k10', 'k11', 'k12', 'k2'];
function around(u, F) {                                           // walk the block: front left to right, up the side, along the back, down the other side
  u = u - Math.floor(u); const fw = 172, bw = 118, d = 150, L = [.36, .52, .84, 1];
  if (u < L[0]) return [180 - fw + 2 * fw * u / L[0], F, 1];
  if (u < L[1]) { const q = (u - L[0]) / (L[1] - L[0]); return [180 + lerp(fw, bw, q), F - d * q, 1 - q * .3]; }
  if (u < L[2]) { const q = (u - L[1]) / (L[2] - L[1]); return [180 + bw - 2 * bw * q, F - d, .7]; }
  const q = (u - L[2]) / (1 - L[2]); return [180 - lerp(bw, fw, q), F - d * (1 - q), .7 + q * .3];
}
const flacoLine = {
  id: 'flaco_line', dur: 3, music: 'cutscene', art: PARK_ART, ext: ['bg_bench', 'c3', ...QUEUE, 'bag_p2', 'fx_bill'],
  cues: [[0, 'pop'], [.35, 'whoosh'], [.5, 'sell'], [.9, 'sell', { combo: .3 }], [1.2, S => { S.sfx('sting'); S.shake(9); }], [1.4, 'sell', { combo: .6 }], [1.8, 'sell', { combo: 1 }], [2.3, 'cash_big']],
  draw(S, t, s) {
    const { ctx } = S, F = S.mid + 150, z = lerp(2.5, 1, io(seg(t, .2, 1.3)));
    s.V = view(S, z, lerp(92, 180, seg(z, 2.5, 1)), lerp(F - 50, S.H / 2, seg(z, 2.5, 1)));
    place(S, 'bench', F - 120, { k: 1.1 }); ctx.fillStyle = '#6a6795'; ctx.fillRect(-200, F - 210, 800, 900); ctx.fillStyle = INK; ctx.fillRect(-200, F - 214, 800, 5);
    ctx.fillStyle = '#ffe27a'; for (let i = -1; i < 7; i++) ctx.fillRect(i * 74, F + 92, 40, 8);
    // the block
    ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.fillStyle = '#e3cfa6'; ctx.beginPath(); ctx.moveTo(-26, F + 34); ctx.lineTo(386, F + 34); ctx.lineTo(332, F - 176); ctx.lineTo(28, F - 176); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#bfa679'; ctx.beginPath(); ctx.moveTo(-26, F + 34); ctx.lineTo(386, F + 34); ctx.lineTo(386, F + 48); ctx.lineTo(-26, F + 48); ctx.closePath(); ctx.fill(); ctx.stroke();
    const N = 30, ring = []; for (let i = 0; i < N; i++) { const [x, y, q] = around(.135 + (i + .5) / N * .865 - t * .012, F); ring.push([y, x, q, i]); }
    ring.sort((a, b) => a[0] - b[0]); const folk = r => r.forEach(([y, x, q, i]) => actor(S, QUEUE[i % QUEUE.length], x, y - Math.abs(Math.sin(t * 5 + i * 1.7)) * 3, .4 * q, { flip: y < F - 1 ? x > 180 ? false : true : false }));
    folk(ring.filter(r => r[0] < F - 60));
    // corner building
    const bx = 84, bw = 192, bt = F - 330, bb = F - 40; ctx.fillStyle = '#d9694f'; ctx.fillRect(bx, bt, bw, bb - bt); ctx.fillStyle = '#b84c3c'; ctx.fillRect(bx + bw - 34, bt, 34, bb - bt); ctx.strokeRect(bx, bt, bw, bb - bt); ctx.fillStyle = '#8c3a3a'; ctx.beginPath(); ctx.roundRect(bx - 10, bt - 16, bw + 20, 24, 5); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 4.5; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { ctx.fillStyle = noise(r * 5 + c) > .4 ? '#ffe9a0' : '#5b86b8'; ctx.beginPath(); ctx.rect(bx + 18 + c * 42, bt + 26 + r * 56, 26, 36); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#3d2a52'; ctx.fillRect(bx + 14, bb - 78, bw - 28, 78); ctx.strokeRect(bx + 14, bb - 78, bw - 28, 78); for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#fff3d6' : '#2fae62'; ctx.beginPath(); ctx.moveTo(bx + 6 + i * 22.500, bb - 96); ctx.lineTo(bx + 28.500 + i * 22.500, bb - 96); ctx.lineTo(bx + 30 + i * 22.500, bb - 68); ctx.lineTo(bx + 5 + i * 22.500, bb - 68); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    folk(ring.filter(r => r[0] >= F - 60));
    actor(S, 'c3', 44, F + 14, .52, { sy: 1 + Math.sin(t * 14) * .02 });
    [.5, .9, 1.4, 1.8, 2.3, 2.7].forEach((a, i) => { lob(S, 'bag_p2', seg(t, a, a + .3), 60, F - 54, 96, F - 40, 34, .2); lob(S, 'fx_bill', seg(t, a + .15, a + .45), 96, F - 40, 56, F - 50, 40, .22); });
  },
  over(S, t, s) { say(S, 'Green sauce!', ...s.V(110, S.mid + 60), t - .05, { dx: 30, dy: -70, hold: .8 }); card(S, t - 1.1, 'TACO CART FLACO', 'Do not ask what is in it.', { col: '#2f9e2f', y: S.H - 92 }); }
};

// ---------- RED VIC ----------
const FLOCK = Array.from({ length: 74 }, (_, i) => ({ x: -10 + noise(i * 3 + 1) * 380, y: noise(i * 5 + 2), at: 1.3 + noise(i * 7 + 3) * .55, i })).sort((a, b) => a.y - b.y);
function lightning(S, x, y0, y1, seed, a) {
  if (a <= 0) return; const { ctx } = S; ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.6); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y0);
  for (let i = 1; i <= 7; i++) ctx.lineTo(x + (noise(seed + i) - .5) * 90 + i * 4, lerp(y0, y1, i / 7)); for (const [w, c] of [[17, INK], [10, '#8ff0ff'], [4.500, '#fff']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); } ctx.restore();
}
const b2Birds = {
  id: 'b2_birds', dur: 2.6, music: 'moody', art: PARK_ART, ext: [...PARK_EXT, 'jay_sad', 'jay_idle', 'jay_shock'],
  cues: [[0, 'rain'], [.42, S => { S.sfx('pigeon', { vol: .6 }); }], [.95, 'pigeon'], [1.3, S => { S.sfx('whoosh'); S.sfx('crate_shake'); S.shake(8); }], [1.45, 'pigeon'], [1.6, S => { S.sfx('pigeon', { pitch: -3 }); S.shake(12); }], [1.85, 'pigeon', { pitch: 4 }], [2.1, S => S.sfx('sting')]],
  draw(S, t, s) {
    const y = FEET(S); s.V = view(S, 1.06 + seg(t, 1.3, 2.8) * .06, 180, S.H / 2 + 24); place(S, 'bench', y, { night: .8 }); parkHome(S, y, 92);
    actor(S, t > 1.3 ? 'jay_shock' : t > .5 ? 'jay_idle' : 'jay_sad', 250, y + 14, .96, { rot: t < 1.3 ? Math.sin(t * 40) * .006 : 0, ...squash(t - 1.3, .06) });
    const land = (x, gy, at, i, k) => { const f = seg(t, at - .3, at); if (f <= 0) return; if (f < 1) put(S, Math.floor(t * 18 + i) % 2 ? 'st_pigeon2' : 'st_pigeon', x + (1 - f) * 120 * (noise(i) - .5) * 3, lerp(-60, gy, inn(f) * .4 + f * .6), k, { ay: 66 / 72, flip: noise(i + 7) > .5 }); else bird(S, x, gy, k, t > 2.05 ? 0 : t, i, { ...squash(t - at, .12), rot: 0, flip: t > 2.05 ? false : noise(i + 7) > .5 }); };
    for (const b of FLOCK) if (b.y > .02) land(b.x, y + 26 + b.y * 190, b.at, b.i, .6 + b.y * .34);
    for (let i = 0; i < 5; i++) land(24 + i * 34, y - 128 + (i % 2) * 2, 1.5 + noise(i) * .4, i + 90, .5);
    land(150, y + 54, .42, 200, .78); land(196, y + 70, .95, 201, .78);
    if (t > 1.6) land(252, y - 218, 1.75, 202, .62);
    S.splashes(t, y + 10, S.H + 20, .8); S.rain(t, .9); tint(S, '#2a4cff', .08);
  },
  over(S, t, s) { const y = FEET(S); word(S, 'coo', 150, y - 40, t - .45, { size: 26, hold: .5, col: CREAM }); word(S, 'coo', 214, y - 20, t - 1, { size: 26, hold: .3, col: CREAM }); if (t > 1.5) word(S, 'COO.', 180, S.mid - 170, t - 1.55, { size: 100, col: '#b9dcff' }); }
};
const FLASH = [.12, .78, 1.4];
const b2Vic = {
  id: 'b2_vic', dur: 3.7, music: 'boss', art: PARK_ART, ext: ['bg_bench', 'b2'],
  cues: [...FLASH.map((a, i) => [a, S => { S.sfx('explosion', { vol: .35 + i * .15 }); S.flash(.45, '#d6f2ff'); S.shake(8 + i * 5); }]), [1.45, 'boss_in'], [1.76, S => { S.sfx('sting'); S.shake(10); }], [2, 'pop'], [2.9, S => { S.sfx('ripe', { vol: .6 }); shine(S, 150, S.mid - 170, 5, 50); }]],
  draw(S, t, s) {
    const { ctx } = S, y = S.mid + 232, lit = FLASH.reduce((m, a) => Math.max(m, t >= a ? 1 - seg(t, a + .05, a + .4) : 0), 0), on = t > FLASH[2] ? 1 : 0;
    s.V = view(S, 1.02 + t * .014, 180, S.H / 2); place(S, 'bench', y, { night: 1 }); tint(S, '#0c0a2c', .42 * (1 - lit)); tint(S, '#bfe6ff', .3 * lit);
    FLASH.forEach((a, i) => { if (t >= a) lightning(S, [82, 300, 190][i], -30, y - [230, 260, 330][i], i * 11 + 3, 1 - seg(t, a + .16, a + .3)); });
    S.glow(180, y - 190, 260, '190,230,255', .3 + .4 * lit);
    // he combs to the beat of the thunder
    const beat = Math.sin(t * 7) * .02, dark = on ? 0 : 1 - lit * .5;
    actor(S, 'b2', 188, y, 1.3, { rot: beat, sy: 1 + Math.sin(t * 7) * .012 });
    tint(S, '#0c0a2c', .8 * dark);
    for (let i = 0; i < 9; i++) bird(S, 10 + i * 44, y + 26 + (i % 2) * 22, .72, 0, i, { flip: i > 4 });
    S.splashes(t, y, S.H + 20, .8); S.rain(t, 1); S.parts(1);
  },
  over(S, t, s) { say(S, "Park's mine. Birds are mine.", ...top(s.V, 180, S.mid + 232, 1.3, 288), t - 2, { dx: 6, dy: -60, max: 200 }); card(S, t - 1.6, 'RED VIC', 'Park Row. Hair by thunder.', { col: '#d3202f', y: S.H - 84 }); }
};
const b2Pablo = {
  id: 'b2_pablo', dur: 3.5, music: 'boss', art: PARK_ART, ext: [...PARK_EXT, 'b2', 'b2_mad', 'jay_sad', 'jay_shock', 'jay_idle', 'jay_cheer'],
  cues: [[0, 'rain'], [.5, 'tap', { vol: .5 }], [.75, 'tap', { vol: .6 }], [1, 'tap', { vol: .7 }], [1.3, S => { S.sfx('pigeon'); S.music('none'); }], [2.35, S => { S.sfx('bignote'); S.shake(5); }], [2.5, 'pop'], [2.95, 'pigeon', { vol: .7 }]],
  draw(S, t, s) {
    const y = FEET(S), f = seg(t, .3, 1.05), hop = Math.abs(Math.sin(f * Math.PI * 3)) * 26 * (f < 1 ? 1 : 0), puff = back(seg(t, 1.12, 1.35), 2), z = path(t, [[.9, 1.02], [1.5, 1.42], [2.2, 1.42], [2.45, 1.06], [3.7, 1.1]]), q = seg(z, 1.02, 1.42);
    s.V = view(S, z, lerp(180, 172, q), lerp(S.H / 2 + 24, y - 60, q)); place(S, 'bench', y, { night: .75 });
    actor(S, t > 2.6 ? 'jay_idle' : 'jay_shock', 70, y + 10, .9, { rot: t > 2.6 ? 0 : Math.sin(t * 50) * .006 });
    const mad = t > 2.35; actor(S, mad ? 'b2_mad' : 'b2', 276, y + 14, .98, { rot: mad ? 0 : Math.sin(t * 7) * .015, ...(mad ? squash(t - 2.35, .08) : {}) });
    for (let i = 0; i < 9; i++) bird(S, 214 + (i % 3) * 52 + Math.floor(i / 3) * 18 + noise(i) * 12, y + 74 + Math.floor(i / 3) * 40, .7, 0, i, { flip: !(t > 1.3) || i % 3 > 0, ...(t > 1.32 && t < 1.7 ? squash(t - 1.32 - noise(i) * .1, .14) : {}) });
    pablo(S, lerp(-20, 156, f), y + 56 - hop, .62 * (1 + puff * .16), { flap: f < 1 && f > 0 ? t : 0, sx: 1 + puff * .06 });
    S.splashes(t, y + 10, S.H + 20, .8); S.rain(t, .9); tint(S, '#2a4cff', .08);
  },
  over(S, t, s) {
    const y = FEET(S); say(S, 'Coo.', ...s.V(174, y - 10), t - 1.35, { dx: -4, dy: -58, size: 34, hold: 1 });
    say(S, 'TRAITOR.', ...top(s.V, 262, y + 14, .98, 288), t - 2.5, { dx: -10, dy: -50, size: 34 });
  }
};

// ---------- THE BENCH: out of the box ----------
const benchOut = {
  id: 'bench_out', dur: 2.86, music: 'moody', art: [...HOME_ART, 'cs_trashcan', 'cs_crate'], ext: ['home_box', 'jay_sell', 'pot_p1', 'p1_2'],
  cues: [[.1, 'crate_shake', { vol: .5 }], [.62, 'crate_shake', { vol: .6 }], [1.14, 'crate_shake', { vol: .7 }], [1.66, 'crate_shake', { vol: .8 }], [2.18, 'crate_shake'], [2.3, S => { S.sfx('whoosh'); S.sfx('milestone', { vol: .6 }); S.music('cutscene'); }]],
  tick(S, t, s, dt) { s.a = (s.a || 0) - dt; if (s.a < 0) { s.a = .26; S.emit('cs_puff_dust', 176, FEET(S) + 22, { vx: rand(-120, -60), vy: rand(-40, -10), s0: .1, s1: .3, life: .5, rot: rand(6) }); } },
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S) + 8, p = t / .52, st0 = Math.floor(p), push = io(clamp((p - st0) * 1.7)), d = (st0 + push) * 64, L = io(seg(t, .6, 2.7)), white = inn(seg(t, 2.1, 2.86));
    s.V = view(S, 1.12, 180, S.H / 2 + 30);
    ctx.fillStyle = '#4a2350'; ctx.fillRect(-100, -100, 600, y + 60);
    ctx.fillStyle = '#5f2f62'; for (let i = 0; i < 70; i++) { const x = 460 - (noise(i) * 620 + d * .6) % 620, q = -40 + Math.floor(noise(i + 80) * (y / 26)) * 26; if (q < y - 60) ctx.fillRect(x, q, 40, 14); }
    for (let i = 0; i < 2; i++) { const x = 440 - (i * 330 + 120 + d * .6) % 660, q = y - 420; ctx.fillStyle = '#2a1640'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.rect(x, q, 74, 96); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd35c'; ctx.globalAlpha = i ? 1 : .15; ctx.fillRect(x + 8, q + 8, 58, 80); ctx.globalAlpha = 1; ctx.beginPath(); ctx.moveTo(x + 37, q); ctx.lineTo(x + 37, q + 96); ctx.moveTo(x, q + 46); ctx.lineTo(x + 74, q + 46); ctx.stroke(); }
    ctx.fillStyle = '#3d2c5c'; ctx.fillRect(-100, y - 44, 600, 700); ctx.fillStyle = INK; ctx.fillRect(-100, y - 48, 600, 6);
    ctx.strokeStyle = '#51407a'; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i < 7; i++) { const x = 460 - (i * 100 + d) % 700; ctx.moveTo(x, y - 40); ctx.lineTo(x - 70, y + 400); } ctx.moveTo(-100, y + 60); ctx.lineTo(500, y + 60); ctx.stroke();
    // daylight, getting closer
    S.glow(400, y - 170, 120 + L * 420, '255,226,140', .35 + L * .65); S.rays(420, y - 170, 900, 16, t * .1, '#fff3b0', L * .32);
    ctx.save(); ctx.globalAlpha = .12 + L * .25; ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.moveTo(460, y - 40); ctx.lineTo(-100, y + 30); ctx.lineTo(-100, y + 260); ctx.lineTo(460, y + 260); ctx.fill(); ctx.restore();
    // every shove: he digs in and bobs, the box tips up on its far edge, bangs down and everything on the lid hops
    const u = clamp((p - st0) * 1.7), heave = Math.sin(u * Math.PI), bang = boing((p - st0) * .52 - .3, 1, 4, 9) * (p > .58 ? 1 : 0), foot = st0 % 2 ? 1 : -1, bx = 252 + heave * 7, by = y + 20, tip = heave * .055 - bang * .02;
    actor(S, 'jay_sell', 80 + heave * 12, y + 14 - heave * 9, 1.02, { rot: .1 + heave * .07 + foot * heave * .045, sy: 1 - heave * .04 + (1 - heave) * .015 * Math.sin(t * 12), sx: 1 + heave * .02 });
    ctx.save(); ctx.translate(bx + 88, by); ctx.rotate(tip); ctx.translate(-bx - 88, -by);
    S.ext('home_box', bx, by, .94, { ay: 214 / 220, sx: 1 - heave * .03, sy: 1 + heave * .02 - bang * .03 });
    tinCan(S, bx - 6, by - 140 - Math.max(0, bang) * 7 - heave * 2, .62, { plant: 'p1_2', rot: heave * .07 - bang * .06, sway: -heave * .2 + bang * .22 }); ctx.restore();
    // alley junk sliding by, close to the lens
    for (let i = 0; i < 2; i++) S.spr(i ? 'cs_trashcan' : 'cs_crate', 520 - (i * 420 + 130 + d * 1.9) % 840, S.H * .9464 + 155, i ? 2 : 1.7, { ay: .96 });
    S.parts(0);
    if (white > 0) { ctx.globalAlpha = white; S.fill('#fffbe6'); ctx.globalAlpha = 1; }
  }
};
const benchView = {
  id: 'bench_view', dur: 4.8, music: 'cutscene', art: PARK_ART, ext: ['bg_bench', 'home_box', 'jay_idle', 'jay_shock', 'jay_cheer', 'jay_blink', 'pot_p1', 'p1_2'],
  cues: [[0, S => { S.flash(1.4, '#fffbe6'); S.sfx('legend', { vol: .7 }); }], [.9, 'pigeon', { vol: .5 }], [1.1, 'whoosh', { vol: .4 }], [3, 'pop'], [3.9, S => S.sfx('smooth', { vol: .6 })]],
  draw(S, t, s) {
    const { ctx } = S, y = S.H * .76, k = Math.max(1.42, (S.H * .76 + 20) / 440), z = lerp(3.1, 1, io(seg(t, .15, 2.7))) + (t > 2.7 ? (t - 2.7) * .012 : 0), q = seg(z, 3.1, 1);
    s.V = view(S, z, lerp(172, 180, q), lerp(y - 74, S.H / 2, q));
    place(S, 'bench', y, { k, x: 158 }); const sx = 158 + 60 * k, sy = y - 225 * k;
    S.rays(sx, sy, 900, 16, t * .05, '#fff7c9', .17); S.glow(sx, sy, 210, '255,250,205', .4);
    // startled birds, going up over the skyline
    for (let i = 0; i < 9; i++) { const u = seg(t, .7 + noise(i) * .5, 3.6 + noise(i + 4)); if (u > 0 && u < 1) put(S, Math.floor(t * 12 + i) % 2 ? 'st_pigeon' : 'st_pigeon2', 60 + i * 26 + u * (120 + i * 26), y - 40 - out(u) * (260 + noise(i + 9) * 260), lerp(.5, .24, u), { rot: -.35 }); }
    ctx.save(); ctx.globalAlpha = .22; ctx.fillStyle = '#4a2350'; ctx.beginPath(); ctx.moveTo(150, y + 2); ctx.lineTo(210, y + 2); ctx.lineTo(140, y + 130); ctx.lineTo(20, y + 130); ctx.fill(); ctx.restore();
    S.ext('home_box', 232, y + 4, .52, { ay: 214 / 220 }); tinCan(S, 244, y + 4 - 81, .3, { plant: 'p1_2', sway: Math.sin(t * 2) * .05 });
    const awe = t < 1.9; actor(S, awe ? 'jay_shock' : t > 3.9 ? 'jay_blink' : 'jay_idle', 162, y + 6, .52, squash(t - 1.9, .05));
    // the alley he came out of frames it all
    ctx.fillStyle = '#2a1240'; for (const d of [-1, 1]) { ctx.save(); ctx.translate(180, 0); ctx.scale(d, 1); ctx.beginPath(); ctx.moveTo(-150, -300); ctx.lineTo(-150, y - 6); ctx.lineTo(-250, y + 260); ctx.lineTo(-700, y + 260); ctx.lineTo(-700, -300); ctx.fill(); ctx.strokeStyle = '#ffca6a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-149, -300); ctx.lineTo(-149, y - 6); ctx.lineTo(-248, y + 260); ctx.stroke(); ctx.strokeStyle = '#3d1c55'; ctx.lineWidth = 9; ctx.beginPath(); for (let i = 0; i < 18; i++) { ctx.moveTo(-160, y - 40 - i * 40); ctx.lineTo(-160 - 20 - noise(i) * 16, y - 40 - i * 40); } ctx.stroke(); ctx.restore(); }
  },
  over(S, t, s) { say(S, 'So THAT is where they keep the sun.', ...top(s.V, 164, S.H * .76 + 6, .52), t - 3, { dx: 12, dy: -72, max: 190 }); }
};
const BENCH_X = 256, ARM = S => [BENCH_X - 118, FEET(S) + 24 - 78];
const benchFlag = {
  id: 'bench_flag', dur: 4.1, music: 'cutscene', art: [...PARK_ART, 'st_bench'], ext: [...PARK_EXT, 'home_box', 'jay_cheer', 'jay_sell', 'jay_idle', 'jay_shock', 'jay_idle_nohat', 'jay_blink_nohat', 'pot_p1', 'p1_2'],
  cues: [[.1, 'pop'], [.55, 'whoosh'], [.98, S => { S.sfx('milestone'); S.sfx('plant'); S.shake(13); S.flash(.4, '#fff3b0'); const [x, y] = ARM(S); shine(S, x, y - 40, 16, 110); puffs(S, x, y, 6, .6); }], [1.95, 'pigeon'], [2.1, 'whoosh'], [2.36, S => { S.sfx('smooth'); S.shake(4); }], [2.75, 'pop'], [3.1, S => { S.sfx('tap'); S.sfx('pigeon', { pitch: 3 }); }]],
  draw(S, t, s) {
    const y = FEET(S), [ax, ay] = ARM(S), hit = t - .98, z = path(t, [[0, 1.12], [.7, 1.2], [.98, 1.26], [1.7, 1.08]]);
    s.V = view(S, z, 180 - (z - 1.08) * 170, S.H / 2 + 30); place(S, 'bench', y);
    if (hit > 0 && hit < 1.1) S.rays(ax, ay - 30, 900, 14, t * .6, '#fff3b0', .5 * (1 - seg(hit, .5, 1.1)));
    S.ext('home_box', 300, y - 26, .7, { ay: 214 / 220 });
    bench(S, BENCH_X, y + 24, 1, hit > 0 ? squash(hit, .05) : {});
    // up like a trophy, down like a flag
    const up = back(seg(t, .08, .4), 1.6), dn = inn(seg(t, .72, .98)), hx = 68, cx = hit > 0 ? ax : lerp(lerp(hx + 54, hx + 72, up), ax, dn), cy = hit > 0 ? ay : lerp(lerp(y - 60, y - 158, up), ay, dn);
    const stolen = t > 2.36, pose = stolen ? (t > 3.6 && t < 3.74 ? 'jay_blink_nohat' : 'jay_idle_nohat') : hit < 0 ? (up > .3 ? 'jay_cheer' : 'jay_idle') : hit < .22 ? 'jay_sell' : hit < 1.1 ? 'jay_cheer' : 'jay_idle';
    actor(S, pose, hx, y + 16 - (hit > .22 && hit < 1.1 ? Math.abs(Math.sin(hit * 9)) * 16 : 0), .92, { sy: 1 + (hit < 0 ? up * .03 : -boing(hit, .1)) - boing(t - 2.36, .08), rot: hit > 0 && hit < .2 ? .1 : 0 });
    if (hit > 0) S.glow(ax, ay - 40, 80, '220,255,150', .5);
    tinCan(S, cx, cy + 2, .74, { plant: 'p1_2', sway: Math.sin(t * 3) * .05 + boing(hit, .3), ...(hit > 0 ? squash(hit, .2) : {}) });
    // a pigeon with taste
    const a = seg(t, 1.8, 2.36), b = seg(t, 2.36, 3.1), py = y - 206; if (t > 1.8) { const x = b > 0 ? lerp(hx + 4, 276, b) : lerp(420, hx + 4, a), q = b > 0 ? lerp(py, y - 100, b) - Math.sin(b * Math.PI) * 130 : lerp(S.mid - 250, py, a); pablo(S, x, q, .72, { hat: b > 0, flap: b < 1 ? t : 0, flip: b === 0 || b >= 1, ...(b >= 1 ? squash(t - 3.1, .14) : {}) }); }
    S.parts(0); S.parts(1);
  },
  over(S, t, s) { const y = FEET(S); say(S, 'My hat.', ...top(s.V, 74, y + 16, .92, 230), t - 2.75, { dx: 26, dy: -52 }); say(S, 'Coo.', ...s.V(262, y - 176), t - 3.25, { dx: 10, dy: -50 }); }
};
// Jay asleep along the bench. (x, base) = left end of st_sleep and the seat top. The blanket follows chest, hip and knees and rises with each breath
function sleeper(S, t, x, base) {
  const { ctx } = S, br = Math.sin(t * 1.9) * 1.8, X = v => x + v, Y = v => base - 100 + v;
  S.spr('st_sleep', x, base - 100, 1, { ax: 0, ay: 0 });
  ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 5.500; ctx.fillStyle = '#5b3fd6';
  const p = new Path2D(); p.moveTo(X(124), Y(107)); p.bezierCurveTo(X(119), Y(88), X(118), Y(64), X(126), Y(49 - br)); p.bezierCurveTo(X(140), Y(46 - br), X(156), Y(47 - br), X(168), Y(56 - br * .6));
  p.bezierCurveTo(X(178), Y(62), X(190), Y(60), X(202), Y(52)); p.bezierCurveTo(X(212), Y(45), X(222), Y(46), X(228), Y(56)); p.bezierCurveTo(X(232), Y(66), X(236), Y(71), X(243), Y(74)); p.lineTo(X(246), Y(107));
  for (let i = 0; i < 9; i++) { const q = 246 - i * 13.500; p.quadraticCurveTo(X(q - 6.750), Y(i % 2 ? 110 : 116), X(q - 13.500), Y(107)); } p.closePath(); ctx.fill(p);
  ctx.save(); ctx.clip(p); ctx.fillStyle = '#7a5cf0'; ctx.beginPath(); ctx.moveTo(X(118), Y(40)); ctx.lineTo(X(132), Y(40)); ctx.quadraticCurveTo(X(126), Y(76), X(133), Y(120)); ctx.lineTo(X(118), Y(120)); ctx.fill();
  ctx.lineWidth = 4; for (const [px, py, c, q] of [[146, 74, '#ff8a2b', .06], [206, 78, '#ffc21a', -.08]]) { ctx.save(); ctx.translate(X(px), Y(py)); ctx.rotate(q); ctx.fillStyle = c; ctx.beginPath(); ctx.rect(0, 0, 19, 18); ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.strokeStyle = '#3f2aa6'; ctx.lineWidth = 4.500; ctx.beginPath(); ctx.moveTo(X(176), Y(66)); ctx.quadraticCurveTo(X(184), Y(80), X(180), Y(98)); ctx.moveTo(X(228), Y(62)); ctx.quadraticCurveTo(X(222), Y(68), X(212), Y(70)); ctx.moveTo(X(233), Y(80)); ctx.quadraticCurveTo(X(235), Y(90), X(231), Y(100)); ctx.stroke(); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 5.500; ctx.stroke(p);
  S.spr('st_sleeparm', X(108), Y(64), .94, { ax: .5, ay: 16 / 90, rot: Math.sin(t * 1.9 - .5) * .035 });
  return Y(47 - br);
}
const benchNight = {
  id: 'bench_night', dur: 5, music: 'moody', art: [...PARK_ART, 'st_bench2', 'st_sleep', 'st_sleeparm'], ext: [...PARK_EXT, 'pot_p1', 'p1_2'],
  cues: [[.2, 'smooth', { vol: .5 }], [1.5, 'pigeon', { vol: .4 }], [2.2, 'ripe', { vol: .5 }], [2.7, 'pop'], [3.6, S => S.sfx('grow', { vol: .5 })]],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S), n = io(seg(t, 0, 1.6)), u = seg(t, 0, 5), ax = 40, ay = y + 24 - 78;
    s.V = view(S, lerp(1.06, 1, u), 180, lerp(y - 90, S.H / 2 + 10, io(u))); place(S, 'bench', y, { night: n }); moonlit(S, t, y, n);
    const st0 = seg(t, 2.2, 2.75); if (st0 > 0 && st0 < 1) { const x = lerp(330, 120, st0), q = lerp(y - 520, y - 400, st0); ctx.lineCap = 'round'; for (const [w, a] of [[7, .35], [3, 1]]) { ctx.globalAlpha = a * (1 - st0 * .6); ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, q); ctx.lineTo(x + 70, q - 40); ctx.stroke(); } ctx.globalAlpha = 1; }
    tint(S, '#241a6a', .06 * n);
    S.spr('st_bench2', 180, y + 24, 1, { ay: 128 / 132 }); const top = sleeper(S, t, 30, y + 24 - 47);
    S.glow(ax, ay - 40, 70, '200,255,170', .4 * n); tinCan(S, ax, ay + 2, .62, { plant: 'p1_2', sway: Math.sin(t * 1.6) * .05 });
    pablo(S, 178, top + 3, .56, { hat: true, flip: true, sy: 1 - Math.sin(t * 1.9 - .3) * .03 });
    tint(S, '#1c1466', .1 * n);
  },
  over(S, t, s) {
    const y = FEET(S);
    if (t > 1.3) for (let i = 0; i < 3; i++) { const q = (t * .42 + i / 3) % 1, [x, zy] = s.V(116 + q * 26 + Math.sin(q * 9) * 7, y - 106 - q * 110); if (t > 1.3 + i * .5 && (t < 2.6 || t > 4.1)) { S.ctx.globalAlpha = Math.sin(q * Math.PI); S.text('z', x, zy, 16 + q * 20, '#d6ecff'); S.ctx.globalAlpha = 1; } }
    say(S, 'Upgrade.', ...s.V(114, y - 106), t - 2.7, { dx: 22, dy: -112, size: 34 });
    const e = seg(t, 4.65, 5); if (e > 0) { S.ctx.globalAlpha = e; S.fill('#120822'); S.ctx.globalAlpha = 1; }
  }
};

export const EARLY = {
  mo: tempo(1.12, [moRide, moAir, moTalk, moDeal]), dave: tempo(1.08, [daveSlam, daveMe, daveCrack]), five0: tempo(1.12, [fiveDive, fiveBeam, fiveSigh]), b1: tempo(1.1, [b1Steps, b1Block, b1Peek]),
  bench: tempo(1.05, [benchOut, benchView, benchFlag, benchNight]), pearl: tempo(1.1, [pearlFeed, pearlLine, pearlMove]), flaco: tempo(1.05, [flacoHill, flacoStop, flacoLine]), b2: tempo(1.1, [b2Birds, b2Vic, b2Pablo])
};
