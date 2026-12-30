// Sprite registry. Art modules export maps of id -> { w, h, svg } (inner markup, no outer <svg>).
// DOM code uses svg(id); canvas code uses draw(ctx, id, ...) which rasterises once and caches.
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

export function markup(id) {
  const s = registry.get(id);
  if (!s) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.w} ${s.h}" width="${s.w}" height="${s.h}">${s.svg}</svg>`;
}
// Inline SVG string for DOM use. Sized by CSS (width/height 100%).
export function svg(id, cls = '') {
  const s = registry.get(id);
  if (!s) return `<span class="missing ${cls}" data-id="${id}"></span>`;
  // <img> data-URIs isolate gradient ids, so duplicates across icons can never clash.
  return `<img class="spr ${cls}" alt="" draggable="false" src="${dataUri(id)}">`;
}
const uris = new Map();
export function dataUri(id) {
  if (!uris.has(id)) uris.set(id, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup(id)));
  return uris.get(id);
}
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
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(s.w * want); c.height = Math.ceil(s.h * want);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    next.canvas = c; next.res = want; next.loading = false;
  };
  img.onerror = () => { console.error('sprite failed: ' + id); next.loading = true; };
  img.src = dataUri(id);
  return next.canvas;
}
export function preload(list, scale = 1) {
  return new Promise(done => {
    const t0 = performance.now();
    const poll = () => {
      const pending = list.filter(id => registry.has(id) && !bitmap(id, scale));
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
