#!/usr/bin/env python3
"""Cuts a sheet of standing people on flat green (2 rows of 4) into single figures:
python3 -I tools/square-art/cut-people.py SHEET id1,id2,... [preview.jpg]      ids row by row, left to right ('-' = leave out)
Writes assets/sprites/ID.png and prints the manifest lines. TALL = how high the tallest one on the sheet stands in the game.
Needs numpy, scipy, Pillow. The Square's sheet: /mnt/project-files/the-square/townspeople/square-people-sheet.jpeg"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
TALL, HIGH = 2.34, 512
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'sprites')
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.int16); ids = sys.argv[2].split(',')
r, g, b = im[..., 0], im[..., 1], im[..., 2]; over = g - np.maximum(r, b)                   # how much greener than anything else
a = np.clip(1 - (over - 24) / 110, 0, 1); a[over < 24] = 1
rgb = im.copy(); rgb[..., 1] = np.where(a < 1, np.minimum(g, np.maximum(r, b)), np.where(nd.binary_dilation(a < .99, iterations=3), np.minimum(g, np.maximum(r, b) + 4), g))
lab, n = nd.label(a > .5); size = nd.sum(a > .5, lab, range(1, n + 1)); big = [i + 1 for i in np.argsort(-size)[:len(ids)]]
box = nd.find_objects(lab); mid = im.shape[0] / 2
big.sort(key=lambda i: ((box[i - 1][0].start + box[i - 1][0].stop) / 2 > mid, box[i - 1][1].start))
tall = max(box[i - 1][0].stop - box[i - 1][0].start for i in big); show = []
for name, i in zip(ids, big):
    if name == '-': continue
    s = box[i - 1]; y0, y1, x0, x1 = max(0, s[0].start - 3), s[0].stop + 3, max(0, s[1].start - 3), s[1].stop + 3
    keep = nd.binary_dilation(lab[y0:y1, x0:x1] == i, iterations=2); al = a[y0:y1, x0:x1] * keep
    p = np.dstack([rgb[y0:y1, x0:x1], al * 255]).clip(0, 255).astype(np.uint8)
    f = Image.fromarray(p, 'RGBA'); k = HIGH / (tall + 6); pre = np.asarray(f).astype(np.float32); pre[..., :3] *= pre[..., 3:] / 255   # no green or black rim from shrinking
    small = np.asarray(Image.fromarray(pre.round().astype(np.uint8), 'RGBA').resize((round(f.width * k), round(f.height * k)), Image.LANCZOS)).astype(np.float32)
    small[..., :3] = np.where(small[..., 3:] > 0, small[..., :3] * 255 / np.maximum(small[..., 3:], 1), 0); f = Image.fromarray(small.clip(0, 255).astype(np.uint8), 'RGBA')
    f.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(OUT, name + '.png')); show.append(f)
    print('  "%s": {"h": %.2f, "smooth": true, "lazy": true},' % (name, TALL * f.height / HIGH), os.path.getsize(os.path.join(OUT, name + '.png')) // 1024, 'KB')
if len(sys.argv) > 3:
    W = Image.new('RGB', (sum(f.width for f in show), HIGH), (70, 60, 90)); x = 0
    for f in show: W.paste(f, (x, HIGH - f.height), f); x += f.width
    W.save(sys.argv[3])
