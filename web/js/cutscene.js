// Story cutscenes. Self-contained canvas timeline: a list of shots, each with cues (sound/particles) and a draw(t).
//   playIntro(container, { audio, onDone })    -> { skip() }   ~32 s
//   playSkipTown(container, { audio, onDone }) -> { skip() }   ~7 s
// Tap = next shot, SKIP = finish. onDone fires exactly once, after everything has been removed.
// The page must register() the art modules first; anything missing falls back or is left out.
// Set pieces (cs_*) are rasterised into a private cache that is freed when the cutscene ends.
import { get, has, draw as drawSprite, preload, dataUri } from './sprites.js';

const W = 360, MIN_H = 600, MAX_W = 460, INK = '#1d1030', CREAM = '#fff3d6';
const FONT = '"Lilita One", "Arial Black", Impact, sans-serif';
const TAU = Math.PI * 2;

// ---------- easing ----------
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const inn = k => k * k * k, out = k => 1 - (1 - k) ** 3, io = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
const back = (k, s = 2) => k <= 0 ? 0 : 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2;
const spring = (t, f = 3, d = 7) => t <= 0 ? 0 : Math.exp(-d * t) * Math.cos(t * f * TAU);   // 1 -> 0, ringing
const boing = (t, a = .3, f = 3, d = 7) => t <= 0 ? 0 : Math.exp(-d * t) * Math.sin(t * f * TAU) * a;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const noise = i => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

// ---------- engine ----------
function play(container, shots, { audio, onDone, manual } = {}, rate = 1) {
  let done = false, raf = 0, last = 0, index = -1, t = 0, clock = 0, cue = 0, started = false, lastTap = -1;
  let H = 780, vw = W, unit = 2, ox = 0, music = null, shot = null, state = {};
  let shakeAmt = 0, flashAmt = 0, flashCol = '#fff';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const root = document.createElement('div');
  root.className = 'cutscene';
  root.style.cssText = 'position:absolute;inset:0;z-index:9000;background:#120822;overflow:hidden;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'SKIP \u25B8\u25B8';
  button.setAttribute('aria-label', 'Skip cutscene');
  button.style.cssText = `position:absolute;top:calc(var(--sat, 0px) + 10px);right:10px;min-width:84px;height:44px;padding:0 14px;border:3px solid ${INK};border-radius:22px;background:${CREAM};color:${INK};font:400 17px/1 ${FONT};letter-spacing:.5px;box-shadow:0 4px 0 ${INK};opacity:.92;cursor:pointer;touch-action:manipulation`;
  root.append(canvas, button);
  container.appendChild(root);
  const ctx = canvas.getContext('2d', { alpha: false });

  // ----- private sprite cache -----
  const art = new Map();
  const load = id => {
    const s = get(id);
    if (!s || art.has(id)) return null;
    const entry = { w: s.w, h: s.h, bmp: null };
    art.set(id, entry);
    return new Promise(ok => {
      const img = new Image();
      img.onload = () => {
        if (!done) {
          const k = Math.min(unit * (HIRES[id] || 1.15), 4, 2048 / Math.max(s.w, s.h)), b = document.createElement('canvas');
          b.width = Math.ceil(s.w * k); b.height = Math.ceil(s.h * k);
          b.getContext('2d').drawImage(img, 0, 0, b.width, b.height);
          entry.bmp = b;
        }
        ok();
      };
      img.onerror = ok;
      img.src = dataUri(id);
    });
  };

  const S = {
    ctx, get H() { return H; }, get mid() { return H / 2 + clamp((H - 640) * .2, 0, 44); }, get calm() { return calm; },
    // private sprite; default anchor centre
    spr(id, x, y, k = 1, o) {
      const a = art.get(id);
      if (!a || !a.bmp) return false;
      ctx.save();
      ctx.translate(x, y);
      if (o) { if (o.rot) ctx.rotate(o.rot); if (o.alpha != null) ctx.globalAlpha *= o.alpha; }
      ctx.scale(k * (o?.flip ? -1 : 1) * (o?.sx ?? 1), k * (o?.sy ?? 1));
      ctx.drawImage(a.bmp, -a.w * (o?.ax ?? .5), -a.h * (o?.ay ?? .5), a.w, a.h);
      ctx.restore();
      return true;
    },
    // shared sprite (Jay, logo, plants, icons): fixed raster scale so camera moves never re-rasterise
    ext(id, x, y, k = 1, o = {}) {
      ctx.save();
      ctx.translate(x, y);
      if (o.rot) ctx.rotate(o.rot);
      ctx.scale(k / EXT_SCALE, k / EXT_SCALE);
      const ok = drawSprite(ctx, id, 0, 0, { ax: .5, ay: .5, ...o, rot: 0, scale: EXT_SCALE });
      ctx.restore();
      return ok;
    },
    // Jay with his feet on (x, y). `extra` draws in his own 200x260 space.
    jay(pose, x, y, k = 1, o = {}, extra) {
      const id = has(pose) ? pose : has('jay_idle') ? 'jay_idle' : null;
      if (!id) { stick(ctx, x, y, k); return; }
      S.ext(id, x, y, k, { ax: .5, ay: 250 / 260, ...o });
      if (extra) {
        ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
        ctx.scale(k * (o.flip ? -1 : 1) * (o.sx ?? 1), k * (o.sy ?? 1)); ctx.translate(-100, -250);
        extra(ctx); ctx.restore();
      }
    },
    cam(z, cx, cy, rot = 0) { ctx.translate(W / 2, H / 2); if (rot) ctx.rotate(rot); ctx.scale(z, z); ctx.translate(-cx, -cy); },
    fill(col) { ctx.fillStyle = col; ctx.fillRect(-120, -60, W + 240, H + 120); },
    sky(stops) {
      const g = ctx.createLinearGradient(0, 0, 0, H * .75);
      stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
      ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
    },
    stars(time, maxY, alpha = 1) {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 46; i++) {
        ctx.globalAlpha = alpha * (.35 + .65 * Math.abs(Math.sin(time * (1 + noise(i) * 2) + i)));
        const r = .8 + noise(i + 90) * 1.7;
        ctx.fillRect(-50 + noise(i + 7) * 460, noise(i + 40) * maxY, r * 1.6, r * 1.6);
      }
      ctx.globalAlpha = 1;
    },
    rays(x, y, R, count, spin, col, alpha = 1, width = .5) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(spin); ctx.globalAlpha *= alpha; ctx.fillStyle = col; ctx.beginPath();
      for (let i = 0; i < count; i++) { const a = i / count * TAU, b = a + TAU / count * width; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.lineTo(Math.cos(b) * R, Math.sin(b) * R); }
      ctx.fill(); ctx.restore();
    },
    glow(x, y, R, col, alpha = 1) {
      if (alpha <= 0 || R <= 0) return;
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, `rgba(${col},${alpha})`); g.addColorStop(.45, `rgba(${col},${alpha * .45})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
    },
    text(str, x, y, size, fill = CREAM, lw = size * .22, stroke = INK) {
      ctx.font = `400 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(str, x, y); }
      ctx.fillStyle = fill; ctx.fillText(str, x, y);
    },
    // comic caption, letters pop in one by one; t = seconds since it appeared
    caption(str, y, size, time, o = {}) {
      if (time < 0) return;
      const gone = o.hold ? seg(time, o.hold, o.hold + .18) : 0;
      if (gone >= 1) return;
      const q = layout(str, size), n = q.xs.length;
      ctx.save(); ctx.translate(W / 2 + (o.dx || 0), y); ctx.rotate(o.tilt ?? -.035); ctx.scale(1 - inn(gone), 1 - inn(gone));
      ctx.font = `400 ${q.size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      for (const pass of [0, 1]) for (let i = 0; i < n; i++) {
        const k = seg(time, i * (o.gap ?? .035), i * (o.gap ?? .035) + .24);
        if (k <= 0 || str[i] === ' ') continue;
        const z = back(k, 2.6), hop = Math.sin(time * 3 + i * .7) * 1.2;
        ctx.save(); ctx.translate(q.xs[i], hop + (1 - k) * 16); ctx.rotate((noise(i + n) - .5) * .12); ctx.scale(z, z);
        if (!pass) { ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = q.size * .27; ctx.strokeText(str[i], 0, 0); ctx.strokeText(str[i], 0, q.size * .09); }
        else { ctx.fillStyle = o.fill || CREAM; ctx.fillText(str[i], 0, 0); }
        ctx.restore();
      }
      ctx.restore();
    },
    rain(time, alpha, slant = .16) {
      if (alpha <= 0) return;
      ctx.save(); ctx.globalAlpha *= alpha * .75; ctx.strokeStyle = '#b9dcff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = 0; i < 84; i++) {
        const sp = 760 + noise(i) * 420, len = 20 + noise(i + 30) * 20, y = (noise(i + 60) * (H + 80) + time * sp) % (H + 80) - 50, x = -30 + noise(i + 9) * (W + 100) - y * slant;
        ctx.moveTo(x, y); ctx.lineTo(x - len * slant, y + len);
      }
      ctx.stroke(); ctx.restore();
    },
    splashes(time, y0, y1, alpha) {
      if (alpha <= 0) return;
      ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = '#d6ecff'; ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const q = time * 2.4 + noise(i) * 5, k = q % 1, c = Math.floor(q) + i * 17, r = 3 + k * 11;
        ctx.globalAlpha = alpha * (1 - k) * .8; ctx.beginPath(); ctx.ellipse(noise(c) * W, lerp(y0, y1, noise(c + 5)), r, r * .3, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    },
    speed(x, y, time, col, count = 26, inner = 130) {
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.beginPath();
      const f = Math.floor(time * 16);
      for (let i = 0; i < count; i++) {
        const a = (i + noise(i + f * 3)) / count * TAU, q = inner * (1 + noise(i + f * 7) * .7), w = .012 + noise(i + f) * .022;
        ctx.moveTo(Math.cos(a) * q, Math.sin(a) * q); ctx.lineTo(Math.cos(a - w) * 700, Math.sin(a - w) * 700); ctx.lineTo(Math.cos(a + w) * 700, Math.sin(a + w) * 700);
      }
      ctx.fill(); ctx.restore();
    },
    iris(x, y, r) {
      ctx.fillStyle = '#120822'; ctx.beginPath(); ctx.rect(-120, -60, W + 240, H + 120); if (r > 0) ctx.arc(x, y, r, 0, TAU, true); ctx.fill('evenodd');
      if (r > 2) { ctx.lineWidth = 7; ctx.strokeStyle = '#ff3d9a'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
    },
    shake(a) { shakeAmt = Math.max(shakeAmt, a * (calm ? .2 : 1)); },
    flash(a = 1, col = '#fff') { flashAmt = calm ? a * .5 : a; flashCol = col; },
    sfx(name, opts) { try { audio?.sfx?.(name, opts); } catch { /* sound is optional */ } },
    music(mode) { if (mode !== music) { music = mode; try { audio?.music?.(mode); } catch { /* optional */ } } },
    emit, parts: drawParts
  };

  const layouts = new Map();
  function layout(str, size) {
    const key = str + size;
    if (!layouts.has(key)) {
      ctx.font = `400 ${size}px ${FONT}`;
      const total = ctx.measureText(str).width, k = Math.min(1, (W - 44) / total), xs = [];
      for (let i = 0; i < str.length; i++) xs.push((ctx.measureText(str.slice(0, i)).width + ctx.measureText(str[i]).width / 2 - total / 2) * k);
      layouts.set(key, { size: size * k, xs });
    }
    return layouts.get(key);
  }

  // ----- pooled particles -----
  const pool = Array.from({ length: 220 }, () => ({ on: false }));
  let head = 0;
  function emit(id, x, y, o = {}) {
    const p = pool[head = (head + 1) % pool.length];
    p.on = true; p.id = id; p.x = x; p.y = y; p.vx = o.vx || 0; p.vy = o.vy || 0; p.g = o.g || 0; p.drag = o.drag || 0; p.rot = o.rot || 0; p.vr = o.vr || 0;
    p.s0 = o.s0 ?? 1; p.s1 = o.s1 ?? p.s0; p.life = o.life || 1; p.age = -(o.delay || 0); p.layer = o.layer || 0; p.col = o.col || null; p.pop = o.pop ?? true; p.floor = o.floor ?? null; p.trail = o.trail || null;
  }
  function stepParts(dt) {
    for (const p of pool) {
      if (!p.on) continue;
      p.age += dt;
      if (p.age < 0) continue;
      if (p.age >= p.life) { p.on = false; continue; }
      const f = Math.max(0, 1 - p.drag * dt);
      p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.floor !== null && p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vy *= -.35; p.vx *= .5; p.vr *= .4; }
    }
  }
  function drawParts(layer = 0) {
    for (const p of pool) {
      if (!p.on || p.age < 0 || p.layer !== layer) continue;
      const k = p.age / p.life;
      let z = lerp(p.s0, p.s1, out(k));
      if (p.pop) z *= Math.min(1, p.age * 14) * (k > .6 ? 1 - inn((k - .6) / .4) : 1);   // cartoon smoke shrinks, it never fades
      if (z <= .01) continue;
      if (p.id === 'line') {
        const m = Math.hypot(p.vx, p.vy) || 1, len = z * 22;
        ctx.lineCap = 'round';
        for (const w of [z * 7 + 4, z * 5]) { ctx.strokeStyle = w > z * 6 ? INK : p.col || '#ffd21f'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / m * len, p.y - p.vy / m * len); ctx.stroke(); }
      } else if (p.id === 'dot') {
        ctx.fillStyle = p.col || '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, z * 5, 0, TAU); ctx.stroke(); ctx.fill();
      } else if (!S.spr(p.id, p.x, p.y, z, { rot: p.rot })) S.ext(p.id, p.x, p.y, z, { rot: p.rot });
    }
  }

  // ----- timeline -----
  function enter(i) {
    if (i >= shots.length) return finish();
    index = i; shot = shots[i]; t = 0; cue = 0; shakeAmt = flashAmt = 0;
    for (const p of pool) p.on = false;
    state = {};
    if (shot.music) S.music(shot.music);
    shot.init?.(S, state);
  }
  function step(dt) {
    if (done) return;
    t += dt; clock += dt;
    while (cue < shot.cues.length && shot.cues[cue][0] <= t) {
      const [, what, opts] = shot.cues[cue++];
      if (typeof what === 'string') S.sfx(what, opts); else what(S, state);
      if (done) return;
    }
    shot.tick?.(S, t, state, dt);
    stepParts(dt);
    shakeAmt *= Math.exp(-dt * 5.5); if (shakeAmt < .2) shakeAmt = 0;
    flashAmt = Math.max(0, flashAmt - dt * 3.6);
    if (t >= shot.dur) enter(index + 1);
  }
  function render() {
    if (done) return;
    const a = shakeAmt, sx = a ? Math.sin(clock * 71) * a * .7 + rand(-a, a) * .4 : 0, sy = a ? Math.cos(clock * 83) * a * .7 + rand(-a, a) * .4 : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.fillStyle = '#120822'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(unit, 0, 0, unit, ox * unit, 0);
    if (vw > MAX_W) { ctx.save(); ctx.beginPath(); ctx.rect((W - MAX_W) / 2, 0, MAX_W, H); ctx.clip(); }
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(a * .0009 * Math.sin(clock * 47)); shot.draw(S, t, state); ctx.restore();
    if (shot.over) { ctx.save(); ctx.translate(sx * .4, sy * .4); shot.over(S, t, state); ctx.restore(); }
    if (flashAmt > 0) { ctx.globalAlpha = Math.min(1, flashAmt); S.fill(flashCol); ctx.globalAlpha = 1; }
    const fadeIn = index === 0 ? 1 - seg(clock, 0, .35) : 0;
    if (fadeIn > 0) { ctx.globalAlpha = fadeIn; S.fill('#120822'); ctx.globalAlpha = 1; }
    if (vw > MAX_W) ctx.restore();
  }
  function frame(now) {
    raf = 0;
    if (done || document.hidden) return;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
    last = now;
    step(dt * rate); render();
    if (!done && !manual) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!done && started && !manual && !raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };

  function resize() {
    const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (!w || !h) return;
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    unit = Math.min(cw / W, ch / MIN_H); H = ch / unit; vw = cw / unit; ox = (vw - W) / 2;
    if (started && !done) render();
  }
  const onVisibility = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); };
  const onTap = ev => {
    ev.stopPropagation();
    if (done || !started || clock - lastTap < .15) return;   // ignore double fires
    lastTap = clock;
    S.sfx('click');
    enter(index + 1);
  };
  const onSkip = ev => { ev.stopPropagation(); S.sfx('click'); finish(); };
  const swallow = ev => ev.stopPropagation();
  const onKey = ev => { if (ev.key === 'Escape') finish(); };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  const SWALLOWED = ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup'];

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    observer?.disconnect();
    removeEventListener('resize', resize);
    removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVisibility);
    root.removeEventListener('click', onTap);
    button.removeEventListener('click', onSkip);
    for (const n of SWALLOWED) root.removeEventListener(n, swallow);
    for (const a of art.values()) if (a.bmp) a.bmp.width = a.bmp.height = 0;
    art.clear(); layouts.clear();
    root.remove();
    canvas.width = canvas.height = 0;
    S.music('none');
    onDone?.();
  }

  addEventListener('resize', resize);
  addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisibility);
  root.addEventListener('click', onTap);
  button.addEventListener('click', onSkip);
  for (const n of SWALLOWED) root.addEventListener(n, swallow, { passive: true });
  observer?.observe(root);
  resize();

  const mine = [...new Set(shots.flatMap(s => s.art || []))], shared = [...new Set(shots.flatMap(s => s.ext || []))].filter(has);
  const font = document.fonts?.load ? Promise.race([document.fonts.load(`40px "Lilita One"`), new Promise(ok => setTimeout(ok, 1200))]).catch(() => {}) : null;
  const ready = Promise.race([
    Promise.all([font, preload(shared, EXT_SCALE), ...mine.map(load)]),
    new Promise(ok => setTimeout(ok, 4000))     // never leave the player on a black screen
  ]).then(() => { if (done) return; started = true; enter(0); if (!manual) wake(); });

  const api = { skip: finish };
  if (manual) Object.defineProperties(api, Object.getOwnPropertyDescriptors({ ready, step(ms) { for (let q = ms; q > 0 && !done; q -= 16) step(Math.min(16, q) / 1000); render(); }, get shot() { return shot?.id; }, get t() { return t; }, get done() { return done; }, goto(id) { enter(shots.findIndex(s => s.id === id)); } }));
  return api;
}

const EXT_SCALE = 1.5;
// sprites that get a camera close-up need more pixels
const HIRES = { cs_house: 2.1, cs_kitchen: 2.4, cs_kcounter: 2.4, cs_micro: 1.6, cs_micro_in: .6, cs_sticker: 2, cs_burrito: 1.6, cs_seed: 2.6, cs_can: 2.2, cs_burst: 1.4, cs_suburb: 1.4, cs_yard: 1.3, cs_toilet: 1.6, cs_alley: 1.3, cs_alleyfloor: 1.2, cs_puff_smoke: .9, cs_puff_dust: .9 };

function stick(ctx, x, y, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.fillStyle = '#ffbc1f';
  ctx.beginPath(); ctx.roundRect(-34, -124, 68, 100, 26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#a5653c'; ctx.beginPath(); ctx.arc(0, -166, 50, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
}
const floor = Math.floor;
const smoke = (S, x, y, o = {}) => S.emit(o.id || 'cs_puff_smoke', x + rand(-8, 8), y, { vx: rand(-14, 22), vy: rand(-80, -50), s0: .16, s1: rand(.4, .62), life: rand(.9, 1.4), rot: rand(-.4, .4), vr: rand(-.6, .6), ...o });
const dust = (S, x, y, n = 8, k = 1, id = 'cs_puff_dust') => { for (let i = 0; i < n; i++) { const a = Math.PI + (i + .5) / n * Math.PI; S.emit(id, x + Math.cos(a) * 20 * k, y, { vx: Math.cos(a) * rand(90, 190) * k, vy: Math.sin(a) * rand(20, 80) * k, drag: 4, s0: .2 * k, s1: rand(.4, .6) * k, life: rand(.4, .65), rot: rand(6) }); } };
const sparks = (S, x, y, n, col, v = 260, layer = 0) => { for (let i = 0; i < n; i++) { const a = rand(TAU), q = rand(.5, 1) * v; S.emit('line', x, y, { vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: 300, drag: 2, s0: 1.7, s1: .5, life: rand(.25, .5), col, layer }); } };
const twinkles = (S, x, y, n, R, layer = 0) => { for (let i = 0; i < n; i++) { const a = rand(TAU), q = rand(.3, 1) * R; S.emit('cs_twinkle', x + Math.cos(a) * q, y + Math.sin(a) * q, { vy: -20, s0: .1, s1: rand(.4, .8), life: rand(.4, .8), delay: rand(.3), vr: 2, layer }); } };

// ---------- shared sets ----------
const NIGHT = ['#160a36', '#34196b', '#6b3596', '#c65a9a'];
function suburb(S, t, G, withHouse) {
  const { ctx } = S;
  S.sky(NIGHT); S.stars(t, G - 90);
  S.glow(304, G - 286, 120, '255,227,170', .35);
  S.spr('cs_moon', 304, G - 286, .8);
  S.spr('cs_suburb', 180, G + 8, 1, { ay: 1 });
  ctx.fillStyle = '#4a3a6b'; ctx.fillRect(-120, G + 340, 600, 400);
  S.spr('cs_yard', 180, G - 60, 1, { ay: 0 });
  S.spr('cs_tree', 12, G + 20, .92, { ay: 1, rot: Math.sin(t * 1.3) * .012 });
  if (withHouse) withHouse();
  S.spr('cs_mailbox', 338, G + 62, .72, { ay: 1 });
}
const groundY = S => S.mid + 170;
const TITLE_Y = S => Math.max(84, groundY(S) - 306 - 74);

function houseAt(S, t, x, G, sx, sy, inside, rot = 0) {
  const { ctx } = S;
  ctx.save(); ctx.translate(x, G); ctx.rotate(rot); ctx.scale(sx, sy); ctx.translate(-162, -306);
  inside(ctx);
  S.spr('cs_house', 0, 0, 1, { ax: 0, ay: 0 });
  ctx.restore();
}
// microwave in its own 320x210 space
function microwave(S, t, heat, spin, label, empty) {
  const { ctx } = S;
  S.spr('cs_micro_in', 160, 105);
  if (heat > 0) { ctx.fillStyle = heat > .8 ? '#fff3b0' : heat > .4 ? '#ffb02e' : '#ffcf6a'; ctx.globalAlpha = clamp(.35 + heat * .65); ctx.fillRect(24, 34, 192, 132); ctx.globalAlpha = 1; S.glow(120, 104, 110, '255,250,200', .4 + heat * .6); }
  S.spr('cs_plate', 120, 148, 1.02);
  const c = Math.cos(spin), wob = heat > .3 ? Math.sin(t * 60) * heat * 3 : 0;
  if (!empty) S.spr('cs_burrito', 120 + wob, 112 - Math.abs(wob), .96, { sx: Math.abs(c) < .3 ? .3 * Math.sign(c || 1) : c, rot: Math.sin(spin) * .06 });
  S.spr('cs_micro', 160, 105);
  S.text(label, 261, 41, label.length > 4 ? 18 : 23, '#5dff8a', 0);
  S.spr('cs_sticker', 261, 137, .37);
  S.text('NO FOIL', 261, 157, 9.5, INK, 0);
}
function bolts(S, x, y, R, n, t) {
  const { ctx } = S, f = floor(t * 18);
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    let a = noise(i * 5 + f) * TAU, q = 14; ctx.moveTo(Math.cos(a) * q, Math.sin(a) * q * .7);
    for (let j = 1; j <= 4; j++) { a += (noise(i + j * 9 + f) - .5) * .9; q = 14 + R * j / 4; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q * .66); }
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = '#8ff0ff'; ctx.lineWidth = 4.5; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore();
}

// ---------- 1. TUESDAY ----------
const tuesday = {
  id: 'tuesday', dur: 4.4, music: 'cutscene',
  art: ['cs_moon', 'cs_suburb', 'cs_yard', 'cs_tree', 'cs_mailbox', 'cs_house', 'cs_kitchen', 'cs_kcounter', 'cs_micro', 'cs_micro_in', 'cs_plate', 'cs_burrito', 'cs_sticker', 'cs_twinkle', 'cs_puff_dust'],
  ext: ['jay_idle', 'jay_sell', 'jay_cheer'],
  cues: [[.35, 'pop'], [1.35, 'whoosh'], [2.35, 'whoosh'], [2.72, 'plant'], [3.05, 'click'], [3.12, 'click'], [3.3, 'ripe'], [3.98, 'whoosh']],
  draw(S, t) {
    const { ctx } = S, G = groundY(S), push = io(seg(t, 1.3, 1.95)), dive = inn(seg(t, 3.88, 4.4));
    const wx = 180 - 162 + 130, wy = G - 306 + 214, mx = 180 - 162 + 152, my = G - 306 + 226;
    const z = lerp(lerp(1 + t * .012, 2.3, push), 7, dive);
    S.cam(z, lerp(lerp(180, wx, push), mx, dive), lerp(lerp(S.H / 2, wy, push), my, dive), dive * .12);
    suburb(S, t, G, () => houseAt(S, t, 180, G, 1, 1 + Math.sin(t * 2.2) * .004, () => {
      S.spr('cs_kitchen', 126, 214, 1);
      const enter = seg(t, .2, .7), toss = t > 2.35, shut = t > 2.95, bob = Math.abs(Math.sin(t * 7)) * 3 * (t < 2.1 ? 1 : .3);
      const wind = seg(t, 2.05, 2.3) * (1 - seg(t, 2.3, 2.42)), party = t > 3.25;
      const jx = lerp(50, 94, back(enter, 1.2)), jy = 279 - bob - (party ? Math.abs(Math.sin((t - 3.25) * 11)) * 7 : 0);
      S.jay(party ? 'jay_cheer' : 'jay_sell', jx, jy, .42, { sx: 1 + wind * .1, sy: 1 - wind * .12, rot: -wind * .16 + (toss && !party ? .1 * spring(t - 2.35, 2, 5) : 0) },
        toss ? null : () => S.spr('cs_burrito', 176, 138 + Math.sin(t * 9) * 2, .78, { rot: -.35 }));
      S.spr('cs_kcounter', 126, 258, 1, { ay: .3 });
      const hit = t - 2.72, j = boing(hit, .22, 4, 8);
      ctx.save(); ctx.translate(154, 249); ctx.scale(.2 * (1 + j), .2 * (1 - j)); ctx.translate(-160, -208);
      microwave(S, t, shut ? .35 : 0, shut ? t * 4 : 0, shut ? '0:09' : '0:00', t < 2.72);
      if (!shut) { ctx.fillStyle = '#4b4470'; ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.save(); ctx.translate(22, 174); ctx.transform(1, 0, -.12, 1, 0, 0); const d = lerp(.62, 1, inn(seg(t, 2.8, 2.95))); ctx.beginPath(); ctx.rect(d < 1 ? -60 * (1 - d) * 2 : 0, 0, 190, 40 * (1 - d) * 1.6 + 4); if (d < 1) { ctx.fill(); ctx.stroke(); } ctx.restore(); }
      ctx.restore();
      if (toss && t < 2.76) { const k = seg(t, 2.35, 2.72); S.spr('cs_burrito', lerp(jx + 32, 146, k), lerp(232, 238, k) - Math.sin(k * Math.PI) * 38, .33, { rot: k * TAU * 1.5 - .3 }); }
      if (shut) S.glow(146, 238, 44, '255,214,110', .35 + Math.sin(t * 20) * .08);
    }));
    S.parts(0);
  },
  over(S, t) { S.caption('TUESDAY.', TITLE_Y(S), 58, t - .35, { hold: 1.05, gap: .045 }); }
};

// ---------- 2. microwave close-up ----------
const micro = {
  id: 'micro', dur: 4.9, music: 'cutscene',
  art: ['cs_kwall', 'cs_counter', 'cs_chips', 'cs_chip'], ext: ['jay_idle', 'jay_blink', 'jay_shock'],
  cues: [[.05, 'mix_stir'], [.7, 'tap'], [1.1, S => { S.sfx('crit'); S.shake(3); }], [1.62, 'whoosh'], [1.86, 'sting'], [2.95, 'whoosh'], [3.1, 'crit'], [3.45, 'crit'], [3.8, 'crit'], [4.35, 'cop_warn']],
  tick(S, t, s, dt) {
    const C = S.mid + 134, jy = C - 254;
    // a chip every beat, crumbs on arrival
    s.next ??= .15;
    if (t > s.next && t < 4.2) { s.next = t + .52; s.chip = t; S.sfx('pop', { vol: .3 }); }
    if (s.chip && !s.crumb && t > s.chip + .26) { s.crumb = true; for (let i = 0; i < 5; i++) S.emit('dot', 150, jy + 34, { vx: rand(-90, 90), vy: rand(-150, -40), g: 700, s0: rand(.4, .8), life: .5, col: '#ffc21a', layer: 1 }); }
    if (s.chip === t) s.crumb = false;
    s.zap = (s.zap || 0) - dt;
    const heat = t < 2.9 ? .15 + t * .1 : .5 + seg(t, 2.9, 4.6) * .5;
    if (s.zap < 0 && t > .7) { s.zap = lerp(.34, .05, heat); sparks(S, 150 + rand(-60, 60), C - 90 + rand(-30, 30), 2 + floor(heat * 4), rand() > .5 ? '#ffd21f' : '#8ff0ff', 220 + heat * 200, 1); if (t > 2.9) S.shake(2 + heat * 5); }
  },
  draw(S, t, s) {
    const { ctx } = S, C = S.mid + 134, hot = t < 2.9 ? .15 + t * .1 : .5 + seg(t, 2.9, 4.6) * .5;
    const zi = seg(t, 1.6, 1.86), zo = seg(t, 2.85, 3.05), z = lerp(1.03 + t * .012 + seg(t, 3.2, 4.9) * .1, 5.2, io(zi) * (1 - io(zo))), f = io(zi) * (1 - io(zo));
    const stX = 184 + (261 - 160) * 1.02, stY = C - (208 - 137) * 1.02;
    S.cam(z, lerp(180, stX, f), lerp(S.H / 2, stY, f), f * -.03);
    S.fill('#ffca62');
    S.spr('cs_kwall', 180, C + 12, 1, { ay: 1 });
    S.glow(150, C - 90, 330, '255,150,40', hot * .75);
    // Jay, chewing, eyes shut, zero survival instinct
    const scared = t > 4.35, chew = s.chip ? Math.max(0, 1 - (t - s.chip) / .5) : 0, m = Math.sin(t * 24) * chew;
    const jx = 112, jy = C - 54, sh = scared ? spring(t - 4.35, 5, 6) : 0;
    S.jay(scared ? 'jay_shock' : t > 3.6 && t < 3.95 ? 'jay_idle' : 'jay_blink', jx + (scared ? Math.sin(t * 90) * 2.5 : 0), jy - (scared ? 14 : 0), 1.36, { sx: 1 - m * .018 - sh * .12, sy: 1 + m * .024 + sh * .16 }, scared ? null : ctx2 => {
      // cheeks full of chips
      ctx2.fillStyle = '#a5653c'; ctx2.beginPath(); ctx2.ellipse(121, 107, 21, 13.5, -.1, 0, TAU); ctx2.fill();
      ctx2.fillStyle = '#c4854f'; ctx2.beginPath(); ctx2.arc(103, 105 - m * 2, 10 + m * 1.6, 0, TAU); ctx2.fill();
      ctx2.strokeStyle = INK; ctx2.lineWidth = 5; ctx2.lineCap = 'round'; ctx2.beginPath(); ctx2.moveTo(113, 108 + m * 2.5); ctx2.quadraticCurveTo(122, 114 - m * 5, 134, 105 + m * 2); ctx2.stroke();
    });
    if (!scared) {
      const by = C - 236 + Math.sin(t * 12) * 1.5;
      if (s.chip) { const k = (t - s.chip) / .26; if (k < 1) S.spr('cs_chip', lerp(246, 146, k), lerp(by - 50, jy - 196, k) - Math.sin(k * Math.PI) * 6, 1.1, { rot: -k * 7 }); }
      S.spr('cs_chips', 256, by, 1.05, { rot: .1 + Math.sin(t * 12) * .03 });
    } else { const k = t - 4.35; S.spr('cs_chips', 256 + k * 120, C - 236 - k * 420 + k * k * 700, 1.05, { rot: k * 9 }); }
    ctx.fillStyle = '#93344f'; ctx.fillRect(-120, C + 440, 600, 300);
    S.spr('cs_counter', 180, C - 20, 1, { ay: 0 });
    // microwave
    const puff = seg(t, 3, 4.8), j = Math.sin(t * 55) * hot * .012 * (t > 2.9 ? 2.2 : .4), swell = Math.max(0, Math.sin(t * 13)) * puff * .09;
    ctx.save(); ctx.translate(184 + Math.sin(t * 70) * puff * 3, C); ctx.rotate(Math.sin(t * 38) * puff * .025); ctx.scale(1.02 * (1 + j + swell), 1.02 * (1 - j + swell * .8)); ctx.translate(-160, -208);
    const secs = Math.max(0, 9 - floor(t * 2.4));
    microwave(S, t, hot, t * 3.6, t > 3 ? 'UH OH' : `0:0${secs}`);
    if (t > 1 && hot > .22) bolts(S, 120, 104, 40 + hot * 60, 2 + floor(hot * 6), t);
    ctx.restore();
    if (t > 3) S.glow(150, C - 90, 120 + puff * 300, '255,240,170', puff * .85);
    S.parts(1);
    if (t > 4.4) { ctx.globalAlpha = inn(seg(t, 4.4, 4.9)); S.fill('#fff7d0'); ctx.globalAlpha = 1; }
  }
};

// ---------- 3. KABOOM ----------
const T0 = 1.75;
const boom = {
  id: 'boom', dur: 4.8, music: 'none',
  art: ['cs_burst', 'cs_kaboom', 'cs_mushcap', 'cs_mushstem', 'cs_mushring', 'cs_puff_fire', 'cs_puff_smoke', 'cs_fr_roof', 'cs_fr_wall', 'cs_fr_door', 'cs_fr_sofa', 'cs_fr_plank', 'cs_fr_tv', 'cs_toilet', 'cs_duck'],
  cues: [[.02, 'crate_shake'], [.38, 'crate_shake'], [.74, 'crate_shake'], [1.08, 'whoosh'], [1.6, 'pop'],
    [T0, (S, s) => {
      const G = groundY(S), x = 180, y = G - 130;
      S.sfx('explosion'); S.flash(1.25); S.shake(30);
      const bits = ['cs_fr_roof', 'cs_fr_wall', 'cs_fr_door', 'cs_fr_sofa', 'cs_fr_tv', 'cs_fr_plank', 'cs_duck', 'cs_fr_wall', 'cs_fr_plank', 'cs_fr_plank', 'cs_fr_roof', 'cs_fr_plank'];
      bits.forEach((id, i) => { const a = -Math.PI * (.06 + (i + .5) / bits.length * .88), v = rand(330, 520); S.emit(id, x + Math.cos(a) * 30, y, { vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v - 120, g: 620, rot: rand(6), vr: rand(-9, 9), s0: .5, s1: rand(.9, 1.35), life: 2.6, pop: false, layer: 1 }); });
      for (let i = 0; i < 26; i++) { const a = rand(TAU), v = rand(160, 460); S.emit(i % 3 ? 'cs_puff_fire' : 'cs_puff_smoke', x, y + 40, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 60, drag: 3, s0: .5, s1: rand(1, 1.9), life: rand(.5, .95), rot: rand(6), vr: rand(-2, 2) }); }
      sparks(S, x, y, 26, '#ffd21f', 620, 1);
    }],
    [T0 + 1.12, 'whoosh'], [T0 + 1.8, 'whoosh'], [T0 + 2, 'ripe']],
  tick(S, t, s, dt) {
    const G = groundY(S);
    if (t < 1.1) { s.a = (s.a || 0) - dt; if (s.a < 0) { s.a = .07; smoke(S, 250, G - 300, { s1: .5, id: t > .5 ? 'cs_puff_fire' : 'cs_puff_smoke', vy: -120 }); } }
    if (t > T0 + .3) { s.b = (s.b || 0) - dt; if (s.b < 0) { s.b = .06; const a = rand(-150, 150); S.emit(rand() > .55 ? 'cs_puff_fire' : 'cs_puff_smoke', 180 + a, G + rand(-14, 10), { vy: rand(-90, -30), vx: a * .3, s0: .4, s1: rand(.6, 1), life: rand(.5, .9), rot: rand(6) }); } }
  },
  draw(S, t) {
    const { ctx } = S, G = groundY(S), b = t - T0;
    if (b < 0) {
      const beat = [0, .36, .72].reduce((m, a, i) => Math.max(m, t > a ? Math.sin(seg(t, a, a + .34) * Math.PI) * (.09 + i * .07) : 0), 0);
      const inhale = io(seg(t, 1.08, 1.45)), hold = t > 1.45 ? Math.sin(t * 90) * .008 : 0;
      const sx = 1 + beat - inhale * .3 + hold, sy = 1 + beat * .7 - inhale * .16 - hold, red = seg(t, 0, 1.1);
      S.cam(1 + inhale * .16, 180, lerp(S.H / 2, G - 130, inhale * .5));
      suburb(S, t, G, () => {
        S.glow(180, G - 120, 250, '255,170,60', .25 + red * .45);
        houseAt(S, t, 180 + Math.sin(t * 70) * (1.5 + red * 2.5) * (t < 1.1 ? 1 : .4), G, sx, sy, () => { ctx.fillStyle = floor(t * 14) % 2 && t < 1.1 ? '#fff6c0' : '#ffb02e'; ctx.fillRect(60, 170, 132, 96); }, Math.sin(t * 40) * .012 * red * (1 - inhale));
        S.parts(0);
      });
      if (inhale > 0 && t < 1.55) S.speed(180, G - 130, t, 'rgba(255,243,214,.55)', 22, 210 - inhale * 40);
      return;
    }
    const slow = b > 1.75;
    S.cam(1.02 + out(seg(b, 0, .6)) * .03, 180, S.H / 2);
    S.sky(['#5b1a5e', '#c93a5a', '#ff8a2b', '#ffd35c']);
    S.rays(180, G - 120, 900, 16, t * .25, '#fff3b0', .22);
    S.spr('cs_suburb', 180, G + 8, 1, { ay: 1 });
    ctx.fillStyle = '#4a3a6b'; ctx.fillRect(-120, G + 340, 600, 400);
    S.spr('cs_yard', 180, G - 60, 1, { ay: 0 });
    S.spr('cs_tree', 12, G + 20, .92, { ay: 1, rot: -.5 * spring(b - .05, 1.4, 2.4) * seg(b, 0, .08) - .06 });
    S.spr('cs_mailbox', 338, G + 62, .72, { ay: 1, rot: .6 * spring(b, 2, 2.2) });
    // mushroom
    const rise = back(seg(b, .16, .75), 1.3), sway = Math.sin(t * 3) * .02;
    if (rise > 0) {
      ctx.save(); ctx.translate(180, G + 12); ctx.rotate(sway);
      S.spr('cs_mushstem', 0, 0, 1, { ay: 1, sx: .5 + rise * .5, sy: rise });
      const cy = -205 * rise, jig = Math.sin(t * 9) * .02;
      S.spr('cs_mushcap', 0, cy, .96, { sx: rise * (1 + jig), sy: rise * (1 - jig), ay: .72 });
      S.spr('cs_mushring', 0, 0, .9, { sx: out(seg(b, .1, .5)) * (1 + jig), ay: .7 });
      ctx.restore();
    }
    S.parts(0);
    const k = seg(b, 0, .42);
    if (k < 1) S.spr('cs_burst', 180, G - 130, .3 + out(seg(b, 0, .16)) * 2.1, { rot: t * 1.2, sx: 1 - inn(k), sy: 1 - inn(k) });
    S.parts(1);
    // fly-bys, right in the lens
    const tk = seg(b, 1.08, 1.78);
    if (tk > 0 && tk < 1) {
      const x = lerp(-120, 480, tk), y = S.H * .62 - Math.sin(tk * Math.PI) * S.H * .24;
      for (let i = 3; i > 0; i--) S.spr('cs_toilet', x - i * 26, y + i * (tk < .5 ? 14 : -14), 1.5, { rot: tk * 7 - i * .16, alpha: .16 });
      for (let i = 0; i < 6; i++) { const a = tk * 7 + i * 1.05, q = 120 + (i % 3) * 22; ctx.fillStyle = '#7feaff'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x - 40 + Math.cos(a) * q * .8, y + Math.sin(a) * q, 6 + (i % 3) * 3, 0, TAU); ctx.stroke(); ctx.fill(); }
      S.spr('cs_toilet', x, y, 1.5, { rot: tk * 7 });
    }
    if (slow) {
      const q = b - 1.75, u = seg(q, 0, 1.28), dim = seg(q, 0, .15);
      ctx.globalAlpha = dim * .78; S.fill('#2a1245'); ctx.globalAlpha = 1;
      const x = u < .16 ? lerp(-140, 130, out(u / .16)) : u < .82 ? lerp(130, 226, (u - .16) / .66) : lerp(226, 540, inn((u - .82) / .18)), y = S.H * .47 - Math.sin(u * Math.PI) * 26;
      S.rays(x, y, 900, 12, t * .7, '#ffd21f', .5 * dim); S.glow(x, y, 190, '255,240,170', .8 * dim);
      const turn = q * 6.5, fl = Math.cos(turn);
      S.spr('cs_burrito', x, y, 1.5, { sx: Math.abs(fl) < .3 ? .3 * Math.sign(fl || 1) : fl, rot: -.25 + Math.sin(turn) * .12 });
      for (let i = 0; i < 5; i++) { const a = t * 2 + i * 1.257, p = Math.abs(Math.sin(t * 5 + i * 2)); S.spr('cs_twinkle', x + Math.cos(a) * 118, y + Math.sin(a) * 78, p * .8, { rot: a }); }
    }
  },
  over(S, t) {
    const b = t - T0, { ctx } = S;
    if (b < .06 || b > .95) return;
    const k = back(seg(b, .06, .24), 3), gone = inn(seg(b, .78, .95)), y = Math.max(120, groundY(S) - 330);
    ctx.save(); ctx.translate(180, y); ctx.rotate(-.08 + Math.sin(t * 50) * .012); ctx.scale(k * (1 + gone * .6), k * (1 - gone));
    S.spr('cs_kaboom', 0, 0, 1.12);
    const w = 'KABOOM!', size = 60, at = [-124, -83, -42, 2, 46, 95, 134];
    for (const pass of [0, 1, 2]) [...w].forEach((ch, i) => {
      const a = i - 3; ctx.save(); ctx.translate(at[i], a * a * 1.3 - 4 + Math.sin(t * 40 + i * 2) * 2); ctx.rotate(a * .05);
      if (pass === 0) S.text(ch, 0, 4, size, INK, 20); else S.text(ch, 0, 0, size, pass === 1 ? '#ff3d9a' : '#fff', pass === 1 ? 11 : 0, '#ff3d9a');
      ctx.restore();
    });
    ctx.restore();
  }
};

// ---------- 4. crater ----------
// jay_soot with his right arm replaced by a posable one. (hx, hy) = hand, in his own 200x260 space.
function sootJay(S, x, y, k, sx, sy, hx, hy, lids, prop) {
  const { ctx } = S;
  ctx.save(); ctx.translate(x, y); ctx.scale(k * sx, k * sy); ctx.translate(-100, -250);
  ctx.save();
  if (prop) { ctx.beginPath(); ctx.rect(-60, -60, 340, 340); ctx.moveTo(153, 136); ctx.lineTo(260, 136); ctx.lineTo(260, 232); ctx.lineTo(138, 232); ctx.lineTo(138, 160); ctx.closePath(); ctx.clip('evenodd'); }
  S.ext('jay_soot', 100, 250, 1, { ay: 250 / 260 });
  ctx.restore();
  ctx.lineCap = ctx.lineJoin = 'round';
  if (lids > 0) for (const [ex, ey, rx, ry] of [[100, 86, 13, 14], [130, 85, 10.5, 13.5]]) {
    ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, TAU); ctx.clip(); ctx.fillStyle = '#a5653c'; ctx.fillRect(ex - 16, ey - 18, 32, 36 * lids); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ex - rx, ey - ry + 2 * ry * lids * .7); ctx.quadraticCurveTo(ex, ey - ry + 2 * ry * lids, ex + rx, ey - ry + 2 * ry * lids * .7); ctx.stroke();
  }
  if (prop) {
    const ex = 166 + (hx - 170) * .3, ey = 188 + (hy - 150) * .12, a = Math.atan2(hy - ey, hx - ex), wx = hx - Math.cos(a) * 13, wy = hy - Math.sin(a) * 13;
    const arm = (w, col, dx = 0, dy = 0) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(143 + dx, 154 + dy); ctx.quadraticCurveTo(152 + dx, ey + 4 + dy, ex + dx, ey + dy); ctx.lineTo(wx + dx, wy + dy); ctx.stroke(); };
    ctx.strokeStyle = INK; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(139, 160); ctx.lineTo(138, 202); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hx, hy, 17, 0, TAU); ctx.fill(); ctx.fillStyle = '#a5653c'; ctx.beginPath(); ctx.arc(hx, hy, 11.5, 0, TAU); ctx.fill();
    arm(35, INK); arm(24, '#5c4627'); arm(18, '#8a6a33', -2, -2);
    const cx = wx - Math.cos(a) * 3, cy = wy - Math.sin(a) * 3, nx = -Math.sin(a) * 10, ny = Math.cos(a) * 10;
    for (const [w, col] of [[21, INK], [10, '#4b3820']]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(cx - nx, cy - ny); ctx.lineTo(cx + nx, cy + ny); ctx.stroke(); }
    prop(ctx, a);
  }
  ctx.restore();
}
const crater = {
  id: 'crater', dur: 5.9, music: 'none',
  art: ['cs_crater', 'cs_rubble', 'cs_lonedoor', 'cs_letter', 'cs_burrito_bite', 'cs_duck', 'cs_toilet', 'cs_fr_tv', 'cs_fr_plank'], ext: ['jay_soot'],
  cues: [[.7, 'crate_shake'], [1.08, S => { S.sfx('plant'); S.shake(10); dust(S, 306, S.mid + 76, 9, .9); }], [1.62, 'pop'], [1.95, 'whoosh'],
    [2.25, S => { S.sfx('plant'); S.sfx('ripe'); S.shake(4); twinkles(S, 270, S.mid + 10, 8, 60, 1); }],
    [2.86, S => { S.sfx('harvest'); for (let i = 0; i < 9; i++) S.emit('dot', 210, S.mid - 4, { vx: rand(-120, 140), vy: rand(-180, -40), g: 800, s0: rand(.5, 1), life: .6, col: ['#ffd9a0', '#5fd43a', '#ff4545', '#ffd35c'][i % 4], layer: 1 }); }],
    [3.35, 'whoosh'], [4.12, S => { S.sfx('tap'); S.sfx('pop'); S.shake(5); }], [4.66, S => { S.sfx('busted'); S.shake(17); }]],
  tick(S, t, s, dt) {
    s.a = (s.a || 0) - dt; s.b = (s.b || 0) - dt; const g = S.mid;
    if (s.a < 0) { s.a = .3; smoke(S, rand() > .5 ? 40 : 96, g + 66, { s1: rand(.4, .6), life: 1.6 }); }
    if (s.b < 0) { s.b = .16; smoke(S, 176, g - 128, { s0: .1, s1: .26, life: .9, vx: rand(-6, 14) }); }
  },
  draw(S, t) {
    const { ctx } = S, g = S.mid + 6, push = io(seg(t, 1.5, 4.4)), zoom = lerp(1.04, 1.26, push);
    S.cam(zoom, lerp(180, 186, push), lerp(S.H / 2, g + 24, push));
    S.sky(['#1c0c3f', '#4a1f6f', '#b0406f', '#ff8a4a']); S.stars(t, g - 60, .8);
    S.glow(180, g + 20, 300, '255,140,50', .5);
    S.spr('cs_suburb', 180, g + 6, 1, { ay: 1 });
    ctx.fillStyle = '#6b4a3f'; ctx.fillRect(-120, g + 340, 600, 500);
    S.spr('cs_crater', 180, g - 60, 1, { ay: 0 });
    // the front door: last thing standing. Briefly.
    const fall = inn(seg(t, .7, 1.08)), thud = t - 1.08, tilt = lerp(1, -.5, fall) - (thud > 0 ? Math.abs(boing(thud, .16, 3, 8)) * -1 : 0);
    S.spr('cs_lonedoor', 306 + (t > .35 && t < .75 ? Math.sin(t * 60) * 1.6 : 0), g + 26, .86, { ay: .97, sy: Math.abs(tilt) < .06 ? .06 : tilt });
    S.parts(0);
    // Jay
    const land = t - 2.25, slap = t - 4.12, stamp = t - 4.66, k = 1.12, jx = 170, jy = g + 142;
    const munch = t > 2.95 && t < 4.05 ? Math.sin(t * 24) * .012 : 0, sq = boing(land, .12, 3, 7) + boing(slap, .14, 4, 8) + boing(stamp, .12, 4, 8) + boing(thud, .05, 4, 8);
    const blink = [.4, 1.14, 1.36, 2.5, 3.75].reduce((m, a) => Math.max(m, Math.sin(seg(t, a, a + .14) * Math.PI)), 0), chewLid = t > 2.95 && t < 3.6 ? .5 : 0;
    const up = back(seg(t, 1.6, 1.78), 1.8), bite = back(seg(t, 2.62, 2.8), 1.2) * (1 - io(seg(t, 3.05, 3.25)));
    const hx = lerp(lerp(156, 184, up), 158, bite), hy = lerp(lerp(206, 142, up), 118, bite) + (land > 0 ? boing(land, 16, 3, 7) : 0);
    const f = seg(t, 1.92, 2.25), held = f >= 1;
    if (has('jay_soot')) sootJay(S, jx, jy, k, 1 + sq + munch, 1 - sq - munch + Math.sin(t * 3) * .005, hx, hy, Math.max(blink, chewLid), t > 1.6 ? c2 => {
      if (!held) { if (f > 0) S.spr('cs_burrito', lerp(210, hx + 4, f), lerp(-240, hy - 14, inn(f)), .6, { rot: t * 24 }); return; }
      const ang = lerp(-1.12, -Math.PI, bite), r = lerp(26, 8, bite);
      S.spr(t > 2.86 ? 'cs_burrito_bite' : 'cs_burrito', hx + Math.cos(ang) * r, hy + Math.sin(ang) * r, .6, { rot: ang, sy: bite > .5 ? -1 : 1 });
      // fingers wrap round the foil
      const dx = Math.cos(ang), dy = Math.sin(ang);
      for (const [w, col] of [[12, INK], [6.5, '#b8744a']]) { c2.strokeStyle = col; c2.lineWidth = w; c2.beginPath(); for (const o of [-9, 0, 9]) { const x = hx + dx * o, y = hy + dy * o; c2.moveTo(x - dy * 13, y + dx * 13); c2.lineTo(x + dy * 1, y - dx * 1); } c2.stroke(); }
    } : null);
    else S.jay('jay_sad', jx, jy, k, { sx: 1 + sq, sy: 1 - sq });
    S.spr('cs_rubble', 176, jy + 30, .98, { ay: 1 });
    // what used to be a living room
    S.spr('cs_duck', 60, g + 172, .62, { rot: -.12 });
    S.spr('cs_fr_plank', 176, g + 236, .9, { rot: .12 });
    S.spr('cs_toilet', 288, g + 262, .74, { rot: .16 });
    S.spr('cs_fr_tv', 76, g + 288, .9, { rot: -.22 });
    S.parts(1);
    // insurance letter
    if (t > 3.3) {
      const f2 = seg(t, 3.3, 4.12), stuck = f2 >= 1, fx = jx + 14, fy = jy - 180;
      const x = stuck ? fx : fx + Math.sin(f2 * 9) * 90 * (1 - f2), y = lerp(g - 420, fy, f2 * f2 * .5 + f2 * .5), rot = stuck ? -.07 + boing(slap, .2, 4, 7) : Math.cos(f2 * 9) * .5 * (1 - f2 * .6);
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const z = stuck ? 1 + spring(slap, 3, 8) * .16 : lerp(.8, .95, f2); ctx.scale(z, z * (stuck ? 1 : .75 + .25 * Math.sin(f2 * 14)));
      S.spr('cs_letter', 0, 0, .95);
      if (t > 4.56) {
        const q = seg(t, 4.56, 4.66), zz = lerp(3, 1.06, inn(q)); ctx.rotate(-.2); ctx.scale(zz, zz); ctx.globalAlpha = q;
        ctx.fillStyle = 'rgba(255,253,242,.92)'; ctx.strokeStyle = '#e5203c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-70, -23, 140, 46, 8); ctx.fill(); ctx.stroke();
        S.text('DENIED', 0, 2, 37, '#e5203c', 0);
      }
      ctx.restore();
    }
  },
  over(S, t) { if (t > 5.35) { const k = seg(t, 5.35, 5.88); S.iris(184, S.H / 2 - 72, lerp(S.H * .75, 0, k < .5 ? out(k * 2) * .84 : .84 + inn((k - .5) * 2) * .16)); } }
};

// ---------- 5. new place ----------
function alleySet(S, t, F, { dawn = 0, washing = true } = {}) {
  const { ctx } = S;
  ctx.fillStyle = '#6a3568'; ctx.fillRect(-120, -80, 284, F); ctx.fillStyle = '#573068'; ctx.fillRect(300, -80, 240, F);
  S.spr('cs_alley', 180, F, 1, { ay: 566 / 700 });
  if (dawn > 0) {
    // the slot of sky between the walls turns to morning
    ctx.save(); ctx.globalAlpha = dawn; ctx.beginPath(); ctx.rect(107, -200, 146, F + 194); ctx.clip();
    const g = ctx.createLinearGradient(0, F - 520, 0, F); g.addColorStop(0, '#ff5f8f'); g.addColorStop(.5, '#ff9a3a'); g.addColorStop(1, '#ffe27a'); ctx.fillStyle = g; ctx.fillRect(100, -200, 160, F + 200);
    const sy = F - 90 - dawn * 150; S.rays(180, sy, 700, 14, t * .2, '#fff3b0', .5); S.glow(180, sy, 170, '255,250,200', .9); S.spr('cs_sun', 180, sy, .62); ctx.restore();
  }
  if (washing) S.spr('cs_laundry', 200, F, 1, { ay: 566 / 700 });
  S.spr('cs_alleyfloor', 180, F + 14, 1, { ay: 0 });
  ctx.fillStyle = '#594a80'; ctx.fillRect(-120, F + 430, 600, 300);
  ctx.save(); ctx.globalAlpha = .24 * (1 - dawn); ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.moveTo(96, F - 280); ctx.lineTo(134, F - 280); ctx.lineTo(214, F + 60); ctx.lineTo(16, F + 60); ctx.fill(); ctx.restore();
  // somebody already lives here
  S.spr('cs_trashcan', 22, F + 26, .86, { ay: 1 });
}
function boxAt(S, x, y, k, sx, sy, inside) {
  const { ctx } = S;
  ctx.save(); ctx.translate(x, y); ctx.scale(k * sx, k * sy); ctx.translate(-130, -186);
  S.spr('cs_boxback', 0, 0, 1, { ax: 0, ay: 0 }); inside?.(ctx); S.spr('cs_boxfront', 0, 0, 1, { ax: 0, ay: 0 }); ctx.restore();
}
const alley = {
  id: 'alley', dur: 4.15, music: 'moody',
  art: ['cs_alley', 'cs_laundry', 'cs_alleyfloor', 'cs_trashcan', 'cs_trashlid', 'cs_cat', 'cs_boxback', 'cs_boxfront', 'cs_boxflap'], ext: ['jay_sad'],
  cues: [[0, 'rain'], [.35, 'pop'], [.8, 'tap'], [1.1, 'tap'], [1.4, 'tap'], [1.62, 'whoosh'], [1.95, S => { S.sfx('hide'); S.shake(5); }], [2.45, 'crate_shake'], [2.72, S => { S.sfx('plant'); S.shake(8); dust(S, 160, S.mid + 226, 8, 1); }], [2.85, 'pop'], [3.35, 'sad']],
  draw(S, t) {
    const { ctx } = S, F = S.mid + 92, by = F + 108, BX = 160;
    S.cam(1.02 + t * .012, 180, S.H / 2);
    alleySet(S, t, F, { washing: false });
    S.splashes(t, F + 10, S.H + 20, .9);
    const peek = back(seg(t, 1.2, 1.4), 1.6) * (1 - seg(t, 1.95, 2.02));
    if (peek > 0) { S.spr('cs_cat', 22, F - 72 - peek * 14, .9 * Math.min(1, peek + .3)); S.spr('cs_trashcan', 22, F + 26, .86, { ay: 1 }); }
    S.spr('cs_trashlid', 22, F - 70 - peek * 34, .86, { ay: 1, rot: peek * -.14 });
    const inBox = t > 1.95, j = boing(t - 1.95, .16, 4, 6) + boing(t - 2.72, .06, 4, 8);
    const wob = t > 2.05 && t < 2.6 ? Math.sin(t * 44) * .02 : 0;
    boxAt(S, BX, by, 1.12, 1 + j + wob, 1 - j, () => {
      if (!inBox) return;
      // just eyes in the dark
      const up = out(seg(t, 2.05, 2.25)), bl = (t > 3.0 && t < 3.1) || (t > 3.42 && t < 3.52) ? .12 : 1, look = t > 3.1 ? 0 : t > 2.75 ? 5 : -3;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
      for (const ex of [108, 146]) { ctx.beginPath(); ctx.ellipse(ex, 116, 15 * up, 17 * up * bl, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      if (up > .5 && bl === 1) { ctx.fillStyle = INK; for (const ex of [108, 146]) { ctx.beginPath(); ctx.arc(ex + 2, 116 + look, 7.5, 0, TAU); ctx.fill(); } ctx.fillStyle = '#fff'; for (const ex of [108, 146]) { ctx.beginPath(); ctx.arc(ex - 1, 113 + look, 2.6, 0, TAU); ctx.fill(); } }
    });
    // Jay trudges in and dives
    if (t < 1.98) {
      const walk = seg(t, .1, 1.5), hop = Math.abs(Math.sin(walk * Math.PI * 4)), d = seg(t, 1.6, 1.96), crouch = seg(t, 1.45, 1.58) * (1 - seg(t, 1.6, 1.68));
      const x = lerp(lerp(420, 296, walk), 168, d), y = lerp(by + 14, by - 40, d) - hop * 9 - Math.sin(d * Math.PI) * 60;
      S.jay('jay_sad', x, y, lerp(.86, .3, inn(d)), { flip: true, rot: -d * 1.5 + Math.sin(walk * Math.PI * 4) * .05, sx: 1 + crouch * .16, sy: 1 - crouch * .2 });
    }
    // the front door gives up
    const f = seg(t, 2.5, 2.72), hang = Math.sin(t * 3) * .02 + (t > 2.3 && t < 2.5 ? Math.sin(t * 60) * .05 : 0);
    const topY = by - 168 * 1.12;
    if (f <= 0) S.spr('cs_boxflap', BX, topY + 6, 1.0, { ay: .03, sy: -.46, rot: hang });
    else S.spr('cs_boxflap', BX, lerp(topY - 40, by + 34, inn(f)), 1.02, { sy: lerp(.46, .5, f), rot: f < 1 ? f * 3.3 : .16 + boing(t - 2.72, .06, 4, 8) });
    S.parts(0);
    S.rain(t, 1);
    ctx.globalAlpha = .1; S.fill('#2a4cff'); ctx.globalAlpha = 1;
  },
  over(S, t) {
    const y = Math.max(96, S.mid - 262);
    S.caption('NEW PLACE.', y, 50, t - .35, { gap: .04 });
    S.caption('OPEN CONCEPT.', y + 54, 46, t - 2.8, { gap: .028, tilt: .02, fill: '#ffd21f' });
    if (t < .4) S.iris(180, S.mid + 100, inn(seg(t, 0, .4)) * S.H * .8);
  }
};

// ---------- 6. one seed ----------
const P = { lint: .35, button: .95, seed: 1.75, cuts: 2.75, toss: 4.25, land: 4.62, sprout: 5.15 };
const CUTS = [[0, 'seed'], [.36, 'can'], [.7, 'seed'], [.94, 'can'], [1.14, 'jay'], [1.5, null]];
const canTop = (S, x, y, k, t) => {      // can with its rim centre at (x, y)
  if (has('pot_p1')) S.ext('pot_p1', x, y, k * 1.02, { ay: 6 / 70 }); else S.spr('cs_can', x, y, k * .86, { ay: .15 });
};
const pockets = {
  id: 'pockets', dur: 6.9, music: 'moody',
  art: ['cs_lint', 'cs_button', 'cs_seed', 'cs_can', 'cs_crate', 'cs_sun'], ext: ['jay_sad', 'jay_idle', 'jay_shock', 'jay_cheer', 'pot_p1', 'p1_1', 'p1_2'],
  cues: [[0, 'rain'], [P.lint, 'pop'], [P.button, 'pop'], [P.button + .55, 'sad'], [P.seed, S => { S.sfx('rare'); twinkles(S, 180, S.mid - 130, 10, 90, 1); }],
    [P.cuts, 'tap'], [P.cuts + .36, 'tap'], [P.cuts + .7, 'tap'], [P.cuts + .94, 'tap'], [P.cuts + 1.14, 'discover'], [P.toss, 'whoosh'], [P.land, S => { S.sfx('plant'); for (let i = 0; i < 9; i++) S.emit('dot', 272, S.mid + 78, { vx: rand(-110, 110), vy: rand(-230, -90), g: 800, s0: rand(.5, 1), life: .6, col: '#7a4a3a', layer: 1 }); }],
    [P.sprout, S => { S.sfx('grow'); S.sfx('ripe'); S.music('cutscene'); S.shake(5); S.flash(.35, '#fff3b0'); twinkles(S, 272, S.mid + 30, 8, 110, 1); }], [P.sprout + .75, S => { S.sfx('pop'); S.sfx('unlock'); twinkles(S, 272, S.mid + 30, 8, 80, 1); }]],
  tick(S, t, s, dt) { if (t > P.sprout) { s.a = (s.a || 0) - dt; if (s.a < 0) { s.a = .12; twinkles(S, 272, S.mid + 20, 1, 100, 1); } } },
  draw(S, t) {
    const { ctx } = S, F = S.mid + 92, g = S.mid + 190, sun = out(seg(t, P.sprout, P.sprout + .7)), wet = 1 - sun;
    const zoom = 1 + io(seg(t, P.toss - .05, P.toss + .5)) * .1;
    S.cam(zoom, lerp(180, 190, seg(zoom, 1, 1.1)), lerp(S.H / 2, S.mid + 30, seg(zoom, 1, 1.1)));
    ctx.save(); ctx.translate(180, F); ctx.scale(1.16, 1.16); ctx.translate(-180, -F); alleySet(S, t, F, { dawn: sun }); ctx.restore();
    if (sun > 0) { ctx.globalAlpha = sun * .34; ctx.fillStyle = '#ff6a4a'; ctx.fillRect(-120, -80, 600, S.H + 160); ctx.globalAlpha = 1; }
    S.splashes(t, F + 10, S.H + 20, wet * .9);
    boxAt(S, 96, F + 52, 1.16, 1, 1);
    if (sun > 0) {
      ctx.save(); ctx.globalAlpha = sun * .3; ctx.fillStyle = '#ffd35c';
      for (let i = 0; i < 4; i++) { const a = i * 58 - 60 + Math.sin(t * .8 + i) * 8; ctx.beginPath(); ctx.moveTo(150 + i * 26, -60); ctx.lineTo(172 + i * 26, -60); ctx.lineTo(210 + a * 1.9, S.H + 40); ctx.lineTo(130 + a * 1.9, S.H + 40); ctx.fill(); }
      ctx.restore(); 
    }
    // crate + can
    const land = t - P.land, up = t - P.sprout, cj = boing(land, .16, 4, 7) + boing(up, .12, 4, 6), cx = 272, cy = S.mid + 86;
    S.spr('cs_crate', cx + 4, g + 26, .8, { ay: 1 });
    if (up > 0) S.glow(cx, cy - 30, 120, '190,255,120', .7);
    ctx.save(); ctx.translate(cx, g - 58); ctx.scale(1 + cj, 1 - cj); ctx.translate(-cx, -(g - 58));
    if (up > 0) {
      const big = up > .75 && has('p1_2'), v = big ? up - .75 : up, k = big ? 1 : back(seg(up, 0, .28), 3.5), id = big ? 'p1_2' : 'p1_1';
      const rootY = cy + 6;
      if (!has(id)) { ctx.save(); ctx.translate(cx, rootY); ctx.scale(k, k); ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.stroke(); ctx.strokeStyle = '#5fd43a'; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
      else S.ext(id, cx, rootY, k * 1.1, { ay: 136 / 140, rot: Math.sin(t * 5) * .05, sx: 1 - boing(v, .25, 3, 5), sy: 1 + boing(v, .4, 3, 5) });
    }
    canTop(S, cx, cy, .95, t);
    ctx.restore();
    if (t > P.seed && t < P.toss) { const k = out(seg(t, P.seed, P.seed + .3)); S.rays(180, S.mid - 130, 900, 12, t * .9, '#ffe27a', .38 * k); S.glow(180, S.mid - 130, 150, '220,255,130', .9 * k); }
    // Jay
    const pats = t < P.seed - .1 ? Math.sin(t * 26) * .02 * (t % .6 < .3 ? 1 : 0) : 0, joy = up > 0 ? Math.abs(Math.sin(up * 8)) * 16 : 0;
    const pose = up > 0 ? 'jay_cheer' : t > P.toss ? 'jay_idle' : t > P.seed ? 'jay_shock' : 'jay_sad', st = t - (up > 0 ? P.sprout : P.seed), jq = boing(st, .14, 3, 6);
    const lean = t > P.toss && up < 0 ? .1 * seg(t, P.toss, P.toss + .2) : 0;
    S.jay(pose, 112, g + 22 - joy, 1.06, { sx: 1 + pats + jq, sy: 1 - pats - jq, rot: lean });
    // pocket contents
    const px = 128, py = g - 66;
    const junk = (id, at, label, col) => {
      const q = t - at; if (q < 0 || q > .95) return;
      const k = out(seg(q, 0, .22)), drop = inn(seg(q, .62, .95)), x = lerp(px, 236, k) + drop * 26, y = lerp(py, S.mid - 72, k) - Math.sin(k * Math.PI) * 26 + drop * 330;
      S.spr(id, x, y, back(seg(q, 0, .22), 2.4) * 1.2, { rot: q * 1.6 + drop * 5 });
      if (q < .68) { const z = back(seg(q, .1, .26), 2.4); ctx.save(); ctx.translate(x + 2, y - 58); ctx.rotate(-.06); ctx.scale(z, z); S.text(label, 0, 0, 34, col); ctx.restore(); }
    };
    S.parts(0);
    junk('cs_lint', P.lint, 'LINT.', '#e6d9ff'); junk('cs_button', P.button, 'BUTTON.', '#7feaff');
    if (t > P.seed && t < P.land) {
      const q = t - P.seed, k = back(seg(q, 0, .35), 1.6), th = seg(t, P.toss, P.land), hx = 180, hy = S.mid - 130;
      const x = th > 0 ? lerp(hx, cx, th) : lerp(px, hx, k), y = th > 0 ? lerp(hy, cy, th * th) - Math.sin(th * Math.PI) * 70 : lerp(py, hy, k) + Math.sin(t * 5) * 5;
      const z = lerp(.95 * k, .34, th);
      S.spr('cs_seed', x, y, z, { rot: th * 12 + Math.sin(t * 4) * .1 });
    }
    S.parts(1);
    S.rain(t, wet);
    ctx.globalAlpha = .1 * wet; S.fill('#2a4cff'); ctx.globalAlpha = 1;
  },
  over(S, t) {
    // seed? can. seed? can. ...oh.
    const q = t - P.cuts;
    if (q < 0 || q >= 1.5) return;
    const { ctx } = S; let i = 0; while (CUTS[i + 1][0] <= q) i++;
    const [at, what] = CUTS[i], a = q - at, z = 1 + .24 * Math.exp(-a * 16), cx = 180, cy = S.H * .48;
    const [bg, ray] = what === 'seed' ? ['#ff3d9a', '#ff78b8'] : what === 'can' ? ['#1fb4e8', '#6fdcff'] : ['#ffc21a', '#ffe27a'];
    S.fill(bg); S.rays(cx, cy, 700, 14, t * .5 + i, ray, 1);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(z, z);
    if (what === 'seed') { S.glow(0, 0, 190, '255,255,200', .8); S.spr('cs_seed', 0, 0, 2.5, { rot: Math.sin(t * 22) * .05 }); }
    else if (what === 'can') { if (has('pot_p1')) S.ext('pot_p1', 14, 0, 2.7, { rot: -.05 }); else S.spr('cs_can', 0, 0, 2.1, { rot: -.05 }); }
    else {
      S.jay('jay_idle', -6, 440, 2.5, { sy: 1 + boing(a, .06, 4, 6) });
      const b = back(seg(a, .05, .22), 3); S.text('!', 128, -170, 110 * Math.max(.01, b), '#ff4545', 24 * b);
    }
    ctx.restore();
  }
};

// ---------- 7. logo ----------
const SLAM = 1.75;
const finale = {
  id: 'logo', dur: 4.6, music: 'cutscene',
  art: ['cs_skydawn', 'cs_street', 'cs_sun', 'cs_crate', 'cs_twinkle'], ext: ['logo', 'jay_cheer', 'jay_idle', 'pot_p1', 'p1_1', 'p1_2', 'fx_bill', 'fx_leaf', 'fx_coin'],
  cues: [[.15, 'pop'], [.6, 'pop'], [SLAM - .2, 'whoosh'], [SLAM, S => {
    const y = logoY(S); S.sfx('explosion', { vol: .5 }); S.sfx('milestone'); S.shake(20); S.flash(.8); dust(S, 180, y + 40, 12, 1.7);
    for (let i = 0; i < 34; i++) { const a = -Math.PI * rand(.02, .98), v = rand(260, 620); S.emit(has('fx_bill') ? ['fx_bill', 'fx_leaf', 'fx_bill', 'fx_coin'][i % 4] : 'cs_twinkle', 180, y, { vx: Math.cos(a) * v * .7, vy: Math.sin(a) * v, g: 520, drag: .7, rot: rand(6), vr: rand(-7, 7), s0: .3, s1: rand(.36, .6), life: rand(1.5, 2.6) }); }
  }], [SLAM + .5, 'cash_big']],
  tick(S, t, s, dt) { if (t > SLAM) { s.a = (s.a || 0) - dt; if (s.a < 0) { s.a = .16; twinkles(S, 180, logoY(S), 1, 190, 1); } } },
  draw(S, t) {
    const { ctx } = S, g = S.mid + 210, rise = out(seg(t, 0, 1.3)), hit = t - SLAM;
    S.cam(1 + (hit > 0 ? .05 * spring(hit, 2, 6) : 0), 180, S.H / 2);
    S.sky(['#ff5f8f', '#ff8a2b', '#ffd35c', '#fff0b0']);
    const sy = g - 70 - rise * 210;
    S.rays(180, sy, 900, 18, t * .16, '#fff7c9', .5); S.glow(180, sy, 260, '255,250,200', .9);
    S.spr('cs_sun', 180, sy, 1.05);
    S.spr('cs_skydawn', 180, g + 6, 1, { ay: 1 });
    S.spr('cs_street', 180, g - 8, 1, { ay: 0 }); ctx.fillStyle = '#6b3f74'; ctx.fillRect(-120, g + 240, 600, 300);
    S.parts(0);
    const jump = hit > 0 ? Math.abs(Math.sin(hit * 7)) * 20 * Math.exp(-hit * .35) : 0, cj = boing(hit, .14, 4, 6);
    S.jay(hit > 0 ? 'jay_cheer' : 'jay_idle', 118, g + 62 - jump, .92, { sx: 1 - jump * .002, sy: 1 + jump * .003 });
    ctx.save(); ctx.translate(248, g + 66); ctx.scale(1 + cj, 1 - cj);
    S.spr('cs_crate', 0, 0, .7, { ay: 1 });
    const id = has('p1_2') ? 'p1_2' : 'p1_1'; S.glow(0, -150, 90, '200,255,130', .7); S.ext(id, 0, -116, .95, { ay: 136 / 140, rot: Math.sin(t * 3) * .05 });
    canTop(S, 0, -122, .92, t);
    ctx.restore();
    // logo comes at the lens, then hits the wall
    const k = seg(t, SLAM - .22, SLAM), y = logoY(S);
    if (k > 0) {
      const z = lerp(5, 1, inn(k)) * (1 + (hit > 0 ? -.12 * spring(hit, 3, 6) : 0) + Math.sin(t * 2.4) * .008), w = boing(hit, .1, 3, 5);
      ctx.save(); ctx.globalAlpha = clamp(k * 2); ctx.translate(180, y); ctx.scale(z * (1 + w), z * (1 - w));
      if (has('logo')) { ctx.rotate(boing(hit, .05, 3, 4)); S.ext('logo', 0, 0, .57); }
      else { S.text('STOOP', 0, -40, 92, '#ffc21a'); S.text('EMPIRE', 0, 42, 84, '#ff3d9a'); }
      ctx.restore();
    }
    S.parts(1);
  },
  over(S, t) {
    const y = logoY(S), up = t < SLAM - .1;
    if (up) { S.caption('EVERY EMPIRE', y - 26, 46, t - .15, { gap: .025, hold: SLAM - .5 }); S.caption('STARTS SOMEWHERE.', y + 28, 40, t - .55, { gap: .02, hold: SLAM - .9, tilt: -.02, fill: '#ffd21f' }); }
    const e = seg(t, 4.35, 4.6); if (e > 0) { S.ctx.globalAlpha = e; S.fill('#120822'); S.ctx.globalAlpha = 1; }
  }
};
const logoY = S => Math.max(150, S.mid - 190);

// ---------- skip town ----------
function rotor(ctx, x, y, k, t) {
  ctx.save(); ctx.translate(x, y); const w = Math.cos(t * 40) * 120 * k; ctx.strokeStyle = INK; ctx.lineWidth = 10 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(w, 0); ctx.stroke(); ctx.strokeStyle = '#c8d0e6'; ctx.lineWidth = 4 * k; ctx.stroke();
  ctx.globalAlpha = .28; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 120 * k, 9 * k, 0, 0, TAU); ctx.fill(); ctx.restore();
}
function chopper(S, x, y, k, t, flip) {
  const { ctx } = S; ctx.save(); ctx.translate(x, y + Math.sin(t * 5 + x) * 4); ctx.rotate(Math.sin(t * 2.3) * .05); if (flip) ctx.scale(-1, 1);
  S.spr('cs_heli', 0, 0, k); rotor(ctx, -21 * k, -58 * k, k, t); ctx.restore();
}
function beam(S, x, y, tx, ty, w, a = .34) {
  const { ctx } = S; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff6b8'; ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.lineTo(tx + w, ty); ctx.lineTo(tx - w, ty); ctx.fill(); ctx.beginPath(); ctx.ellipse(tx, ty, w, w * .26, 0, 0, TAU); ctx.fill(); ctx.restore();
}
function movingBox(S, x, y, k, t, o = {}) {
  if (has('jay_hide')) S.jay('jay_hide', x, y, k, o);
  else boxAt(S, x, y, k * .7, o.sx ?? 1, o.sy ?? 1);
}
const raid = {
  id: 'raid', dur: 3.2, music: 'cop',
  art: ['cs_alley', 'cs_laundry', 'cs_alleyfloor', 'cs_trashcan', 'cs_heli', 'cs_boxback', 'cs_boxfront', 'cs_twinkle', 'cs_puff_dust'], ext: ['jay_shock', 'jay_hide', 'home_box'],
  cues: [[.05, 'cop_warn'], [.35, 'whoosh'], [.75, 'pop'], [1.15, S => { S.sfx('hide'); S.shake(6); dust(S, 214, S.mid + 214, 7, .8); }], [1.75, 'tap'], [1.95, 'tap'], [2.15, 'tap'], [2.35, 'tap'], [2.55, 'whoosh']],
  draw(S, t) {
    const { ctx } = S, F = S.mid + 92, y = F + 118, red = floor(t * 5) % 2;
    S.cam(1.03, 180, S.H / 2);
    alleySet(S, t, F);
    ctx.globalAlpha = .26; S.fill(red ? '#ff2a4a' : '#2a5cff'); ctx.globalAlpha = 1;
    if (has('home_box')) S.ext('home_box', 110, F + 50, 1.02, { ay: 214 / 220 }); else boxAt(S, 100, F + 50, 1, 1, 1);
    const hid = t > 1.15, run = Math.max(0, t - 1.6), x = 214 + (run < .95 ? run * 62 + Math.sin(run * 30) * 2 : 59 + (run - .95) ** 2 * 900);
    const cover = .5 + .5 * Math.sin(t * 3), h1 = out(seg(t, .1, .8)), h2 = out(seg(t, .4, 1.1)), top = S.mid - 250;
    const ax = lerp(-160, 92, h1), ay = Math.max(112, top + 40), bx = lerp(540, 272, h2), by = Math.max(196, top + 128);
    beam(S, ax + 41, ay + 26, lerp(40, 190, cover), y - 6, 62); beam(S, bx - 36, by + 24, t > .8 && t < 1.7 ? 214 : lerp(320, 120, cover), y + 2, 54);
    if (!hid) S.jay('jay_shock', 214, y - Math.abs(boing(t - .75, 26, 3, 5)), .84, { sx: 1 - boing(t - .75, .12, 3, 6), sy: 1 + boing(t - .75, .14, 3, 6) });
    if (t > .95) { const f = inn(seg(t, .95, 1.15)), j = boing(t - 1.15, .2, 4, 7), step = run > 0 ? Math.abs(Math.sin(run * 15)) : 0; movingBox(S, x, lerp(-60, y, f) - step * 8, .92, t, { sx: 1 + j, sy: 1 - j + step * .04, rot: run > 0 ? Math.sin(run * 15) * .06 : 0 }); }
    S.parts(0);
    chopper(S, ax, ay, .62, t, true); chopper(S, bx, by, .54, t + 1, false);
    if (!hid && t > .75) { const z = back(seg(t, .75, .9), 3); S.text('!', 222, y - 262, 62 * Math.max(.01, z), '#ff4545', 16 * z); }
  }
};
const highway = {
  id: 'highway', dur: 4.1, music: 'cop',
  art: ['cs_skynight', 'cs_barrier', 'cs_car', 'cs_sign', 'cs_moon', 'cs_heli'], ext: ['jay_hide', 'jay_cheer'],
  cues: [[.1, 'whoosh'], [.75, 'whoosh'], [1.3, 'whoosh'], [2.55, S => { S.sfx('pop'); }], [2.9, S => { S.sfx('milestone'); S.shake(8); }], [3.05, 'unlock']],
  tick(S, t, s, dt) {
    s.v = 330 * (1 - io(seg(t, 1.9, 2.55))); s.d = (s.d || 0) + s.v * dt; s.a = (s.a || 0) - dt;
    if (s.a < 0 && s.v > 60) { s.a = .15; S.emit('cs_puff_dust', 112, S.mid + 232, { vx: -rand(120, 220), vy: rand(-40, -10), s0: .12, s1: .34, life: .5 }); }
  },
  draw(S, t, s) {
    const { ctx } = S, R = S.mid + 120, d = s.d || 0, y = R + 116;
    S.cam(1.02, 180, S.H / 2);
    S.sky(['#120834', '#2f1a68', '#7a3a9a', '#ff7f8a']); S.stars(t, R - 200);
    S.glow(62, R - 392, 110, '255,227,170', .35); S.spr('cs_moon', 62, R - 392, .8);
    for (let i = 0; i < 2; i++) S.spr('cs_skynight', 180 - (d * .12) % 540 + i * 540, R + 4, 1, { ay: 1 });
    // chopper loses the scent
    const lost = seg(t, .4, 2.2), hx = lerp(270, -190, io(lost)), hy = R - 250 + Math.sin(t * 2) * 8;
    if (lost < 1) { beam(S, hx - 37, hy + 24, hx + lerp(10, 60, Math.sin(t * 4)), y, 56, .3); }
    ctx.fillStyle = '#3a2d5c'; ctx.fillRect(-120, R, 600, S.H); ctx.fillStyle = '#5b4a86'; ctx.fillRect(-120, R, 600, 14); ctx.fillStyle = INK; ctx.fillRect(-120, R - 3, 600, 5);
    for (let i = -1; i < 4; i++) S.spr('cs_barrier', i * 240 - d % 240, R + 6, 1, { ax: 0, ay: 1 });
    ctx.fillStyle = '#ffd35c'; for (let i = -1; i < 6; i++) ctx.fillRect(i * 110 - (d * 1.15) % 110, R + 160, 62, 10);
    ctx.fillStyle = '#5b4a86'; ctx.fillRect(-120, S.mid + 372, 600, 10);
    // sign rolls in with the road
    const sx = 180 + (S.signD ??= 0) + Math.max(0, SIGN_AT - d), sw = boing(t - 2.9, .05, 3, 5);
    if (sx < 560) {
      ctx.save(); ctx.translate(sx + 6, R + 18); ctx.scale(1 + sw, 1 - sw); S.spr('cs_sign', 0, 0, 1.04, { ay: 1 });
      const lit = t > 2.9 ? 1 : .0; ctx.translate(0, -242); if (lit) S.glow(0, 0, 210, '255,250,190', .28);
      S.text('NEW CITY,', 0, -28, 50, '#fff', 0); S.text('WHO DIS', 0, 26, 50, '#ffd21f', 0); ctx.restore();
    }
    if (lost < 1) chopper(S, hx, hy, .56, t, false);
    // traffic
    const c1 = seg(t, .6, 1.25); if (c1 > 0 && c1 < 1) { S.spr('cs_car', lerp(560, -160, c1), R + 74, .92, { ay: 1, flip: true, rot: Math.sin(t * 40) * .01 }); }
    // the box
    const st = s.v > 30 ? Math.abs(Math.sin(t * 15)) : 0, pop = t > 2.55, bx = 124, up = back(seg(t, 2.55, 2.75), 2.2);
    S.parts(0);
    if (!pop) movingBox(S, bx, y - st * 9, .98, t, { rot: s.v > 30 ? .05 + Math.sin(t * 15) * .05 : 0, sy: 1 + st * .05 });
    else { S.jay('jay_cheer', bx, y - Math.abs(Math.sin((t - 2.55) * 7)) * 18, .9 * up, { sy: 1 + boing(t - 2.55, .16, 3, 6) }); const q = t - 2.55; if (q < 1) movingBox(S, bx - q * 160, y - q * 1300, .9, t, { rot: -q * 7 }); }
    const c2 = seg(t, 1.1, 1.8); if (c2 > 0 && c2 < 1) S.spr('cs_car', lerp(-190, 560, c2), S.mid + 350, 1.25, { ay: 1, rot: Math.sin(t * 40) * .01 });
  },
  over(S, t) { const e = seg(t, 3.85, 4.1); if (e > 0) { S.ctx.globalAlpha = e; S.fill('#120822'); S.ctx.globalAlpha = 1; } }
};
const SIGN_AT = 330 * 2.2;

export const playIntro = (container, opts = {}) => play(container, [tuesday, micro, boom, crater, alley, pockets, finale], opts, 1.08);
export const playSkipTown = (container, opts = {}) => play(container, [raid, highway], opts);

// Building blocks for the story scenes in js/story/*.js
export { play, clamp, lerp, seg, inn, out, io, back, spring, boing, rand, noise, stick, suburb, sootJay, alleySet, boxAt, rotor, chopper, beam, movingBox, bolts, INK, CREAM, FONT, NIGHT, TAU };
