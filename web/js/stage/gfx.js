// Drawing primitives for the stage: final-size sprite cache, glyph-atlas text, procedural textures, camera.
import { get, has, load, native, bitmap } from '../sprites.js';
import { RANT, GRAB } from './moves.js';

export const INK = '#1d1030';
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, k) => a + (b - a) * k;
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const outBack = k => { const c = 1.9, q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; };
export const outCubic = k => 1 - (1 - k) ** 3;
// Damped spring around zero. kick() it, step() it, read .x
export class Spring {
  constructor(k = 420, c = 17) { this.k = k; this.c = c; this.x = 0; this.v = 0; }
  kick(v) { this.v += v; }
  step(dt) { for (let n = Math.ceil(dt / .017), h = dt / n; n-- > 0;) { // small steps: stiff springs blow up on slow frames
      this.v += (-this.k * this.x - this.c * this.v) * h; this.x += this.v * h; } }
}

const STYLES = {
  white: ['#ffffff', '#cfc4ea', INK], cream: ['#fff3d6', '#f2d9a4', INK], cash: ['#b6ff6b', '#4fd13e', INK], gold: ['#fff08a', '#ffb012', INK],
  pink: ['#ff9be0', '#ff3d9a', INK], red: ['#ff8a6b', '#ff2f3f', INK], cyan: ['#c2f7ff', '#35b8ff', INK], violet: ['#e2b8ff', '#a45bff', INK], dim: ['#c9b8e6', '#a992cf', INK]
};

export function createGfx(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const G = { ctx, dpr: 1, res: 1, W: 1, H: 1, cx: 0, cy: 0, cz: 1, busy: 0, start: performance.now() };

  // ---- sprites ----------------------------------------------------------------------------------
  let cache = new Map(), ready = [];
  function request(id, res) {
    const s = get(id), e = { id, w: s.w, h: s.h, res, bmp: null, dead: false };
    G.busy++;
    load(id).then(paint => ready.push(e, paint), () => { e.dead = true; G.busy--; console.error('stage sprite failed: ' + id); });
    return e;
  }
  // Rasterising costs a few ms, so only a couple happen per frame once the game is running.
  G.pump = n => {
    while (n-- > 0 && ready.length) {
      const e = ready.shift(), paint = ready.shift(), c = document.createElement('canvas'), r = Math.min(e.res, native(e.id));
      c.width = Math.ceil(e.w * r); c.height = Math.ceil(e.h * r);
      paint(c.getContext('2d'), c.width, c.height); e.bmp = c; G.busy--;
    }
  };
  G.has = has;
  // Entry for sprite `id` rasterised for `scale` css px per unit. Null until decoded. A folded-away grow room asks with a size below zero: that must not leave an empty picture behind.
  G.spr = (id, scale) => {
    let list = cache.get(id);
    if (!list) { if (!has(id)) return null; cache.set(id, list = []); }
    const want = scale * G.res > .1 ? scale * G.res : .1, step = 1.1 ** Math.ceil(Math.log(want) / .0953); let best = null, any = null;
    for (let i = 0; i < list.length; i++) {
      const e = list[i]; if (e.res < want * .93) { if (e.bmp) any = e; continue; }
      if (e.res > want * 1.7) { if (e.bmp) any = e; continue; }
      best = e; break;
    }
    if (!best) list.push(best = request(id, Math.max(.1, step)));
    if (best.bmp) return best;
    if (any) return any;
    if (performance.now() - G.start < 4000) { const b = bitmap(id, .1); if (b) { best.tmp ||= { w: best.w, h: best.h, bmp: b }; return best.tmp; } }
    return null;
  };
  G.warm = (ids, scale) => { for (const id of ids) G.spr(id, scale); };
  G.forget = id => cache.delete(id);
  // Painted area of a character sprite in its own units { top, left, right }, measured once from the bitmap. Heads differ in height a lot.
  const boxes = new Map(), full = { top: 6, left: 20, right: 180 };
  G.box = id => {
    let b = boxes.get(id); if (b) return b; const e = cache.get(id)?.find(x => x.bmp); if (!e) return full;
    const w = 50, h = Math.round(50 * e.h / e.w), c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(e.bmp, 0, 0, w, h); const d = k.getImageData(0, 0, w, h).data;
    let top = h, l = w, r = 0; for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 90) { n++; if (x < l) l = x; if (x > r) r = x; } if (n > 2 && y < top) top = y; }
    boxes.set(id, b = { top: top * e.h / h, left: l * e.w / w, right: (r + 1) * e.w / w }); return b;
  };
  // Darker copy of a sprite for people standing further back.
  G.back = e => !e?.res ? e : G.tex('back' + e.id + e.res.toFixed(2), e.w, e.h, (k, w, h) => { k.drawImage(e.bmp, 0, 0, w, h); k.globalCompositeOperation = 'source-atop'; k.fillStyle = '#2a145080'; k.fillRect(0, 0, w, h); }, e.res * .7);
  G.flush = () => { cache = new Map(); texs.clear(); atlases.clear(); };

  // ---- drawing with the camera ------------------------------------------------------------------
  G.put = (e, x, y, ax, ay, sx, sy, rot, alpha) => {
    if (!e || alpha <= .004) return;
    const p = G.dpr * G.cz;
    if (rot) { const c = Math.cos(rot), s = Math.sin(rot); ctx.setTransform(c * sx * p, s * sx * p, -s * sy * p, c * sy * p, (x * G.cz + G.cx) * G.dpr, (y * G.cz + G.cy) * G.dpr); }
    else ctx.setTransform(sx * p, 0, 0, sy * p, (x * G.cz + G.cx) * G.dpr, (y * G.cz + G.cy) * G.dpr);
    ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    ctx.drawImage(e.bmp, -e.w * ax, -e.h * ay, e.w, e.h);
  };
  G.world = () => { const p = G.dpr * G.cz; ctx.setTransform(p, 0, 0, p, G.cx * G.dpr, G.cy * G.dpr); ctx.globalAlpha = 1; };
  G.screen = () => { ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); ctx.globalAlpha = 1; };
  G.add = on => { ctx.globalCompositeOperation = on ? 'lighter' : 'source-over'; };
  G.rr = (x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };

  // ---- procedural textures (css px units) -------------------------------------------------------
  const texs = new Map();
  G.tex = (name, w, h, paint, res = G.res) => {
    let e = texs.get(name); if (e) return e;
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * res)); c.height = Math.max(1, Math.ceil(h * res));
    const k = c.getContext('2d'); k.scale(c.width / w, c.height / h); k.lineJoin = k.lineCap = 'round'; paint(k, w, h);
    texs.set(name, e = { w, h, bmp: c }); return e;
  };
  G.drop = name => texs.delete(name);
  const glows = {};
  G.glow = color => G.tex(glows[color] ||= 'glow' + color, 128, 128, (k, w) => {
    const g = k.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, color); g.addColorStop(.25, color + 'b0'); g.addColorStop(.6, color + '38'); g.addColorStop(1, color + '00'); k.fillStyle = g; k.fillRect(0, 0, w, w);
  }, 1);
  const T = {
    shadow: [100, 24, k => { const g = k.createRadialGradient(50, 50, 0, 50, 50, 50); g.addColorStop(0, '#12062acc'); g.addColorStop(.6, '#12062a80'); g.addColorStop(1, '#12062a00'); k.scale(1, .24); k.fillStyle = g; k.fillRect(0, 0, 100, 100); }],
    ring: [100, 100, k => { k.strokeStyle = '#fff'; k.lineWidth = 7; k.beginPath(); k.arc(50, 50, 44, 0, 7); k.stroke(); }],
    spark: [40, 40, k => { k.fillStyle = '#fff'; k.beginPath(); k.moveTo(20, 1); k.quadraticCurveTo(21.5, 18.5, 39, 20); k.quadraticCurveTo(21.5, 21.5, 20, 39); k.quadraticCurveTo(18.5, 21.5, 1, 20); k.quadraticCurveTo(18.5, 18.5, 20, 1); k.fill(); }],
    sparkgold: [40, 40, k => { k.fillStyle = '#ffd23a'; k.strokeStyle = INK; k.lineWidth = 3; k.beginPath(); k.moveTo(20, 3); k.quadraticCurveTo(23, 17, 37, 20); k.quadraticCurveTo(23, 23, 20, 37); k.quadraticCurveTo(17, 23, 3, 20); k.quadraticCurveTo(17, 17, 20, 3); k.stroke(); k.fill(); }],
    puff: [60, 60, k => { k.fillStyle = INK; for (const [x, y, r] of PUFF) { k.beginPath(); k.arc(x, y, r + 3, 0, 7); k.fill(); } k.fillStyle = '#efe4ff'; for (const [x, y, r] of PUFF) { k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); } }],
    drop: [24, 32, k => { k.beginPath(); k.moveTo(12, 3); k.bezierCurveTo(16, 11, 21, 15, 21, 21); k.arc(12, 21, 9, 0, Math.PI); k.bezierCurveTo(3, 15, 8, 11, 12, 3); k.strokeStyle = INK; k.lineWidth = 4; k.stroke(); k.fillStyle = '#5fd8ff'; k.fill(); k.fillStyle = '#e8fbff'; k.beginPath(); k.ellipse(8.5, 20, 2, 4, .3, 0, 7); k.fill(); }],
    juice: [16, 22, k => { k.beginPath(); k.moveTo(8, 2); k.quadraticCurveTo(14, 11, 14, 15); k.arc(8, 15, 6, 0, Math.PI); k.quadraticCurveTo(2, 11, 8, 2); k.strokeStyle = INK; k.lineWidth = 3; k.stroke(); k.fillStyle = '#f8ef4a'; k.fill(); }],
    feather: [44, 20, k => { k.beginPath(); k.moveTo(3, 10); k.quadraticCurveTo(18, -4, 41, 8); k.quadraticCurveTo(26, 22, 3, 10); k.strokeStyle = INK; k.lineWidth = 3.5; k.stroke(); k.fillStyle = '#c9cfe8'; k.fill(); k.beginPath(); k.moveTo(3, 10); k.lineTo(36, 9); k.lineWidth = 2; k.stroke(); }],
    bill: [52, 30, k => { k.fillStyle = INK; k.fillRect(1, 1, 50, 28); k.fillStyle = '#5fd43a'; k.fillRect(4, 4, 44, 22); k.fillStyle = '#c9ff9c'; k.fillRect(7, 7, 38, 16); k.fillStyle = '#2f9e2f'; k.beginPath(); k.arc(26, 15, 6.5, 0, 7); k.fill(); k.fillRect(9, 12, 5, 6); k.fillRect(38, 12, 5, 6); }],
    coin: [32, 32, k => { k.fillStyle = INK; k.beginPath(); k.arc(16, 16, 15, 0, 7); k.fill(); k.fillStyle = '#ffc21a'; k.beginPath(); k.arc(16, 16, 11.5, 0, 7); k.fill(); k.fillStyle = '#fff0a0'; k.beginPath(); k.arc(14.5, 14.5, 7.5, 0, 7); k.fill(); k.fillStyle = '#e8940c'; k.fillRect(14.5, 9, 3, 14); }],
    heart: [36, 34, k => { k.beginPath(); k.moveTo(18, 31); k.bezierCurveTo(-8, 14, 6, -4, 18, 8); k.bezierCurveTo(30, -4, 44, 14, 18, 31); k.strokeStyle = INK; k.lineWidth = 5; k.stroke(); k.fillStyle = '#ff3d6e'; k.fill(); k.fillStyle = '#ffc0d0'; k.beginPath(); k.ellipse(11, 12, 3, 4, .6, 0, 7); k.fill(); }],
    leaf: [30, 30, k => { k.beginPath(); k.moveTo(3, 27); k.quadraticCurveTo(1, 5, 27, 3); k.quadraticCurveTo(28, 26, 3, 27); k.strokeStyle = INK; k.lineWidth = 4; k.stroke(); k.fillStyle = '#5fd43a'; k.fill(); k.beginPath(); k.moveTo(5, 25); k.lineTo(20, 10); k.lineWidth = 2; k.strokeStyle = '#2f7a1f'; k.stroke(); }],
    streak: [120, 6, k => { const g = k.createLinearGradient(0, 0, 120, 0); g.addColorStop(0, '#ffffff00'); g.addColorStop(.7, '#ffffffd0'); g.addColorStop(1, '#ffffff'); k.fillStyle = g; k.beginPath(); k.ellipse(60, 3, 60, 3, 0, 0, 7); k.fill(); }],
    bubble: [72, 78, k => { const c = [[27, 30, 19], [45, 27, 20], [50, 42, 15], [34, 44, 16], [20, 41, 12]]; k.fillStyle = INK; for (const [x, y, r] of c) { k.beginPath(); k.arc(x, y, r + 3.5, 0, 7); k.fill(); } k.beginPath(); k.arc(14, 62, 8, 0, 7); k.fill(); k.beginPath(); k.arc(5, 72, 4.6, 0, 7); k.fill(); k.fillStyle = '#fff'; for (const [x, y, r] of c) { k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); } k.beginPath(); k.arc(14, 62, 5, 0, 7); k.fill(); k.beginPath(); k.arc(5, 72, 2.2, 0, 7); k.fill(); }],
    hand: [64, 76, k => { const p = () => { k.beginPath(); k.moveTo(24, 6); k.bezierCurveTo(32, 4, 35, 10, 35, 15); k.lineTo(36, 32); k.bezierCurveTo(44, 29, 47, 33, 47, 36); k.bezierCurveTo(54, 34, 58, 39, 58, 45); k.lineTo(57, 57); k.bezierCurveTo(55, 72, 30, 76, 22, 66); k.lineTo(7, 47); k.bezierCurveTo(4, 41, 11, 37, 16, 41); k.lineTo(20, 44); k.lineTo(18, 14); k.bezierCurveTo(18, 9, 20, 7, 24, 6); k.closePath(); }; p(); k.strokeStyle = INK; k.lineWidth = 9; k.stroke(); p(); k.fillStyle = '#fff'; k.fill(); k.strokeStyle = INK; k.lineWidth = 3; for (const [x, y] of [[36, 34], [47, 38]]) { k.beginPath(); k.moveTo(x, y); k.lineTo(x, y + 9); k.stroke(); } k.fillStyle = '#d9cdf2'; k.beginPath(); k.ellipse(40, 65, 14, 5, -.2, 0, 7); k.fill(); }],
    chip: [22, 22, k => { k.beginPath(); k.moveTo(3, 6); k.lineTo(18, 3); k.lineTo(14, 19); k.closePath(); k.strokeStyle = INK; k.lineWidth = 4; k.stroke(); k.fillStyle = '#fff'; k.fill(); }],
    rant: [100, 100, RANT], grab: [100, 100, GRAB],
    cone: [260, 170, k => { const g = k.createLinearGradient(260, 0, 0, 0); g.addColorStop(0, '#fff6b0e6'); g.addColorStop(.6, '#ffe98070'); g.addColorStop(1, '#ffe98000'); k.fillStyle = g; k.beginPath(); k.moveTo(258, 80); k.lineTo(0, 0); k.quadraticCurveTo(-14, 85, 0, 170); k.lineTo(258, 90); k.fill(); }]
  };
  const PUFF = [[20, 34, 14], [34, 24, 15], [42, 36, 13], [30, 40, 13]];
  G.t = name => { const d = T[name]; return texs.get(name) || G.tex(name, d[0], d[1], d[2]); };
  const CONF = ['#ff3d9a', '#ffc21a', '#35d6ff', '#5fd43a', '#ff8a2b', '#a45bff'], confN = CONF.map((_, i) => 'conf' + i);
  G.confetti = () => { const i = Math.random() * 6 | 0; return G.tex(confN[i], 12, 8, k => { k.fillStyle = CONF[i]; k.fillRect(0, 0, 12, 8); }); };
  // Prefer the art team's fx sprite, normalised to the same css size as the fallback.
  const FX = { bill: 52, coin: 32, heart: 36, leaf: 30 };
  G.fx = name => { const id = FXID[name]; if (has(id)) { const e = G.spr(id, FX[name] / 100 * 1.2); if (e) return e; } return G.t(name); };
  const FXID = { bill: 'fx_bill', coin: 'fx_coin', heart: 'fx_heart', leaf: 'fx_leaf' };
  G.fxScale = (name, e) => FX[name] / e.w * (e.w === 100 ? 1.2 : 1);

  // ---- text -------------------------------------------------------------------------------------
  const atlases = new Map(); let font = '"Lilita One",Impact,sans-serif';
  G.setFont = f => { font = f; atlases.clear(); };
  function atlas(style, big) {
    let m = atlases.get(style); if (!m) atlases.set(style, m = [null, null]);
    let a = m[big]; if (a) return a;
    const px = big ? 46 : 17, r = G.res, c = document.createElement('canvas'); c.width = Math.ceil(px * r * (big ? 13 : 16)); c.height = Math.ceil(px * r * (big ? 9 : 8));
    const k = c.getContext('2d'); k.font = `400 ${px * r}px ${font}`; k.textBaseline = 'alphabetic'; k.lineJoin = 'round';
    return m[big] = { c, k, px, r, x: 0, y: 0, line: Math.ceil(px * r * 1.42), map: new Map(), st: STYLES[style] };
  }
  function glyph(a, ch) {
    let g = a.map.get(ch); if (g) return g;
    const { k, r, px } = a, adv = k.measureText(ch).width, pad = px * r * .15, w = Math.ceil(adv + pad * 2);
    if (a.x + w > a.c.width) { a.x = 0; a.y += a.line; }
    const bx = a.x + pad, by = a.y + px * r * 1.02;
    if (ch !== ' ') {
      k.strokeStyle = a.st[2]; k.lineWidth = px * r * .24; k.strokeText(ch, bx, by); k.strokeText(ch, bx, by + px * r * .05);
      const gr = k.createLinearGradient(0, a.y + px * r * .28, 0, by); gr.addColorStop(0, a.st[0]); gr.addColorStop(.48, a.st[0]); gr.addColorStop(.56, a.st[1]); gr.addColorStop(1, a.st[1]); k.fillStyle = gr; k.fillText(ch, bx, by);
    }
    a.map.set(ch, g = { x: a.x, y: a.y, w, h: a.line, adv: adv / (px * r), pad: pad / (px * r), W: w / (px * r), H: a.line / (px * r) });
    a.x += w + 1; return g;
  }
  G.measure = (str, style, size) => { const a = atlas(style, size > 19 ? 1 : 0); let w = 0; for (let i = 0; i < str.length; i++) w += glyph(a, str[i]).adv; return w * size; };
  // x = anchor by align (0 left, .5 centre, 1 right), y = vertical centre of caps. wave: per-letter bounce amplitude.
  G.text = (str, style, x, y, size, align = .5, alpha = 1, rot = 0, sx = 1, sy = 1, wave = 0, phase = 0) => {
    if (alpha <= .01) return;
    const a = atlas(style, size > 19 ? 1 : 0), p = G.dpr * G.cz * size, c = rot ? Math.cos(rot) : 1, s = rot ? Math.sin(rot) : 0; let w = 0;
    for (let i = 0; i < str.length; i++) w += glyph(a, str[i]).adv;
    ctx.setTransform(c * sx * p, s * sx * p, -s * sy * p, c * sy * p, (x * G.cz + G.cx) * G.dpr, (y * G.cz + G.cy) * G.dpr); ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    let gx = -w * align;
    for (let i = 0; i < str.length; i++) { const g = glyph(a, str[i]); if (str[i] !== ' ') ctx.drawImage(a.c, g.x, g.y, g.w, g.h, gx - g.pad, -.66 + (wave ? Math.sin(phase + i * .7) * wave : 0), g.W, g.H); gx += g.adv; }
  };
  return G;
}
