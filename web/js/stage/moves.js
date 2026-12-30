// Boss moves: the tappable target, the way each move lands, and the tension around them. One target at a time, always inside the safe area.
import { Spring, INK, clamp, lerp, rand, outBack, outCubic } from './gfx.js';

const TAU = Math.PI * 2;
export const LOOK = { poach: ['#ffb51a', '#c96a08'], stun: ['#35b8ff', '#1766b8'], swipe: ['#ff4f6e', '#b3163f'] };
const HITS = { poach: 'STOLE YOUR CROWD!', stun: 'SPEECHLESS!', swipe: 'GRABBED YOUR STASH!' };
const WINS = ['BLOCKED!', 'NOPE!', 'DENIED!', 'NOT TODAY!'];

// geo() -> { W, SH, JX, BX, ground, CH, cs, hud, right, head, bag: {x,y} }  right = free width left of the skill column
export function createMoves({ G, F, ctx, s, game, geo, sfx, buzz, every, impact, person, shadow }) {
  const at = { x: 0, y: 0, R: 40, spot: -1 }, pop = new Spring(420, 14), walkers = [];
  let live = null, t = 0, grab = null, talk = null;
  const m = { get live() { return live; }, get pos() { return live ? at : null; } };

  function seat() {
    const g = geo(), R = clamp(g.CH * .2, 37, 46), x0 = R + 10, x1 = g.right - R - 8, y0 = g.hud + R + 26, y1 = Math.max(y0, g.SH - R - 30);
    const spots = [[g.BX - g.CH * .46, g.ground - g.CH * .84], [g.BX - g.CH * .5, g.ground - g.CH * .3], [g.BX + g.CH * .04, g.ground - g.CH * .46], [g.BX + g.CH * .22, g.ground - g.CH * .16]];
    let n; do n = Math.random() * 4 | 0; while (n === at.spot); at.spot = n; at.R = R; at.x = clamp(spots[n][0], x0, x1); at.y = clamp(spots[n][1], y0, y1);
  }
  m.start = move => {
    live = move; t = 0; seat(); pop.x = 0; pop.kick(6); sfx('cop_warn', { vol: .5, pitch: move.id === 'stun' ? 3 : 0 }); buzz('medium');
    if (move.id === 'poach') { walkers.length = 0; const g = geo(); for (let i = 0; i < 3; i++) walkers.push({ k: s.line[i] && s.line[i] !== 'vip' ? s.line[i] : 'k' + (1 + (i * 5 + s.block) % 12), x: -g.CH * (.2 + i * .22), to: g.W * [.43, .29, .15][i], lift: g.CH * [.3, .33, .3][i], ph: rand(9), mode: 'come', t: 0 }); }
  };
  m.tap = (x, y) => live && t > .08 && Math.hypot(x - at.x, y - at.y) < at.R + 12 && game.counter();
  m.countered = () => {
    const g = geo(); live = null; for (const w of walkers) { w.mode = 'back'; w.t = 0; }
    F.ring(at.x, at.y, at.R, at.R * 2.6, .3); F.sparks(at.x, at.y, 10, 380, 'sparkgold', .8); for (let n = 0; n < 5; n++) { const a = rand(TAU), p = F.p(G.t('chip'), at.x, at.y, Math.cos(a) * 260, Math.sin(a) * 260 - 80, .6, rand(.6, 1)); p.g = 700; p.vr = rand(-12, 12); p.rot = rand(6); }
    const f = F.say(WINS[Math.random() * 4 | 0], 'cyan', clamp(at.x, 80, g.right - 74), at.y, clamp(g.CH * .16, 24, 34), .75, 0, -50); f.big = true; f.pop = 2; f.rot = -.07;
    sfx('crit'); sfx('customer_happy', { pitch: 5, delay: .06 }); buzz('success'); impact('counter');
  };
  m.hit = (move, lost) => {
    const g = geo(); live = null; const f = F.say(HITS[move.id], 'red', g.W * .46, g.ground - g.CH * .16, clamp(g.CH * .12, 18, 25), 1.3, 0, -6); f.big = true; f.rot = -.03; f.pop = 1.8; sfx('nocash'); sfx('sad', { vol: .45 }); buzz('fail'); impact(move.id);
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
  function arm(x0, y0, x1, y1, w, bend) { // sleeve from the boss to the glove
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - bend; G.world(); ctx.lineCap = 'round'; for (const [c, q] of [[INK, w + 8], ['#5b2a86', w], ['#7d46b0', w * .35]]) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke(); }
    return Math.atan2(y1 - my, x1 - mx);
  }
  m.draw = () => {
    if (!live) return; const g = geo(), mv = live, k = clamp(1 - mv.t / mv.dur, 0, 1), late = k > .62, R = at.R, z = outBack(clamp(t / .18, 0, 1)) * (1 + pop.x * .3 + (late ? .05 * Math.sin(t * 34) : .03 * Math.sin(t * 9))), c = LOOK[mv.id]; let { x, y } = at;
    if (mv.id === 'swipe') { const u = outCubic(clamp(t / .22, 0, 1)), sy = g.ground - g.CH * .5; arm(g.BX - g.CH * .06, sy, lerp(g.BX, x, u), lerp(sy, y, u), g.CH * .1, g.CH * .1); }
    if (late) x += Math.sin(t * 52) * 1.6;
    G.put(G.tex('mv_' + mv.id, 110, 110, q => disc(q, mv.id, c)), x, y, .5, .5, R / 46 * z, R / 46 * z, Math.sin(t * 7) * .06, 1);
    const r = R * (1.1 + 1.05 * (1 - k)); G.world(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, TAU); ctx.stroke(); ctx.lineWidth = 4.5; ctx.strokeStyle = late ? '#ff4545' : '#ffffff'; ctx.stroke();
    const sz = clamp(g.CH * .12, 17, 23), top = y - R - sz * .8 > g.hud + 4; G.text(mv.name, 'white', clamp(x, 66, g.right - 60), top ? y - R - sz * .75 : y + R + sz * .75, sz * z, .5, 1, -.03);
    if (s.stats.bosses < 2) G.text('TAP!', 'gold', x, y + R + (top ? sz * .7 : sz * 1.7), sz * .9, .5, 1, 0, 1, 1, .06, t * 12);
  };
  // Above everything: the glove diving into the hotbar, the insult on its way to Jay, stars while he is stunned.
  m.drawTop = T => {
    const stunned = s.boss?.stun > 0 && !(s.boss.intro > 0); if (!grab && !talk && !stunned) return; const g = geo();
    if (grab) { const u = grab.t / .8, d = u < .4 ? outCubic(u / .4) : 1 - ((u - .4) / .6) ** 2, b = g.bag, x = lerp(grab.x, b.x, d), y = lerp(grab.y, b.y, d), a = arm(g.BX, g.ground - g.CH * .5, x + 10, y - 6, g.CH * .1, g.CH * .14), z = g.CH / 215; if (u > .36 && grab.bag >= 0) for (let n = 0; n < 3; n++) { const e = G.spr('bag_p' + (grab.bag + 1), .36); if (e) G.put(e, x - 14 + n * 13, y + 12 - n % 2 * 9, .5, .5, .28, .28, n * .3 - .3, 1); } G.put(G.t('grab'), x, y, .6, .5, z, z, a - Math.PI, 1); }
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
