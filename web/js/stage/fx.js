// Fixed-size pools: particles (ballistic or arc-to-target) and floating text. Nothing here allocates while playing.
import { rand } from './gfx.js';

const MAX = 250, FLOATS = 30;
export function createFx(G) {
  const ps = Array.from({ length: MAX }, () => ({ on: false, e: null, arc: false, x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, rot: 0, vr: 0, s: 1, s1: 1, t: 0, life: 1, a: 1, add: false, tumble: 0, x0: 0, y0: 0, x1: 0, y1: 0, h: 0, land: null, arg: 0, wait: 0, top: false, back: false }));
  const fs = Array.from({ length: FLOATS }, () => ({ on: false, str: '', style: 'white', x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 1, size: 20, rot: 0, pop: 1.5, wait: 0, wave: 0, shrink: 0, big: false }));
  let cur = 0, fcur = 0; const F = { limit: MAX, live: 0, k: 1, layer: false, // layer: false = in the street, true = above it, numbers = the garden's own layers
    clear() { for (const p of ps) p.on = false; F.hush(); }, hush() { for (const f of fs) f.on = false; } };

  // Returns the particle so callers can set extras. When full, the oldest slot is recycled.
  F.p = (e, x, y, vx, vy, life, s) => {
    let p = null;
    for (let i = 0; i < F.limit; i++) { cur = (cur + 1) % F.limit; if (!ps[cur].on) { p = ps[cur]; break; } }
    if (!p) { cur = (cur + 1) % F.limit; p = ps[cur]; }
    p.on = !!e; p.e = e; p.arc = false; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.g = 0; p.drag = 0; p.rot = 0; p.vr = 0; p.s = p.s1 = s; p.t = 0; p.life = life; p.a = 1; p.add = false; p.tumble = 0; p.land = null; p.arg = 0; p.wait = 0; p.back = false; p.top = F.layer;
    return p;
  };
  F.room = () => F.live < F.limit * .72;
  F.arc = (e, x0, y0, x1, y1, h, life, s, land, arg) => { const p = F.p(e, x0, y0, 0, 0, life, s); p.arc = true; p.x0 = x0; p.y0 = y0; p.x1 = x1; p.y1 = y1; p.h = h; p.land = land || null; p.arg = arg || 0; return p; };
  F.say = (str, style, x, y, size, life = .9, vx = 0, vy = -60) => {
    const f = fs[fcur = (fcur + 1) % FLOATS]; f.on = true; f.str = str; f.style = style; f.x = x; f.y = y; f.vx = vx; f.vy = vy; f.t = 0; f.life = life; f.size = size; f.rot = 0; f.pop = 1.5; f.wait = 0; f.wave = 0; f.shrink = 0; f.big = F.layer; return f;
  };
  F.step = dt => {
    let n = 0;
    for (let i = 0; i < MAX; i++) {
      const p = ps[i]; if (!p.on) continue; n++;
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.t += dt; const k = p.t / p.life;
      if (k >= 1) { p.on = false; p.land?.(p); continue; }
      p.rot += p.vr * dt;
      if (p.arc) { const e = k * k * (1.6 - .6 * k); p.x = p.x0 + (p.x1 - p.x0) * e + p.vx * k * (1 - k); p.y = p.y0 + (p.y1 - p.y0) * e - p.h * 4 * k * (1 - k); }
      else { p.vy += p.g * dt; if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; } p.x += p.vx * dt; p.y += p.vy * dt; }
    }
    F.live = n;
    for (let i = 0; i < FLOATS; i++) { const f = fs[i]; if (!f.on) continue; if (f.wait > 0) { f.wait -= dt; continue; } f.t += dt; if (f.t >= f.life) { f.on = false; continue; } const d = Math.max(0, 1 - 2.6 * dt); f.x += f.vx * dt; f.y += f.vy * dt * F.k; f.vx *= d; f.vy *= d; }
  };
  F.drawBack = () => { let add = false; for (let i = 0; i < MAX; i++) { const p = ps[i]; if (!p.on || !p.back) continue; const k = p.t / p.life, a = p.a * Math.min(1, k * 5, (1 - k) * 2.5), s = p.s + (p.s1 - p.s) * k; if (p.add !== add) G.add(add = p.add); G.put(p.e, p.x, p.y, .5, .5, s, p.tumble ? s * (.25 + .75 * Math.abs(Math.cos(p.t * p.tumble))) : s, p.rot, a); } if (add) G.add(false); }; // scenery dust, behind everyone
  F.draw = top => {
    let add = false;
    for (let i = 0; i < MAX; i++) {
      const p = ps[i]; if (!p.on || p.wait > 0 || p.top !== top || p.back) continue;
      const k = p.t / p.life, s = p.s + (p.s1 - p.s) * k, a = p.a * (p.arc ? 1 : k > .65 ? (1 - k) / .35 : 1);
      if (p.add !== add) G.add(add = p.add);
      G.put(p.e, p.x, p.y, .5, .5, s, p.tumble ? s * (.25 + .75 * Math.abs(Math.cos(p.t * p.tumble))) : s, p.rot, a);
    }
    if (add) G.add(false);
  };
  F.drawText = big => {
    for (let i = 1; i <= FLOATS; i++) { // oldest first, so the newest number is always on top
      const f = fs[(fcur + i) % FLOATS]; if (!f.on || f.wait > 0 || f.big !== big) continue;
      const k = f.t / f.life, u = f.t / .22, z = u < .35 ? .5 + (f.pop - .5) * (u / .35) : u < 1 ? f.pop + (1 - f.pop) * ((u - .35) / .65) : 1 - f.shrink * Math.max(0, k - .28);
      G.text(f.str, f.style, f.x, f.y, f.size, .5, k > .7 ? (1 - k) / .3 : 1, f.rot, z, z, f.wave, f.t * 9);
    }
  };

  // ---- recipes ----------------------------------------------------------------------------------
  F.ring = (x, y, r0, r1, life = .35, add = true) => { const p = F.p(G.t('ring'), x, y, 0, 0, life, r0 / 50); p.s1 = r1 / 50; p.a = r1 > 80 ? .45 : .8; p.add = add; return p; };
  F.sparks = (x, y, n, sp = 160, name = 'spark', s = .5) => { for (; n-- > 0;) { const a = rand(6.283), v = sp * rand(.4, 1), p = F.p(G.t(name), x, y, Math.cos(a) * v, Math.sin(a) * v, rand(.3, .6), s * rand(.6, 1.2)); p.s1 = 0; p.drag = 3; p.vr = rand(-4, 4); p.rot = rand(3); } };
  F.puffs = (x, y, n, sp = 90, s = .6) => { for (; n-- > 0;) { const a = rand(6.283), p = F.p(G.t('puff'), x + Math.cos(a) * 8, y, Math.cos(a) * sp * rand(.5, 1.2), Math.sin(a) * sp * .45 - 20, rand(.35, .65), s * rand(.6, 1.1)); p.s1 = p.s * 1.5; p.drag = 3.5; p.rot = rand(6); p.vr = rand(-2, 2); p.a = .9; } };
  F.confetti = (x, y, n, sp = 320) => { for (; n-- > 0;) { const a = rand(-2.9, -.25), v = sp * rand(.3, 1.1), p = F.p(G.confetti(), x, y, Math.cos(a) * v, Math.sin(a) * v, rand(.9, 1.7), rand(.7, 1.3)); p.g = 420; p.drag = 1.1; p.vr = rand(-9, 9); p.tumble = rand(6, 13); p.top = F.layer || true; } };
  F.toss = (name, x, y, n, sp = 260, s = .7, up = 1) => { for (; n-- > 0;) { const e = G.fx(name), a = rand(-2.8, -.34), v = sp * rand(.45, 1.1), p = F.p(e, x + rand(-10, 10), y, Math.cos(a) * v, Math.sin(a) * v * up, rand(.8, 1.4), G.fxScale(name, e) * s * rand(.75, 1.2)); p.g = 620; p.drag = .7; p.vr = rand(-6, 6); p.rot = rand(6); if (name === 'bill' || name === 'coin') p.tumble = rand(4, 10); } };
  return F;
}
