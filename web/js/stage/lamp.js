// Cranking the lamps over the hotbar plants: the touch target, the light, the heat bar, the warning, the pop and the blackout. Rules live in the engine (data LAMP).
// The lamp itself is the only control. Nothing extra is drawn on a cold lamp except its pull cord.
import { PRODUCTS } from '../data.js';
import { Spring, INK, clamp, rand } from './gfx.js';

const TAU = Math.PI * 2, HEAT = [[0, '#ffe98a'], [.45, '#ffb12a'], [.68, '#ff5a2a']], tone = h => HEAT.reduce((a, q) => h >= q[0] ? q[1] : a, HEAT[0][1]);

// at(i): the hotbar spot plant i stands on, or null. fx(i, fn): run fn(P) on its particle layer. shown(): is the feature's card through?
export function createLamps({ G, F, E, s, game, sfx, buzz, every, at, fx, word, shown }) {
  const ctx = G.ctx, L = {}, sp = Array.from({ length: 8 }, () => ({ jolt: new Spring(300, 9), cord: new Spring(140, 5), flash: 0, glow: 0 })), last = { x: 0, y: 0, t: -9 };
  const waits = i => { const p = s.pots[i]; return p.on && !p.auto && p.t >= PRODUCTS[i].time; }; // a ripe plant stands in front of its lamp: a finger there wants the harvest
  const live = i => shown() ? game.lamp(i) : null, calm = () => !s.boss && !s.cop;
  // Touch target: at least 46 x 46 px round the lamp, reaching a little over the strip's edge on short phones.
  L.box = P => { const w = Math.max(46, 100 * P.d), top = P.top - 12; return { x: P.x - w / 2, y: top, w, h: Math.max(46, 60 * P.d + 12) }; };
  // Fingers that are busy tapping the plant or the street right here keep doing that, even if one lands on the lamp. A hot lamp always wins: off is the safe way round.
  L.touched = (x, y) => { last.x = x; last.y = y; last.t = E.T; };
  L.hit = (x, y) => {
    if (!calm()) return -1; const busy = E.T - last.t < .45 && Math.hypot(x - last.x, y - last.y) < 34;
    for (const i of s.hot) { const P = at(i), l = P && live(i); if (!l) continue; const b = L.box(P); if (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) continue; if (waits(i)) return -1; return busy && !l.warn ? -1 : i; } return -1;
  };
  const say = (i, t, c, size = 16, life = .9) => fx(i, P => { const f = F.say(t, c, clamp(P.x, 62, G.W - 62), P.top + 58 * P.d, size, life, 0, -14); f.pop = 1.5; word(i, f); });
  L.tap = i => {
    const r = game.crank(i), q = sp[i]; if (r === 'on' || r === 'off') return; q.jolt.kick(3); sfx('nocash', { vol: .45 }); buzz('tick'); if (!every('lampno' + i, .5)) return;
    if (r === 'cooling') say(i, 'COOLING DOWN', 'cyan', 14); else if (r === 'dark') say(i, 'NEW BULB COMING', 'white', 14); else if (r === 'full') say(i, 'STASH FULL!', 'red', 15);
  };
  const gauge = (P, k, color, back) => { const w = Math.max(44, 84 * P.d), h = clamp(7 * P.d + 1, 5, 7), x = P.x - w / 2, y = P.top - h - 1; G.world(); ctx.fillStyle = INK; G.rr(x - 2.5, y - 2.5, w + 5, h + 5, h * .5 + 2.5); ctx.fill(); ctx.fillStyle = back; G.rr(x, y, w, h, h * .5); ctx.fill(); if (k > .02) { ctx.fillStyle = color; G.rr(x, y, Math.max(h, w * k), h, h * .5); ctx.fill(); } };
  const cone = c => G.tex('cone' + c, 150, 170, k => { const g = k.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, c + 'cc'); g.addColorStop(1, c + '00'); k.fillStyle = g; k.beginPath(); k.moveTo(42, 0); k.lineTo(108, 0); k.lineTo(150, 170); k.lineTo(0, 170); k.fill(); });
  const night = () => G.tex('lampnight', 160, 210, (k, w, h) => { k.translate(w / 2, h / 2); k.scale(1, h / w); const g = k.createRadialGradient(0, 0, 8, 0, 0, w / 2); g.addColorStop(0, '#0a0418e6'); g.addColorStop(.62, '#0a0418c8'); g.addColorStop(1, '#0a041800'); k.fillStyle = g; k.fillRect(-w / 2, -w / 2, w, w); });
  // How the lamp sprite itself looks right now (asked by plantmods.js)
  L.look = i => { const l = live(i), q = sp[i]; if (!l) return null; return { id: l.dark ? 'mod_lampx' : 'mod_lamp', rot: q.jolt.x * .5 + (l.warn ? Math.sin(E.T * 46) * (.05 + .07 * (l.heat - .68) / .32) : l.on ? Math.sin(E.T * 30) * .012 : 0), glow: !l.dark, cord: q.cord.x }; };
  L.behind = (i, P) => { const q = sp[i]; if (q.glow <= .01) return; const l = live(i), h = l?.heat || 0, c = tone(h), b = .85 + .15 * Math.sin(E.T * (l?.warn ? 22 : 9)); G.add(true); G.put(cone(c), P.x, P.top + 44 * P.d, .5, 0, P.d, P.d * .95, 0, .62 * q.glow * b); G.put(G.glow(c), P.x, P.top + 48 * P.d, .5, .5, 1.5 * P.d, .8 * P.d, 0, .9 * q.glow * b); G.add(false); };
  L.shade = (i, P) => { if (s.pots[i].dark > 0) G.put(night(), P.x, P.y - 62 * P.d, .5, .5, P.d * 1.08, P.d * .8, 0, Math.min(1, s.pots[i].dark * 2)); };
  L.over = (i, P) => {
    const l = live(i), q = sp[i]; if (!l) return; const T = E.T;
    if (l.warn) { G.add(true); G.put(G.glow('#ff2f3f'), P.x, P.top + 30 * P.d, .5, .5, 1.5 * P.d, 1.05 * P.d, 0, .55 + .45 * Math.sin(T * 20)); G.add(false); }
    if (l.on) { gauge(P, l.heat, l.warn && Math.sin(T * 20) > .2 ? '#fff3d6' : tone(l.heat), '#4a3270'); if (l.warn) { const b = Math.abs(Math.sin(T * 8)); G.text('TAP!', 'red', P.x, P.top - 20 - b * 5, 21 + b * 3, .5, 1, Math.sin(T * 17) * .07); } }
    else if (l.dark) { G.text(Math.ceil(l.dark) + 's', 'dim', P.x, P.y - 78 * P.d, clamp(34 * P.d, 15, 24), .5); }
    else if (l.cool) gauge(P, l.cool, '#5fe0ff', '#2a3a70');
    if (q.flash > 0) { G.add(true); G.put(G.glow('#fff6d0'), P.x, P.top + 30 * P.d, .5, .5, 3.4 * P.d, 3 * P.d, 0, Math.min(1, q.flash * 5)); G.add(false); }
  };
  // Never cranked yet: a hand shows where. One lamp only.
  L.hint = () => {
    if (s.stats.cranks || !calm() || game.hold) return; const i = s.hot.find(i => at(i) && live(i)); if (i === undefined) return; const P = at(i), b = E.T * 1.5 % 1, press = b < .25 ? b / .25 : b < .45 ? 1 : 1 - (b - .45) / .55, x = P.x + 6, y = P.top + 26 * P.d, k = clamp(P.d, .5, .72), o = (1 - press) * 14;
    G.add(true); G.put(G.glow('#ffe98a'), P.x, y, .5, .5, 1.1 * P.d, .8 * P.d, 0, .5 + .3 * Math.sin(E.T * 6)); if (b > .22 && b < .7) { const r = (b - .22) / .48; G.put(G.t('ring'), P.x, y, .5, .5, r * .6, r * .6, 0, 1 - r); } G.add(false);
    G.put(G.t('hand'), x + o * .7, y + o, .36, .06, k, k, -.28, 1); G.text('CRANK IT!', 'gold', clamp(P.x, 60, G.W - 60), P.top - 15, 17, .5, 1, Math.sin(E.T * 7) * .03);
  };
  L.step = dt => { for (const i of s.hot) { const q = sp[i], l = live(i); q.jolt.step(dt); q.cord.step(dt); if (q.flash > 0) q.flash -= dt; q.glow = clamp(q.glow + (l?.on ? dt * 5 : -dt * 3), 0, 1);
    if (!l?.on || game.hold) continue; if (!E.calmFx && every('lampmote' + i, .16)) fx(i, P => { const p = F.p(G.t('sparkgold'), P.x + rand(-40, 40) * P.d, P.y - rand(40, 120) * P.d, 0, -70 * P.d, .5, .4 * P.d + .1); p.s1 = 0; });
    if (l.warn && every('lampbeep' + i, l.heat > .86 ? .3 : .55)) { sfx('lamp_warn', { vol: l.heat > .86 ? 1 : .75 }); buzz(l.heat > .86 ? 'medium' : 'light'); q.jolt.kick(rand(-2, 2)); } } };

  const on = (ev, fn) => game.on(ev, p => { if (shown() && at(p.i)) fn(p, sp[p.i]); });
  on('lampon', ({ i }, q) => { q.jolt.kick(5); q.cord.kick(9); q.flash = .12; sfx('lamp_on'); buzz('medium'); say(i, 'x' + game.lamp(i).mult + ' GROWTH!', 'gold', 18); fx(i, P => F.ring(P.x, P.top + 40 * P.d, 6, 70 * P.d, .3)); });
  on('lampoff', ({ i, why, heat }, q) => { q.jolt.kick(-4); q.cord.kick(9); if (why === 'moved' || why === 'away') return; sfx('lamp_off'); buzz('light'); fx(i, P => F.puffs(P.x, P.top + 30 * P.d, 4, 60, .35)); if (why === 'full') say(i, 'STASH FULL!', 'red', 15); else if (why === 'tap' && heat > .68) say(i, heat > .9 ? 'SO CLOSE!' : 'NICE RIDE!', 'gold', 17); });
  on('lampwarn', ({ i }, q) => { q.jolt.kick(6); buzz('heavy'); });
  on('lamppop', ({ i }, q) => { q.flash = .35; q.glow = 0; q.jolt.kick(-12); sfx('lamp_pop'); buzz('fail'); fx(i, P => { const y = P.top + 40 * P.d; F.sparks(P.x, y, 14, 320, 'spark', .8); F.sparks(P.x, y, 8, 260, 'sparkgold', .7); F.puffs(P.x, y, 8, 150, .7); F.ring(P.x, y, 8, 110 * P.d, .4); }); say(i, 'POP!', 'red', 30, 1.3); if (game.has('cops')) setTimeout(() => { if (at(i)) say(i, '5-0 HEARD THAT', 'white', 13, 1.4); }, 900); });
  on('lampfix', ({ i }, q) => { q.flash = .2; q.jolt.kick(5); sfx('ripe'); buzz('light'); say(i, 'LIGHTS ON!', 'cyan', 16); });
  on('indark', ({ i }) => { if (every('indark' + i, .7)) { say(i, 'TOO DARK!', 'white', 14); sfx('nocash', { vol: .35 }); } });
  return L;
}
