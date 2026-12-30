// Story, part two: the motel, the apartment, the trap house. Script in STORY.md, shared pieces in kit.js and kit2.js, player in cutscene.js.
import { lerp, seg, inn, out, io, back, boing, spring, rand, noise, INK, CREAM, TAU } from '../cutscene.js';
import { register } from '../sprites.js';
import { view, path, actor, walk, squash, say, word, card, place, tinCan, wet, sirens, torch } from './kit.js';
import { cut, mixJay, holdJay, MICRO, micro, note, rr, poly, blob, path2, cord, at, puffs, spray, shine, flick, party, every, room, pane, endFade, pablo } from './kit2.js';

const FEET = S => S.mid + 196;
const head = (V, x, y, k = 1, h = 238) => V(x, y - h * k);       // just above somebody's head
const PUFF = ['cs_puff_dust', 'cs_puff_smoke', 'cs_twinkle'];
const st = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
export const MID_ART = {
  st2_key7: { w: 130, h: 210, svg: `<g ${st}><path d="M66 58 L66 26" stroke-width="13"/><path d="M66 58 L66 26" stroke="#c8d0e6" stroke-width="4"/><circle cx="66" cy="22" r="15" fill="none" stroke-width="14"/><circle cx="66" cy="22" r="15" fill="none" stroke="#c8d0e6" stroke-width="5"/><path d="M80 24 L112 46 M100 38 l-7 10 M108 44 l-7 10" stroke-width="13"/><path d="M80 24 L112 46 M100 38 l-7 10 M108 44 l-7 10" stroke="#ffc21a" stroke-width="5"/><path d="M24 60 L108 56 L122 110 L112 204 L18 204 L8 112 Z" fill="#ff3d9a"/><path d="M100 57 L108 56 L122 110 L112 204 L96 204 L106 112 Z" fill="#c21f74" stroke="none"/><path d="M24 60 L108 56 L122 110 L112 204 L18 204 L8 112 Z" fill="none"/><circle cx="66" cy="74" r="7" fill="${INK}" stroke="none"/></g><path d="M36 104 H90 L58 184" fill="none" ${st} stroke-width="27"/><path d="M36 104 H90 L58 184" fill="none" stroke="#fff3d6" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"/>`.replace(/stroke-width="5" stroke-linejoin="round" stroke-linecap="round" stroke-width/g, 'stroke-linejoin="round" stroke-linecap="round" stroke-width') },
  st2_phone: { w: 130, h: 96, svg: `<g ${st}><path d="M26 48 H104 L118 88 H12 Z" fill="#ff4545"/><path d="M92 48 H104 L118 88 H98 Z" fill="#c01f3a" stroke="none"/><path d="M26 48 H104 L118 88 H12 Z" fill="none"/><circle cx="65" cy="68" r="14" fill="#fff3d6"/><circle cx="65" cy="68" r="4" fill="${INK}" stroke="none"/><path d="M42 48 V36 M88 48 V36" stroke-width="13"/></g>` },
  st2_receiver: { w: 130, h: 50, svg: `<g ${st}><path d="M10 40 C4 22 16 8 34 8 H96 C114 8 126 22 120 40 C112 48 94 48 88 38 V28 H42 V38 C36 48 18 48 10 40 Z" fill="#ff4545"/><path d="M30 17 H84" stroke="#ff9a8c" stroke-width="4"/></g>` },
  // ice cream van, nose to the right. hatch: x 150..268, y 58..122. back door: x 26..126
  st2_van: { w: 360, h: 236, svg: `<g ${st}><path d="M10 40 C10 30 18 24 28 24 H284 C304 24 314 34 320 52 L336 108 C346 112 352 120 352 132 V196 H10 Z" fill="#fff3d6"/><path d="M12 146 H350 V196 H12 Z" fill="#ff8ac4" stroke="none"/><path d="M12 176 H350 V194 H12 Z" fill="#d9528f" stroke="none"/><path d="M12 146 C24 160 36 160 48 146 C60 160 72 160 84 146 C96 160 108 160 120 146 C132 160 144 160 156 146 C168 160 180 160 192 146 C204 160 216 160 228 146 C240 160 252 160 264 146 C276 160 288 160 300 146 C312 160 330 160 350 146" fill="#fff3d6"/><path d="M10 40 C10 30 18 24 28 24 H284 C304 24 314 34 320 52 L336 108 C346 112 352 120 352 132 V196 H10 Z" fill="none"/>
    <path d="M286 48 H304 L322 106 H286 Z" fill="#7fd8ff"/><path d="M294 54 L306 98" stroke="#fff" stroke-width="4"/><rect x="150" y="46" width="118" height="92" rx="4" fill="#3a1f4a"/><circle cx="346" cy="152" r="9" fill="#ffe27a"/>
    <circle cx="82" cy="200" r="28" fill="#3a3350"/><circle cx="82" cy="200" r="11" fill="#c8d0e6"/><circle cx="280" cy="200" r="28" fill="#3a3350"/><circle cx="280" cy="200" r="11" fill="#c8d0e6"/></g>` },
  st2_vandoor: { w: 120, h: 130, svg: `<g ${st}><rect x="8" y="6" width="104" height="118" rx="8" fill="#ffe4ee"/><path d="M96 10 H104 C108 10 110 12 110 16 V114 C110 120 108 122 104 122 H96 Z" fill="#e8b0cc" stroke="none"/><rect x="8" y="6" width="104" height="118" rx="8" fill="none"/></g>` },
  st2_lock: { w: 40, h: 48, svg: `<g ${st}><path d="M11 24 V14 C11 2 29 2 29 14 V24" fill="none" stroke-width="12"/><path d="M11 24 V14 C11 2 29 2 29 14 V24" fill="none" stroke="#c8d0e6" stroke-width="4"/><rect x="5" y="20" width="30" height="24" rx="5" fill="#ffc21a"/><path d="M29 22 V42" stroke="#e08a12" stroke-width="6" stroke-linecap="butt"/><circle cx="19" cy="30" r="3.5" fill="${INK}" stroke="none"/><path d="M19 32 V38" stroke-width="4"/></g>`.replace(/stroke-width="5" stroke-linejoin="round" stroke-linecap="round" stroke-width/g, 'stroke-width') },
  st2_cap: { w: 120, h: 90, svg: `<g ${st}><path d="M10 74 C8 34 34 8 66 10 C96 12 112 34 106 62 L92 58 C94 44 88 38 82 38 C90 48 92 60 90 74 Z" fill="#6fb8ff"/><path d="M24 48 C30 30 44 20 58 20" stroke="#c9e6ff" stroke-width="5"/><rect x="5" y="66" width="90" height="16" rx="8" fill="#fff"/><circle cx="101" cy="68" r="11" fill="#fff"/></g>` },
  st2_speaker: { w: 90, h: 140, svg: `<g ${st}><rect x="6" y="6" width="78" height="128" rx="7" fill="#3a3350"/><path d="M70 8 H78 C82 8 82 12 82 14 V126 C82 130 82 132 78 132 H70 Z" fill="#241d38" stroke="none"/><circle cx="43" cy="38" r="17" fill="#6a628c"/><circle cx="43" cy="38" r="6" fill="${INK}"/></g>` }
};
register(MID_ART);

// ---------- MOTEL ----------
const board = (S, t, x, y, k) => at(S, x, y, k, 0, ctx => {
  // VACANCY, except the N has other plans
  rr(S, -66, -21, 132, 42, 6, '#2a1245', 5); ctx.lineWidth = 2; ctx.strokeStyle = '#5b2a86'; ctx.strokeRect(-60, -15.5, 120, 31);
  const buzz = Math.sin(t * 40) > -.7 ? 1 : .55, n = (t > .5 && t < .56) || (t > .72 && t < .9) || (t > 1.5 && t < 1.54);
  S.glow(0, 0, 90, '255,61,154', .5 * buzz);
  [...'VACANCY'].forEach((c, i) => { const x0 = (i - 3) * 16.8, dead = i === 4 && !n; ctx.save(); ctx.globalAlpha = dead ? 1 : .55 + .45 * buzz; S.text(c, x0, 1.5, 25, dead ? '#54326e' : '#ff8ac4', dead ? 0 : 3.5, '#ff3d9a'); if (!dead) S.text(c, x0, 1.5, 25, '#fff0f8', 0); ctx.restore(); });
});
// Jay under a sheet of ex-house. droop 0..1 = how much the rain has won. (feet at 0,0, sprite units)
function soggy(S, x, y, k, steps, droop, t) {
  const a = Math.sin(steps * Math.PI), up = Math.abs(a);
  at(S, x, y - up * 9 * k, [k, k], a * (Math.floor(steps) % 2 ? -.05 : .05), ctx => {
    const d = droop, w = Math.sin(t * 9) * 3, shape = `M-118 ${-142 + w}`;
    const sheet = () => { ctx.beginPath(); ctx.moveTo(-122 + d * 34, -140 + w + d * 30); ctx.quadraticCurveTo(-74, -240 + d * 8, 4, -258 + d * 14); ctx.quadraticCurveTo(82, -240 + d * 8, 126 - d * 34, -140 - w + d * 30); ctx.lineTo(108 - d * 26, -128 - w + d * 34); ctx.quadraticCurveTo(70, -212 + d * 100, 4, -232 + d * 104); ctx.quadraticCurveTo(-66, -212 + d * 100, -104 + d * 26, -128 + w + d * 34); ctx.closePath(); };
    const paint = () => { ctx.lineJoin = 'round'; ctx.fillStyle = '#c98a4a'; sheet(); ctx.fill(); ctx.save(); sheet(); ctx.clip(); ctx.fillStyle = '#a8662c'; ctx.fillRect(40, -270, 120, 200); ctx.fillStyle = '#7a2f1a'; ctx.beginPath(); ctx.moveTo(-34, -246 + d * 30); ctx.lineTo(-14, -254 + d * 30); ctx.lineTo(6, -238 + d * 34); ctx.lineTo(-10, -230 + d * 70); ctx.lineTo(-24, -226 + d * 70); ctx.fill(); ctx.restore(); ctx.lineWidth = 6; ctx.strokeStyle = INK; sheet(); ctx.stroke(); };
   
    if (d < .5) paint();
    actor(S, d > .3 ? 'jay_shock' : mixJay('cheer', 'sad'), 0, 0, 1);
    // the can travels in the hoodie pocket
    ctx.save(); ctx.beginPath(); ctx.rect(-60, -200, 130, 122); ctx.clip(); tinCan(S, 2, -64, .56, { plant: 'p1_1', pk: .8, sway: Math.sin(t * 5) * .1 }); ctx.restore();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-22, -78); ctx.quadraticCurveTo(2, -71, 26, -78); ctx.stroke();
    if (d >= .5) paint();
  });
}
const vacancy = {
  id: 'vacancy', dur: 3.9, music: 'moody', art: PUFF, ext: ['bg_motel', 'home_motel', mixJay('cheer', 'sad'), 'jay_shock', 'p1_1', 'pot_p1'],
  cues: [[0, 'rain'], [.5, S => S.sfx('tap', { pitch: 12 })], [.72, S => { S.sfx('crit', { vol: .5 }); flick(S, SX + 16, FEET(S) - 296, 7, '#ff8ac4', 160); }], [1.5, S => S.sfx('tap', { pitch: 12 })], [1, 'whoosh'], [1.5, 'tap'], [1.85, 'tap'], [2.2, 'tap'], [2.72, S => { S.sfx('hide'); S.shake(4); spray(S, 214, FEET(S) - 200, 10, ['#b9dcff', '#7fb8ff'], 220); }], [3, 'pop']],
  draw(S, t, s) {
    const y = FEET(S), q = io(seg(t, .95, 1.75));
    s.V = view(S, lerp(2.3, 1.05, q) + t * .008, lerp(SX, 180, q), lerp(y - 270, S.H / 2 + 16, q));
    place(S, 'motel', y);
    S.ext('home_motel', 176, y - 34, 1.32, { ay: 214 / 220 });
    // wet doorstep
    S.ctx.save(); S.ctx.globalAlpha = .3; blob(S, 212, y + 6, 92, 13, '#7fd0ff', 0); S.ctx.restore();
    board(S, t, SX, y - 296, 1.24);
    const w = seg(t, 1.1, 2.5);
    soggy(S, lerp(-90, 214, w), y + 4, .94, w * 5, back(seg(t, 2.68, 2.86), 1.4), t);
    S.parts(1); wet(S, t, 1, y - 20);
  },
  over(S, t, s) { say(S, 'Okay. Indoors.', ...s.V(214, FEET(S) - 246), t - 3, { dx: 10 }); }
};
const SX = 96;

const lobby = (S, t, y) => {
  const { ctx } = S; room(S, y - 34, { wall: '#e0a43a', wall2: '#d3932c', dado: '#9a5a2e', floor: '#7a3f5a', floor2: '#642f4a' });
  // key board: every hook empty but one
  rr(S, 204, y - 356, 140, 92, 6, '#7a4526'); for (let i = 0; i < 8; i++) { const x = 224 + (i % 4) * 34, h = y - 336 + (i >> 2) * 40; blob(S, x, h, 4, 4, '#ffc21a', 3); S.text(String(i + 1), x, h - 11, 11, '#ffd9a0', 0); }
  rr(S, 26, y - 330, 104, 66, 5, '#fff3d6'); S.text('RATES', 78, y - 314, 17, '#e5203c', 0); S.text('HOUR  $9', 78, y - 294, 14, INK, 0); S.text('FOREVER  ASK', 78, y - 276, 13, INK, 0);
  ctx.fillStyle = INK;
};
const desk = {
  id: 'desk', dur: 4.5, music: 'moody', art: PUFF, ext: ['k12', 'jay_idle', 'jay_blink', 'jay_sad', 'pab', 'pab2', 'st2_key7', mixJay('idle', 'shock')],
  cues: [[.02, 'rain'], [.25, 'pop'], [.95, 'pigeon'], [1.55, 'pop'], [2.95, 'whoosh'], [3.18, S => { S.sfx('plant'); S.sfx('crate_shake'); S.sfx('sting', { vol: .6 }); S.shake(13); puffs(S, 214, FEET(S) - 108, 9, 1); }]],
  tick(S, t, s, dt) { every(s, 'drip', dt, .16, () => S.emit('dot', 60 + rand(74), FEET(S) - rand(60, 190), { vy: 60, g: 700, s0: rand(.4, .7), life: .5, col: '#8fd0ff', floor: FEET(S) + 4 })); },
  draw(S, t, s) {
    const y = FEET(S), hit = t - 3.18, j = boing(hit, .3, 4, 7);
    s.V = view(S, 1.1 + seg(t, 0, 4.5) * .05, 184, FEET(S) - 150);
    lobby(S, t, y);
    const stare = t > 1.05 && t < 1.55;
    actor(S, 'k12', 286, y - 62 - Math.abs(j) * 26, 1.06, { rot: stare ? -.05 : 0, sy: 1 + Math.sin(t * 2.4) * .008 });
    // the counter, a bell, and the largest key fob in the business
    rr(S, 176, y - 104, 260, 150, 4, '#a8623c'); rr(S, 190, y - 78, 90, 104, 4, '#8b4d30', 4); rr(S, 292, y - 78, 90, 104, 4, '#8b4d30', 4); rr(S, 166, y - 118, 270, 20, 6, '#ffd9a0');
    if (t > 2.9) { const f = seg(t, 2.95, 3.18); S.ext('st2_key7', 214, lerp(y - 620, y - 110, inn(f)), 1, { ay: 204 / 210, rot: hit > 0 ? .06 + boing(hit, .14, 2.5, 4) : -.2 * (1 - f) }); }
    blob(S, 90, y + 4, 62, 11, '#8fd0ff', 0);
    const jump = hit > 0 ? Math.abs(boing(hit, 34, 1.7, 5)) : 0, pose = hit > 0 ? mixJay('idle', 'shock') : t > 2.05 && t < 2.18 ? 'jay_blink' : 'jay_idle';
    actor(S, pose, 90, y - jump, 1, { sy: 1 + Math.sin(t * 3) * .008 });
    pablo(S, 86, y - 226 - jump * 1.6, .66, t, { fly: hit > 0 && hit < .5, rot: stare ? .06 : 0 });
    S.parts(0); S.parts(1);
  },
  over(S, t, s) {
    const y = FEET(S);
    say(S, 'No pets.', ...s.V(262, y - 300), t - .25, { hold: 1.25, dx: 6 });
    say(S, "He's my lawyer.", ...s.V(118, y - 262), t - 1.55, { hold: 1.5, dx: 34, dy: -74 });
    word(S, 'CLONK!', 118, y - 330, t - 3.18, { size: 48, col: '#ff8a2b' });
  }
};

// room 7, side on. F = where wall meets floor. fold 0..1 = the bed's opinion of Jay
function seven(S, t, F, { door = 0, fold = 0, hop = 0 } = {}, jay) {
  const { ctx } = S;
  room(S, F, { wall: '#3f9c94', wall2: '#48aaa1', dado: '#c9577c', floor: '#7b3560', floor2: '#662a50', gap: 40 });
  // the stain, framed. somebody here has taste
  if (hop) { ctx.save(); ctx.translate(180, F - 346); ctx.rotate(Math.sin(t * 6.283) * .09); ctx.translate(-180, -F + 346 - hop * 7); }
  rr(S, 116, F - 392, 128, 96, 4, '#ffc21a', 6); rr(S, 127, F - 381, 106, 74, 2, '#58b5ac', 4);
  path2At(S, 180, F - 346, STAIN); rr(S, 160, F - 290, 40, 13, 2, '#fff3d6', 3); S.text('1987', 180, F - 283, 9, INK, 0); if (hop) ctx.restore();
  // door
  rr(S, 6, F - 232, 100, 234, 0, '#fff3d6', 5);
  ctx.save(); ctx.beginPath(); ctx.rect(16, F - 222, 80, 222); ctx.clip(); ctx.fillStyle = '#17324d'; ctx.fillRect(0, F - 240, 120, 250); ctx.fillStyle = '#2c5a78'; ctx.fillRect(0, F - 50, 120, 50); if (door > .05) { S.glow(56, F - 150, 90, '255,61,154', .35); S.rain(t, .9); } ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeRect(16, F - 222, 80, 222);
  if (jay && door > .05 && jay.behind) jay.draw();
  const w = 80 * (1 - door * 1.24), lx = 16;
  poly(S, [[lx, F - 222], [lx + w, F - 222 - door * 12 * Math.sign(1 - door)], [lx + w, F + door * 14], [lx, F]], '#1f9b94', 5);
  if (w > 24) at(S, lx + w * .5, F - 150, [w / 80, 1], 0, () => { S.text('7', 0, 0, 44, '#ffc21a', 9); blob(S, 26, 48, 6, 6, '#ffc21a', 4); });
  // window over the bed
  pane(S, t, 206, F - 258, 116, 92, { rain: 1, glow: '255,61,154' }); rr(S, 194, F - 164, 140, 13, 3, '#fff3d6', 5);
  // telly on a bracket, showing the snow channel
  rr(S, 118, F - 207, 56, 9, 2, '#8b4d30', 4); poly(S, [[130, F - 198], [162, F - 198], [146, F - 182]], '#6e3a24', 4); S.spr('cs_fr_tv', 146, F - 236 - hop * 12, .62, { rot: hop * .1 }); ctx.save(); ctx.globalAlpha = .75; for (let i = 0; i < 16; i++) { ctx.fillStyle = noise(i + Math.floor(t * 20)) > .5 ? '#fff' : '#5a7a9a'; ctx.fillRect(127 + noise(i * 3 + Math.floor(t * 20)) * 26, F - 243 - hop * 12 + noise(i * 7 + Math.floor(t * 20)) * 20, 5, 3); } ctx.restore();
  // bed: two halves and a hinge nobody ordered
  const cx = 246, a = fold * .8, by = F + 26, top = by - 84 + fold * 36, V = [[cx - 96 * Math.cos(a), top - 96 * Math.sin(a)], [cx, top], [cx + 96 * Math.cos(a), top - 96 * Math.sin(a)]];
  ctx.save(); ctx.globalAlpha = .25; blob(S, cx, by + 6, 104, 11, INK, 0); ctx.restore();
  rr(S, 340, F - 100, 14, 126, 4, '#8b4d30', 5);
  for (const d of [-1, 1]) at(S, cx, top, [d, 1], 0, c => {
    c.beginPath(); c.rect(a > .02 ? 0 : -3, -300, 300, 600); c.clip(); c.rotate(-a);
    if (a < .1) rr(S, 74, 50, 10, 32, 2, '#8b4d30', 4);
    rr(S, -30, 38, 118, 18, 4, '#a8623c', 5); rr(S, -30, 0, 124, 40, 11, '#fff3d6', 5); c.fillStyle = '#d9c9b0'; c.fillRect(-20, 28, 104, 8); for (const x of [22, 46, 70]) blob(S, x, 16, 3, 3, '#c9b390', 0);
    if (d > 0) rr(S, 48, -16, 42, 20, 9, '#fff', 5); else rr(S, a > .1 ? 46 : 6, -10, a > .1 ? 50 : 86, 20, 9, '#5a3fd0', 5);
  });
  if (fold > .1) for (const [x, r] of [[-46, -.5], [40, .7]]) at(S, cx + x, by + 2, 1, r, () => rr(S, -5, -30, 10, 32, 2, '#8b4d30', 4));
  if (jay && !jay.behind) {
    ctx.save(); if (jay.mid) { ctx.beginPath(); ctx.moveTo(-200, -200); ctx.lineTo(-200, V[0][1] + 90); ctx.lineTo(V[0][0] - 4, V[0][1] + 90); V.forEach(p => ctx.lineTo(...p)); ctx.lineTo(560, V[2][1]); ctx.lineTo(560, -200); ctx.clip(); }
    jay.draw(top); ctx.restore();
  }
}
const STAIN = 'M-30 8 C-44 -8 -26 -26 -10 -18 C-2 -32 22 -30 22 -14 C40 -14 42 10 26 12 C26 26 4 28 -4 18 C-14 26 -28 20 -30 8 Z';
const path2At = (S, x, y, d) => at(S, x, y, 1, 0, c => { path2(S, d, '#8a5a35', 0); c.scale(.62, .62); path2(S, d, '#6e4228', 0); S.text('?', 0, 0, 1, INK, 0); });
const bed = {
  id: 'bed', dur: 4, music: 'moody', art: [...PUFF, 'cs_fr_tv', 'cs_skynight'], ext: ['jay_idle', 'jay_cheer', 'jay_shock', mixJay('idle', 'shock'), holdJay('key')],
  cues: [[.12, S => { S.sfx('crate_shake'); }], [.3, 'whoosh'], [1.1, 'customer_happy'], [1.5, 'tap'], [1.66, 'tap'], [1.8, 'whoosh'], [2.3, S => { S.sfx('explosion', { vol: .35 }); S.sfx('mix_drop'); S.shake(15); puffs(S, 246, FEET(S) - 40, 12, 1.4); flick(S, 246, FEET(S) - 60, 8, '#c8d0e6', 330); }], [2.75, 'grow'], [3.05, 'pop']],
  draw(S, t, s) {
    const F = FEET(S) - 34, y = FEET(S) - 8, hit = t - 2.3, door = back(seg(t, .1, .45), 1);
    const [z, cx, cy] = path(t, [[0, [1.5, 92, F - 110]], [1.35, [1.5, 96, F - 112]], [1.95, [1.06, 180, S.H / 2 + 10]], [2.7, [1.06, 180, S.H / 2 + 10]], [3.7, [1.3, 226, F - 110]]]);
    s.V = view(S, z, cx, cy);
    const fold = hit > 0 ? back(seg(hit, .04, .26), 2.4) : 0, run = seg(t, 1.45, 1.8), fly = seg(t, 1.8, 2.3);
    seven(S, t, F, { door: door * .82, fold }, {
      behind: t < 1.45, mid: hit > 0,
      draw(top) {
        const cx = 246;
        if (hit > 0) {
          // the taco
          const b = Math.sin(t * 5) * 1.5;
          actor(S, t < 2.95 ? 'jay_shock' : 'jay_idle', cx - 16, top + 42 + b, .82, { rot: -.14, ...squash(hit, .12) });
          for (const [x, r] of [[16, .52], [6, .3]]) at(S, cx + x, top + 14 + b, .82, r, () => { cord(S, [[0, 0], [0, -66]], 26, '#3a324c', 11); cord(S, [[-7, -6], [-7, -62]], 3, '#ffc21a', 0); path2(S, 'M-17 -62 C-20 -80 -20 -98 -8 -108 C2 -112 12 -104 10 -92 L14 -60 Z', '#fff', 5); path2(S, 'M8 -64 V-94', null, 3); });
          return;
        }
        if (t < 1.45) { const k = seg(t, .5, 1); actor(S, holdJay('key'), lerp(44, 62, k), F + lerp(-2, 6, k), .78, { sy: 1 + Math.sin(t * 9) * .012 }); return; }
        const x = lerp(lerp(62, 118, run), 246, fly), h = lerp(F + 10, F - 26, fly) - Math.sin(fly * Math.PI) * 130;
        if (t < 1.8) walk(S, 'jay_cheer', x, h, .82, run * 3); else actor(S, 'jay_cheer', x, h, .82, { rot: fly * TAU * .12 - .2, sx: 1 - Math.sin(fly * Math.PI) * .08, sy: 1 + Math.sin(fly * Math.PI) * .1 });
      }
    });
    S.parts(0); S.parts(1);
  },
  over(S, t, s) {
    const F = FEET(S) - 34;
    say(S, 'A DOOR.', ...s.V(72, F - 196), t - .72, { hold: .75, dx: 60, dy: -56 });
    word(S, 'SPROING', 196, F - 236, t - 2.32, { size: 50, hold: .55, col: '#7feaff' });
    say(S, 'Memory foam.', ...s.V(218, F - 142), t - 3.1, { dx: -50, dy: -70 });
  }
};
const sill = {
  id: 'sill', dur: 4.9, music: 'moody', art: [...PUFF, 'cs_skynight'], ext: [holdJay('sprout', 'idle'), 'jay_idle', 'jay_blink', mixJay('idle', 'shock'), 'st2_phone', 'st2_receiver', 'pot_p1', 'p1_2'],
  cues: [[0, 'rain'], [.62, S => { S.sfx('plant'); shine(S, CX, sillY(S) - 60, 6, 60); }], [1, 'pop'], [2.75, 'cop_warn', { vol: .4 }], [2.75, S => { S.sfx('ripe', { pitch: 7 }); S.shake(3); }], [3, 'ripe', { pitch: 7 }], [3.55, S => { S.sfx('ripe', { pitch: 7 }); S.shake(3); }], [3.8, 'ripe', { pitch: 7 }], [3.62, 'pop']],
  draw(S, t, s) {
    const { ctx } = S, Y = sillY(S), y = Y + 125, ring = (t > 2.75 && t < 3.25) || (t > 3.55 && t < 4.05), pulse = .5 + .5 * Math.sin(t * 2.2);
    s.V = view(S, lerp(1.02, 1.1, io(seg(t, 0, 2.6))) + (t > 2.75 ? .05 * out(seg(t, 2.75, 2.9)) : 0), 190, S.H / 2 + 6);
    room(S, Y + 98, { wall: '#2f7f80', wall2: '#368a8a', gap: 52 });
    pane(S, t, 172, Y - 292, 210, 276, { rain: 1, glow: '255,61,154', cx: -10 });
    // curtain and the neon coming in from the car park
    path2(S, `M150 ${Y - 316} C158 ${Y - 200} 142 ${Y - 120} 150 ${Y - 14} L196 ${Y - 14} C186 ${Y - 110} 214 ${Y - 220} 200 ${Y - 316} Z`, '#ff8a2b', 5); path2(S, `M170 ${Y - 312} C176 ${Y - 200} 162 ${Y - 120} 170 ${Y - 20}`, null, 4, '#c9551a'); rr(S, 134, Y - 326, 270, 14, 6, '#8b4d30');
    rr(S, 132, Y, 280, 20, 4, '#fff3d6'); rr(S, 144, Y + 20, 256, 14, 0, '#c9b390', 4);
    S.glow(CX, Y - 90, 150, '255,90,170', .3 * pulse); S.glow(CX, Y - 80, 80, '255,240,190', .35);
    const put1 = t > .62, q = seg(t, .1, .62), bz = ring ? Math.sin(t * 90) * 2.5 : 0;
    const jx = put1 ? lerp(112, 78, io(seg(t, .75, 1.2))) : lerp(28, 122, io(q)), turn = t > 3.35;
    if (put1) tinCan(S, CX, Y + 1 - Math.abs(bz) * 1.6, .98, { plant: 'p1_2', pk: 1.12, sway: Math.sin(t * 1.8) * .05 + .06, ...squash(t - .62, .16) });
    // the phone
    at(S, 318, Y, .92, ring ? bz * .02 : 0, () => { S.ext('st2_phone', bz, 0, 1, { ay: 90 / 96 }); S.ext('st2_receiver', bz * 1.4, -62 - (ring ? 8 + Math.abs(Math.sin(t * 60)) * 9 : 0), 1, { rot: ring ? Math.sin(t * 70) * .06 : 0 }); });
    if (ring) { ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (const a of [-2.5, -1.9, -1.3, -.7]) { const r0 = 82 + (t * 160) % 22; ctx.beginPath(); ctx.moveTo(318 + Math.cos(a) * r0, Y - 50 + Math.sin(a) * r0); ctx.lineTo(318 + Math.cos(a) * (r0 + 20), Y - 50 + Math.sin(a) * (r0 + 20)); ctx.stroke(); } }
    const hop = t > 2.75 ? Math.abs(boing(t - 2.75, 40, 1.8, 5)) : 0;
    actor(S, !put1 ? holdJay('sprout', 'idle') : t > 2.75 ? mixJay('idle', 'shock') : t > 1.7 && t < 1.85 || t > 2.2 && t < 2.6 ? 'jay_blink' : 'jay_idle', jx, y - hop, 1.5, { sy: 1 + Math.sin(t * 2.4) * .006, rot: turn ? .02 : 0 });
    S.parts(1);
  },
  over(S, t, s) {
    const y = sillY(S) + 125;
    say(S, 'You get the window.', ...s.V(110, y - 350), t - 1, { hold: 1.65, dx: 4 });
    say(S, 'Who has this number?!', ...s.V(110, y - 350), t - 3.6, { dx: 4 });
    word(S, 'RIIING!', 262, sillY(S) - 190, t - 2.75, { size: 44, hold: .6 }); word(S, 'RIIING!', 268, sillY(S) - 190, t - 3.55, { size: 44, rot: .08 });
    endFade(S, t, 4.65, 4.9);
  }
};
const CX = 224, sillY = S => S.mid + 176;

// ---------- TERRY ----------
// somebody in a blanket with a face on top. [left edge of the head, neck height, cap x, cap y, cap tilt] per customer
const HEADS = { k1: [40, 116], k4: [62, 128, 100, 48, .1], k5: [50, 128, 94, 60, .04], k7: [10, 132], k6: [56, 122], vip: [44, 116] };
function sleeper(S, id, x, y, k, t, i, o = {}) {
  const [l, n, cx, cy, cr] = HEADS[id], [c1, c2] = [['#8f7bff', '#6d58e0'], ['#5fc9a4', '#3f9f80'], ['#ff9a6a', '#e0713c'], ['#7fb8ff', '#4f86d8']][i % 4], a = Math.sin((o.steps || 0) * Math.PI);
  at(S, x, y - Math.abs(a) * 7 * k, [o.flip ? -k : k, k * (1 + Math.sin(t * 2.6 + i * 2) * .012)], a * .07, ctx => {
    ctx.translate(-104, -250);
    for (const fx of [82, 122]) { path2At2(S, fx, 244); }
    const wrap = () => { ctx.beginPath(); ctx.moveTo(66, n - 6); ctx.quadraticCurveTo(104, n + 12, 142, n - 6); ctx.quadraticCurveTo(166, n + 44, 160, 236); ctx.quadraticCurveTo(104, 248, 46, 236); ctx.quadraticCurveTo(42, n + 44, 66, n - 6); ctx.closePath(); };
    ctx.save(); ctx.beginPath(); ctx.rect(l, -30, 220 - l, n + 40); ctx.clip(); S.ext(id, 100, 250, 1, { ay: 250 / 260 }); ctx.restore();
    ctx.fillStyle = c1; wrap(); ctx.fill(); ctx.save(); wrap(); ctx.clip(); ctx.fillStyle = c2; for (let q = 0; q < 5; q++) ctx.fillRect(48 + q * 26, 90, 11, 170); ctx.fillStyle = 'rgba(29,16,48,.16)'; ctx.fillRect(136, 90, 60, 170); ctx.restore();
    ctx.lineJoin = 'round'; ctx.lineWidth = 5.5; ctx.strokeStyle = INK; wrap(); ctx.stroke(); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(98, n + 6); ctx.quadraticCurveTo(84, n + 60, 92, 240); ctx.stroke();
    if (cx) S.ext('st2_cap', cx, cy, .92, { ax: .42, ay: .86, rot: cr });
  });
}
const path2At2 = (S, x, y) => { blob(S, x, y, 23, 11, '#ff9ac4', 5); blob(S, x - 14, y - 3, 2.5, 2.5, INK, 0); };
const VAN = { x: 214, k: .96 };
function van(S, t, x, y, k, { rot = 0, jam = 0, terry = true, look = 0 } = {}) {
  at(S, x, y, [k, k], rot, ctx => {
    ctx.translate(-180, -228);
    S.ext('st2_van', 0, 0, 1, { ax: 0, ay: 0 });
    if (terry) { ctx.save(); ctx.beginPath(); ctx.rect(152, 20, 114, 114); ctx.clip(); S.glow(209, 80, 80, '255,230,150', .8); actor(S, 'c4', 204 + look * 6, 204, .62); ctx.restore(); }
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; rr(S, 142, 130, 134, 14, 4, '#fff', 5);
    at(S, 209, -8, 1, Math.sin(t * 5) * .03, () => { poly(S, [[-22, -26], [22, -26], [0, 34]], '#e8a24a', 5); path2(S, 'M-12 -12 L6 14 M12 -12 L-6 14', null, 3, '#b8742a'); path2(S, 'M-30 -24 C-38 -42 -24 -54 -14 -52 C-12 -72 14 -72 16 -52 C28 -54 38 -40 30 -24 C16 -14 -16 -14 -30 -24 Z', '#ffb3dc', 5); blob(S, 2, -70, 8, 8, '#ff4545', 4); });
    // awning
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(146 + i * 21, 24); ctx.lineTo(139 + i * 23.5, 42); ctx.arc(139 + i * 23.5 + 11.75, 42, 11.75, Math.PI, 0, true); ctx.lineTo(146 + (i + 1) * 21, 24); ctx.closePath(); ctx.fillStyle = i % 2 ? '#fff' : '#ff4545'; ctx.fill(); ctx.stroke(); }
    // the back door and its nine best friends
    const b = jam ? Math.sin(t * 70) * jam * 3 : 0;
    S.ext('st2_vandoor', 76 + b, 44, 1, { ay: 0 }); locks(S, 76 + b, 62, .5, t, jam);
  });
}
const locks = (S, x, y, k, t, jam = 0) => { for (let i = 0; i < 9; i++) S.ext('st2_lock', x + (i % 3 - 1) * 58 * k, y + (i / 3 | 0) * 66 * k, k * 1.15, { ay: .1, rot: jam * Math.sin(t * 40 + i * 2) * .3 }); };
const VAN_ART = [...PUFF], VAN_EXT = ['bg_motel', 'home_motel', 'c4', 'st2_van', 'st2_vandoor', 'st2_lock', 'st2_cap', 'k1', 'k4', 'k5', 'k7', 'jay_blink', 'jay_idle', holdJay('cash', 'idle')];
const notes = (S, x, y, t) => { for (let i = 0; i < 4; i++) { const k = (t * .55 + i * .25) % 1, z = Math.sin(k * Math.PI); note(S, x + k * 70 * (i % 2 ? 1 : -1.2) + Math.sin(k * 9 + i) * 10, y - k * 120, z * .8, i % 2 ? '#ff8ac4' : '#7feaff', Math.sin(t * 3 + i) * .3); } };
const jingle = {
  id: 'jingle', dur: 3.7, music: 'moody', art: VAN_ART, ext: VAN_EXT,
  cues: [[.2, 'ripe', { pitch: -5 }], [.5, 'ripe', { pitch: -2 }], [.8, 'ripe', { pitch: -6 }], [1.15, 'ripe', { pitch: -1 }], [1.5, 'ripe', { pitch: -7 }], [1.35, S => { S.sfx('crate_shake'); puffs(S, 120, FEET(S) - 10, 6, .8); }], [1.7, 'pop'], [1.9, 'customer_in'], [2.1, 'customer_in'], [2.3, 'customer_in'], [2.5, 'customer_in'], [2.4, 'ripe', { pitch: -4 }], [2.9, 'ripe', { pitch: -8 }]],
  draw(S, t, s) {
    const y = FEET(S), k = out(seg(t, .1, 1.35)), nod = boing(t - 1.35, .05, 2.5, 5);
    s.V = view(S, lerp(1.16, 1.06, io(seg(t, 1.2, 2.2))), 180, lerp(y - 110, S.H / 2 + 24, io(seg(t, 1.2, 2.2))));
    place(S, 'motel', y, { x: 150 }); S.ext('home_motel', 120, y - 40, 1.2, { ay: 214 / 220 }); board(S, t + 2, 47, y - 278, 1.1);
    const vx = lerp(-230, VAN.x, k);
    S.glow(vx + 20, y - 110, 200, '255,180,220', .3);
    van(S, t, vx, y + 10, VAN.k, { rot: nod });
    notes(S, vx + 10, y - 240, t);
    ['k7', 'k5', 'k4', 'k1'].forEach((id, i) => { const w = out(seg(t, 1.7 + i * .16, 3 + i * .12)), end = 40 + i * 66; if (w > 0) sleeper(S, id, lerp(-90 - (3 - i) * 20, end, w), y + 76 + (i % 2) * 10, .74, t, i, { flip: true, steps: w * 5 }); });
    S.parts(0);
  },
  over(S, t) { S.caption('3:07 AM', Math.max(112, S.mid - 250), 54, t - .15, { hold: 2.1, gap: .05, fill: '#ff8ac4' }); }
};
const scoops = {
  id: 'scoops', dur: 5.2, music: 'moody', art: VAN_ART, ext: VAN_EXT,
  cues: [[.05, 'whoosh'], [.3, 'pop'], [2.1, 'sting', { vol: .5 }], [2.75, S => { S.sfx('crate_shake'); S.shake(7); }], [2.95, S => { S.sfx('crate_shake'); S.shake(9); }], [3.25, 'pop'], [4.15, 'pop'], [4.7, S => { S.sfx('crate_shake'); S.shake(8); }]],
  draw(S, t, s) {
    const y = FEET(S), jam = t > 2.75 && t < 3.15 ? 1 : t > 4.7 ? 1 : 0, back2 = seg(t, 2.35, 2.75);
    s.V = view(S, ...path(t, [[0, [1.42, 206, y - 118]], [2.3, [1.48, 208, y - 120]], [2.75, [1.18, 158, y - 90]]]));
    place(S, 'motel', y, { x: 150 }); S.ext('home_motel', 120, y - 40, 1.2, { ay: 214 / 220 });
    S.glow(VAN.x + 20, y - 110, 200, '255,180,220', .3);
    van(S, t, VAN.x, y + 10, VAN.k, { jam, look: t > 2.3 ? -1.5 : 0, rot: jam * Math.sin(t * 60) * .008 });
    walk(S, t > 1.4 && t < 1.55 ? holdJay('cash', 'blink') : holdJay('cash', t > 2.75 ? 'shock' : 'idle'), lerp(138, 74, io(back2)), y + lerp(66, 92, back2), .84, back2 * 2, { sy: 1 + Math.sin(t * 3) * .01, rot: t > 2.75 ? -.05 : 0 });
  },
  over(S, t, s) {
    const y = FEET(S);
    say(S, 'Two scoops is two grams of joy.', ...s.V(240, y - 172), t - .3, { hold: 1.95, dx: 0, dy: -78, max: 220 });
    say(S, "What's in the back?", ...s.V(92, y - 98), t - 3.25, { hold: .85, dx: 10, dy: -150 });
    say(S, 'Vanilla.', ...s.V(240, y - 172), t - 4.15, { dx: 0, dy: -64, hold: 1.1 });
    if (t > 2.75) word(S, 'THUMP', ...s.V(116, y - 196), t - 2.75, { size: 40, hold: .5, col: '#ff8a2b' }); if (t > 4.7) word(S, 'THUMP', ...s.V(116, y - 196), t - 4.7, { size: 46, col: '#ff8a2b' });
    if (t < 2.4) card(S, t - 1, 'TERRY', 'Ice cream. Mostly.', { col: '#d9528f', y: S.H - 96, hold: 1.25 });
  }
};
scoops.ext = [...VAN_EXT, holdJay('cash', 'shock'), holdJay('cash', 'blink')];

// ---------- STATIC ----------
const BEAT = .5, thump = t => Math.exp(-((t % BEAT) / BEAT) * 5);
const bounce = {
  id: 'bounce', dur: 3, music: 'fever', art: [...PUFF, 'cs_fr_tv', 'cs_skynight'], ext: ['jay_sad', mixJay('idle', 'sad'), 'pot_p1', 'p1_3', mixJay('idle', 'shock')],
  cues: [0, 1, 2, 3, 4, 5].map(i => [i * BEAT + .02, S => { S.sfx('plant'); S.shake(5); spray(S, rand(40, 320), FEET(S) - 330, 3, ['#fff3d6', '#c9e6e0'], 60); }]).concat([[.7, 'pop']]).sort((a, b) => a[0] - b[0]),
  draw(S, t, s) {
    const F = FEET(S) - 34, b = thump(t), { ctx } = S;
    s.V = view(S, 1.1 + b * .025, 200, S.H / 2 + 14);
    ctx.save(); ctx.translate(180, F); ctx.scale(1 + b * .035, 1 - b * .02); ctx.translate(-180, -F);
    seven(S, t, F, { hop: b }, { mid: false, behind: false, draw() {
      const up = Math.abs(Math.sin(((t % BEAT) / BEAT) * Math.PI)) * 17;
      // flat on his back, airborne, awake
      at(S, 168, F - 72 - up, .72, Math.PI / 2, () => { ctx.scale(-1, 1); S.ext(t > 1.9 ? mixJay('idle', 'shock') : 'jay_sad', 0, 0, 1, { ay: 250 / 260, rot: 0 }); });
      rr(S, 160, F - 88 - up * .8, 92, 34, 12, '#5a3fd0', 5); rr(S, 160, F - 62 - up * .8, 92, 10, 5, '#8f7bff', 0);
    } });
    ctx.restore();
    tinCan(S, 300, F - 164 - Math.abs(Math.sin((t / BEAT) * Math.PI)) * 15, .62, { plant: 'p1_3', sway: Math.sin(t / BEAT * Math.PI) * .16 });
    // the wall itself has joined in
    ctx.strokeStyle = 'rgba(255,243,214,.8)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-40, F - 130, 70 + i * 26 + (1 - b) * 24, -.5, .5); ctx.stroke(); }
    S.parts(1); S.parts(0);
  },
  over(S, t, s) {
    const F = FEET(S) - 34;
    [[.02, 96, 40], [.52, 92, 50], [1.02, 98, 60], [1.52, 92, 66], [2.02, 100, 72], [2.52, 100, 78]].forEach(([a, x, z], i) => word(S, 'BOOM', x, F - 330 + (i % 2) * 12, t - a, { size: z * .72, hold: .42, rot: i % 2 ? .06 : -.12, col: i % 2 ? '#7feaff' : '#ff3d9a' }));
    say(S, 'It is FOUR A.M.', ...s.V(286, F - 118), t - .75, { hold: 2.2, dx: -126, dy: -62 });
  }
};
// next door. nobody sleeps in here
function den(S, t, y, b, heat = 1) {
  const { ctx } = S, F = y - 34;
  room(S, F, { wall: '#4a2a78', wall2: '#54318a', dado: '#2f1a55', floor: '#2a1a4a', floor2: '#3a2560', trim: '#7feaff' });
  // bathroom window, high up, wide open
  ctx.fillStyle = '#17324d'; ctx.fillRect(34, F - 292, 92, 74); S.glow(80, F - 260, 70, '255,140,200', .4); for (const [lw, c] of [[17, INK], [8, '#fff3d6']]) { ctx.lineJoin = 'miter'; ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.strokeRect(34, F - 292, 92, 74); }
  for (let i = 0; i < 4; i++) { const a = Math.sin(t * 1.7 + i * 1.6) * .5, col = ['#ff3d9a', '#35d6ff', '#ffd21f', '#5fd43a'][(i + Math.floor(t / BEAT)) % 4]; ctx.save(); ctx.globalAlpha = .28 * heat; ctx.fillStyle = col; ctx.translate(40 + i * 94, F - 420); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(140, 1000); ctx.lineTo(-140, 1000); ctx.fill(); ctx.restore(); }
  for (const x of [186, 330]) { at(S, x, F + 24, [1 + b * .05, 1 - b * .03], 0, () => S.ext('st2_speaker', 0, 0, 1.25, { ay: 134 / 140 })); at(S, x, F + 24 - 58 * 1.25, 1 + b * .14, 0, () => { blob(S, 0, 0, 30, 30, '#6a628c'); blob(S, 0, 0, 13, 13, INK, 0); }); }
}
const dj = {
  id: 'dj', dur: 4, music: 'fever', art: [...PUFF], ext: ['c5', 'st2_speaker', 'jay_shock', 'jay_sad', 'jay_idle', 'jay_blink', mixJay('cheer', 'shock'), mixJay('idle', 'shock')],
  cues: [[.02, S => { S.sfx('crate_shake'); S.shake(9); }], [.3, 'pop'], [1.35, 'pop'], [2.6, 'combo'], [3.1, 'combo'], [3.35, 'smooth']],
  tick(S, t, s, dt) { every(s, 'b', dt, BEAT, () => { S.sfx('plant', { vol: .7 }); S.shake(3); }); },
  draw(S, t, s) {
    const y = FEET(S), b = thump(t), nod = t > 2.5, n = nod ? Math.abs(Math.sin(t / BEAT * Math.PI)) : 0;
    s.V = view(S, 1.12 + b * .02 + seg(t, 2.4, 3.8) * .1, lerp(186, 150, io(seg(t, 2.3, 3))), y - 150);
    den(S, t, y, b);
    actor(S, 'c5', 258, y + 8 - Math.abs(Math.sin(t / BEAT * Math.PI)) * 9, 1.04, { flip: true, rot: Math.sin(t / BEAT * Math.PI) * .04 });
    const f = t < 1.35 ? 'jay_shock' : t < 2.5 ? mixJay('idle', 'shock') : t < 3 ? 'jay_sad' : t < 3.5 ? 'jay_idle' : 'jay_blink';
    actor(S, f, 92, y + 10, 1, { rot: nod ? .04 + n * .07 : 0, sy: 1 - n * .045, sx: 1 + n * .02, ...(t < .5 ? squash(t, .1) : {}) });
    S.parts(0);
  },
  over(S, t, s) {
    const y = FEET(S);
    say(S, 'TURN IT DOWN!', ...s.V(104, y - 232), t - .3, { hold: 1, size: 28, dy: -72 });
    say(S, 'THANKS! I MADE IT MYSELF!', ...s.V(256, y - 236), t - 1.35, { hold: 1.5, dx: 0, dy: -70, max: 170 });
    say(S, '...Okay, wait.', ...s.V(104, y - 232), t - 2.9, { dy: -60 });
  }
};
const rave = {
  id: 'rave', dur: 3.3, music: 'fever', art: [...PUFF], ext: ['c5', 'st2_speaker', 'jay_cheer', 'k3', 'k6', 'k2_happy', 'k8_happy', 'k4_happy', 'fx_bill', 'fx_leaf', 'fx_coin'],
  cues: [[.05, S => { S.sfx('fever_start'); S.shake(12); S.flash(.6, '#ff8ac4'); party(S, 180, FEET(S) - 60, 26); }], [.7, 'whoosh'], [1.25, S => { S.sfx('tap'); puffs(S, 118, FEET(S) + 6, 5, .7); }], [1.5, 'whoosh'], [1.45, 'sting'], [2.05, S => { S.sfx('tap'); puffs(S, 42, FEET(S) + 6, 5, .7); }], [2.4, 'cash_big']],
  tick(S, t, s, dt) { every(s, 'b', dt, BEAT, () => { S.sfx('plant', { vol: .7 }); S.shake(5); }); },
  draw(S, t, s) {
    const y = FEET(S), b = thump(t), { ctx } = S;
    s.V = view(S, 1.02 + b * .03, 180, y - 170, Math.sin(t / BEAT * Math.PI) * .012);
    den(S, t, y, b, 1.5);
    const hop = i => Math.abs(Math.sin((t / BEAT + i * .5) * Math.PI)) * 18, tilt = i => Math.sin((t / BEAT + i) * Math.PI) * .07;
    // through the window: feet first is for quitters
    const F = y - 34; for (const [id, a, x1] of [['k6', .55, 118], ['k3', 1.35, 42]]) {
      const q = t - a; if (q < 0) continue;
      const climb = back(seg(q, 0, .35), 1), drop = seg(q, .4, .7);
      if (drop <= 0) { ctx.save(); ctx.beginPath(); ctx.rect(38, F - 288, 84, 66); ctx.clip(); actor(S, id, 82, F - 222 + lerp(170, 88, climb), .66, { rot: Math.sin(q * 20) * .05 }); ctx.restore(); }
      else if (drop < 1) actor(S, id, lerp(82, x1, drop), lerp(F - 130, y + 2, inn(drop)), .7, { rot: drop * .3 });
      else actor(S, id, x1, y + 2 - hop(1), .7, { rot: tilt(1) });
    }
    actor(S, 'c5', 262, y - 2 - hop(0) * .6, .96, { flip: true, rot: tilt(0) * .6 });
    actor(S, 'k2_happy', 330, y + 52 - hop(1), .84, { rot: tilt(1) }); 
    actor(S, 'jay_cheer', 206, y + 58 - hop(0) * 1.5, 1, { rot: tilt(0) * 1.3 });
    S.parts(0); S.parts(1);
  },
  over(S, t) { card(S, t - 1.3, 'DJ STATIC', 'Hears nothing. Sells everything.', { col: '#1b8fd0', y: S.H - 92 }); }
};

// ---------- SAINT ----------
const HOOK = [100, 6];                                          // top of his halo wire, in his own space
function stage(S, t, y, on, sx = 214) {
  const { ctx } = S;
  S.sky(['#1b0d3c', '#331a63', '#5a2f86']); 
  for (let i = -1; i < 9; i++) { const x = i * 46 + Math.sin(t * .8 + i) * 2; path2At3(S, x, y - 40, i); }
  ctx.fillStyle = '#7a4526'; ctx.fillRect(-120, y - 40, 600, S.H); ctx.fillStyle = INK; ctx.fillRect(-120, y - 43, 600, 6); ctx.fillStyle = '#9a5c34'; ctx.fillRect(-120, y - 37, 600, 9);
  ctx.strokeStyle = '#5e3420'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = -4; i < 14; i++) { ctx.moveTo(180 + (i * 40 - 180) * .8, y - 28); ctx.lineTo(180 + (i * 40 - 180) * 1.9, S.H + 60); } ctx.stroke();
  if (on > 0) { ctx.save(); ctx.globalAlpha = .3 * on; ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.moveTo(sx - 16, -160); ctx.lineTo(sx + 16, -160); ctx.lineTo(sx + 104, y + 14); ctx.lineTo(sx - 104, y + 14); ctx.fill(); ctx.globalAlpha = .5 * on; blob(S, sx, y + 14, 104, 22, '#fff3a8', 0); ctx.restore(); }
}
const path2At3 = (S, x, y, i) => { const { ctx } = S; ctx.fillStyle = i % 2 ? '#8a1f4a' : '#a82a5c'; ctx.beginPath(); ctx.moveTo(x, -200); ctx.lineTo(x + 47, -200); ctx.lineTo(x + 47, y); ctx.lineTo(x, y); ctx.fill(); };
// cardboard clouds on sticks
const cloud = (S, x, y, k) => at(S, x, y, k, 0, () => { rr(S, -4, 0, 8, 60, 0, '#a8623c', 4); path2(S, 'M-60 12 C-78 6 -72 -20 -50 -18 C-46 -44 -8 -48 0 -28 C16 -46 52 -36 48 -14 C70 -14 72 10 56 12 Z', '#fffdf4', 5); path2(S, 'M-44 2 H-10 M10 2 H36', null, 4, '#c9bfe6'); });
const saintEXT = ['b3', 'b3_mad', 'k9', 'k7', 'k3', 'k10', 'jay_idle', 'jay_shock', 'jay_blink', mixJay('idle', 'shock')];
const descend = {
  id: 'descend', dur: 3.8, music: 'none', art: PUFF, ext: saintEXT,
  cues: [[.1, S => { S.sfx('unlock'); S.flash(.3, '#fff3a8'); }], [.5, 'ripe', { pitch: 0 }], [.9, 'ripe', { pitch: 4 }], [1.3, 'ripe', { pitch: 7 }], [1.7, 'crate_shake', { vol: .4 }], [2.3, 'crate_shake', { vol: .4 }], [2.9, 'crate_shake', { vol: .4 }]],
  draw(S, t, s) {
    const y = FEET(S), k = io(seg(t, .5, 3.7)), squeak = Math.sin(t * 9) * 3;
    s.V = view(S, 1.06, 180, S.H / 2 + 20);
    stage(S, t, y, seg(t, .08, .16)); cloud(S, 60, y - 86, .9); cloud(S, 322, y - 70, .74);
    // the wire goes up, over, and down to a man having a worse day
    const sy = lerp(-60, y - 56, k) + squeak, ky = lerp(y + 6, y - 330, k) - squeak, kx = 74;
    cord(S, [[214, -200], [214, sy - 280]], 2.5, '#c8d0e6', 5); cord(S, [[kx, -200], [kx, ky - 122]], 2.5, '#c8d0e6', 5);
    actor(S, 'k9', kx, ky, .8, { rot: Math.sin(t * 4) * .1 * seg(t, .5, .8) });
    at(S, kx, ky - 88, 1, Math.sin(t * 4) * .1 * seg(t, .5, .8), () => { path2(S, 'M-36 -4 C-20 6 20 6 38 -4', null, 11); path2(S, 'M-36 -4 C-20 6 20 6 38 -4', null, 4.5, '#e8d9b0'); });
    S.glow(214, sy - 140, 170, '255,250,200', .5); S.rays(214, sy - 150, 1000, 14, t * .3, '#fff3a8', .3);
    actor(S, 'b3', 222, sy, .96, { rot: Math.sin(t * 2) * .03 });
    // choir
    [['k10', 300, 66], ['k7', 346, 78]].forEach(([id, x, d], i) => { actor(S, id, x, y + d, .62, { sy: 1 + Math.sin(t * 5 + i) * .025 }); halo(S, x - 2, y + d - 166, t + i); });
    actor(S, t > 2.5 ? mixJay('idle', 'shock') : 'jay_idle', 116, y + 74, .84, { rot: -.05, sy: 1 + Math.sin(t * 3) * .01 });
    for (let i = 0; i < 3; i++) { const q = (t * .6 + i * .33) % 1; note(S, 306 + Math.sin(q * 8 + i) * 22, y - 100 - q * 90, Math.sin(q * Math.PI) * .7); }
  },
  over(S, t, s) { S.caption('AAAAAH', Math.max(110, S.mid - 262), 44, t - .5, { hold: 1.7, gap: .1, fill: '#fff3a8' }); }
};
const halo = (S, x, y, t) => { for (const [w, c] of [[11, INK], [5, '#ffd21f']]) { S.ctx.lineWidth = w; S.ctx.strokeStyle = c; S.ctx.beginPath(); S.ctx.ellipse(x, y + Math.sin(t * 3) * 2, 25, 8, 0, 0, TAU); S.ctx.stroke(); } };
const forgive = {
  id: 'forgive', dur: 4.6, music: 'boss', art: PUFF, ext: saintEXT,
  cues: [[.02, 'pop'], [1.35, 'pop'], [1.4, 'nocash'], [2.25, S => { S.sfx('crit'); flick(S, 212, FEET(S) - 300, 12, '#ffd21f', 330); }], [2.5, S => { S.sfx('crit'); flick(S, 212, FEET(S) - 300, 12, '#7feaff', 330); }], [2.6, 'whoosh'], [2.8, S => { S.sfx('explosion', { vol: .5 }); S.shake(17); puffs(S, 226, FEET(S) + 6, 12, 1.5); }], [3.16, S => { S.sfx('sting'); S.shake(8); }]],
  draw(S, t, s) {
    const y = FEET(S), fall = inn(seg(t, 2.6, 2.8)), hit = t - 2.8, { ctx } = S;
    s.V = view(S, 1.18 + (hit > 0 ? .04 : 0) + t * .01, 178, y - 158);
    stage(S, t, y, 1, 230); cloud(S, 60, y - 86, .9); cloud(S, 330, y - 70, .74);
    const sy = lerp(y - 56 + Math.sin(t * 3) * 4, y + 6, fall), mad = t > 2.25;
    if (hit < 0) cord(S, [[222, -200], [222, sy - 280]], 2.5, '#c8d0e6', 5);
    else { const q = seg(hit, 0, .5); cord(S, [[222, -200 - q * 300], [222 + Math.sin(t * 12) * 24, y - 330 - q * 420, 222 + Math.sin(t * 12) * 30, y - 250 - q * 420]], 2.5, '#c8d0e6', 5); }
    S.glow(230, sy - 140, 150, '255,250,200', .4);
    actor(S, mad ? 'b3_mad' : 'b3', 230, sy, 1.04, { rot: mad && hit < 0 ? Math.sin(t * 60) * .03 : 0, ...(hit > 0 ? squash(hit, .16) : {}) });
    if (mad && hit < .1) { ctx.save(); ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { const a = noise(i + Math.floor(t * 20)) * TAU; ctx.strokeStyle = i % 2 ? '#7feaff' : '#ffd21f'; ctx.beginPath(); ctx.moveTo(222, sy - 292); ctx.lineTo(222 + Math.cos(a) * 24, sy - 292 + Math.sin(a) * 18); ctx.lineTo(222 + Math.cos(a + .4) * 46, sy - 292 + Math.sin(a + .4) * 34); ctx.stroke(); } ctx.restore(); }
    // and up goes the counterweight
    if (hit > .15) { const q = seg(hit, .15, .5); actor(S, 'k9', 50, y + 30 - Math.sin(q * Math.PI * .5) * 0 - (1 - inn(q)) * 420, .8, { rot: (1 - q) * .8 }); }
    actor(S, hit > 0 && hit < 1 ? mixJay('idle', 'shock') : t > .1 && t < .22 ? 'jay_blink' : 'jay_idle', 92, y + 50 - (hit > 0 ? Math.abs(boing(hit, 26, 1.7, 5)) : 0), .92);
    S.parts(0); S.parts(1);
  },
  over(S, t, s) {
    const y = FEET(S);
    say(S, 'Forgive my debts?', ...s.V(98, y + 50 - 218), t - .05, { hold: 1.3, dy: -54 });
    say(S, 'No.', ...s.V(214, y - 330), t - 1.35, { hold: .85, size: 34, dx: 20, dy: -52 });
    card(S, t - 3, 'SAINT', 'The Narrows. Collection plate: full.', { col: '#d99a12' });
  }
};

// ---------- APARTMENT ----------
const FL = 216, X0 = 66, X1 = 296, NS = 8;                       // one floor, and the two ends of every flight
const climb = p => { const i = Math.min(3, Math.floor(p)), k = p - i, a = i % 2 ? X1 : X0, b = i % 2 ? X0 : X1, q = seg(k, .06, .94) * NS, n = Math.floor(q), f = q - n; return { i, x: lerp(a, b, q / NS), y: -(i * FL + Math.min(NS, n + out(seg(f, .3, .9))) * FL / NS), dir: i % 2 ? -1 : 1, step: q }; };
const stairs = {
  id: 'stairs', dur: 4.6, music: 'cutscene', art: PUFF, ext: [holdJay('can', 'idle'), holdJay('can', 'sad'), holdJay('can', 'blink'), 'pablo', 'pablo2'],
  cues: [[.1, 'pop'], ...[.3, .42, .54, .66, .78, .9].map(a => [a, 'tap']), [1.2, 'pop'], ...[1.4, 1.58, 1.76, 1.94, 2.12].map(a => [a, 'tap']), [2.45, 'pop'], ...[2.7, 3, 3.3, 3.6, 3.9].map(a => [a, 'tap']), [4.05, 'sad']],
  draw(S, t, s) {
    const { ctx } = S, p = t < 1.1 ? seg(t, .15, 1.1) : t < 2.4 ? 1 + seg(t, 1.2, 2.4) : 2 + seg(t, 2.55, 4.25), c = climb(Math.min(2.999, p)), base = 0, done = p >= 2.999;
    s.V = view(S, 1.14, 180, lerp(c.y, -p * FL, .75) - 84);
    ctx.fillStyle = '#c9577c'; ctx.fillRect(-300, -1400, 960, 2000);
    for (let i = -1; i < 5; i++) {
      const y = base - i * FL, up = i % 2 === 0, wall = ['#d98a5a', '#d0a24e', '#8fae5c', '#5fa39a', '#7a86c0', '#d98a5a'][(i + 6) % 6];
      ctx.fillStyle = wall; ctx.fillRect(-300, y - FL, 960, FL); ctx.save(); ctx.globalAlpha = .12; ctx.fillStyle = INK; for (let q = 0; q < 24; q++) ctx.fillRect(-290 + q * 40 + (i & 1) * 20, y - FL, 5, FL); ctx.fillRect(-300, y - FL, 960, 30); ctx.restore();
      if (i < 0) continue;
      rr(S, up ? 250 : 48, y - 176, 64, 58, 6, '#fff3d6'); S.text(String(i + 1), (up ? 250 : 48) + 32, y - 145, 44, '#e5203c', 0);
      if (i === 2) { rr(S, 128, y - 190, 62, 46, 3, '#fff3d6'); S.text('LIFT', 159, y - 176, 15, INK, 0); S.text('NOPE', 159, y - 159, 17, '#e5203c', 0); }
    }
    for (let i = 3; i >= -1; i--) {
      const y = base - i * FL, up = (i + 2) % 2 === 0, a = up ? X0 : X1, d = up ? 1 : -1, w = (X1 - X0) / NS, h = FL / NS;
      ctx.beginPath(); ctx.moveTo(a, y); for (let n = 0; n < NS; n++) { ctx.lineTo(a + d * n * w, y - (n + 1) * h); ctx.lineTo(a + d * (n + 1) * w, y - (n + 1) * h); }
      ctx.lineTo(a + d * (NS * w + 90), y - FL); ctx.lineTo(a + d * (NS * w + 90), y - FL + 20); ctx.lineTo(a + d * NS * w, y - FL + 20); ctx.lineTo(a + d * 26, y); ctx.closePath(); ctx.fillStyle = '#a8623c'; ctx.fill(); ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.stroke();
      ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 5; ctx.beginPath(); for (let n = 0; n < NS; n++) { ctx.moveTo(a + d * (n * w + 5), y - (n + 1) * h + 5); ctx.lineTo(a + d * ((n + 1) * w - 3), y - (n + 1) * h + 5); } ctx.stroke();
    }
    const tired = seg(p, .9, 2.8), b = Math.sin(t * (4 + tired * 5));
    const px = c.x - c.dir * 70 + Math.sin(t * 3) * 8, py = c.y - 176 + Math.sin(t * 4) * 8; S.ext(Math.floor(t * 11) % 2 ? 'pablo' : 'pablo2', px, py, .62, { flip: c.dir < 0 });
    walk(S, holdJay('can', p < 1 ? 'idle' : t > 3.4 ? 'blink' : 'sad'), c.x, c.y, .66, done ? 0 : c.step, { flip: c.dir < 0, rot: c.dir * (.04 + tired * .2), sy: 1 + (done ? b * .03 : 0), sx: 1 - (done ? b * .02 : 0) });
    if (tired > .3) for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1; ctx.save(); ctx.translate(c.x - c.dir * (6 + i * 12), c.y - 150 - q * 26); path2(S, 'M0 -8 C8 2 6 10 0 10 C-6 10 -8 2 0 -8 Z', '#7fd0ff', 3.5); ctx.restore(); }
  },
  over(S, t) { const y = Math.max(108, S.mid - 262); S.caption('STAIRS.', y, 48, t - .15, { hold: .9 }); S.caption('STAIRS.', y, 52, t - 1.2, { hold: 1.05, fill: '#ffd21f' }); S.caption('STAIRS.', y, 60, t - 2.5, { hold: 1.9, gap: .09, fill: '#ff8a2b' }); }
};
// the kitchen. C = counter top. lamp swings by `sw`
function kitchen(S, t, C, sw = 0) {
  const { ctx } = S; ctx.fillStyle = '#ffca62'; ctx.fillRect(-400, -1200, 1200, 2800); S.spr('cs_kwall', 180, C + 60, 1, { ay: 1 });
  rr(S, 186, C + 12, 300, 92, 0, '#e2707f'); rr(S, 200, C + 26, 76, 66, 4, '#d3586a', 4); rr(S, 290, C + 26, 90, 66, 4, '#d3586a', 4); blob(S, 262, C + 44, 4, 7, '#ffc21a', 3); blob(S, 304, C + 44, 4, 7, '#ffc21a', 3);
  rr(S, 172, C - 4, 320, 20, 5, '#fff3d6'); ctx.fillStyle = '#d9c9b0'; ctx.fillRect(180, C + 8, 300, 6);
  ctx.fillStyle = '#b9704a'; ctx.fillRect(-120, C + 104, 600, S.H); ctx.fillStyle = INK; ctx.fillRect(-120, C + 101, 600, 5); ctx.fillStyle = '#a35c3a'; for (let i = 0; i < 6; i++) for (let j = -2; j < 7; j++) if ((i + j) % 2) ctx.fillRect(j * 70 - i * 12, C + 106 + i * 34, 70, 34);
}
const KC = S => S.mid + 66, KIT = [...PUFF, ...MICRO, 'cs_kwall'];
const plugLine = (S, C, out1, hx, hy) => { rr(S, 326, C - 74, 30, 36, 5, '#fff3d6', 4); blob(S, 336, C - 60, 2.5, 4, INK, 0); blob(S, 346, C - 60, 2.5, 4, INK, 0); if (!out1) { cord(S, [[322, C - 8], [352, C - 6, 341, C - 44]], 4, '#3a324c', 6); rr(S, 330, C - 66, 22, 18, 5, '#4b4470', 4); } };
const kitchenIn = {
  id: 'fourb', dur: 5, music: 'cutscene', art: KIT, ext: ['jay_cheer', 'jay_shock', 'jay_idle', mixJay('idle', 'shock'), holdJay('can', 'idle')],
  cues: [[.05, S => { S.sfx('unlock'); shine(S, 200, S.mid - 60, 12, 150); }], [.45, 'pop'], [1.7, S => { S.music('none'); S.sfx('sting'); }], [2, 'sting'], [2.55, 'whoosh'], [2.95, 'whoosh'], [3.3, 'whoosh'], [3.6, 'whoosh'], [3.85, 'whoosh'], [4.05, S => { S.sfx('ripe', { pitch: 12 }); }]],
  draw(S, t, s) {
    const { ctx } = S, C = KC(S), y = C + 128;
    if (t < 2.5) {
      const w = io(seg(t, 1.7, 2.15));
      s.V = view(S, lerp(1.08, 1.9, w), lerp(186, 254, w), lerp(S.H / 2 + 6, C - 64, w));
      kitchen(S, t, C); S.rays(180, C - 150, 700, 16, t * .2, '#fff7c9', .25 * (1 - w));
      plugLine(S, C, false); micro(S, 254, C - 2, { label: '0:09', lit: w * .3 });
      const j = t < 1.6; actor(S, j ? 'jay_cheer' : mixJay('idle', 'shock'), 92, y - (j ? Math.abs(Math.sin(t * 8)) * 18 : 0), 1.12);
      S.parts(1); return;
    }
    // high noon, 4B
    const q = t - 2.5, cuts = [0, .45, .8, 1.1, 1.35, 1.55]; let i = 0; while (i < 5 && cuts[i + 1] <= q) i++;
    const a = q - cuts[i], me = i % 2 === 0, z = 1 + i * .12 + a * .1; s.V = view(S);
    if (me && i < 5) { S.fill('#ff8a2b'); S.rays(180, S.H * .5, 700, 16, t * .3, '#ffa24a', 1); actor(S, t > 3.2 ? mixJay('idle', 'shock') : 'jay_idle', 168, S.H * .5 + 172 * 3 * z, 3.1 * z, { rot: Math.sin(t * 2) * .01 }); if (i > 0) { ctx.save(); ctx.translate(98, S.H * .5 - 40 + a * 60); path2(S, 'M0 -16 C16 4 12 20 0 20 C-12 20 -16 4 0 -16 Z', '#7fd0ff', 5); ctx.restore(); } }
    else { S.fill('#6b1fb0'); S.rays(180, S.H * .5, 700, 16, -t * .3, '#8336cc', 1); const hi = t > 4.05, zz = i < 5 ? 1 + a * .06 : 2.3 + a * .1; micro(S, i < 5 ? 180 : 180 - 101 * zz, i < 5 ? S.H * .5 + 100 * zz : S.H * .5 + 163 * zz, { k: zz, label: hi ? 'HI JAY' : '0:09', lit: .4 + .2 * Math.sin(t * 9), col: hi ? '#ff6a6a' : '#5dff8a' }); }
    const b = S.H * .2; ctx.fillStyle = '#120822'; ctx.fillRect(-120, -60, 600, b + 60); ctx.fillRect(-120, S.H - b, 600, b + 60);
  },
  over(S, t, s) { if (t < 1.7) say(S, 'A REAL KITCHEN!', ...s.V(110, KC(S) + 128 - 262), t - .45, { size: 27, hold: 1.15 }); }
};
const unplug = {
  id: 'unplug', dur: 4.7, music: 'none', art: KIT, ext: [holdJay('plug', 'idle'), 'jay_idle', 'jay_blink', mixJay('cheer', 'idle'), mixJay('idle', 'shock'), holdJay('none', 'idle'), 'pot_p1', 'p1_3'],
  cues: [[.3, 'crate_shake', { vol: .5 }], [.75, S => { S.sfx('pop'); S.sfx('crit', { vol: .5 }); S.shake(6); flick(S, 341, KC(S) - 58, 8, '#ffd21f', 220); }], [.95, 'fever_end', { vol: .5 }], [1.5, S => S.music('cutscene')], [2.1, S => { S.sfx('plant'); S.sfx('ripe'); S.shake(3); shine(S, 254, KC(S) - 150, 9, 80); }], [2.6, 'pop']],
  tick(S, t, s, dt) { if (t > 3.05) every(s, 'tap', dt, .16, () => { S.sfx('tap', { pitch: rand() > .5 ? 6 : 1, vol: .8 }); S.shake(2.5); S.emit('dot', rand(60, 330), KC(S) - 330, { vy: 60, g: 500, s0: rand(.4, .9), life: 1, col: '#fff3d6', layer: 1 }); }); },
  draw(S, t, s) {
    const { ctx } = S, C = KC(S), y = C + 128, off = t > .75, up = io(seg(t, 1.35, 1.85)), set = t > 2.1, mt = C - 104, tug = off ? 0 : Math.sin(t * 34) * 4 * seg(t, .1, .3);
    s.V = view(S, 1.12 + seg(t, 1.9, 2.8) * .1, lerp(186, 196, seg(t, 1.9, 2.8)), lerp(S.H / 2 + 6, C - 60, io(seg(t, 1.2, 2.2))));
    kitchen(S, t, C); plugLine(S, C, t > .1 || off);
    // Jay reaches across for the cord, then for the top shelf of victory
    const jx = off ? lerp(130, 122, seg(t, 1.2, 1.6)) : 128 + tug, hx = jx + 80, hy = y - 122;
    if (t < 1.3) { const k = off ? out(seg(t, .75, 1)) : 0; if (!off) cord(S, [[hx + 2, hy - 8], [280, C - 150 + tug * 3, 341, C - 57]], 4, '#3a324c', 6); else cord(S, [[322, C - 8], [300, C + 20 - k * 40, hx + 2, hy + 10]], 4, '#3a324c', 6); }
    micro(S, 254 + (off ? 0 : tug * .3), C - 2, { label: t < .75 ? 'WAIT' : 'BYE', dead: t > 1.25, col: '#ff6a6a', sy: 1 - boing(t - 2.1, .06, 3, 7) });
    const pose = t < 1.3 ? holdJay('plug', 'idle') : t < 2.3 ? mixJay('cheer', 'idle') : t > 3.05 ? mixJay('idle', 'shock') : t > 2.55 && t < 2.7 ? 'jay_blink' : 'jay_idle';
    const jy = y - (t > 1.3 && t < 2.1 ? Math.sin(seg(t, 1.35, 2.05) * Math.PI) * 16 : 0);
    if (set) tinCan(S, 254, mt + 1 - (t > 3.05 ? Math.abs(Math.sin(t * 19)) * 4 : 0), .8, { plant: 'p1_3', pk: 1.1, sway: Math.sin(t * 2) * .05, ...squash(t - 2.1, .16) });
    actor(S, pose, set ? lerp(128, 114, out(seg(t, 2.3, 2.7))) : jx, jy, 1.12, { rot: t < .75 ? -.06 - Math.abs(tug) * .01 : 0, ...(off && t < 1.3 ? squash(t - .75, .1) : {}) });
    if (!set && t > 1.3) { const q = io(seg(t, 1.72, 2.1)); tinCan(S, lerp(jx + 88, 254, q), lerp(jy - 192, mt + 1, q) - Math.sin(q * Math.PI) * 24, .8, { plant: 'p1_3', pk: 1.1, sway: Math.sin(t * 9) * .08 }); }
    S.parts(1);
  },
  over(S, t, s) {
    const C = KC(S);
    say(S, 'Never again.', ...s.V(116, C + 128 - 262), t - .95, { hold: .8, dx: 6 });
    say(S, 'Home sweet 4B.', ...s.V(104, C + 128 - 262), t - 2.5, { hold: 1.1, dx: -10, max: 120 });
    [3.05, 3.4, 3.7, 3.98, 4.25].forEach((a, i) => word(S, i % 2 ? 'TAP' : 'TIP', [70, 180, 110, 230, 150][i], Math.max(100, S.mid - 290) + (i % 2) * 34, t - a, { size: 38 + i * 3, hold: .5, rot: i % 2 ? .1 : -.1, col: i % 2 ? '#7feaff' : '#ff3d9a' }));
  }
};
const taps = {
  id: 'taps', dur: 3, music: 'fever', art: KIT, ext: ['k5_happy', 'k7_happy', 'jay_sad', 'jay_idle', 'pot_p1', 'p1_3', 'jay_blink'],
  cues: [[.02, 'whoosh'], [1.6, 'pop'], [1.9, 'customer_happy']],
  tick(S, t, s, dt) { every(s, 'tap', dt, .13, () => { S.sfx('tap', { pitch: rand() > .5 ? 6 : 1 }); S.shake(2); S.emit('dot', rand(60, 330), S.mid + 24, { vy: 60, g: 600, s0: rand(.4, .9), life: .7, col: '#fff3d6', layer: 1 }); }); },
  draw(S, t, s) {
    const { ctx } = S, D = S.mid - 6, C = D + 330, y = C + 128, up = io(seg(t, 0, .5));
    s.V = view(S, 1.04, 180, lerp(D + 300, D + 34, up));
    kitchen(S, t, C); micro(S, 254, C - 2, { dead: true }); tinCan(S, 254, C - 103 - Math.abs(Math.sin(t * 22)) * 3, .8, { plant: 'p1_3', pk: 1.1 });
    actor(S, t > 1.95 && t < 2.1 ? 'jay_blink' : t > 1.5 ? 'jay_idle' : 'jay_sad', 100, y, 1.12);
    // the slab between Jay and show business
    ctx.save(); ctx.beginPath(); ctx.rect(-300, -900, 960, 900 + D); ctx.clip(); room(S, D, { wall: '#b04a78', wall2: '#bd5785', floor: '#a8623c', trim: '#ffc21a' }); ctx.restore();
    S.glow(180, D - 120, 240, '255,240,190', .35); rr(S, -200, D, 760, 34, 0, '#8b4d30'); rr(S, -200, D, 760, 11, 0, '#ffd9a0', 4);
    const st1 = Math.sin(t * 24), h1 = Math.abs(st1);
    actor(S, 'k5_happy', 108, D - h1 * 13, .94, { rot: st1 * .07 }); actor(S, 'k7_happy', 252, D - Math.abs(Math.cos(t * 24)) * 15, .98, { rot: Math.cos(t * 24) * .08 });
    for (let i = 0; i < 4; i++) { const q = (t * .9 + i / 4) % 1; note(S, 70 + i * 74, D - 236 - q * 60, Math.sin(q * Math.PI) * .7, i % 2 ? '#ffd21f' : '#7feaff', Math.sin(t * 5 + i) * .3); }
    S.parts(1);
  },
  over(S, t, s) { const D = S.mid - 6; say(S, 'Still beats a box.', ...s.V(112, D + 330 + 128 - 262), t - 1.6, { dx: -10, dy: -52, max: 120 }); }
};

// ---------- DIRTY ----------
function flat(S, t, y, open = 0) {
  const { ctx } = S, F = y - 34; room(S, F, { wall: '#d98a5a', wall2: '#d2814f', dado: '#7a3f5a', floor: '#a8623c', gap: 48 });
  pane(S, t, 28, F - 262, 104, 96, { sky: ['#ff8a5a', '#ffd08a'], city: 'cs_skydawn' });
  // the door, and whoever is behind it
  rr(S, 226, F - 244, 112, 246, 0, '#fff3d6'); ctx.fillStyle = '#5a3a5f'; ctx.fillRect(236, F - 234, 92, 234); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeRect(236, F - 234, 92, 234);
  if (open < .98) { const w = 92 * (1 - open); poly(S, [[328 - w, F - 234 - open * 10], [328, F - 234], [328, F], [328 - w, F + open * 12]], '#8b4d30', 5); if (w > 30) { S.text('4B', 328 - w / 2, F - 170, 24 * (w / 92), '#ffc21a', 6); blob(S, 328 - w + 13, F - 110, 6, 6, '#ffc21a', 4); } }
  // table full of evidence
  rr(S, 34, F + 6, 130, 12, 4, '#ffd9a0'); for (const x of [46, 144]) rr(S, x, F + 18, 9, 44, 2, '#8b4d30', 4);
}
const crop = (S, F, t) => { [['p1_4', 'pot_p1', 58], ['p2_4', 'pot_p2', 100], ['p3_4', 'pot_p3', 140]].forEach(([p, q, x], i) => { S.ext(p, x, F - 30, 1.1, { ay: 136 / 140, rot: Math.sin(t * 2 + i) * .03 }); S.ext(q, x, F + 7, .72, { ay: 66 / 70 }); }); };
const knock = {
  id: 'knock', dur: 4.2, music: 'street', art: [...PUFF, 'cs_skydawn'], ext: ['c1', 'c2', 'c6', 'jay_sell', 'jay_shock', 'jay_idle', 'p1_4', 'p2_4', 'p3_4', 'pot_p1', 'pot_p2', 'pot_p3', 'pab2'],
  cues: [[.55, S => { S.sfx('crate_shake'); S.shake(7); S.music('none'); }], [.8, S => { S.sfx('crate_shake'); S.shake(7); }], [.95, 'cop_warn'], [1.9, 'whoosh'], [2.05, 'cop_in'], [2.9, 'pop']],
  draw(S, t, s) {
    const y = FEET(S), F = y - 34, ice = t > .8, open = out(seg(t, 1.85, 2.1)), bz = t > .55 && t < .75 || t > .8 && t < 1 ? Math.sin(t * 90) * 2 : 0;
    s.V = view(S, 1.08 + seg(t, 2, 4) * .05, 180 + bz, y - 130);
    flat(S, t, y, open); crop(S, F, ice ? 0 : t);
    if (open > 0) actor(S, 'c6', lerp(300, 276, out(seg(t, 2, 2.4))), lerp(F, y + 6, out(seg(t, 2, 2.4))), .96, { flip: true, sy: 1 + Math.sin(t * 2.4) * .008 });
    // nobody moves. everybody is furniture
    const w = ice ? 0 : Math.sin(t * 8), hop = t > .55 ? Math.abs(boing(t - .55, 26, 1.8, 5)) : 0;
    actor(S, 'c2', 36, y + 56 - hop, .8, { rot: w * .03 });
    actor(S, 'c1', 322, y + 96 - hop, .82, { flip: true, rot: w * -.03 });
    pablo(S, 190, F + 26 - hop, .6, t, {});
    actor(S, ice ? 'jay_shock' : 'jay_sell', 128, y + 58 - hop, .98, { rot: w * .02, ...(ice ? squash(t - .8, .1) : {}) });
    S.parts(0);
  },
  over(S, t, s) {
    const y = FEET(S);
    word(S, 'KNOCK', 262, y - 330, t - .55, { size: 44, hold: 1.1 }); word(S, 'KNOCK', 246, y - 284, t - .8, { size: 44, hold: .85, rot: .07, col: '#ff8a2b' });
    say(S, 'Nice... apartment.', ...s.V(262, y - 222), t - 2.9, { dy: -60, dx: -10 });
  }
};
const SKN = '#a5653c', PNK = '#f0a883', limb = (d, c, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 12}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
// flat hand, palm up, fingers to the right; thumb resting on the near side
const palmUp = (skin, sh, sl, cuff) => `<g stroke-linejoin="round" stroke-linecap="round">${limb('M-30 150 L96 112', sl, 66)}<path d="M92 76 L112 144" stroke="${INK}" stroke-width="34"/><path d="M92 76 L112 144" stroke="${cuff}" stroke-width="22"/>
  <path d="M116 92 C150 84 200 88 232 92 L306 92 C320 92 320 110 306 111 L300 111 C316 113 314 130 300 130 L288 130 C300 134 296 148 284 147 L214 148 C180 152 140 146 122 136 Z" fill="${skin}" stroke="${INK}" stroke-width="6"/><path d="M302 111 H238 M290 130 H236" fill="none" stroke="${INK}" stroke-width="4.5"/><path d="M130 104 C160 96 196 98 222 104" fill="none" stroke="${sh}" stroke-width="5"/>
  ${limb('M150 128 C172 140 196 136 214 118', skin, 20)}</g>`;
Object.assign(MID_ART, {
  st2_palm_jay: { w: 340, h: 200, svg: palmUp(SKN, '#7d4627', '#ffbc1f', '#d97f0c') }, st2_palm_cop: { w: 340, h: 200, svg: palmUp(PNK, '#c97a5a', '#3a68e0', '#2747a8') },
  st2_env: { w: 170, h: 110, svg: `<g ${st}><path d="M46 40 V6 H78 V40 Z M84 40 V10 H118 V40 Z" fill="#8be08d"/><circle cx="62" cy="20" r="6" fill="#d5f7c9" stroke-width="3"/><circle cx="101" cy="23" r="6" fill="#d5f7c9" stroke-width="3"/><path d="M12 32 H158 V102 H12 Z" fill="#fffdf4"/><path d="M12 32 L85 76 L158 32" fill="none"/><circle cx="85" cy="72" r="12" fill="#ff4545"/></g>`.replace(/stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/, 'stroke-width="5" stroke-linejoin="round"') },
  st2_glove: { w: 300, h: 300, svg: `<g ${st}><path d="M96 214 L88 292 H214 L206 214 Z" fill="#fff"/><path d="M92 252 H210" stroke="#ff4545" stroke-width="14"/><path d="M58 150 C40 60 100 14 164 18 C240 22 276 84 260 156 C252 206 214 232 150 232 C96 232 66 200 58 150 Z" fill="#ff3347"/><path d="M226 50 C270 92 268 190 196 226 C226 176 240 110 226 50 Z" fill="#c4122f" stroke="none"/><path d="M58 150 C40 60 100 14 164 18 C240 22 276 84 260 156 C252 206 214 232 150 232 C96 232 66 200 58 150 Z" fill="none"/><path d="M62 160 C34 154 22 186 40 208 C58 228 106 222 118 196 C124 176 104 164 84 172" fill="#ff3347"/><path d="M104 54 C120 42 140 38 156 40" stroke="#ff9a9a" stroke-width="12"/><path d="M92 92 C88 106 88 118 90 128" stroke="#ff9a9a" stroke-width="10"/><path d="M130 96 C158 84 196 86 222 100" stroke-width="5"/></g>` }
});
register(MID_ART);
const consult = {
  id: 'consult', dur: 4.6, music: 'street', art: PUFF, ext: ['c6', 'jay_shock', 'jay_idle', 'st2_palm_jay', 'st2_palm_cop', 'st2_env'],
  cues: [[.02, 'whoosh'], [.22, S => { S.sfx('plant'); S.shake(7); }], [1.4, 'whoosh'], [1.85, S => { S.sfx('sell'); S.shake(4); }], [2.35, 'whoosh'], [2.75, 'pop'], [3.1, 'whoosh'], [3.45, S => { S.sfx('cash_big'); S.shake(8); shine(S, 210, S.H * .5 - 10, 9, 110); }]],
  draw(S, t, s) {
    const { ctx } = S, cy = S.H * .47; s.V = view(S);
    if (t < 1.4) {
      const k = inn(seg(t, .02, .22)), h = t - .22; S.fill('#3a68e0'); S.rays(180, cy, 700, 16, t * .3, '#4f7cf0', 1);
      at(S, 180, cy, lerp(2.6, 1.06, k) * (1 + spring(h, 3, 9) * .05), lerp(.9, -.07, k) + boing(h, .06), () => {
        rr(S, -146, -84, 292, 172, 8, INK, 0); rr(S, -150, -92, 300, 176, 8, '#fffdf4', 6); ctx.fillStyle = '#ffc21a'; ctx.fillRect(-147, 58, 294, 22); 
        S.ext('c6', 104, 60, .62, { ay: 1 }); ctx.fillStyle = '#ffc21a'; ctx.fillRect(50, 58, 97, 22);
        S.text('OFFICER DIRTY', -44, -52, 25, INK, 0); S.text('CONSULTANT', -44, -20, 21, '#e5203c', 0); S.text('Protects.', -60, 10, 16, '#6a628c', 0); S.text('Serves. Invoices.', -46, 32, 16, '#6a628c', 0);
      });
      return;
    }
    // the envelope goes in, the envelope comes out
    S.fill('#ff8a2b'); S.rays(180, cy, 700, 16, t * .3, '#ffa24a', 1);
    const give = out(seg(t, 1.42, 1.85)), away = io(seg(t, 1.95, 2.3)), beg = back(seg(t, 2.4, 2.75), 1.2), back1 = io(seg(t, 3.05, 3.45)), hit = t - 3.45, nod = boing(t - 1.85, 10, 3, 6);
    const jx = 96 + (hit > 0 ? 46 * (1 - io(seg(hit, 0, .35))) : back1 * 46), jy = cy + 40 - back1 * 26 + nod;
    // cop: first lays it down from above, then holds out an innocent palm
    if (away < 1) at(S, lerp(400, 232, give) + away * 260, lerp(cy - 190, cy - 62, give) - away * 90, [-1, 1], .5, () => S.ext('st2_palm_cop', -60, 0, .9, { sy: -1 }));
    const px = 278, py = cy + 74 + (hit > 0 ? boing(hit, 12, 3, 6) : 0); if (beg > 0) S.ext('st2_palm_cop', lerp(560, px, beg), py, .98, { flip: true });
    const env = t < 1.85 ? [lerp(330, 206, give), lerp(cy - 160, cy + 40, give), lerp(-.5, 0, give)] : back1 < 1 ? [lerp(jx + 110, px - 72, back1), lerp(jy, py - 2, back1) - Math.sin(back1 * Math.PI) * 30, 0] : [px - 72, py - 2, boing(hit, .1)];
    S.ext('st2_palm_jay', jx, jy, .98); S.ext('st2_env', env[0], env[1], .84, { rot: env[2], ay: .84 });
    S.parts(1);
  },
  over(S, t, s) {
    const cy = S.H * .47;
    say(S, 'A gift? For ME?', 300, cy - 52, t - 2.75, { dx: -60, dy: -110, size: 28 });
  }
};

// ---------- BIG MONA ----------
function ring(S, t, y) {
  const { ctx } = S; S.sky(['#1a0838', '#4a1470', '#a0287a']);
  // neon mile, from ringside
  for (const [x, h, c, w] of [[74, 330, '#ff3d9a', 'JABS'], [288, 352, '#35d6ff', 'HOOKS']]) { S.glow(x, y - h, 100, c === '#ff3d9a' ? '255,61,154' : '53,214,255', .5 + .15 * Math.sin(t * 13)); rr(S, x - 44, y - h - 20, 88, 40, 7, '#2a1245'); S.text(w, x, y - h + 2, 25, c, 0); }
  for (const x of [60, 180, 300]) { ctx.save(); ctx.globalAlpha = .2; ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.moveTo(x - 10, -100); ctx.lineTo(x + 10, -100); ctx.lineTo(180 + (x - 180) * .3 + 120, y + 20); ctx.lineTo(180 + (x - 180) * .3 - 120, y + 20); ctx.fill(); ctx.restore(); }
  for (let i = 0; i < 17; i++) { const x = -30 + i * 27 + (i % 2) * 6, b = Math.abs(Math.sin(t * 7 + i * 1.7)) * 9; blob(S, x, y - 92 - b, 17, 19, i % 3 ? '#35184f' : '#42205f', 4); if (i % 4 === 1) cord(S, [[x + 6, y - 84 - b], [x + 20, y - 132 - b * 2]], 7, '#42205f', 7); }
  ctx.fillStyle = '#35184f'; ctx.fillRect(-120, y - 78, 600, 90);
  // canvas, ropes, posts
  poly(S, [[-60, y - 40], [420, y - 40], [540, y + 70], [-180, y + 70]], '#e9e2ff', 5); ctx.fillStyle = '#c9bfe6'; ctx.fillRect(-120, y + 58, 600, 10);
  ctx.fillStyle = '#ff3d9a'; ctx.fillRect(-120, y + 72, 600, 60); ctx.fillStyle = INK; ctx.fillRect(-120, y + 68, 600, 5); ctx.fillStyle = '#c21f74'; ctx.fillRect(-120, y + 118, 600, 16); ctx.fillStyle = '#26123f'; ctx.fillRect(-120, y + 134, 600, S.H);
  [96, 134, 172].forEach((h, i) => cord(S, [[-60, y - h - 6], [420, y - h - 6]], 6, ['#fff', '#ff4545', '#35d6ff'][i], 7));
  for (const x of [16, 344]) { rr(S, x - 9, y - 196, 18, 162, 3, '#ffc21a'); rr(S, x - 16, y - 188, 32, 26, 6, '#ff4545'); rr(S, x - 16, y - 112, 32, 26, 6, '#35d6ff'); }
}
const cracks = (S, x, y, t) => {
  const { ctx } = S; for (const [w, c] of [[8, 'rgba(29,16,48,.85)'], [3.5, '#fff']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineJoin = 'miter'; ctx.beginPath();
    for (let i = 0; i < 13; i++) { let a = i / 13 * TAU + noise(i) * .3, r = 16; ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); for (let j = 1; j < 6; j++) { const q = r + j * (30 + noise(i * 7 + j) * 60) * Math.min(1, t * 14); a += (noise(i * 3 + j * 5) - .5) * .32; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } }
    for (const R of [46, 92]) for (let i = 0; i < 13; i++) if (noise(i + R) > .3) { const a = i / 13 * TAU + noise(i) * .3, b = (i + 1) / 13 * TAU + noise((i + 1) % 13) * .3; ctx.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); ctx.lineTo(x + Math.cos(b) * R, y + Math.sin(b) * R); } ctx.stroke(); }
  poly(S, [[x - 14, y - 12], [x + 6, y - 20], [x + 20, y + 2], [x + 4, y + 18], [x - 18, y + 10]], '#120822', 3);
};
const mona = {
  id: 'mona', dur: 6.3, music: 'boss', art: PUFF, ext: ['b4', 'b4_mad', 'st2_glove'],
  cues: [[.05, 'ripe', { pitch: 5 }], [.25, 'ripe', { pitch: 5 }], [.45, 'ripe', { pitch: 5 }], [.8, 'whoosh'], [1.05, 'whoosh'], [1.3, 'pop'], [2.95, 'crate_shake'], [3.3, 'whoosh'], [3.45, S => { S.sfx('explosion'); S.sfx('crate_open'); S.shake(30); S.flash(1); }], [4.35, 'whoosh'], [4.55, S => { S.sfx('sting'); S.shake(10); }]],
  draw(S, t, s) {
    const y = FEET(S), hit = t - 3.45, wind = back(seg(t, 2.95, 3.25), 1.4) * (1 - seg(t, 3.28, 3.36)), z = path(t, [[0, 1.5], [.9, 1.12], [2.9, 1.2], [3.3, 1.34], [3.6, 1.1]]);
    s.V = view(S, z, 180, y - 150); ring(S, t, y);
    const foot = t < 1.3 ? Math.sin(t * 17) : Math.sin(t * 7) * .6, jab = t > .78 && t < .96 || t > 1.03 && t < 1.2;
    blob(S, 184, y + 12, 86, 12, 'rgba(29,16,48,.25)', 0);
    actor(S, t > 2.95 && t < 4.3 ? 'b4_mad' : 'b4', 184 + foot * 7 - (jab ? 18 : 0) + wind * 34, y + 12 - Math.abs(foot) * 7, 1.1, { rot: wind * .2 - (jab ? .13 : 0) + (hit > -.12 && hit < .3 ? -.2 : 0), sx: 1 + wind * .06, sy: 1 - wind * .07 });
  },
  over(S, t, s) {
    const y = FEET(S), hit = t - 3.45, gx = 246, gy = Math.max(150, S.mid - 170), [fx, fy] = s.V(101, y - 60);
    say(S, "Corner's for closers, baby.", ...s.V(170, y - 312), t - 1.3, { hold: 1.55, dy: -52, max: 210, size: 26 });
    const k = seg(t, 3.27, 3.45), out2 = inn(seg(hit, .12, .5));
    if (k > 0 && out2 < 1) S.ext('st2_glove', lerp(fx, gx - 40, k), lerp(fy, gy + 60, k), lerp(.4, 1.75, inn(k)) * (1 - out2 * .9), { rot: -.25 + k * .2 + boing(hit, .1) });
    if (hit > 0) cracks(S, gx, gy, hit);
    card(S, t - 4.4, 'BIG MONA', 'Neon Mile. Undefeated. Unpaid tab.', { col: '#d3206a' });
  }
};

// ---------- TRAP ----------
const CREW6 = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
Object.assign(MID_ART, {
  st2_sofaback: { w: 260, h: 130, svg: `<g ${st}><path d="M22 124 V26 C22 12 32 6 44 6 H216 C228 6 238 12 238 26 V124 Z" fill="#8aa33a"/><path d="M130 8 V120" /><path d="M36 26 C38 18 44 16 52 16 H104" stroke="#c3d86a" stroke-width="6"/></g>`.replace('<path d="M130 8 V120" />', '<path d="M130 8 V120"/>') },
  st2_sofafront: { w: 260, h: 90, svg: `<g ${st}><path d="M30 14 H230 V72 H30 Z" fill="#74892c"/><path d="M34 12 H128 V40 H34 Z M132 12 H226 V40 H132 Z" fill="#9db648"/><path d="M6 24 C6 6 40 6 40 24 V80 H6 Z M254 24 C254 6 220 6 220 24 V80 H254 Z" fill="#8aa33a"/><path d="M14 24 C16 16 28 16 32 22" stroke="#c3d86a" stroke-width="5"/></g>` }
});
register(MID_ART);
// everybody Jay knows, on one sofa, on one wheel. (x, y) = where that wheel touches the road
function trailer(S, x, y, k, t, tip) {
  const { ctx } = S;
  at(S, x, y - 30 * k, k, tip, () => {
    const b = i => Math.sin(t * 9 + i * 1.9) * 3, act = (id, ax, ay, z, i, o) => actor(S, id, ax, ay + b(i), z, { rot: Math.sin(t * 5 + i) * .04, ...o });
    // floor lamp, still on, because Mo packed
    cord(S, [[-104, -26], [-104, -196]], 5, '#ffc21a', 6); S.glow(-104, -196, 70, '255,240,170', .7); poly(S, [[-126, -178], [-82, -178], [-92, -214], [-116, -214]], '#ff8ac4', 5);
    S.ext('st2_sofaback', 0, -34, 1, { ay: 1 });
    ctx.save(); ctx.beginPath(); ctx.rect(-300, -600, 600, 572); ctx.clip();
    act('c5', -66, -78, .74, 1); act('c6', 6, -72, .74, 2); act('c3', 76, -78, .74, 3);
    act('c2', -74, -20, .72, 4); act(holdJay('can', 'idle'), -8, -24, .74, 5); act('c4', 70, -20, .7, 6); ctx.restore();
    S.ext('st2_sofafront', 0, -20, 1, { ay: 82 / 90 });
    rr(S, -140, -26, 280, 18, 3, '#a8623c'); ctx.fillStyle = '#ffd9a0'; ctx.fillRect(-134, -23, 268, 4);
    // rope over the lot
    cord(S, [[-128, -16], [-122, -70, -110, -78]], 3, '#e8d9b0', 5); cord(S, [[128, -16], [130, -60, 116, -74]], 3, '#e8d9b0', 5);
  });
  S.ext('st_wheel', x, y - 30 * k, .92 * k, { rot: t * 7 });
}
const street = (S, t, y, d) => {
  const { ctx } = S; S.sky(['#140a30', '#2c1a58', '#5a3a7a', '#8a8a5a']); S.stars(t, y - 260); S.glow(300, y - 420, 120, '255,240,200', .4); S.spr('cs_moon', 300, y - 420, .7);
  for (let i = 0; i < 2; i++) S.spr('cs_skynight', 180 - (d * .1) % 540 + i * 540, y - 30, 1, { ay: 1 });
  // crooked houses going by
  for (let i = -1; i < 5; i++) {
    const n = i + Math.floor(d * .45 / 150), x = i * 150 - (d * .45) % 150, h = 120 + noise(n) * 70, l = (noise(n + 3) - .5) * .12;
    at(S, x + 60, y - 28, 1, l, () => { rr(S, -52, -h, 104, h, 0, '#3d2a66', 5); poly(S, [[-66, -h + 4], [0, -h - 52], [66, -h + 4]], '#2c1a50', 5); for (const [a, b] of [[-34, 30], [10, 30], [-34, 84]]) rr(S, a, -h + b, 24, 28, 0, noise(n * 5 + a + b) > .5 ? '#d9e86a' : '#23143f', 4); });
  }
  ctx.fillStyle = '#5b4a86'; ctx.fillRect(-300, y - 34, 960, 26); ctx.fillStyle = '#3a2d5c'; ctx.fillRect(-300, y - 10, 960, S.H); ctx.fillStyle = INK; ctx.fillRect(-300, y - 36, 960, 5); ctx.fillRect(-300, y - 12, 960, 5);
  for (let i = -1; i < 4; i++) { const x = i * 190 - (d % 190); S.glow(x, y - 236, 60, '255,230,150', .5); cord(S, [[x, y - 24], [x, y - 220], [x - 4, y - 238, x - 22, y - 238]], 5, '#6a628c', 6); }
  ctx.fillStyle = '#ffd35c'; for (let i = -1; i < 6; i++) ctx.fillRect(i * 110 - d % 110, y + 62, 58, 9);
};
const ride = {
  id: 'ride', dur: 3.5, music: 'street', art: [...PUFF, 'cs_moon', 'cs_skynight'], ext: [...CREW6.slice(1), 'mo2_tow', holdJay('can', 'idle'), 'st2_sofaback', 'st2_sofafront', 'st_wheel', 'pab', 'pab2', 'st2_cap'],
  cues: [[.1, 'pigeon', { pitch: 16, vol: .5 }], [.5, 'pop'], [.8, 'pigeon', { pitch: 17, vol: .5 }], [1.4, S => { S.sfx('crate_shake'); S.shake(5); }], [1.5, 'pigeon', { pitch: 19, vol: .6 }], [1.8, 'pop'], [2.4, S => { S.sfx('crate_shake'); S.shake(5); }]],
  tick(S, t, s, dt) { s.d = (s.d || 0) + dt * 210; every(s, 'p', dt, .14, () => S.emit('cs_puff_dust', 96, FEET(S) + 24, { vx: -rand(90, 160), vy: rand(-40, -10), s0: .1, s1: .28, life: .5 })); },
  draw(S, t, s) {
    const y = FEET(S), bump = boing(t - 1.4, .12, 2, 3) + boing(t - 2.4, .12, 2, 3), tip = Math.sin(t * 2.6) * .045 + bump * .4;
    s.V = view(S, lerp(1.24, 1.02, io(seg(t, 0, .9))), 180, lerp(y - 150, y - 130, seg(t, 0, .9)), -bump * .1); street(S, t, y, s.d || 0);
    const hop = Math.abs(bump) * 70, mx = 288, my = y + 24 - hop * .5;
    trailer(S, 112, y + 28 - hop, .84, t, tip);
    // tow bar: from the deck to the back of Mo's frame
    cord(S, [[112 + 116, y - 12 - hop + tip * 100], [mx - 50, my - 26]], 6, '#c8d0e6', 6);
    actor(S, 'mo2_tow', mx, my, .84, { rot: Math.sin(t * 8) * .03 });
    pablo(S, 206 + Math.sin(t * 1.4) * 22, y - 268 + Math.sin(t * 3) * 10, .66, t, { fly: true, wear: () => S.ext('st2_cap', 0, -4, .5, { ay: .9, rot: .1 }) });
    S.parts(0);
  },
  over(S, t, s) { const y = FEET(S); say(S, 'Where is the other wheel?', ...s.V(110, y - 250), t - .4, { hold: 1.35, dy: -62, dx: -10 }); say(S, 'One is plenty!', ...s.V(292, y - 188), t - 1.8, { dy: -70 }); }
};
const lean = {
  id: 'lean', dur: 3.6, music: 'none', art: PUFF, ext: ['bg_trap', 'home_trap', ...CREW6, 'jay_idle', 'jay_blink', 'cs_fr_plank'],
  cues: [[.1, 'crate_shake', { vol: .4 }], [.75, 'crate_shake', { vol: .5 }], [1.02, S => { S.sfx('tap'); S.sfx('plant'); S.shake(4); puffs(S, 306, FEET(S) - 18, 5, .7); }], [1.35, 'pop'], [2.3, S => { S.sfx('pop'); S.music('moody'); }]],
  draw(S, t, s) {
    const y = FEET(S) - 30, creak = Math.sin(t * 2.2) * .008, f = seg(t, .72, 1.02);
    s.V = view(S, lerp(1.32, 1.06, io(seg(t, .2, 1.4))), 180, lerp(y - 230, S.H / 2 + 10, io(seg(t, .2, 1.4))));
    place(S, 'trap', y + 10);
    S.ext('home_trap', 176, y - 16, 1.36, { ay: 214 / 220, rot: -.08 + creak });
    // a shingle has had enough
    if (t > .5) at(S, lerp(284, 312, f), lerp(y - 226, y - 20, f * f), 1, f * 5 + (t < .72 ? Math.sin(t * 50) * .08 : 0), () => rr(S, -17, -8, 34, 16, 2, '#5b3f8a', 5));
    const row = [['c3', 26, .5], ['c5', 74, .52], ['c2', 122, .52], ['c6', 252, .54], ['c4', 300, .54]];
    row.forEach(([id, x, k], i) => actor(S, id, x, y + 66 + (i % 2) * 6, k, { flip: x > 180, sy: 1 + Math.sin(t * 2.5 + i) * .012 }));
    actor(S, 'c1', 338, y + 104, .62, { flip: true }); actor(S, t > 2.6 && t < 2.75 ? 'jay_blink' : 'jay_idle', 186, y + 100, .7, { rot: -.03, sy: 1 + Math.sin(t * 2.5) * .012 });
    S.parts(0);
  },
  over(S, t, s) { const y = FEET(S) - 30; say(S, "It's leaning.", ...s.V(330, y - 42), t - 1.35, { hold: 1, dy: -54 }); say(S, 'So are we.', ...s.V(186, y - 66), t - 2.3, { dy: -56 }); }
};
const LOCKT = [.3, .58, .84, 1.06, 1.24, 1.4, 1.54, 1.66];
const nine = {
  id: 'nine', dur: 3.7, music: 'none', art: PUFF, ext: [holdJay('key', 'idle'), holdJay('key', 'blink'), holdJay('key', 'shock'), 'st2_lock'],
  cues: [...LOCKT.map((a, i) => [a, S => { S.sfx('click'); S.sfx('tap', { pitch: i }); S.shake(1.5 + i * .5); flick(S, LK(i)[0], LK(i)[1] + S.mid - 40, 3, '#ffd21f', 150); }]), [2.25, 'pop'], [2.42, S => { S.sfx('crate_shake');  S.shake(5); }], [2.75, 'pop'], [3.15, 'crate_shake', { vol: .5 }]],
  draw(S, t, s) {
    const { ctx } = S, cy = S.mid - 40, y = cy + 300, n = LOCKT.filter(a => t > a).length, open = io(seg(t, 3.1, 3.7));
    s.V = view(S, 1 + n * .012 + seg(t, 1.7, 2.2) * .06, 190, S.H / 2);
    // siding, frame, door
    ctx.fillStyle = '#7f8fa0'; ctx.fillRect(-300, -300, 960, 2000); ctx.fillStyle = '#6a788a'; for (let i = 0; i < 34; i++) ctx.fillRect(-300, i * 34 - 40, 960, 6);
    ctx.fillStyle = '#a8623c'; ctx.fillRect(-300, y - 6, 960, 600); ctx.fillStyle = INK; ctx.fillRect(-300, y - 9, 960, 6); for (let i = 0; i < 9; i++) ctx.fillRect(-60 + i * 74, y, 4, 600);
    rr(S, 134, cy - 262, 236, 560, 0, '#fff3d6'); ctx.fillStyle = '#120822'; ctx.fillRect(150, cy - 246, 204, 542);
    at(S, 354, cy, [1 - open * .82, 1], 0, () => {
      rr(S, -204, -246, 204, 542, 0, '#aeb8cc'); ctx.fillStyle = '#8c98b0'; ctx.fillRect(-20, -243, 17, 536); rr(S, -186, 150, 168, 124, 4, '#9aa6be', 4);
      rr(S, -146, -226, 90, 40, 20, INK, 5); for (const x of [-120, -82]) { blob(S, x, -206, 13, 13, '#fffbe0', 0); blob(S, x - 4 + Math.sin(t * 1.4) * 3, -205, 6, 6, INK, 0); }
      for (let i = 0; i < 9; i++) {
        const [x, yy] = LK(i), on = i < 8 ? t - LOCKT[i] : -1, f = i === 8 ? inn(seg(t, 2.12, 2.42)) : 0;
        if (i === 8 && f >= 1) continue;
        ctx.save(); ctx.translate(x - 354, yy + f * 300); if (f > 0) ctx.translate(-f * 40, 0); if (f > 0) ctx.rotate(f * 2); const z = 1.12;
        S.ext('st2_lock', 0, 0, z, { ay: .1, rot: on > 0 ? -.34 + boing(on, .3, 4, 7) : i === 8 && t > 1.8 && t < 2.12 ? Math.sin(t * 50) * .06 : 0 }); if (on > 0) S.text('\u2713', 0, 52, 1, '#fff', 0);
        ctx.restore();
      }
    });
    if (t > 2.42) at(S, 262, y + 4 - Math.abs(boing(t - 2.42, 40, 1.6, 4)), 1, 1.45, () => S.ext('st2_lock', 0, 0, 1.12, { ay: .5 }));
    const face = t > 1.75 && t < 2.42 ? 'shock' : t > 2.55 && t < 2.7 ? 'blink' : 'idle', busy = n > 0 && n < 8 || t < 1.7 ? Math.sin(t * 30) : 0;
    actor(S, holdJay('key', face), 76 + (n % 3) * 4, y + 34, 1.22, { rot: busy * .012 + .02 });
    S.parts(1); S.parts(0);
  },
  over(S, t, s) { const cy = S.mid - 40; const n = LOCKT.filter(a => t > a).length; if (n && t < 2.42) word(S, n < 8 ? 'CLICK' : '...nine?', 96, cy - 160 + (n % 2) * 22, t - LOCKT[n - 1], { size: 28 + n * 2.5, rot: n % 2 ? .08 : -.1, col: n < 8 ? '#ffd21f' : CREAM }); word(S, 'clonk.', 258, cy + 222, t - 2.42, { size: 34, hold: .9, col: '#c8d0e6' }); say(S, 'Very secure.', ...s.V(84, cy + 34 + 300 - 292), t - 2.75, { dx: -10 }); }
};
const LK = i => [206 + (i % 3) * 48, -140 + (i / 3 | 0) * 84];
const SW = [.95, 1.4, 1.8, 2.15], COLX = [-60, 90, 180, 270, 440];
const glowup = {
  id: 'glowup', dur: 3.8, music: 'none', art: PUFF, ext: ['shelf_trap', 'p2_4', 'p3_4', 'p1_4', 'pot_p1', 'pot_p2', 'pot_p3', ...CREW6, 'jay_cheer', mixJay('idle', 'shock'), 'fx_leaf', 'fx_bill', 'fx_coin'],
  cues: [[.35, 'pop'], ...SW.map((a, i) => [a, S => { S.sfx('crate_shake'); S.sfx('bignote', { vol: .6 }); S.sfx('ripe', { pitch: i * 4 }); S.shake(6 + i * 2); }]), [2.45, S => { S.sfx('milestone'); S.music('cutscene'); S.shake(14); S.flash(.5, '#ffd0f0'); party(S, 180, FEET(S) - 40, 30, ['fx_leaf', 'fx_leaf', 'fx_bill'], 620); }], [2.6, 'customer_happy']],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S) + 10, n = SW.filter(a => t > a).length, yay = t > 2.45, last = n ? t - SW[n - 1] : 0;
    s.V = view(S, lerp(1.3, 1.02, io(seg(t, .8, 2.3))) + (n ? .03 * spring(last, 3, 8) * seg(last, 0, .02) : 0), 180, lerp(y - 110, S.H / 2 + 12, io(seg(t, .8, 2.3))));
    ctx.fillStyle = '#3a2f5c'; ctx.fillRect(-200, -200, 760, 1600);
    // green to the ceiling
    for (let r0 = 4; r0 >= 0; r0--) {
      const sy = y - 70 - r0 * 128; if (sy < -90) continue;
      S.ext('shelf_trap', 180, sy, .92, { ay: 1 });
      for (let i = 0; i < 7; i++) { const x = -6 + i * 62, k = (i + r0) % 3, sw = Math.sin(t * 1.8 + i + r0) * .035; S.ext('p' + (k + 1) + '_4', x, sy - 60, .84, { ay: 136 / 140, rot: sw }); S.ext('pot_p' + (k + 1), x, sy - 24, .62, { ay: 66 / 70 }); }
    }
    ctx.fillStyle = '#5b3a4a'; ctx.fillRect(-200, y - 50, 760, 900); ctx.fillStyle = INK; ctx.fillRect(-200, y - 53, 760, 5); ctx.strokeStyle = '#47293c'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 1; i < 7; i++) { ctx.moveTo(-200, y - 50 + i * i * 9); ctx.lineTo(560, y - 50 + i * i * 9); } ctx.stroke();
    const jump = i => yay ? Math.abs(Math.sin((t - 2.45) * 8 + i * .9)) * 24 : 0, gang = [['c5', 44, -8, .72], ['c3', 118, -14, .72], ['c6', 250, -12, .74], ['c4', 322, -8, .74], ['c2', 82, 46, .78], ['c1', 296, 50, .8]];
    gang.forEach(([id, x, d, k], i) => actor(S, id, x, y + d - jump(i), k, { flip: x > 180, rot: yay ? Math.sin(t * 9 + i) * .05 : 0 }));
    actor(S, yay ? 'jay_cheer' : mixJay('idle', 'shock'), 186, y + 64 - jump(2) * 1.2, .96, yay ? squash(t - 2.45, .1) : {});
    // darkness, by the yard
    for (let c = 0; c < 4; c++) {
      const on = t - SW[c], x0 = COLX[c], w = COLX[c + 1] - x0;
      if (on < 0) { ctx.fillStyle = 'rgba(10,5,26,.95)'; ctx.fillRect(x0 - (c ? 0 : 200), -200, w + (c ? c === 3 ? 200 : 0 : 200) + 1, 1700); continue; }
      const fl = on < .16 ? (Math.floor(on * 40) % 2 ? .5 : 0) : 0; if (fl) { ctx.fillStyle = `rgba(10,5,26,${fl})`; ctx.fillRect(x0, -200, w, 1700); }
      const lx = 45 + c * 90, col = c % 2 ? '190,255,120' : '255,120,220'; S.glow(lx, y - 330, 230, col, .34 + .5 * Math.exp(-on * 5));
    }
    for (let c = 0; c < 4; c++) { const lx = 45 + c * 90, ly = Math.max(34, y - 560); cord(S, [[lx, -80], [lx, ly]], 3, '#6a628c', 5); poly(S, [[lx - 34, ly + 20], [lx + 34, ly + 20], [lx + 16, ly - 4], [lx - 16, ly - 4]], '#4b4470'); rr(S, lx - 26, ly + 20, 52, 9, 3, t > SW[c] ? '#fffbe0' : '#2b2440', 4); }
    // until then: eyes
    for (const [x, d, k, c] of [[44, -150, 1, 0], [84, -90, 1, 0], [120, -146, 1, 1], [188, -112, 1.25, 2], [250, -150, 1, 2], [296, -96, 1.05, 3], [324, -154, 1, 3]]) if (t < SW[c]) {
      const a = back(seg(t, .15 + noise(x) * .35, .35 + noise(x) * .35), 2), bl = Math.sin(t * 3 + x) > .96 || (t > .75 && t < .83) ? .12 : 1; if (a > 0) at(S, x, y + d, k * a, 0, () => { for (const e of [-11, 11]) { blob(S, e, 0, 9, 11 * bl, '#fffbe0', 0); if (bl === 1) blob(S, e + Math.sin(t * 2.4 + x) * 3, 1, 4, 4.5, INK, 0); } });
    }
    S.parts(0); S.parts(1);
  },
  over(S, t, s) { const y = FEET(S); say(S, "Who's touching me?", ...s.V(296, y - 118), t - .3, { hold: .62, dy: -58, dx: -40 }); }
};
const mantel = {
  id: 'mantel', dur: 5.6, music: 'cutscene', art: [...PUFF, 'cs_boxflap'], ext: [holdJay('sprout', 'idle'), 'jay_idle', 'jay_blink', ...CREW6, 'pot_p1', 'p1_2', 'pab2', 'st2_cap', 'p1_3'],
  cues: [[.9, S => { S.sfx('plant'); S.sfx('ripe'); S.shake(2); shine(S, 246, S.mid - 44, 9, 80); }], [2, 'pop'], [3.75, 'sad', { vol: .5 }], [3.85, 'pop'], [5.1, 'smooth']],
  tick(S, t, s, dt) { every(s, 'm', dt, .34, () => S.emit('cs_twinkle', rand(20, 340), rand(S.mid - 230, S.mid + 60), { vy: -14, s0: .08, s1: rand(.16, .3), life: 1.6, vr: 1 })); },
  draw(S, t, s) {
    const { ctx } = S, M = S.mid + 26, y = M + 128, X = 246, q = seg(t, .3, .9), set = t > .9, F = y - 30;
    const [z, cx, cy] = path(t, [[0, [1.16, 190, M - 40]], [1.1, [1.16, 192, M - 40]], [3.4, [1.42, 212, M - 62]], [4.6, [1.24, 192, M - 46]]]); s.V = view(S, z, cx, cy);
    room(S, F, { wall: '#5a4a80', wall2: '#63528c', dado: '#46386a', floor: '#6e3a34', floor2: '#5a2e2b', gap: 38 });
    S.glow(X, M + 60, 240, '255,150,60', .42 + .06 * Math.sin(t * 11));
    // the front wall of his first house, framed
    rr(S, X - 62, M - 236, 124, 96, 4, '#ffc21a', 6); rr(S, X - 52, M - 226, 104, 76, 2, '#fff3d6', 4); S.spr('cs_boxflap', X, M - 188, .46, { rot: -.04 });
    // fireplace
    rr(S, X - 92, M + 12, 184, F - M + 20, 0, '#a24b3f'); ctx.fillStyle = '#8a3b34'; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) ctx.fillRect(X - 86 + j * 38 + (i % 2) * 14, M + 26 + i * 24, 20, 8);
    ctx.save(); ctx.beginPath(); ctx.moveTo(X - 54, F + 22); ctx.lineTo(X - 54, M + 66); ctx.quadraticCurveTo(X, M + 22, X + 54, M + 66); ctx.lineTo(X + 54, F + 22); ctx.closePath(); ctx.fillStyle = '#1a0c24'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.clip();
    for (const [w, h, c] of [[34, 52, '#ff5a2a'], [24, 38, '#ff9a2a'], [13, 22, '#ffe27a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(X - w, F + 18); for (let i = 0; i < 3; i++) { const a = X - w + (i + .5) / 3 * w * 2; ctx.quadraticCurveTo(a - w * .4, F - 4, a + Math.sin(t * 9 + i) * 4, F + 14 - h * (.7 + .3 * Math.sin(t * 13 + i * 2)) * (i === 1 ? 1.2 : .8)); ctx.quadraticCurveTo(a + w * .3, F, X - w + (i + 1) / 3 * w * 2, F + 18); } ctx.fill(); } ctx.restore();
    cord(S, [[X - 36, F + 14], [X + 36, F + 8]], 10, '#8b4d30'); rr(S, X - 112, M, 224, 18, 4, '#ffd9a0'); rr(S, X - 102, M + 18, 204, 9, 0, '#a8623c', 4);
    // the crew hangs back, for once
    const peek = out(seg(t, .5, 1.5));
    [['c3', 66, -4, .84], ['c4', 352, 0, .92]].forEach(([id, x, d, k], i) => actor(S, id, x, y + d + (1 - peek) * 20, k, { flip: x > 200, sy: 1 + Math.sin(t * 2 + i) * .008 }));
    if (set) { S.glow(X, M - 60, 100, '220,255,150', .5 * out(seg(t, .9, 1.6))); tinCan(S, X, M + 1, .84, { plant: 'p1_3', pk: 1, sway: Math.sin(t * 1.7) * .04, ...squash(t - .9, .14) }); }
    const jx = set ? lerp(170, 142, io(seg(t, 1.05, 1.5))) : lerp(98, 176, io(q)), feet = y + 40;
    actor(S, 'c1', 330, y + 66, .9, { flip: true, rot: t > 3.6 ? Math.sin(t * 14) * .012 : 0 }); actor(S, 'c5', 8, y + 46, .86); actor(S, 'c2', 44, y + 98, .82);
    if (t > 3.7) for (let i = 0; i < 2; i++) { const d = (t * .9 + i * .5) % 1; ctx.save(); ctx.translate(302 - i * 28, y - 82 + d * 50); path2(S, 'M0 -8 C8 2 6 10 0 10 C-6 10 -8 2 0 -8 Z', '#7fd0ff', 3.5); ctx.restore(); }
    actor(S, !set ? holdJay('sprout', 'idle') : t > 1.7 && t < 1.85 || t > 2.6 && t < 3.3 ? 'jay_blink' : 'jay_idle', jx, feet, 1.12, { sy: 1 + Math.sin(t * 2.2) * .006 });
    S.parts(0); S.parts(1);
  },
  over(S, t, s) {
    const M = S.mid + 26, y = M + 128;
    say(S, 'Home.', ...s.V(150, y + 40 - 266), t - 2, { hold: 1.6, size: 34, dx: -30 });
    say(S, "I'm not crying. You are.", ...s.V(306, y - 66), t - 3.85, { hold: 1.5, dy: 172, dx: -96, max: 165 });
    if (t > 5) { const [ix, iy] = s.V(246, M - 40), k = seg(t, 5, 5.58); S.iris(ix, iy, lerp(S.H * .75, 0, k < .5 ? out(k * 2) * .86 : .86 + inn((k - .5) * 2) * .14)); }
  }
};

// ---------- RAID ----------
const space = {
  id: 'space', dur: 3.6, music: 'street', art: [...PUFF, 'cs_skynight', 'cs_moon'], ext: ['bg_trap', 'home_trap'],
  cues: [[.1, 'fever_start', { vol: .6 }], [1, 'whoosh'], [1.3, 'whoosh'], [2.1, 'whoosh'], [2.35, S => { S.sfx('click'); S.shake(3); }], [2.5, 'pop']],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S);
    if (t < 1.35) {
      const z = t < 1 ? 1.24 - t * .04 : lerp(1.2, .16, inn(seg(t, 1, 1.35))), hum = .8 + .2 * Math.sin(t * 40); s.V = view(S, z, 180, y - 110);
      if (z < 1) { ctx.fillStyle = '#1a1038'; ctx.fillRect(-3000, -3000, 6400, 7000); }
      place(S, 'trap', y); S.ext('home_trap', 180, y - 22, 1.36, { ay: 214 / 220 });
      // light where the windows used to be
      for (const [wx, wy, w, h] of [[94, y - 195, 80, 48], [223, y - 195, 60, 44]]) for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = .3 * hum; ctx.fillStyle = i ? '#ff9ae0' : '#fff'; ctx.beginPath(); ctx.moveTo(wx - w / 2, wy - h / 2); ctx.lineTo(wx + w / 2, wy - h / 2); ctx.lineTo(wx + (wx - 180) * 4 + w * (3 + i), wy - 700); ctx.lineTo(wx + (wx - 180) * 4 - w * (3 + i), wy - 700); ctx.fill(); ctx.restore(); }
      for (const [wx, wy, w, h] of [[94, y - 195, 80, 48], [223, y - 195, 60, 44]]) { rr(S, wx - w / 2, wy - h / 2, w, h, 0, '#fff0fb', 5); S.glow(wx, wy, 130, '255,160,235', .8 * hum); } S.glow(180, y - 150, 300, '255,120,220', .35 * hum);
      return;
    }
    // meanwhile, in orbit
    const q = t - 1.35, ex = 180, ey = S.H * .5 + 560, R = 430, hum = .8 + .2 * Math.sin(t * 30); s.V = view(S, lerp(1.5, 1, out(seg(q, 0, .5))), 180, lerp(S.H * .6, S.H / 2, out(seg(q, 0, .5))));
    S.sky(['#07041c', '#0d0830', '#1a1048']); S.stars(t, S.H); S.spr('cs_moon', 66, S.H * .2, .62);
    S.glow(ex, ey, R + 90, '90,190,255', .55); blob(S, ex, ey, R, R, '#1f7fd0', 7);
    ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, R - 3, 0, TAU); ctx.clip(); ctx.translate(ex, ey); ctx.rotate(q * -.03);
    for (const [lw, c, d] of [[10, null, 0], [0, '#3f9f3f', 0], [0, '#5fd04a', 6]]) for (const [a, r0, w, h] of [[-1.98, 372, 92, 40], [-1.88, 350, 40, 66], [-1.5, 392, 88, 30], [-1.42, 368, 50, 44], [-1.1, 340, 70, 52], [-1.02, 372, 50, 30], [-1.62, 262, 100, 34], [-1.7, 236, 60, 50]]) blob(S, Math.cos(a) * r0 - d, Math.sin(a) * r0 - d, w - d, h - d, c, lw, a + 1.57); ctx.restore();
    const px = 186, py = ey - R + 26; ctx.save(); ctx.globalAlpha = .5 * hum; ctx.fillStyle = '#ff9ae0'; ctx.beginPath(); ctx.moveTo(px - 5, py); ctx.lineTo(px + 5, py); ctx.lineTo(px + 60, -100); ctx.lineTo(px - 60, -100); ctx.fill(); ctx.globalAlpha = .7 * hum; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(px - 2, py); ctx.lineTo(px + 2, py); ctx.lineTo(px + 20, -100); ctx.lineTo(px - 20, -100); ctx.fill(); ctx.restore(); S.glow(px, py, 70, '255,170,240', hum); blob(S, px, py, 7, 7, '#fff', 4);
    // a satellite drifts through it and regrets everything
    const sx = lerp(430, 214, io(seg(q, .1, .95))), sy = S.H * .36 + Math.sin(t * 2) * 5, sh = seg(t, 2.12, 2.35), lit = seg(sx, 300, 220) * 1;
    at(S, sx, sy, 1, -.12 + (t > 2.35 ? boing(t - 2.35, .1) : 0), () => {
      for (const d of [-1, 1]) { cord(S, [[d * 36, 0], [d * 58, 0]], 5, '#c8d0e6', 6); rr(S, d > 0 ? 56 : -128, -27, 72, 54, 3, '#2f6fe0'); for (const a of [1, 2]) { ctx.fillStyle = INK; ctx.fillRect((d > 0 ? 56 : -128) + a * 24 - 1.5, -27, 3, 54); } ctx.fillRect(d > 0 ? 56 : -128, -1.5, 72, 3); }
      cord(S, [[0, -36], [0, -56]], 4, '#c8d0e6', 5); blob(S, 0, -62, 7, 7, '#ff4545', 4); rr(S, -40, -36, 80, 72, 12, '#dfe5f5'); ctx.fillStyle = '#b4bdd8'; ctx.fillRect(-36, 20, 72, 13);
      const sq = lerp(1, .25, lit); for (const e of [-15, 15]) { blob(S, e, -6, 11, 12 * sq, '#fff', 4); if (sq > .5) blob(S, e - 3, -4, 4.5, 5, INK, 0); } path2(S, t > 2.35 ? 'M-9 17 Q2 23 12 14' : 'M-9 19 Q0 11 9 19', null, 4);
      if (sh > 0) at(S, 0, lerp(-190, -8, inn(sh)), 1, 0, () => { path2(S, 'M-34 -9 H34 L30 7 C26 13 10 13 5 0 H-5 C-10 13 -26 13 -30 7 Z', '#1d1030', 5); path2(S, 'M-24 -3 L-14 -3 M12 -3 L22 -3', null, 4, '#7feaff'); });
    });
  },
  over(S, t, s) { if (t > 1.35) say(S, 'Is it too bright?', ...s.V(186, S.H * .5 + 560 - 430 + 26), t - 2.5, { dy: -74, dx: -60 }); }
};
const SPOTS = [[60, -8, .74, 'c5'], [132, -14, .74, 'c3'], [206, -12, .74, 'c4'], [34, 52, .8, 'c2'], [112, 46, .8, 'c6'], [66, 112, .86, 'c1'], [150, 106, .9, 'jay_shock'], [222, 62, .8, 'k2']];
const boxes = {
  id: 'boxes', dur: 6, music: 'cop', art: [...PUFF, 'cs_boxflap'], ext: ['home_trap', 'jay_hide', 'cop_look', 'cop', 'jay_shock', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'k2', 'pab', 'pab2', 'p2_4', 'p3_4', 'pot_p2', 'pot_p3', 'st2_sofaback', 'st2_sofafront'],
  cues: [[.05, 'cop_warn'], [.3, 'pop'], ...SPOTS.map((_, i) => [.85 + i * .07, S => { S.sfx('hide', { pitch: i }); S.shake(3); puffs(S, SPOTS[i][0], FEET(S) + SPOTS[i][1], 4, .6); }]), [1.5, 'pigeon'], [1.75, S => { S.sfx('crate_shake'); S.shake(5); S.music('none'); }], [3.15, 'pop'], [3.55, 'tap'], [4.1, 'pop'], [5, 'cop_in', { vol: .4 }], [5.35, 'smooth']],
  draw(S, t, s) {
    const { ctx } = S, y = FEET(S) - 10, F = y - 60, calm = t > 1.75, open = back(seg(t, 1.75, 1.95), 1.3) * (1 - seg(t, 5.05, 5.25));
    s.V = view(S, 1.04 + seg(t, 2, 4) * .05, 180, y - 110);
    room(S, F, { wall: '#5a4a80', wall2: '#63528c', dado: '#46386a', floor: '#6e3a34', floor2: '#5a2e2b', gap: 38 });
    for (let i = 0; i < 4; i++) { const x = 20 + i * 58, p = i % 2 ? 'p3' : 'p2'; S.ext(p + '_4', x, F - 246, .78, { ay: 136 / 140, rot: Math.sin(t * 2 + i) * .03 }); S.ext('pot_' + p, x, F - 214, .56, { ay: 66 / 70 }); } rr(S, -30, F - 216, 268, 12, 3, '#ffd9a0');
    rr(S, 252, F - 232, 106, 234, 0, '#fff3d6'); ctx.fillStyle = '#1a1048'; ctx.fillRect(262, F - 222, 86, 222); if (open > .1) S.glow(305, F - 120, 110, Math.floor(t * 5) % 2 ? '255,60,90' : '60,110,255', .7);
    // the cop, and his torch
    const walkOut = seg(t, 4.95, 5.2), inn1 = out(seg(t, 1.95, 2.3)); if (t > 1.8 && t < 5.2) actor(S, 'cop_look', lerp(312, 296, inn1) + walkOut * 30, lerp(F, y + 4, inn1) - walkOut * 40, .94, { sy: 1 + Math.sin(t * 2.4) * .008, flip: walkOut > 0 });
    const w = 86 * (1 - open * .9); if (w > 6) { poly(S, [[348 - w, F - 222 - open * 12], [348, F - 222], [348, F], [348 - w, F + open * 14]], '#9aa6be', 5); }
    const order = [0, 1, 2, 3, 4, 7, 6, 5];
    for (const i of order) {
      const [x, d, k, id] = SPOTS[i], at0 = .85 + i * .07, f = inn(seg(t, at0 - .18, at0)), land = t - at0, sigh = t > 5.35 ? Math.sin(seg(t, 5.35, 5.9) * Math.PI) * .09 : 0;
      const achoo = i === 4 && t > 3.45 && t < 3.75 ? Math.sin(seg(t, 3.55, 3.75) * Math.PI) * 26 : 0;
      if (land < 0) actor(S, id, x, y + d - Math.abs(Math.sin(t * 13 + i)) * 10, k * .92, { rot: Math.sin(t * 15 + i) * .05 });
      if (f > 0) actor(S, 'jay_hide', x, lerp(-140, y + d, f) - achoo, k, { ...(land > 0 ? squash(land, .2) : {}), ...(sigh ? { sx: 1 + sigh, sy: 1 - sigh } : {}), rot: achoo * .004 });
    }
    // number nine is management
    const pf = inn(seg(t, 1.35, 1.5)), px = 272, py = y + 118; if (pf < 1) pablo(S, px, py - 8 - Math.abs(Math.sin(t * 12)) * 12, .64, t, { fly: true }); if (t > 1.32) at(S, px, lerp(-60, py, pf), 1, 0, () => { S.spr('cs_boxflap', 0, 0, .42, { ay: 1, sy: 1 + boing(t - 1.5, .2) }); if (t > 1.6) { rr(S, -14, -42, 28, 14, 6, INK, 0); const e = Math.sin(t * 2) * 1.5; blob(S, -5 + e, -35, 3.6, 4.5, '#ffb02e', 0); blob(S, 6 + e, -35, 3.6, 4.5, '#ffb02e', 0); path2(S, 'M24 -22 L38 -17 L24 -12 Z', '#ff8a4a', 4); } });
    S.parts(0);
    if (!calm) sirens(S, t, .2);
    else if (t > 2.05 && t < 5) { const a = [[2.05, 226, y + 6], [2.6, 60, y - 40], [3.2, 40, y + 40], [3.5, 118, y - 20], [4, 118, y - 20], [4.8, 150, y + 40]], [tx, ty] = path(t, a); torch(S, 254, y - 104, tx, ty, 74, .5); }
  },
  over(S, t, s) {
    const y = FEET(S) - 10;
    say(S, 'BOXES!', ...s.V(150, y + 106 - 212), t - .3, { hold: .75, size: 34, dy: -60 });
    word(S, 'tchoo', ...s.V(112, y - 82), t - 3.55, { size: 26, hold: .7, col: CREAM });
    say(S, '...Nice boxes.', ...s.V(292, y - 222), t - 4.1, { hold: .95, dy: -56, dx: -20 });
  }
};
const roof = {
  id: 'roof', dur: 4.2, music: 'moody', art: [...PUFF, 'cs_skynight', 'cs_moon'], ext: ['jay_idle', 'jay_blink', 'c1', 'pab2', 'st2_cap', 'pot_p1', 'p1_3'],
  cues: [[.05, 'whoosh'], [.9, 'pop'], [2.6, 'discover', { vol: .5 }], [3.9, 'whoosh', { vol: .5 }]],
  draw(S, t, s) {
    const { ctx } = S, y = S.mid + 262, G = y - 118, k = io(seg(t, .1, 3.6));
    s.V = view(S, lerp(1.16, 1.02, k), 180, lerp(y - 90, S.H / 2 + 10, k));
    S.sky(['#0d0a30', '#221654', '#45297f', '#b0508a']); S.stars(t, G - 190); S.glow(84, y - 400, 130, '255,240,200', .45); S.spr('cs_moon', 84, y - 400, .82);
    S.spr('cs_skynight', 180, G - 44, .96, { ay: 1 });
    // the highway out: a ribbon of lights to somewhere that is not here
    ctx.fillStyle = '#2c1a50'; ctx.fillRect(-120, G - 48, 600, 400); 
    const rd = u => { const e = 1 - (1 - u) ** 1.7; return [lerp(150, 318, e) + Math.sin(u * 5.5 + .6) * 70 * (1 - u), lerp(y + 60, G - 62, e)]; };
    for (const [w, c] of [[1, INK], [.8, '#5b4a86']]) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i <= 24; i++) { const [x, h] = rd(i / 24); ctx.lineTo(x - 34 * w * (1 - i / 26), h); } for (let i = 24; i >= 0; i--) { const [x, h] = rd(i / 24); ctx.lineTo(x + 34 * w * (1 - i / 26), h); } ctx.fill(); }
    for (let i = 0; i < 9; i++) { const u = (i / 9 + t * .09) % 1, [x, h] = rd(u), z = 1 - u * .82; ctx.fillStyle = '#ff5a5a'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(x + (15 + d * 7) * z, h, 4.5 * z, 0, TAU); ctx.fill(); } const v = 1 - u, [a, b] = rd(v), m = 1 - v * .82; ctx.fillStyle = '#fff6c0'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(a - (15 + d * 7) * m, b, 4.5 * m, 0, TAU); ctx.fill(); } }
    S.glow(334, G - 66, 90 + 20 * seg(t, 2.6, 3.4), '255,200,120', .75);
    // green sign, far away, reading nothing in particular yet
    const p = back(seg(t, 2.5, 2.8), 2); if (p > 0) at(S, 296, G - 84, p * 1.35, 0, () => { cord(S, [[-16, 0], [-16, 26]], 3, '#8a90b5', 4); cord(S, [[16, 0], [16, 26]], 3, '#8a90b5', 4); rr(S, -34, -34, 68, 38, 5, '#1fae5a', 4); S.text('NEXT', 0, -22, 13, '#fff', 0); S.text('CITY', 0, -8, 13, '#ffd21f', 0); });
    // the roof, two idiots and a plant
    poly(S, [[-140, y + 92], [60, y - 2], [300, y - 2], [500, y + 92], [500, y + 700], [-140, y + 700]], '#5b3f8a', 6); ctx.strokeStyle = '#432c6b'; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 1; i < 7; i++) { ctx.moveTo(60 - i * 60, y + i * 40 + 4); ctx.lineTo(300 + i * 60, y + i * 40 + 4); for (let j = 0; j < 8; j++) { const x = -60 + j * 68 + (i % 2) * 34; ctx.moveTo(x, y + i * 40 - 36); ctx.lineTo(x, y + i * 40 + 4); } } ctx.stroke(); rr(S, 40, y - 10, 280, 18, 5, '#7a5ab0');
    tinCan(S, 216, y - 8, .72, { plant: 'p1_3', sway: Math.sin(t * 1.6) * .06 });
    const bl = t > .5 && t < .64 || t > 3.1 && t < 3.24; actor(S, bl ? 'jay_blink' : 'jay_idle', 138, y - 6, .92, { sy: 1 + Math.sin(t * 2.2) * .008 }); actor(S, 'c1', 50, y + 2, .8, { sy: 1 + Math.sin(t * 2.4 + 1) * .008 }); pablo(S, 282, y - 8, .6, t, { flip: true, wear: () => S.ext('st2_cap', 0, -4, .5, { ay: .9, rot: .1 }) });
  },
  over(S, t, s) { const y = S.mid + 262; say(S, 'We could always skip town.', ...s.V(146, y - 226), t - .9, { dy: -56, max: 236, dx: 20 }); endFade(S, t, 3.95, 4.2); }
};

export const MID = cut({
  motel: [vacancy, desk, bed, sill], terry: [jingle, scoops], static: [bounce, dj, rave], b3: [descend, forgive],
  apartment: [stairs, kitchenIn, unplug, taps], dirty: [knock, consult], b4: [mona], trap: [ride, lean, nine, glowup, mantel], raid: [space, boxes, roof]
}, { motel: 1.08, apartment: 1.08, ride: 1.15, lean: 1.3, nine: 1.25, glowup: 1.25, mantel: 1.13, space: 1.15, boxes: 1.15, roof: 1.12 });
