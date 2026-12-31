#!/usr/bin/env python3
"""Adaptive launcher icon from two painted layers: icon.py fg.png bg.png [preview.png]. 432x432 each; phones show the middle 288 (round, squircle...).
The two large source paintings are not in the repository: the launcher_*.png files it wrote are the masters. A new icon needs two new paintings."""
import sys, numpy as np; from PIL import Image, ImageDraw
fg, bg = (Image.open(f).convert('RGBA') for f in sys.argv[1:3]); D = 'android/res/mipmap-xxxhdpi/'; S = 432
b = np.asarray(bg.convert('RGB').resize((380, 380), Image.LANCZOS)); b = Image.fromarray(np.pad(b, ((26, 26), (26, 26), (0, 0)), 'edge')) # ring clears the squircle; the outer rim is never visible
x0, y0, x1, y1 = fg.split()[3].point(lambda v: 255 * (v > 60)).getbbox(); k = min(262 / (x1 - x0), 262 / (y1 - y0)); h = fg.crop((x0, y0, x1, y1)).resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS)
f = Image.new('RGBA', (S, S)); f.paste(h, ((S - h.width) // 2, (S - h.height) // 2)); f.save(D + 'launcher_fg.png', optimize=True); b.save(D + 'launcher_bg.png', optimize=True); print('head', h.size)
if len(sys.argv) > 3:
    full = b.convert('RGBA'); full.alpha_composite(f); v = full.crop((72, 72, 360, 360)).convert('RGB'); s = Image.new('RGB', (1180, 620), (236, 236, 242)); x = 10
    for r in (144, 78):
        y = 10; X = x
        for n in (288, 144, 96, 72, 48):
            m = Image.new('L', (n * 4, n * 4)); ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), r * n / 288 * 4, fill=255); s.paste(v.resize((n, n), Image.LANCZOS), (X, y), m.resize((n, n), Image.LANCZOS)); X, y = (x, 320) if n == 288 else (X + n + 24, y)
        x += 590
    s.save(sys.argv[3])
