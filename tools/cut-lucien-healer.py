#!/usr/bin/env python3
"""Lucien the art nurse: Justin's six sheets (magenta ground, everything facing right) -> assets/sprites/lucienHealer(.png + folder).
Run: python3 -I tools/cut-lucien-healer.py /mnt/project-files/commanders/lucien/healer [preview.jpg]
Sheets: idle, cast (the book fills with light = her skill), attack, hit, ko (6 drawings), walk (4). A redrawn sheet = same file name,
run it again. Nothing on her is pink, so how pink a pixel is says how much ground shows through (the smoke stays see-through).
Prints the manifest numbers."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC = sys.argv[1]; SPR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'sprites'); OUT = f'{SPR}/lucienHealer'
SHEETS = {'idle': 6, 'cast': 6, 'attack': 6, 'hit': 6, 'ko': 6, 'walk': 4}
STAND, TALL, ROOM = 420, 2.24, 5         # her standing height in the picture, on the board; room under the soles

def figures(name, n):
    a = np.asarray(Image.open(f'{SRC}/{name}.jpeg').convert('RGB')).astype(np.float32); h, w = a.shape[:2]
    bg = np.median(np.concatenate([a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3)]), 0)
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; full = min(bg[0], bg[2]) - bg[1]
    al = 1 - np.clip((pink - 14) / (full - 34), 0, 1); al[al < .06] = 0
    rgb = ((a - bg * (1 - al[..., None])) / np.maximum(al[..., None], .06)).clip(0, 255)
    spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, 255) * (al < .995)       # pink left in the soft edge
    rgb[..., 0] -= spill; rgb[..., 2] -= spill; blur = (al < .995) & (rgb.max(-1) < 120); rgb[blur] = rgb[blur].min(-1)[:, None]   # swinging braids: ink, not violet
    lab, k = nd.label(nd.binary_dilation(al > .1, iterations=2)); size = np.bincount(lab.ravel()); size[0] = 0; box = nd.find_objects(lab)
    big = sorted(np.argsort(size)[-n:], key=lambda i: box[i - 1][1].start); own = {i: [i] for i in big}
    for i in np.flatnonzero(size > 220 * (h / 1024) ** 2):
        if i in own: continue
        x = (box[i - 1][1].start + box[i - 1][1].stop) / 2; own[min(big, key=lambda b: max(box[b - 1][1].start - x, x - box[b - 1][1].stop, 0))].append(i)
    out = []
    for j, i in enumerate(big):
        m = al * np.isin(lab, own[i]); solid = (m > .9) & (lab == i); ys, xs = np.nonzero(m > .1); rows = np.flatnonzero(solid.sum(1) > 6); y1 = rows.max()
        dark = solid & (rgb.max(-1) < 75); y0 = np.flatnonzero(dark.sum(1) > 12).min(); hx = np.nonzero(dark[y0:y0 + int(.06 * h)])[1]     # crown of the head
        fx = np.nonzero(solid[y1 - int(.05 * h):y1 + 1])[1]
        out.append(dict(rgb=rgb, al=m, y=y1, top=y0, head=(hx.min() + hx.max()) / 2, foot=(fx.min() + fx.max()) / 2, box=(xs.min(), ys.min(), xs.max(), ys.max()), cell=(j + .5) * w / n))
    return out
figs = {k: figures(k, n) for k, n in SHEETS.items()}
tall = {k: L[{'idle': 0, 'cast': 0, 'attack': 5, 'hit': 5, 'ko': 0, 'walk': 3}[k]] for k, L in figs.items()}; ref = np.mean([f['y'] - f['top'] for f in figs['idle']])
for k, L in figs.items():
    s = STAND / (ref if k != 'walk' else tall[k]['y'] - tall[k]['top']); anchor = figs['idle'][0]['foot'] - figs['idle'][0]['cell']
    for f in L:
        f['s'] = s; f['x'] = f['cell'] + anchor if k != 'walk' else f['head'] + (tall[k]['foot'] - tall[k]['head'])
        if k != 'walk' and k != 'attack' and k != 'hit': f['y'] = max(q['y'] for q in L)        # these stand on one line of the sheet
    print(k, 'scale %.3f' % s, ['x %+.0f tall %.0f' % ((f['foot'] - f['cell']) * s, (f['y'] - f['top']) * s) for f in L])
allf = [f for L in figs.values() for f in L]
half = max(max(f['x'] - f['box'][0], f['box'][2] - f['x']) * f['s'] for f in allf); W = 2 * int(np.ceil(half)) + 6
H = int(np.ceil(max((f['y'] - f['box'][1]) * f['s'] for f in allf))) + ROOM + 4
def frame(f):
    s = f['s']; p = np.dstack([f['rgb'] * f['al'][..., None], f['al'] * 255]).round().clip(0, 255).astype(np.uint8); im = Image.fromarray(p, 'RGBA')
    im = im.transform((W * 2, H * 2), Image.AFFINE, (.5 / s, 0, f['x'] - W / 2 / s, 0, .5 / s, f['y'] - (H - ROOM) / s), Image.BICUBIC).resize((W, H), Image.BOX)
    p = np.asarray(im).astype(np.float32); t = p[..., 3:]; p[..., :3] = np.where(t > 0, p[..., :3] * 255 / np.maximum(t, 1), 0); return Image.fromarray(p.clip(0, 255).round().astype(np.uint8), 'RGBA')
def save(im, p, n=192): im.quantize(n, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(p, optimize=True); return os.path.getsize(p) / 1024
os.makedirs(OUT, exist_ok=True); fr = {k: [frame(f) for f in L] for k, L in figs.items()}
FILE = {'cast': 'skill'}
kb = sum(save(im, f'{OUT}/{FILE.get(k, k)}_{j:02d}.png') for k, L in fr.items() for j, im in enumerate(L)) + save(fr['idle'][0], f'{SPR}/lucienHealer.png', 256)
f = figs['walk'][1]; q = 540; x0, y0 = int(f['head'] - q / 2 + 25), int(f['box'][1] - 26)        # portrait: the biggest drawing of her, on paper
c = np.s_[max(0, y0):y0 + q, x0:x0 + q]; t = f['al'][c][..., None]; face = np.pad(f['rgb'][c] * t + np.array([250, 248, 243]) * (1 - t), ((max(0, -y0), 0), (0, 0), (0, 0)), constant_values=249)
Image.fromarray(face.clip(0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{SPR}/../portraits/lucienHealer.jpg', quality=88)
u = TALL / STAND; print(f'{W}x{H}, {kb:.0f} KB, "h": {H * u:.3f}, "y0": {-ROOM * u:.4f}')
if len(sys.argv) > 2:
    P = Image.new('RGB', (6 * W, 6 * H), (70, 105, 90))
    for j, L in enumerate(fr.values()):
        for i, im in enumerate(L): P.paste(im, (i * W, j * H), im)
    P.save(sys.argv[2], quality=92)
