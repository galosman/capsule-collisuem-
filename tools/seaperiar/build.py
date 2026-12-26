#!/usr/bin/env python3
"""Builds Seaperiar's boss piece and her water archers from Justin's animation sheets (4 frames in a row on flat magenta, facing left):
python3 -I tools/seaperiar/build.py [preview.png [archer-preview.png]]
Reads every sheet listed in SHEETS from /mnt/project-files/seaperiar/, writes assets/sprites/aethelSerpent.png (first idle
frame) + aethelSerpent/<name>_NN.png, all on one canvas with the coils in the same spot, and prints the manifest numbers.
A new sheet = save it as sheet-<name>.jpg there, add a line to SHEETS, run again, add the loop to the manifest.
Every drawing keeps its height above the lowest point of its own sheet, so the coils stay on one floor line.
  pick  which drawings, in playing order (0 = the left one)    size  a sheet that came out bigger or smaller than idle
  at    no coils to line up: the middle of the drawing goes here instead (sheet pixels off her middle)
  dx    nudges a frame sideways (sheet pixels)                 eyes  (x, y) of an eye that lost its gold, per drawing
Needs numpy, scipy, Pillow."""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC = '/mnt/project-files/seaperiar/'
SHEETS = {
    # the left drawing has wider coils than the other three, so it stays out or she would twitch
    'idle': {'file': 'sheet-idle.jpg', 'pick': [1, 2, 3, 2],
             'eyes': {1: [(960, 241)], 2: [(1589, 235)], 3: [(2187, 244)]}},
    'walk': {'file': 'sheet-walk.jpg', 'pick': [0, 1, 2, 1], 'size': 1.22,       # slither
             'eyes': {0: [(196, 483)], 1: [(719, 508)], 2: [(1342, 536)]}},
    'attack': {'file': 'sheet-attack.jpg', 'pick': [0, 1, 2, 3],                 # claw strike, lands on drawing 1
               'eyes': {0: [(384, 292)], 1: [(881, 389)], 2: [(1477, 547)], 3: [(2129, 495)]}},
    'skill': {'file': 'sheet-burst.jpg', 'pick': [1, 0, 2, 2, 3],                # Brine Burst: spits on the third
              'eyes': {0: [(366, 221), (405, 220)], 1: [(970, 230)], 3: [(2179, 303), (2144, 314)]}},
    'windup': {'file': 'sheet-wave.jpg', 'pick': [0, 1],                         # Tidal Wave, held while the purple tiles are up
               'eyes': {0: [(359, 246), (399, 234)], 1: [(970, 242), (1005, 242)]}},
    'wave': {'file': 'sheet-wave.jpg', 'pick': [2, 2, 3], 'eyes': {2: [(1552, 402), (1584, 396)], 3: [(2090, 518)]}},      # and let go
    'flare': {'file': 'sheet-whip.jpg', 'pick': [0, 1], 'size': 1.14,            # Coil Whip, held
              'eyes': {0: [(295, 483), (258, 489)], 1: [(835, 563), (799, 573)]}},
    'coil': {'file': 'sheet-whip.jpg', 'pick': [2, 2, 3], 'size': 1.14, 'eyes': {2: [(1538, 441)], 3: [(2240, 383), (2204, 389)]}},
    'hit': {'file': 'sheet-hit.jpg', 'pick': [0, 1, 2, 3],
            'eyes': {0: [(478, 262), (437, 259)], 2: [(1479, 560), (1442, 573)]}},
    'ko': {'file': 'sheet-ko.jpg', 'pick': [0, 1, 2, 3]},
    'dive': {'file': 'sheet-dive.jpg', 'pick': [0, 1, 2, 3], 'at': {2: 0, 3: 0}},      # senses it, crouches, leaps, tail up
}
ARCHER = {n: {'file': 'sheet-archer.jpg', 'pick': [i]} for i, n in enumerate(['idle', 'windup', 'attack', 'hit'])}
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

def build(id, sheets, tallpx, world, preview=None, poses=False):
    """tallpx = height of the idle drawing in the game's files, world = on the board (a tile is 1.35), poses = one picture per name"""
    ref = None; made = {}
    for name, S in sheets.items():
        fr = cut(SRC + S['file']); floor = max(y + p.shape[0] for p, _, y in fr)
        for i in sorted(set(S['pick'])):
            p, x0, y0 = fr[i]
            for x, y in S.get('eyes', {}).get(i, []): gold(p, x - x0, y - y0, 9)
            p = np.pad(p, ((0, floor - y0 - p.shape[0]), (0, 0), (0, 0))); k = S.get('size', 1)
            if k != 1: p = np.dstack([nd.zoom(p[..., c], k, order=1) for c in range(4)])
            if ref is None: ref = low(p); refw = p.shape[1]; tall = p.shape[0]; off = 0
            else:
                q = low(p); W = max(q.shape[1], ref.shape[1]) * 2; f = lambda z: np.fft.rfft(z, W, axis=1)
                c = np.fft.irfft((f(ref) * np.conj(f(q))).sum(0), W); off = int(np.argmax(c)); off = (off - W if off > W / 2 else off) * 4
                if i in S.get('at', {}): off = int(refw / 2 - p.shape[1] / 2 + S['at'][i])
            made[name, i] = (p, off + S.get('dx', {}).get(i, 0))
    left = min(o for _, o in made.values()); right = max(o + p.shape[1] for p, o in made.values()); high = max(p.shape[0] for p, _ in made.values())
    half = max(refw / 2 - left, right - refw / 2); W = int(2 * half) + 2; k = tallpx / tall; size = (round(W * k), round(high * k)); show = []
    os.makedirs(OUT + '/' + id + '', exist_ok=True)
    for f in glob.glob(OUT + '/' + id + '/*.png'): os.remove(f)      # only this tool writes there
    total = 0; loops = {}
    for name, S in sheets.items():
        one = list(dict.fromkeys(S['pick'])); loops[name] = {'n': len(one)}      # a drawing that comes back is saved once, `i` in the manifest gives the order
        if one != S['pick']: loops[name]['i'] = [one.index(i) for i in S['pick']]
        for n, i in enumerate(one):
            p, o = made[name, i]; c = np.zeros((high, W, 4), np.float32); x = int(round(half - refw / 2 + o)); c[high - p.shape[0]:, x:x + p.shape[1]] = p
            s = np.asarray(Image.fromarray(c.round().clip(0, 255).astype(np.uint8), 'RGBA').resize(size, Image.LANCZOS)).astype(np.float32)
            s[..., :3] = np.where(s[..., 3:] > 0, s[..., :3] * 255 / np.maximum(s[..., 3:], 1), 0)
            im = Image.fromarray(s.clip(0, 255).astype(np.uint8), 'RGBA').quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
            show.append(im.convert('RGBA'))
            if name == 'idle' and n == 0: im.save(OUT + '/' + id + '.png')
            if poses and name == 'idle': continue
            path = f'{OUT}/{id}/{name}' + ('' if poses else f'_{n:02d}') + '.png'; im.save(path); total += os.path.getsize(path)
    print(id, 'canvas', size, ' "h": %.2f' % (world * size[1] / tallpx), total // 1024, 'KB in', len(show), 'frames', loops)
    if preview:
        v = Image.new('RGB', (size[0] * 6, size[1] * -(-len(show) // 6)), (70, 84, 92))
        for n, im in enumerate(show): v.paste(im, (n % 6 * size[0], n // 6 * size[1]), im)
        v.save(preview)

arg = sys.argv[1:]
build('aethelSerpent', SHEETS, 704, 4.3, arg[0] if arg else None)
build('waterArcher', ARCHER, 420, 2.2, arg[1] if len(arg) > 1 else None, poses=True)
