#!/usr/bin/env python3
"""Cleo's six sheets (white ground, everything facing right: idle 12, walk 4, attack 6, hit 6, ko 6, ult 6 drawings)
-> assets/sprites/cleo/ and the standing picture assets/sprites/cleo.png.
Run: python3 -I tools/cut-cleo.py /mnt/project-files/commanders/cleo/sheets [preview.jpg]
A redrawn sheet = save it there under the same name and run this again. Prints the manifest height.
All sheets share one framing (scale goes by the sheet's height). The red rim and red dots around her go, the smoke at
the staff stays half see-through; paper showing between staff, arm and cloak is told from her white clothes in gaps()."""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
SRC = sys.argv[1]; SPR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'sprites'); OUT = os.path.join(SPR, 'cleo'); os.makedirs(OUT, exist_ok=True)
SHEETS = {'idle': 12, 'walk': 4, 'attack': 6, 'hit': 6, 'ko': 6, 'ult': 6}
H, FOOT, TALL = 512, 4, 2.144          # canvas height, room under the feet, how tall she stands on the board (hood to sole)
DBG = os.environ.get('DBG')

def gaps(name, a, low, bg):
    """enclosed pieces of paper: neutral white (her clothes are washed: warmer and darker); a tiny one counts only on the staff's side"""
    lab, n = nd.label((low > 242) & ~bg); size = np.bincount(lab.ravel()); box = nd.find_objects(lab); out = np.zeros_like(bg)
    for i in np.flatnonzero(size > 24):
        if i == 0: continue
        s = box[i - 1]; m = lab[s] == i; med = np.median(low[s][m]); share = (low[s][m] > 250).mean(); warm = (a[s][m][:, 0] - a[s][m][:, 2]).mean()
        gap = warm < 3.5 and (size[i] > 150 or (s[1].start * SHEETS[name] / a.shape[1]) % 1 > .55)
        if DBG and size[i] > 150: print('  ', name, 'pocket %6d at %4d,%3d med %d pure %.2f warm %.1f %s' % (size[i], s[1].start, s[0].start, med, share, warm, 'GAP' if gap else ''))
        if gap: out[s] |= m
    return out

def figures(name, n):
    a = np.asarray(Image.open(f'{SRC}/{name}.jpeg').convert('RGB')).astype(np.int16); low = a.min(-1); K = a.shape[0] / 1024
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    red = (r - g > 45) & (np.abs(g - b) < 42) & (r > 120) & (r - g > 1.15 * (g - b) + 25)          # the rim: red, not her brown skin
    pale = low > 243; lab, _ = nd.label(pale); rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); bg = np.isin(lab, rim[rim > 0]); bg |= gaps(name, a, low, bg)
    # eat the red from outside, a few pixels at a time, never through her ink outline
    soft = red | ((r - g > 14) & (np.abs(g - b) < 22) & (low > 120))
    ash = (low > 208) & (r - b < 14); near9 = nd.binary_dilation(bg, mask=ash, iterations=round(9 * K)) | bg       # grey paper around the smoke and along the edge
    far = nd.binary_dilation(near9, mask=ash, iterations=round(16 * K)) & ~near9; lab, k = nd.label(far); lit = nd.mean(low, lab, range(k + 1)); warm = nd.mean(r - b, lab, range(k + 1))
    bg = near9 | (far & (np.nan_to_num(lit)[lab] > 236) & (np.nan_to_num(warm)[lab] < 2.5))                               # further in only where it really is paper, not her cloak
    paper = bg.copy()
    bg = nd.binary_propagation(bg, mask=bg | soft)
    ate = nd.binary_dilation(bg & ~paper, iterations=3)
    lab, k = nd.label(~bg); size = np.bincount(lab.ravel()); pale = nd.median(low, lab, range(k + 1)); bg |= (size[lab] < 260 * K * K) & (np.nan_to_num(pale)[lab] > 120) & (lab > 0) & nd.binary_dilation(ate, iterations=6)   # crumbs of the rim
    fg = ~bg
    # see-through edge and smoke: how much ink lies on the white paper
    near = nd.distance_transform_edt(fg); ink = np.clip((255 - low) / 200, 0, 1).astype(np.float32); al = np.where(fg, 1, 0).astype(np.float32)
    solid = nd.binary_opening(fg, iterations=max(2, round(7 * K))); solid = nd.binary_dilation(solid, iterations=max(2, round(8 * K))) & fg
    edge = fg & (near <= 2.5 * K + .5) & ~ate; al[edge] = np.maximum(ink[edge], np.clip((near[edge] - 1) / 2.5, 0, 1))
    loose = fg & ~solid; al[loose] = np.maximum(al[loose] * 0, np.clip((255 - low[loose]) / 170, 0, 1))
    lab, k = nd.label(nd.binary_dilation(fg, iterations=2)); size = np.bincount((lab * fg).ravel(), minlength=k + 1); size[0] = 0; box = nd.find_objects(lab)
    big = sorted(np.argsort(size)[-n:], key=lambda i: box[i - 1][1].start); own = {i: [i] for i in big}
    for i in np.flatnonzero(size > 60 * K * K):
        if i in own: continue
        s = box[i - 1]; m = (lab[s] == i) & fg[s]
        if red[s][m].mean() > .25 or (size[i] < 500 * K * K and np.median(low[s][m]) > 130): continue      # a red dot, a crumb of the rim
        x = (s[1].start + s[1].stop) / 2; own[min(big, key=lambda b: max(box[b - 1][1].start - x, x - box[b - 1][1].stop, 0))].append(i)
    rgb = a.astype(np.float32); t = np.maximum(al, .03)[..., None]; un = np.clip((rgb - 255 * (1 - t)) / t, 0, 255); rgb = np.where(al[..., None] < .995, un, rgb)
    # what is left of the pink bleed on the outline turns into ink
    bleed = ate & fg & ((r - g) > 25) & (np.abs(g - b) < 30) & (near < 4 * K + 1); v = np.minimum(g, b).astype(np.float32); rgb[bleed] = v[bleed][:, None] * .55
    res = []
    for i in big:
        m = np.isin(lab, own[i]); yy, xx = np.nonzero((lab == i) & fg); y1 = yy.max(); f = xx[yy > y1 - 90 * K]; ax = (f.min() + f.max()) / 2
        ys, xs = np.nonzero(m & (al > .05)); res.append(dict(rgb=rgb, al=al * m, x=ax, y=y1, box=(xs.min(), ys.min(), xs.max(), ys.max()), K=K, cell=0, w=a.shape[1] / n))
    for j, f in enumerate(res): f['cell'] = (j + .5) * f['w']
    return res

figs = {k: figures(k, n) for k, n in SHEETS.items()}
def hood(f):                                                                                          # top of the hood: first row with a wide piece left of the staff
    x = int(f['x']); s = f['al'][:, int(x - 110 * f['K']):int(x + 40 * f['K'])]; return np.flatnonzero((s > .8).sum(1) > 40 * f['K'])[0]
for k in ('walk',):                                                                                   # legs swing: line the walk up on the hood instead of the shoes
    def head(f): y = int(hood(f)); s = f['al'][y:int(y + 90 * f['K'])]; xs = np.nonzero((s > .8).sum(0) > 12 * f['K'])[0]; xs = xs[xs < f['x'] + 90 * f['K']]; return xs.min() if len(xs) else f['x']
    off = np.mean([(f['x'] - head(f)) / f['K'] for f in figs['idle']])
    for f in figs[k]: f['x'] = head(f) + off * f['K']
d = figs['ko'][0]['x'] - figs['ko'][0]['cell']
for f in figs['ko'][1:]: f['x'] = f['cell'] + d
for k, L in figs.items():
    print(k, ['x %+.0f y %.0f hood %.0f' % ((f['x'] - f['cell']) / f['K'], f['y'] / f['K'], (f['y'] - hood(f)) / f['K']) if k != 'ko' else round(f['y'] / f['K']) for f in L])
top = max((f['y'] - f['box'][1]) / f['K'] for L in figs.values() for f in L); S = (H - FOOT - 4) / top
half = max(max(f['x'] - f['box'][0], f['box'][2] - f['x']) / f['K'] for L in figs.values() for f in L); W = int(np.ceil(half * S)) * 2 + 4
stand = np.mean([(f['y'] - hood(f)) / f['K'] for f in figs['idle']]) * S

def frame(f):
    s = S / f['K']; w, h = round(W / s), round(H / s); x0, y0 = round(f['x'] - w / 2), round(f['y'] - (H - FOOT) / s)
    q = np.zeros((h, w, 4), np.float32); Y0, X0 = max(0, y0), max(0, x0); Y1, X1 = min(f['al'].shape[0], y0 + h), min(f['al'].shape[1], x0 + w)
    al = f['al'][Y0:Y1, X0:X1, None]; q[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] = np.concatenate([f['rgb'][Y0:Y1, X0:X1] * al, al * 255], -1)
    p = np.asarray(Image.fromarray(q.round().clip(0, 255).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)).astype(np.float32); t = p[..., 3:]
    p[..., :3] = np.where(t > 0, p[..., :3] * 255 / np.maximum(t, 1), 0); return Image.fromarray(p.clip(0, 255).round().astype(np.uint8), 'RGBA')
def save(im, p): im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(p, optimize=True); return os.path.getsize(p) / 1024
fr = {k: [frame(f) for f in L] for k, L in figs.items()}
kb = sum(save(im, f'{OUT}/{k}_{j:02d}.png') for k, L in fr.items() for j, im in enumerate(L)); save(fr['idle'][0], f'{SPR}/cleo.png')
json.dump({'width': W, 'height': H, 'foot': FOOT}, open(f'{OUT}/canvas.json', 'w'))
h = TALL * H / stand; print('canvas %d x %d, %d KB, manifest h %.3f y0 %.4f' % (W, H, kb, h, -h * FOOT / H))
if len(sys.argv) > 2:
    P = Image.new('RGB', (6 * W, 7 * H), (70, 105, 90)); y = 0; D = ImageDraw.Draw(P)
    for k, L in fr.items():
        for j, im in enumerate(L): P.paste(im, (j % 6 * W, (y + j // 6) * H), im); D.line([(j % 6 * W + W // 2, (y + j // 6) * H + H - 40), (j % 6 * W + W // 2, (y + j // 6) * H + H)], fill=(255, 255, 0))
        y += (len(L) + 5) // 6
    P.save(sys.argv[2], quality=92)
