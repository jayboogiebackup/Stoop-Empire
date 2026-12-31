// Sprite registry. An entry is one of
//   { w, h, svg }                     vector: inner markup, no outer <svg>
//   { w, h, img, at }                 picture file under web/; at = [x, y, w, h] in sprite units (default: the whole sprite)
//   { w, h, layers: [id | [id, dx, dy, scale, rot]] }   other entries on top of each other, first = furthest back
// DOM code uses svg(id); canvas code uses draw(ctx, id, ...) or load(id), which decode once on demand. Later register() calls win.
const registry = new Map();
const cache = new Map();
let pixelScale = 2;

export function register(...maps) {
  for (const map of maps) for (const [id, s] of Object.entries(map)) registry.set(id, s);
}
export const has = id => registry.has(id);
export const get = id => registry.get(id);
export const ids = () => [...registry.keys()];
export function setPixelScale(s) { if (s !== pixelScale) { pixelScale = s; cache.clear(); } }

// Inner markup of any entry. External pictures only work in inline SVG, never in an SVG that is itself loaded through <img>.
function inner(s) {
  if (s.svg != null) return s.svg;
  if (s.img) { const [x, y, w, h] = s.at || [0, 0, s.w, s.h]; return `<image href="${s.img}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`; }
  return s.layers.map(l => { const [id, dx = 0, dy = 0, k = 1, rot = 0] = Array.isArray(l) ? l : [l], q = registry.get(id); return q ? dx || dy || k !== 1 || rot ? `<g transform="translate(${dx} ${dy}) rotate(${rot}) scale(${k})">${inner(q)}</g>` : inner(q) : ''; }).join('');
}
export function markup(id, cls = '') {
  const s = registry.get(id);
  if (!s) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg"${cls && ` class="${cls}"`} viewBox="0 0 ${s.w} ${s.h}" width="${s.w}" height="${s.h}"${cls && s.h > s.w ? ' preserveAspectRatio="xMidYMax"' : ''}>${inner(s)}</svg>`; // people keep their feet down
}
// Markup for DOM use. Sized by CSS (width/height 100%).
export function svg(id, cls = '') {
  const s = registry.get(id);
  if (!s) return `<span class="missing ${cls}" data-id="${id}"></span>`;
  if (s.layers || s.img && s.at) return markup(id, `spr ${cls}`);
  // <img> data-URIs isolate gradient ids, so duplicates across icons can never clash.
  return `<img class="spr ${cls}" alt="" draggable="false" src="${dataUri(id)}">`;
}
const uris = new Map();
// Something an <img> can show. Layered and trimmed pictures have no single address: use svg() or load().
export function dataUri(id) {
  const s = registry.get(id); if (s?.img && !s.at) return s.img;
  if (!uris.has(id)) uris.set(id, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup(id)));
  return uris.get(id);
}
// Address of a sprite for CSS and <img>: painted pictures by their file (without the margin of `at`), vectors as a data URI.
export const fileUrl = id => registry.get(id)?.img ? new URL(registry.get(id).img, document.baseURI).href : dataUri(id);
// Decodes entry `id`; resolves to paint(ctx, w, h), which draws it into a w x h box. Nothing is kept: the caller owns its canvas.
export function load(id) {
  const s = registry.get(id); if (!s) return Promise.reject(Error('no sprite ' + id));
  if (s.layers) return Promise.all(s.layers.map(l => load(Array.isArray(l) ? l[0] : l))).then(paints => (c, w, h) => s.layers.forEach((l, i) => {
    const [q, dx = 0, dy = 0, k = 1, rot = 0] = Array.isArray(l) ? l : [l], e = registry.get(q), X = w / s.w, Y = h / s.h;
    c.save(); c.scale(X, Y); c.translate(dx, dy); if (rot) c.rotate(rot * Math.PI / 180); c.scale(k / X, k / Y); paints[i](c, e.w * X, e.h * Y); c.restore();
  }));
  return new Promise((ok, no) => {
    const img = new Image(); img.onerror = () => no(Error('sprite failed: ' + id));
    img.onload = () => ok((c, w, h) => { const [x, y, a, b] = s.at || [0, 0, s.w, s.h]; c.imageSmoothingQuality = 'high'; c.drawImage(img, x * w / s.w, y * h / s.h, a * w / s.w, b * h / s.h); });
    img.src = s.at ? s.img : dataUri(id);
  });
}
// Pixels a picture really has per sprite unit; canvases never need more. Vectors have no limit.
export function native(id) { const s = registry.get(id); return !s ? 1 : s.img ? s.px || 3 : s.layers ? Math.max(...s.layers.map(l => native(Array.isArray(l) ? l[0] : l))) : Infinity; }
// Returns a canvas once decoded, or null while loading / if unknown. `scale` = device px per sprite unit.
export function bitmap(id, scale = 1) {
  const want = Math.max(0.25, Math.ceil(scale * pixelScale * 4) / 4);
  let e = cache.get(id);
  if (e && (e.res >= want || e.loading)) return e.canvas;
  const s = registry.get(id);
  if (!s) return null;
  const next = e || { canvas: null, res: 0 };
  next.loading = true;
  cache.set(id, next);
  load(id).then(paint => {
    const res = Math.min(want, native(id)), c = document.createElement('canvas');
    c.width = Math.ceil(s.w * res); c.height = Math.ceil(s.h * res);
    paint(c.getContext('2d'), c.width, c.height);
    next.canvas = c; next.res = want; next.loading = false;
  }).catch(e => { console.error(e.message); next.loading = true; });
  return next.canvas;
}
export const decoded = id => cache.has(id);
// Frees decoded canvases that nothing on screen needs (scenes that are over). They come back on demand.
export function release(list) { for (const id of list) if (!cache.get(id)?.loading) cache.delete(id); }
export function preload(list, scale = 1, onProgress) {
  return new Promise(done => {
    const t0 = performance.now();
    const poll = () => {
      const pending = list.filter(id => registry.has(id) && !bitmap(id, scale)); onProgress?.(1 - pending.length / list.length);
      if (!pending.length || performance.now() - t0 > 6000) done(pending); else setTimeout(poll, 30);
    };
    poll();
  });
}
// Draw with (x,y) at the anchor (default bottom-centre), in ctx's current units.
export function draw(ctx, id, x, y, o = {}) {
  const s = registry.get(id);
  if (!s) return false;
  const k = o.scale ?? 1, bmp = bitmap(id, k);
  if (!bmp) return false;
  const ax = o.ax ?? 0.5, ay = o.ay ?? 1;
  ctx.save();
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  ctx.scale((o.flip ? -1 : 1) * k * (o.sx ?? 1), k * (o.sy ?? 1));
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.drawImage(bmp, -s.w * ax, -s.h * ay, s.w, s.h);
  ctx.restore();
  return true;
}
