// Boss moves: the tappable target, the way each move lands, and the tension around them. One target at a time, always inside the safe area.
import { Spring, INK, clamp, lerp, rand, outBack, outCubic } from './gfx.js';

const TAU = Math.PI * 2;
export const LOOK = { poach: ['#ffb51a', '#c96a08'], stun: ['#35b8ff', '#1766b8'], swipe: ['#ff4f6e', '#b3163f'] };
const WINS = ['BLOCKED!', 'NOPE!', 'DENIED!', 'NOT TODAY!'];

// geo() -> { W, SH, JX, BX, ground, CH, cs, hud, right, head, bag: {x,y} }  right = free width left of the skill column
export function createMoves({ G, F, ctx, s, game, geo, sfx, buzz, every, impact, person, shadow }) {
  const at = { x: 0, y: 0, R: 40, spot: -1 }, pop = new Spring(420, 14), walkers = [];
  let live = null, t = 0, grab = null, talk = null;
  const m = { get live() { return live; }, get pos() { return live ? at : null; } };

  function seat() {
    const g = geo(), R = clamp(g.CH * .2, 37, 46), x1 = Math.min(g.right, g.W - 26) - R - 6, x0 = Math.min(x1, Math.max(R + 10, g.JX + g.CH * .3 + R)), y0 = g.hud + R + 14, y1 = Math.max(y0, g.SH - R - 46); // clear of Jay's face, the HUD and the skill column
    const spots = [[x0, g.ground - g.CH * .82], [x0, g.ground - g.CH * .2], [x1, g.ground - g.CH * .45], [g.BX - R * .3, g.ground - g.CH * .12]];
    let n; do n = Math.random() * 4 | 0; while (n === at.spot); at.spot = n; at.R = R; at.x = clamp(spots[n][0], x0, x1); at.y = clamp(spots[n][1], y0, y1);
  }
  m.start = move => {
    live = move; t = 0; seat(); F.hush(); /* nothing may cover the target */ pop.x = 0; pop.kick(6); sfx('cop_warn', { vol: .5, pitch: move.id === 'stun' ? 3 : 0 }); buzz('medium');
    if (move.id === 'poach') { walkers.length = 0; const g = geo(); for (let i = 0; i < 3; i++) walkers.push({ k: s.line[i] && s.line[i] !== 'vip' ? s.line[i] : 'k' + (1 + (i * 5 + s.block) % 12), x: -g.CH * (.2 + i * .22), to: g.W * [.43, .29, .15][i], lift: g.CH * [.3, .33, .3][i], ph: rand(9), mode: 'come', t: 0 }); }
  };
  m.tap = (x, y) => live && t > .08 && Math.hypot(x - at.x, y - at.y) < at.R + 12 && game.counter();
  m.countered = () => {
    const g = geo(); live = null; for (const w of walkers) { w.mode = 'back'; w.t = 0; }
    F.ring(at.x, at.y, at.R, at.R * 2.6, .3); F.sparks(at.x, at.y, 10, 380, 'sparkgold', .8); for (let n = 0; n < 5; n++) { const a = rand(TAU), p = F.p(G.t('chip'), at.x, at.y, Math.cos(a) * 260, Math.sin(a) * 260 - 80, .6, rand(.6, 1)); p.g = 700; p.vr = rand(-12, 12); p.rot = rand(6); }
    const word = WINS[Math.random() * 4 | 0], size = clamp(g.CH * .15, 22, 30), half = word.length * size * .42; // half: with the pop, so it never runs under the skills
    const f = F.say(word, 'cyan', clamp(at.x, half, Math.max(half, g.right - half)), g.ground - g.CH * .2, size, .75, 0, -20); f.big = true; f.pop = 1.6; f.rot = -.05;
    sfx('crit'); sfx('customer_happy', { pitch: 5, delay: .06 }); buzz('success'); impact('counter');
  };
  m.hit = (move, lost) => {
    live = null; sfx('nocash'); // the boss bar says what happened sfx('sad', { vol: .45 }); buzz('fail'); impact(move.id);
    if (move.id === 'poach') for (const w of walkers) { w.mode = 'go'; w.t = 0; }
    if (move.id === 'stun') talk = { t: 0, x: at.x, y: at.y };
    if (move.id === 'swipe') grab = { t: 0, x: at.x, y: at.y, bag: lost ? game.bestStock() : -1 };
  };
  m.clear = () => { live = grab = talk = null; walkers.length = 0; };
  m.step = dt => {
    t += dt; pop.step(dt); if (live && s.boss?.move !== live) live = null;
    if (grab && (grab.t += dt) > .8) grab = null; if (talk && (talk.t += dt) > .24) talk = null;
    if (!walkers.length) return; const g = geo(); for (let i = walkers.length - 1; i >= 0; i--) {
      const w = walkers[i]; w.t += dt; w.ph += dt; const sp = g.CH * 2.6 * dt;
      if (w.mode === 'come') w.x = Math.min(w.to, w.x + sp); else if (w.mode === 'go') { w.x += sp * 1.25; if (every('love', .16)) { const e = G.fx('heart'), p = F.p(e, w.x, g.ground - w.lift - g.CH * .5, 0, -50, .7, G.fxScale('heart', e) * .5); p.vr = 1; } } else w.x -= sp * 1.3;
      if (w.x > g.BX + g.CH * .1 || w.x < -g.CH * .9 || w.mode === 'back' && w.x < -g.CH * .3) walkers.splice(i, 1);
    }
  };
  // Customers being lured, drawn behind Jay and the boss.
  m.drawBack = () => { if (!walkers.length) return; const g = geo(); for (const w of walkers) { const moving = w.mode !== 'come' || w.x < w.to, h = Math.abs(Math.sin(w.ph * (moving ? 14 : 5))) * g.CH * .05, k = g.cs * .5, y = g.ground - w.lift; shadow(w.x, .5, y); person(w.k, w.x, y - h, k * (w.mode === 'back' ? 1 : -1), k, moving ? Math.sin(w.ph * 14) * .06 : 0, w.mode === 'go'); } };
  const hold = g => [g.BX - g.CH * .34, g.ground - g.CH * .42]; // his near hand
  function arm(x0, y0, x1, y1, w, bend) { // telescoping grabber he holds: three tubes, thinner towards the glove
    const a = Math.atan2(y1 - y0, x1 - x0), nx = Math.sin(a) * bend, ny = -Math.cos(a) * bend, pt = q => [lerp(x0, x1, q) + nx * 4 * q * (1 - q), lerp(y0, y1, q) + ny * 4 * q * (1 - q)]; G.world(); ctx.lineCap = 'butt';
    for (let n = 0; n < 3; n++) { const p = pt(n / 3), q = pt((n + 1.12) / 3), k = w * (1 - n * .2); for (const [c, l] of [[INK, k + 7], ['#8f9bd0', k], ['#cdd6f7', k * .4]]) { ctx.strokeStyle = c; ctx.lineWidth = l; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } }
    const p = pt(.9); return Math.atan2(y1 - p[1], x1 - p[0]);
  }
  m.draw = () => {
    if (!live) return; const g = geo(), mv = live, k = clamp(1 - mv.t / mv.dur, 0, 1), late = k > .62, R = at.R, z = outBack(clamp(t / .18, 0, 1)) * (1 + pop.x * .3 + (late ? .05 * Math.sin(t * 34) : .03 * Math.sin(t * 9))), c = LOOK[mv.id]; let { x, y } = at;
    if (mv.id === 'swipe') { const u = outCubic(clamp(t / .22, 0, 1)), [hx, hy] = hold(g); arm(hx, hy, lerp(hx, x, u), lerp(hy, y, u), g.CH * .06, 0); }
    if (late) x += Math.sin(t * 52) * 1.6;
    G.put(G.tex('mv_' + mv.id, 110, 110, q => disc(q, mv.id, c)), x, y, .5, .5, R / 46 * z, R / 46 * z, Math.sin(t * 7) * .06, 1);
    const r = R * (1.1 + 1.05 * (1 - k)); G.world(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, TAU); ctx.stroke(); ctx.lineWidth = 4.5; ctx.strokeStyle = late ? '#ff4545' : '#ffffff'; ctx.stroke();
    if (s.stats.bosses < 3) G.text('TAP!', 'gold', x, y + R + 14, 20 * z, .5, 1, 0, 1, 1, .06, t * 12); // the boss bar names the move
  };
  // Above everything: the glove diving into the hotbar, the insult on its way to Jay, stars while he is stunned.
  m.drawTop = T => {
    const stunned = s.boss?.stun > 0 && !(s.boss.intro > 0); if (!grab && !talk && !stunned) return; const g = geo();
    if (grab) { const u = grab.t / .8, d = u < .4 ? outCubic(u / .4) : 1 - ((u - .4) / .6) ** 2, b = g.bag, x = lerp(grab.x, b.x, d), y = lerp(grab.y, b.y, d), [hx, hy] = hold(g), a = arm(hx, hy, x + 8, y - 8, g.CH * .06, 0), z = g.CH / 215; if (u > .36 && grab.bag >= 0) for (let n = 0; n < 3; n++) { const e = G.spr('bag_p' + (grab.bag + 1), .36); if (e) G.put(e, x - 14 + n * 13, y + 12 - n % 2 * 9, .5, .5, .28, .28, n * .3 - .3, 1); } G.put(G.t('grab'), x, y, .6, .5, z, z, a - Math.PI, 1); }
    if (talk) { const u = talk.t / .24; G.put(G.t('rant'), lerp(talk.x, g.JX, u), lerp(talk.y, g.ground - g.CH * .6, u), .5, .5, .5 + u * .5, .5 + u * .5, u * 5, 1); }
    if (stunned) for (let n = 0; n < 4; n++) { const a = T * 4.2 + n * TAU / 4, z = .62 + .2 * Math.sin(a); G.put(G.t('sparkgold'), g.JX + Math.cos(a) * g.CH * .3, g.head - 2 + Math.sin(a) * 7, .5, .5, z, z, T * 3, 1); }
  };
  return m;
}

// Flat coloured button with one bold picture.
function disc(k, id, [c, d]) {
  k.translate(55, 55); for (const [r, y, f] of [[51, 0, INK], [46, 0, d], [43, -3, c]]) { k.fillStyle = f; k.beginPath(); k.arc(0, y, r, 0, TAU); k.fill(); }
  k.translate(-41, -44); k.scale(.82, .82); PAINT[id](k);
}
const path = (k, a) => { k.beginPath(); for (let i = 0; i < a.length; i += 2) k.lineTo(a[i], a[i + 1]); k.closePath(); };
// Megaphone pointing at the crowd.
function HORN(k) {
  k.lineJoin = k.lineCap = 'round'; k.strokeStyle = INK; k.lineWidth = 9; k.fillStyle = '#ff3d5e'; path(k, [38, 58, 50, 58, 55, 82, 42, 82]); k.stroke(); k.fill();
  k.fillStyle = '#ffffff'; path(k, [20, 41, 36, 39, 70, 18, 70, 80, 36, 61, 20, 59]); k.stroke(); k.fill(); k.fillStyle = '#d8cdf0'; path(k, [36, 54, 70, 66, 70, 80, 36, 61]); k.fill(); k.fillStyle = '#ff3d5e'; path(k, [20, 41, 33, 39.4, 33, 60.6, 20, 59]); k.fill();
  k.beginPath(); k.ellipse(70, 49, 8, 31, 0, 0, TAU); k.stroke(); k.fillStyle = '#ff3d5e'; k.fill(); k.fillStyle = '#8d1238'; k.beginPath(); k.ellipse(71, 49, 4, 22, 0, 0, TAU); k.fill(); k.lineWidth = 6; k.beginPath(); k.arc(70, 49, 23, -.6, .6); k.stroke();
}
// Speech bubble full of comic-book swearing.
export function RANT(k) {
  k.fillStyle = '#fff'; k.strokeStyle = INK; k.lineWidth = 9; k.lineJoin = k.lineCap = 'round'; const b = () => { k.beginPath(); k.roundRect(8, 16, 84, 52, 14); }; b(); k.stroke(); path(k, [28, 62, 20, 88, 48, 64]); k.stroke(); k.fill(); b(); k.fill();
  k.lineWidth = 5; k.strokeStyle = '#ff3d5e'; k.beginPath(); for (let a = 0; a < 12; a += .4) k.lineTo(27 + Math.cos(a) * a * .95, 42 + Math.sin(a) * a * .95); k.stroke();
  k.strokeStyle = '#7a3fd0'; k.beginPath(); for (const [x, y, u, v] of [[52, 31, 48, 54], [62, 31, 58, 54], [44, 38, 66, 38], [43, 47, 65, 47]]) { k.moveTo(x, y); k.lineTo(u, v); } k.stroke(); k.lineWidth = 8; k.strokeStyle = '#ff8a2b'; k.beginPath(); k.moveTo(80, 30); k.lineTo(79, 43); k.moveTo(78.5, 54); k.lineTo(78.5, 54.1); k.stroke();
}
// White cartoon glove reaching left: wrist enters from the right, four fingers on top, thumb below.
export function GRAB(k) {
  const F4 = [[[60, 30], [40, 18], [24, 28]], [[56, 38], [32, 30], [14, 43]], [[56, 47], [34, 43], [18, 57]], [[60, 55], [42, 54], [30, 68]]], bone = (p, w, c) => { k.strokeStyle = c; k.lineWidth = w; k.beginPath(); k.moveTo(p[0][0], p[0][1]); k.quadraticCurveTo(p[1][0], p[1][1], p[2][0], p[2][1]); k.stroke(); };
  k.lineCap = k.lineJoin = 'round'; const thumb = [[70, 58], [66, 80], [47, 84]], oval = (x, y, a, b, c) => { k.fillStyle = c; k.beginPath(); k.ellipse(x, y, a, b, 0, 0, TAU); k.fill(); };
  bone(thumb, 22, INK); oval(66, 46, 23, 26, INK); k.beginPath(); k.roundRect(80, 24, 18, 44, 6); k.fill(); bone(thumb, 13, '#e4daf7'); oval(66, 46, 18, 21, '#e4daf7'); k.fillStyle = '#ffc21a'; k.beginPath(); k.roundRect(84.5, 28.5, 9, 35, 4); k.fill();
  for (const p of F4.slice().reverse()) { bone(p, 20, INK); bone(p, 12, '#ffffff'); } oval(67, 43, 15, 16, '#fff');
}
const PAINT = { poach: HORN, stun: RANT, swipe: GRAB };
