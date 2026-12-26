#!/usr/bin/env python3
"""Builds Seaperiar's boss piece from Justin's animation sheets (4 frames in a row on flat magenta, facing left):
python3 -I tools/seaperiar/build.py [preview.png]
Reads every sheet listed in SHEETS from /mnt/project-files/seaperiar/, writes assets/sprites/aethelSerpent.png (first idle
frame) + aethelSerpent/<name>_NN.png, all on one canvas with the coils in the same spot, and prints the manifest numbers.
A new sheet = save it as sheet-<name>.jpg there, add a line to SHEETS, run again, add the loop to the manifest.
  pick  which drawings, in playing order (0 = the left one)    size  a sheet that came out bigger or smaller than idle
  dx    nudges a frame sideways (sheet pixels)                 eyes  (x, y) of an eye that lost its gold, per drawing
Needs numpy, scipy, Pillow."""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC = '/mnt/project-files/seaperiar/'
HIGH = 704          # height of the idle drawing in the game's files
WORLD = 4.3         # and on the board (a tile is 1.35)
SHEETS = {
    # the left drawing has wider coils than the other three, so it stays out or she would twitch
    'idle': {'file': 'sheet-idle.jpg', 'pick': [1, 2, 3, 2],
             'eyes': {1: [(960, 241)], 2: [(1589, 235)], 3: [(2187, 244)]}},
}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'sprites')

def cut(path, n=4):
    A = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); m = np.minimum(A[..., 0], A[..., 2]) - A[..., 1]
    key = np.median(A[:40].reshape(-1, 3), axis=0); a = np.clip(1 - (m - 34) / 150, 0, 1)
    C = np.where(a[..., None] > .05, (A - (1 - a[..., None]) * key) / np.maximum(a[..., None], .05), 0)
    lim = C[..., 1] + 8; over = np.minimum(C[..., 0], C[..., 2]) > lim      # nothing on her is pink: that is the background shining in
    for c in (0, 2): C[..., c] = np.where(over, np.minimum(C[..., c], lim), C[..., c])
    C[..., 1] = np.where(nd.binary_dilation(a < .98, iterations=2), np.minimum(C[..., 1], np.maximum(C[..., 0], C[..., 2]) + 4), C[..., 1])      # and no green rim from taking it out
    lab, k = nd.label(a > .4); size = nd.sum(a > .4, lab, range(1, k + 1)); big = sorted((np.argsort(-size)[:n] + 1), key=lambda i: nd.center_of_mass(lab == i)[1])
    out = []
    for i in big:
        s = nd.find_objects(lab)[i - 1]; y0, y1, x0, x1 = max(0, s[0].start - 3), s[0].stop + 3, max(0, s[1].start - 3), s[1].stop + 3
        keep = nd.binary_dilation(lab[y0:y1, x0:x1] == i, iterations=2); al = a[y0:y1, x0:x1] * keep
        out.append((np.dstack([C[y0:y1, x0:x1].clip(0, 255) * al[..., None], al * 255]).astype(np.float32), x0, y0))
    return out

def gold(p, x, y, r):
    """the iris glows again: the light parts of the eye around (x, y) turn gold"""
    yy, xx = np.mgrid[:p.shape[0], :p.shape[1]]; w = np.clip(1.4 - np.hypot((xx - x) / r, (yy - y) / (r * .7)), 0, 1)
    L = p[..., :3].mean(2); k = w * np.clip((L - 70) / 60, 0, 1)
    for c, v in enumerate((255, 196, 60)): p[..., c] += (np.minimum(255, v * np.clip(L / 150, .6, 1.1)) - p[..., c]) * k

def low(p):           # the coils: what stays put from drawing to drawing
    return nd.zoom((p[-430:, :, 3] > 128).astype(np.float32), .25, order=1)

ref = None; made = {}
for name, S in SHEETS.items():
    fr = cut(SRC + S['file'])
    for i in sorted(set(S['pick'])):
        p, x0, y0 = fr[i]
        for x, y in S.get('eyes', {}).get(i, []): gold(p, x - x0, y - y0, 9)
        k = S.get('size', 1)
        if k != 1: p = np.dstack([nd.zoom(p[..., c], k, order=1) for c in range(4)])
        if ref is None: ref = low(p); refw = p.shape[1]; tall = p.shape[0]; off = 0
        else:
            q = low(p); W = max(q.shape[1], ref.shape[1]) * 2; f = lambda z: np.fft.rfft(z, W, axis=1)
            c = np.fft.irfft((f(ref) * np.conj(f(q))).sum(0), W); off = int(np.argmax(c)); off = (off - W if off > W / 2 else off) * 4
        made[name, i] = (p, off + S.get('dx', {}).get(i, 0))
left = min(o for _, o in made.values()); right = max(o + p.shape[1] for p, o in made.values()); high = max(p.shape[0] for p, _ in made.values())
half = max(refw / 2 - left, right - refw / 2); W = int(2 * half) + 2; k = HIGH / tall; size = (round(W * k), round(high * k)); show = []
os.makedirs(OUT + '/aethelSerpent', exist_ok=True)
for f in glob.glob(OUT + '/aethelSerpent/*.png'): os.remove(f)      # only this tool writes there
total = 0
for name, S in SHEETS.items():
    for n, i in enumerate(S['pick']):
        p, o = made[name, i]; c = np.zeros((high, W, 4), np.float32); x = int(round(half - refw / 2 + o)); c[high - p.shape[0]:, x:x + p.shape[1]] = p
        s = np.asarray(Image.fromarray(c.round().clip(0, 255).astype(np.uint8), 'RGBA').resize(size, Image.LANCZOS)).astype(np.float32)
        s[..., :3] = np.where(s[..., 3:] > 0, s[..., :3] * 255 / np.maximum(s[..., 3:], 1), 0)
        im = Image.fromarray(s.clip(0, 255).astype(np.uint8), 'RGBA').quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
        path = f'{OUT}/aethelSerpent/{name}_{n:02d}.png'; im.save(path); total += os.path.getsize(path); show.append(im.convert('RGBA'))
        if name == 'idle' and n == 0: im.save(OUT + '/aethelSerpent.png')
print('canvas', size, ' "h": %.2f' % (WORLD * size[1] / HIGH), total // 1024, 'KB in', len(show), 'frames', {k: v[1] for k, v in made.items()})
if len(sys.argv) > 1:
    v = Image.new('RGB', (size[0] * len(show), size[1]), (70, 84, 92))
    for n, im in enumerate(show): v.paste(im, (n * size[0], 0), im)
    v.save(sys.argv[1])
