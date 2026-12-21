#!/usr/bin/env python3
"""Slice a pose sheet (several poses of ONE character in one picture) into
sprite frames for assets/sprites/<id>/.

  python3 -I tools/slice-sheet.py SHEET.png <id> pose1,pose2,... [--out assets/sprites] [--preview out.png]

Poses are named left to right, top row first. Works with:
  - transparent sheets (alpha already cut out), and
  - flat-background sheets (grey / paper): the background is keyed out by a
    flood fill from the picture's border, which also eats the soft red/coloured
    halo some image generators paint around figures; it stops at the ink outline.
Specks (ink dots, sparks) smaller than --speck of the biggest piece are dropped.
Each kept piece joins the pose whose main body is nearest.

All frames are cropped to the UNION box of every pose (so feet stay on one line
and the sprite does not jump when frames swap), scaled to 512 px tall,
quantized to 256 colours. The first pose 'idle' is also saved as <id>.png.
Then add "frames": [the other pose names] to the id in manifest.json.
"""
import sys, os, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument('sheet'); ap.add_argument('id'); ap.add_argument('poses')
ap.add_argument('--out', default='assets/sprites')
ap.add_argument('--tol', type=int, default=26, help='colour distance counted as background')
ap.add_argument('--halo', type=int, default=18, help='r-g and r-b margin that counts as halo')
ap.add_argument('--speck', type=float, default=0.004)
ap.add_argument('--height', type=int, default=512)
ap.add_argument('--preview')
o = ap.parse_args()
poses = o.poses.split(',')

im = Image.open(o.sheet).convert('RGBA')
a = np.asarray(im).copy()
H, W = a.shape[:2]
rgb = a[..., :3].astype(np.int16)
alpha = a[..., 3]

r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
# the soft red/coloured rim image generators paint around a cut-out figure
halo = (r - g > o.halo) & (r - b > o.halo) & (g < 160)
border = np.concatenate([alpha[0], alpha[-1], alpha[:, 0], alpha[:, -1]])
if (border > 200).mean() > 0.5:
    # flat background: key it out by a flood fill from the border through
    # background-coloured and halo pixels; it stops at the ink outline
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    near = np.abs(rgb - np.median(edge, axis=0)).max(-1) < o.tol
    cand = near | halo
    m = Image.fromarray(np.pad(cand, 1, constant_values=True).astype(np.uint8) * 255, 'L').copy()
    ImageDraw.floodfill(m, (0, 0), 128)
    isbg = (np.asarray(m)[1:-1, 1:-1] == 128)
else:
    cand = halo
    isbg = alpha < 12
# eat the halo rim from the outside in (only halo pixels, so skin/cloth inside
# the outline stays)
for _ in range(6):
    grow = np.asarray(Image.fromarray(isbg.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(3))) > 0
    isbg |= grow & cand
# what is left of the rim, blended into the outline, turns to ink
band = np.asarray(Image.fromarray(isbg.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
red = band & ~isbg & (r > g * 1.25 + 8) & (r > b * 1.25 + 8)
ink = np.minimum(g, b).astype(np.uint8)
for c in range(3): a[..., c] = np.where(red, ink, a[..., c])
alpha = np.where(isbg, 0, np.maximum(alpha, 0) if (border > 200).mean() <= 0.5 else 255).astype(np.uint8)

# connected pieces (flood-fill labelling on a small copy for speed)
fg = alpha > 24
lab = np.zeros(fg.shape, np.int32)
pieces = []
mimg = Image.fromarray(fg.astype(np.uint8) * 255, 'L').copy()
ys, xs = np.nonzero(fg)
todo = fg.copy()
n = 0
while True:
    idx = np.flatnonzero(todo)
    if not len(idx): break
    y, x = divmod(idx[0], W)
    n += 1
    val = 1 + (n % 254)
    ImageDraw.floodfill(mimg, (int(x), int(y)), val)
    arr = np.asarray(mimg)
    sel = (arr == val) & todo
    todo &= ~sel
    yy, xx = np.nonzero(sel)
    pieces.append(dict(mask=None, n=len(yy), box=(xx.min(), yy.min(), xx.max(), yy.max()),
                       cx=xx.mean(), cy=yy.mean(), sel=(yy, xx)))
    mimg.paste(0, mask=Image.fromarray(sel.astype(np.uint8) * 255))
pieces.sort(key=lambda p: -p['n'])
big = pieces[0]['n']
keep = [p for p in pieces if p['n'] >= big * o.speck]
bodies = sorted(keep[:len(poses)], key=lambda p: (round(p['cy'] / (H / 2)), p['cx']))
if len(bodies) < len(poses):
    sys.exit(f'found {len(bodies)} figures, expected {len(poses)}')

def dist(p, q):
    x0, y0, x1, y1 = q['box']
    dx = max(x0 - p['cx'], 0, p['cx'] - x1); dy = max(y0 - p['cy'], 0, p['cy'] - y1)
    return dx * dx + dy * dy

masks = [np.zeros((H, W), bool) for _ in poses]
for p in keep:
    i = min(range(len(poses)), key=lambda k: dist(p, bodies[k]) if p is not bodies[k] else -1)
    yy, xx = p['sel']; masks[i][yy, xx] = True

# per-pose boxes; poses are lined up on their FEET (centre of the bottom 12%
# of the figure) so the body stays put when the staff/weapon swings out
boxes, feet = [], []
for mk in masks:
    yy, xx = np.nonzero(mk); x0, y0, x1, y1 = xx.min(), yy.min(), xx.max() + 1, yy.max() + 1
    boxes.append((x0, y0, x1, y1))
    feet.append(int(xx[yy >= y1 - (y1 - y0) * 0.12].mean()))
half = max(max(f - b[0], b[2] - f) for f, b in zip(feet, boxes))
UW = 2 * half; UH = max(b[3] - b[1] for b in boxes)
scale = o.height / UH
out = f'{o.out}/{o.id}'
import os; os.makedirs(out, exist_ok=True)
frames = []
for name, mk, (x0, y0, x1, y1), fx in zip(poses, masks, boxes, feet):
    al = np.where(mk, alpha, 0).astype(np.uint8)
    full = np.dstack([np.where(al[..., None] > 0, a[..., :3], 0).astype(np.uint8), al])
    fig = Image.fromarray(full, 'RGBA').crop((x0, y0, x1, y1))
    canvas = Image.new('RGBA', (UW, UH), (0, 0, 0, 0))
    canvas.paste(fig, (half - (fx - x0), UH - (y1 - y0)))  # feet centred, on the bottom
    img = canvas.resize((max(1, round(UW * scale)), o.height), Image.LANCZOS)
    q = img.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    q.save(f'{out}/{name}.png')
    if name == poses[0]: q.save(f'{o.out}/{o.id}.png')
    frames.append(img)
    print(name, 'box', (x0, y0, x1, y1), '->', img.size, f'body {(y1 - y0) / UH:.3f} of union')
if o.preview:
    sheet = Image.new('RGBA', (sum(f.width for f in frames) + 20 * len(frames), o.height + 20), (60, 90, 60, 255))
    x = 10
    for f in frames: sheet.alpha_composite(f, (x, 10)); x += f.width + 20
    sheet.save(o.preview)
print('frames:', poses[1:])
