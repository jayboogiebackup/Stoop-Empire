#!/usr/bin/env python3
"""Packs drawn pictures into web/art/*.webp and registers them in web/js/art/raster.js.
   art-pack.py check  in.png [in2.png ...]                 alpha report: is it really transparent, any halo, stray bits, touching the edge
   art-pack.py put    in.png id WxH x y w h [px=3]         fits the painted area of in.png into box (x, y, w, h) of a WxH sprite, bottom-centre, keeps shape
   art-pack.py fig    in.png id WxH pxPerUnit [dx dy px]     keeps the picture in place (layers that share a canvas)
   art-pack.py full   in.png id WxH [px=3] [q=88]          opaque picture (backdrop), centre-cropped to WxH
   art-pack.py cells  in.png outprefix                     splits a sheet into its separate figures, left to right, top to bottom
   art-pack.py pair   WxH footY id=in.png[:l|:r] id2=...    moods of one person: same scale, feet on the same spot
 Needs pillow, numpy, scipy."""
import sys, re, pathlib, numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = pathlib.Path(__file__).resolve().parent.parent; REG = ROOT / 'web/js/art/raster.js'
INK = np.array([29, 16, 48])
def rgba(f): return np.asarray(Image.open(f).convert('RGBA')).astype(np.float32)
def clean(a, keep=.0004):
    """drops dust, hardens near-opaque alpha, and paints the soft edge ink-coloured so no light halo survives"""
    al = a[..., 3]; al = np.clip((al - 14) * 255 / 226, 0, 255); solid = al > 40
    lab, n = nd.label(solid, np.ones((3, 3)))
    if n > 1:
        size = nd.sum(solid, lab, range(1, n + 1)); bad = np.isin(lab, [i + 1 for i, s in enumerate(size) if s < keep * solid.sum()]); al[bad] = 0
    al[~nd.binary_dilation(solid, iterations=3)] = 0
    edge = (al > 0) & (al < 250); full = al >= 250
    if full.any() and edge.any():   # colour of the nearest solid pixel, so premultiplied scaling cannot pull in white
        idx = nd.distance_transform_edt(~full, return_distances=False, return_indices=True); a[..., :3][edge] = a[..., :3][idx[0][edge], idx[1][edge]]
        a[..., :3][al == 0] = INK
    a[..., 3] = al; return a
def bbox(a): y, x = np.where(a[..., 3] > 60); return x.min(), y.min(), x.max() + 1, y.max() + 1
def scaled(a, w, h):
    p = a.copy(); p[..., :3] *= p[..., 3:] / 255; ch = [np.asarray(Image.fromarray(p[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 255); rgb = [np.where(al > .5, np.clip(c * 255 / np.maximum(al, .5), 0, 255), INK[i]) for i, c in enumerate(ch[:3])]; return np.dstack(rgb + [al]).round().astype(np.uint8)
def register(id, entry):
    t = REG.read_text(); line = f'  {id}: {entry},'; pat = re.compile(rf'^  {re.escape(id)}: .*$', re.M)
    REG.write_text(pat.sub(line, t) if pat.search(t) else t.replace('\n};', '\n' + line + '\n};', 1))
def save(im, id, q=90):
    f = ROOT / f'web/art/{id}.webp'; f.parent.mkdir(exist_ok=True); Image.fromarray(im).save(f, 'WEBP', quality=q, alpha_quality=95, method=6, exact=False); return f.stat().st_size
def put(f, id, wh, x, y, w, h, px=3, src=None):
    W, H = map(int, wh.split('x')); a = clean(rgba(f)) if src is None else src; x0, y0, x1, y1 = bbox(a); a = a[y0:y1, x0:x1]
    k = min(w / (x1 - x0), h / (y1 - y0)); cw, ch = (x1 - x0) * k, (y1 - y0) * k; X, Y = x + (w - cw) / 2, y + h - ch
    im = scaled(a, max(1, round(cw * px)), max(1, round(ch * px))); n = save(im, id); at = [round(float(v), 2) for v in (X, Y, cw, ch)]
    register(id, f"{{ w: {W}, h: {H}, img: 'art/{id}.webp', at: {at}, px: {px:g} }}"); print(id, f'{im.shape[1]}x{im.shape[0]}px', f'{n // 1024} KB', 'at', at, 'source scale', round(1 / k / px, 2))
def fig(f, id, wh, ppu, dx=0, dy=0, px=3, only=None):
    """keeps the picture where it is: canvas pixel p lands on sprite unit p / ppu + (dx, dy)"""
    W, H = map(int, wh.split('x')); a = clean(rgba(f)); a = only(a) if only else a; x0, y0, x1, y1 = bbox(a); a = a[y0:y1, x0:x1]; w, h = (x1 - x0) / ppu, (y1 - y0) / ppu
    im = scaled(a, max(1, round(w * px)), max(1, round(h * px))); n = save(im, id); at = [round(float(v), 2) for v in (x0 / ppu + dx, y0 / ppu + dy, w, h)]
    register(id, f"{{ w: {W}, h: {H}, img: 'art/{id}.webp', at: {at}, px: {px:g} }}"); print(id, f'{im.shape[1]}x{im.shape[0]}px', f'{n // 1024} KB', 'at', at, 'OUTSIDE' if at[0] < 0 or at[1] < 0 or at[0] + at[2] > W or at[1] + at[3] > H else '')
def half(f, side):
    """one of two figures standing side by side on a sheet"""
    a = clean(rgba(f)); w = a.shape[1]
    if not side: return a
    free = [x for x in range(w // 4, 3 * w // 4) if a[:, x, 3].max() < 40]
    if not free: raise SystemExit(f'{f}: no clear gap between the two figures')
    m = min(free, key=lambda x: abs(x - w // 2)); a = a[:, :m] if side == 'l' else a[:, m:]; return a.copy()
def pair(wh, foot, specs, px=3, top=4, side=2):
    """moods of one person: all get one scale (id=file:l*1.05 corrects one drawn smaller) and their feet stand on the same spot"""
    W, H = map(int, wh.split('x')); P = []
    for s in specs:
        id, f = s.split('='); f, _, sd = f.partition(':'); sd, _, mul = sd.partition('*'); a = half(f, sd); x0, y0, x1, y1 = bbox(a); a = a[y0:y1, x0:x1]; h, w = a.shape[:2]
        xs = np.where(a[int(h * .93):, :, 3].max(0) > 60)[0]; P.append((id, a, w, h, (xs.min() + xs.max()) / 2, float(mul or 1)))
    k = min(min((foot - top) / (h * m), (W - 2 * side) / (w * m)) for _, _, w, h, _, m in P)
    for id, a, w, h, fx, m in P:
        q = k * m; cw, ch = w * q, h * q; X = min(max(W / 2 - fx * q, side), W - side - cw); Y = foot - ch
        im = scaled(a, round(cw * px), round(ch * px)); n = save(im, id); at = [round(float(v), 2) for v in (X, Y, cw, ch)]
        register(id, f"{{ w: {W}, h: {H}, img: 'art/{id}.webp', at: {at}, px: {px:g} }}"); print(id, f'{im.shape[1]}x{im.shape[0]}px', f'{n // 1024} KB', 'at', at, 'source scale', round(1 / q / px, 2))
def report(f):
    a = rgba(f); al = a[..., 3]; h, w = al.shape; clear = (al < 8).mean(); msg = [f'{w}x{h}', f'{clear:.0%} clear']
    if clear < .05: return print(f, *msg, 'NOT TRANSPARENT')
    x0, y0, x1, y1 = bbox(a); msg.append(f'painted {x0},{y0}-{x1},{y1}'); lab, n = nd.label(al > 60); size = nd.sum(al > 60, lab, range(1, n + 1)); msg.append(f'{sum(size > .0004 * size.sum())} parts, {sum(size <= .0004 * size.sum())} specks')
    ring = (al > 200) & ~nd.binary_erosion(al > 200, iterations=3); lum = a[..., :3][ring] @ [.3, .59, .11]; msg.append(f'edge dark {(lum < 70).mean():.0%} light {(lum > 170).mean():.1%}')
    if min(x0, y0, w - x1, h - y1) < 4: msg.append('TOUCHES EDGE')
    print(f, *msg, sep=' | ')
def cells(f, out):
    a = clean(rgba(f)); m = nd.binary_dilation(a[..., 3] > 60, iterations=12); lab, n = nd.label(m); boxes = [(b, i + 1) for i, b in enumerate(nd.find_objects(lab)) if (lab[b] == i + 1).sum() > .004 * m.size]
    hh = np.median([b[0].stop - b[0].start for b, _ in boxes]); boxes.sort(key=lambda t: (round((t[0][0].start + t[0][0].stop) / 2 / hh / .9), t[0][1].start))
    for i, (b, k) in enumerate(boxes): c = a[b].copy(); c[..., 3][lab[b] != k] = 0; Image.fromarray(c.round().astype(np.uint8)).save(f'{out}{i}.png'); print(f'{out}{i}.png', c.shape[1], 'x', c.shape[0], 'at', b[1].start, b[0].start)
if __name__ == '__main__':
    c, *r = sys.argv[1:]
    if c == 'check': [report(f) for f in r]
    elif c == 'pair': pair(r[0], float(r[1]), r[2:])
    elif c == 'put': put(r[0], r[1], r[2], *map(float, r[3:7]), px=float(r[7]) if len(r) > 7 else 3)
    elif c == 'fig': fig(r[0], r[1], r[2], *map(float, r[3:7]))
    elif c == 'cells': cells(*r)
    elif c == 'full':
        W, H = map(int, r[2].split('x')); px = float(r[3]) if len(r) > 3 else 3; im = Image.open(r[0]).convert('RGB'); k = max(W / im.width, H / im.height); cw, ch = W / k, H / k; l, t = (im.width - cw) / 2, (im.height - ch) / 2
        im = im.resize((round(W * px), round(H * px)), Image.LANCZOS, box=(l, t, l + cw, t + ch)); n = save(np.asarray(im), r[1], int(r[4]) if len(r) > 4 else 86); register(r[1], f"{{ w: {W}, h: {H}, img: 'art/{r[1]}.webp', px: {px:g} }}"); print(r[1], im.size, n // 1024, 'KB')
