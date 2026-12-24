"""Cuts Justin's sheet of the father (8 poses on white, one row) into assets/sprites/seraDad/ + seraDad.png and the portrait.
Run: python3 -I tools/square-art/cut-dad.py SHEET.jpeg [preview.jpg]     (needs numpy, scipy, Pillow)
One scale for all; standing poses are lined up on their shoes, kneeling and lying ones on the middle of the body.
The curse marks nearly fade out in the 'hit' drawing, so that forearm gets the red of the others."""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NAMES = ['down', 'idle', 'windup', 'attack', 'hit', 'walk', 'knees', 'flare']
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.int16); low = a.min(-1)
lab, k = nd.label(low > 238); rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); bg = np.isin(lab, rim[rim > 0])
size = np.bincount(lab.ravel())
for i in np.flatnonzero(size > 24):   # gaps between arm and body: paper white, the shirt is cream; not the white eyes of the last pose
    if i and i not in rim:
        m = lab == i; warm = (a[..., 0] - a[..., 2])[m].mean(); med = np.median(low[m])
        gap = med >= 246 and warm < 5 and not (2380 < nd.center_of_mass(m)[1] < 2450 and nd.center_of_mass(m)[0] < 430); y, x = nd.center_of_mass(m); print('pocket', size[i], 'x %d y %d low %d warm %.1f' % (x, y, med, warm), 'GAP' if gap else 'keep')
        if gap: bg |= m
bg |= nd.binary_dilation(bg, iterations=2) & (low > 205) & ((a[..., 0] - low) < 22)
fg = ~bg; lab, k = nd.label(nd.binary_dilation(fg, iterations=2)); size = np.bincount((lab * fg).ravel()); size[0] = 0
big = sorted(np.argsort(size)[-8:], key=lambda i: nd.center_of_mass(lab == i)[1]); figs = {}
for n, i in zip(NAMES, big):
    m = (lab == i) & fg
    if n == 'flare':   # its wisps float free
        x = np.nonzero(m)[1]; w = fg & (lab != i) & ((a[..., 0] - a[..., 1]) > 30); w[:, :x.min() - 60] = False; m |= w; q, _ = nd.label(m); m &= np.bincount(q.ravel())[q] > 60
    yy, xx = np.nonzero(m); f = xx[yy > yy.max() - 70]; lie = n in ('down', 'knees')
    figs[n] = dict(m=m, y1=yy.max(), ax=(xx.min() + xx.max()) / 2 if lie else (f.min() + f.max()) / 2, box=(xx.min(), yy.min(), xx.max(), yy.max())); print(n, figs[n]['box'], int(m.sum()))
b = a.astype(np.float32)
h = figs['hit']['box']; Y, X = np.mgrid[:a.shape[0], :a.shape[1]]; r, g, bl = b[..., 0], b[..., 1], b[..., 2]
arm = figs['hit']['m'] & (X < h[0] + 125) & (Y < h[1] + 330) & (r - bl > 34)   # skin of the arm on the left, not the cream sleeve
k3 = np.clip(nd.gaussian_filter(arm.astype(np.float32), 1.5), 0, 1)[..., None] * arm[..., None]
L = b.mean(-1, keepdims=True) / 255; red = np.concatenate([L * 262 + 8, L * 150 - 14, L * 138 - 10], -1); b = b * (1 - k3 * .72) + red * k3 * .72
H, F = 512, 6; top = max(v['y1'] - v['box'][1] for v in figs.values()); S = (H - F - 4) / top
W = int(np.ceil(max(max(v['ax'] - v['box'][0], v['box'][2] - v['ax']) for v in figs.values()) * S)) * 2 + 4; print('canvas', W, H, 'scale %.3f' % S, 'idle', (figs['idle']['y1'] - figs['idle']['box'][1]) * S)
OUT = f'{ROOT}/assets/sprites/seraDad'; os.makedirs(OUT, exist_ok=True); ims = {}
for n, v in figs.items():
    al = np.clip((nd.gaussian_filter(v['m'].astype(np.float32), 0.7) - .35) / .5, 0, 1); p = np.dstack([b * al[..., None], al * 255]).clip(0, 255).astype(np.uint8)
    x0 = v['ax'] - W / S / 2; y0 = v['y1'] - (H - F) / S
    q = np.asarray(Image.fromarray(p, 'RGBA').transform((W, H), Image.AFFINE, (1 / S, 0, x0, 0, 1 / S, y0), Image.BICUBIC)).astype(np.float32)
    q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0); im = ims[n] = Image.fromarray(q.clip(0, 255).round().astype(np.uint8), 'RGBA')
    im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f'{ROOT}/assets/sprites/seraDad.png' if n == 'idle' else f'{OUT}/{n if n != "walk" else "walk_00"}.png')
ims['idle'].quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f'{OUT}/walk_01.png')   # one drawn step + the slump = a lurch
if len(sys.argv) > 2:
    s = Image.new('RGB', (W * 4, H * 2), (90, 120, 150))
    for i, n in enumerate(NAMES): s.paste(ims[n], (i % 4 * W, i // 4 * H), ims[n])
    s.save(sys.argv[2])
