#!/usr/bin/env python3
"""Justin's walk sheet for Slum Sector 3 (flat magenta, 4 drawings a row) -> assets/sprites/<id>/walk_00..03.png + <id>.png:
python3 -I tools/square-art/cut-walkers.py SHEET [preview.png]      (original: /mnt/project-files/ashford-hub/slum-walk-sheet.jpg)
Row 1 slumWorker: drawing 3 is turned the wrong way, so it is mirrored back.
Row 2 slumLamplighter: drawings 1 and 3 show another man (flat cap, no moustache). The real one (2, 4) gets the striding legs of
drawing 1 under his coat; drawing 4 is also his standing picture, so his lantern stays lit.
All pictures of one person share one canvas, 512 px high, feet on the bottom edge, body in the middle."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'sprites'); HIGH = 512
src = Image.open(sys.argv[1]).convert('RGB'); K = src.width / 2000                          # points below were read off at 2000 px wide
a = np.asarray(src).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; over = np.minimum(r, b) - g
al = np.clip(1 - (over - 14) / 110, 0, 1); al[al < .15] = 0; cap = np.maximum(over, 0) * nd.binary_dilation(al < .99, iterations=3)
rgb = np.stack([r - cap, g, b - cap], -1)
lab, n = nd.label(al > .4); size = nd.sum(al > .4, lab, range(1, n + 1)); keep = nd.binary_dilation(np.isin(lab, [i + 1 for i, q in enumerate(size) if q > 400]), iterations=2)
img = Image.fromarray(np.dstack([rgb, al * keep * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
def cut(x0, y0, x1, y1): return img.crop([round(v * K) for v in (x0, y0, x1, y1)])
def put(W, parts, foot):                                                                     # parts: (picture, x of its left edge, y of its top) on the 2000 px sheet, relative to the body's middle
    big = Image.new('RGBA', (round(W * K), round(HIGH * K)))
    for p, x, y in parts:
        lay = Image.new('RGBA', big.size); lay.paste(p, (round((W / 2 + x) * K), round((HIGH - 2 - foot + y) * K))); big.alpha_composite(lay)
    pre = np.asarray(big).astype(np.float32); pre[..., :3] *= pre[..., 3:] / 255
    q = np.asarray(Image.fromarray(pre.round().astype(np.uint8), 'RGBA').resize((W, HIGH), Image.LANCZOS)).astype(np.float32); q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0)
    return Image.fromarray(q.clip(0, 255).astype(np.uint8), 'RGBA')
def save(name, idle, walk):
    d = os.path.join(OUT, name); os.makedirs(d, exist_ok=True); kb = 0
    for p, f in [(os.path.join(OUT, name + '.png'), idle)] + [(os.path.join(d, 'walk_%02d.png' % i), f) for i, f in enumerate(walk)]:
        if f: f.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(p); kb += os.path.getsize(p) / 1024
    print(name, idle.size, round(kb), 'KB')
show = []
# --- the man with the lunchbox (body middle = the collar)
W = 336
one = put(W, [(cut(90, 30, 400, 545), 90 - 258, 30)], 538); two = put(W, [(cut(630, 28, 860, 550), 630 - 762, 28)], 545)
three = put(W, [(cut(1105, 30, 1410, 545).transpose(Image.FLIP_LEFT_RIGHT), 1244 - 1410, 30)], 538); four = put(W, [(cut(1630, 28, 1860, 550), 1630 - 1764, 28)], 545)
old = Image.open(os.path.join(OUT, 'slumWorker.png')).convert('RGBA'); base = old
if old.width < W: base = Image.new('RGBA', (W, HIGH)); base.paste(old, (W // 2 - 118, HIGH - old.height))      # his standing picture on the wider canvas
save('slumWorker', base, [one, two, three, four]); show += [base, one, two, three, four]
# --- the lamplighter
W = 330
def lamp(x, mid): return cut(x, 588, x + 250, 1110), x - mid
a2, x2 = lamp(630, 752); a4, x4 = lamp(1632, 1754)
def stride(top, x):
    HEM = 984 - 588; t = np.asarray(top).copy(); h = round(HEM * K); w = t.shape[1]; yy, xx = np.mgrid[0:t.shape[0], 0:w]; X, Y = xx / K, yy / K
    pole = np.abs(X - (50 + (Y - 0) * (112 - 50) / 510)) < 7                                   # his pole stays in front of the new legs
    t[..., 3] = np.where((Y > HEM) & ~pole, 0, t[..., 3]); L = np.asarray(cut(135, 975, 400, 1110)).copy(); ly, lx = np.mgrid[0:L.shape[0], 0:L.shape[1]]; L[..., 3] = np.where((lx / K > 188) & (ly / K < 40) & (lx / K - 188 > (ly / K) * .1), 0, L[..., 3]); L[..., 3] = np.where((lx / K < 34) & (ly / K < 34), 0, L[..., 3]); legs = Image.fromarray(L, 'RGBA')   # without the tips of his coat
    return [(legs, 135 - 258 + LEGX, 975 + LEGY), (Image.fromarray(t, 'RGBA'), x, 588)]
LEGX, LEGY = -5, 4
w1 = put(W, stride(a2, x2), 1104); w2 = put(W, [(a2, x2, 588)], 1104); w3 = put(W, stride(a4, x4), 1104); w4 = put(W, [(a4, x4, 588)], 1104)
save('slumLamplighter', w4, [w1, w2, w3, w4]); show += [w4, w1, w2, w3, w4]
if len(sys.argv) > 2:
    P = Image.new('RGB', (340 * 5, HIGH * 2), (120, 140, 110))
    for i, f in enumerate(show): P.paste(f, ((i % 5) * 340, (i // 5) * HIGH), f)
    P.save(sys.argv[2])
