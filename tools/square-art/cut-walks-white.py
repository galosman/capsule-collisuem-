#!/usr/bin/env python3
"""Justin's walk sheets on WHITE (one person per sheet, 4 drawings in a row, facing right) -> assets/sprites/<id>/walk_00..03.png,
and the standing picture <id>.png on the same canvas (body in the middle, feet on the bottom edge):
python3 -I tools/square-art/cut-walks-white.py SHEETS_DIR [preview.jpg] [id,id]      (originals: /mnt/project-files/the-square/walk-sheets/<id>.jpeg)
White is only cut away where it touches the outside or is a pure white hole, so cream sleeves, aprons and flour stay.
A new sheet = save it there as <id>.jpeg + one line in WHO: x of the head in drawing 2 (at 1000 px sheet width), x of the head in <id>.png."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'sprites')
WHO = {'orangeSeller': (380, 97), 'grandmother': (386, 117), 'lutePlayer': (372, 108), 'baker': (362, 125), 'oldPainter': (380, 109), 'clothSeller': (358, 110), 'stonemason': (382, 131), 'artCollector': (372, 117)}
PALETTE = 'oldPainter'                                                                       # drawing 3 holds the palette elsewhere: body of drawing 2 on the legs of drawing 3
HEM = .685                                                                                   # the seam, just above the end of his apron, share of his height

def cut(path):
    c = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); low = c.min(-1); pale = low > 236
    lab, n = nd.label(pale); rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); size = np.bincount(lab.ravel()); pure = nd.median(low, lab, range(n + 1))
    out = np.isin(lab, rim[rim > 0]) | ((lab > 0) & (size[lab] > 40) & (np.nan_to_num(pure)[lab] > 246))
    lab, n = nd.label(low > 246); size = np.bincount(lab.ravel()); pure = nd.median(low, lab, range(n + 1)); out |= (lab > 0) & (size[lab] > 40) & (np.nan_to_num(pure)[lab] > 248)   # a hole that runs into something cream
    band = nd.binary_dilation(out, iterations=3) & ~out; a = np.where(out, 0, 1).astype(np.float32); a[band] = np.clip((255 - low[band]) / 150, 0, 1)
    far = nd.distance_transform_edt(~out); a = np.where(band, np.maximum(a, np.clip((far - 1.5) / 2, 0, 1)), a)
    rgb = np.where(a[..., None] > .02, (c - 255 * (1 - a[..., None])) / np.maximum(a[..., None], .02), 0).clip(0, 255)
    blob, m = nd.label(a > .5); big = np.argsort(-np.bincount(blob.ravel())[1:])[:4] + 1; box = nd.find_objects(blob); big = sorted(big, key=lambda i: box[i - 1][1].start); res = []
    for i in big:
        keep = nd.binary_dilation(blob == i, iterations=2); s = box[i - 1]; y0, y1, x0, x1 = s[0].start - 2, s[0].stop + 2, s[1].start - 2, s[1].stop + 2
        res.append((np.dstack([rgb, a * 255 * keep])[y0:y1, x0:x1], x0))
    return res, c.shape[1] / 1000

def grey(p): return (255 - p[..., :3].mean(-1)) * p[..., 3] / 255
def line_up(ref, p, top):                                                                     # how far p has to move so that head and shoulders lie on those of ref
    h = int(ref.shape[0] * top); A = grey(ref)[:h]; B = grey(p)[:h]; W = A.shape[1] + 2 * B.shape[1]; best = None
    q = np.zeros((h, W)); q[:, B.shape[1]:B.shape[1] + A.shape[1]] = A
    for dx in range(0, W - B.shape[1], 2):
        d = -(q[:B.shape[0], dx:dx + B.shape[1]][:min(h, B.shape[0])] * B).sum()
        if best is None or d < best[0]: best = (d, dx)
    return best[1] - B.shape[1]
def small(p, k):
    pre = p.copy(); pre[..., :3] *= pre[..., 3:] / 255; f = Image.fromarray(pre.round().clip(0, 255).astype(np.uint8), 'RGBA')
    q = np.asarray(f.resize((round(f.width * k), round(f.height * k)), Image.LANCZOS)).astype(np.float32); q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0)
    return Image.fromarray(q.clip(0, 255).astype(np.uint8), 'RGBA')
def save(im, path, n): im.quantize(n, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True); return os.path.getsize(path) / 1024

rows = []
for who in (sys.argv[3].split(',') if len(sys.argv) > 3 else WHO):
    head, mid = WHO[who]; parts, K = cut(os.path.join(sys.argv[1], who + '.jpeg')); old = Image.open(os.path.join(OUT, who + '.png')).convert('RGBA')
    if old.width % 2 == 0 and os.path.exists(os.path.join(OUT, who, 'walk_00.png')): mid = old.width / 2     # done before: already in the middle
    k = old.height / max(p.shape[0] for p, _ in parts); ref, rx = parts[1]; cx = head * K - rx; at = [cx - line_up(ref, p, .3) for p, _ in parts]
    if who == PALETTE:
        (a, _), (b, _) = parts[1], parts[2]; h = b.shape[0]; w = 2 * max(a.shape[1], b.shape[1]); big = np.zeros((h, w, 4), np.float32); y = round(h * HEM)
        def lay(p, c, rows_): x = round(w / 2 - c); t = np.zeros_like(big); q = p[:h]; t[:q.shape[0], x:x + p.shape[1]] = q; m = np.zeros((h, 1), bool); m[rows_] = True; return t * m[..., None]
        legs, body = lay(b, at[2], slice(y, h)), lay(a, at[1], slice(0, y)); big = np.where(body[..., 3:] > 0, body, legs); xs = np.nonzero(big[..., 3].max(0) > 0)[0]; parts[2] = (big[:, xs[0]:xs[-1] + 1], 0); at[2] = w / 2 - xs[0]
    W = 2 * int(np.ceil(max([max(c, p.shape[1] - c) * k for (p, _), c in zip(parts, at)] + [mid, old.width - mid]))) + 4; H = old.height; fr = []
    for (p, _), c in zip(parts, at):
        s = small(p, k); f = Image.new('RGBA', (W, H)); f.paste(s, (round(W / 2 - c * k), H - s.height)); fr.append(f)
    base = Image.new('RGBA', (W, H)); base.paste(old, (round(W / 2 - mid), 0)); d = os.path.join(OUT, who); os.makedirs(d, exist_ok=True)
    kb = save(base, os.path.join(OUT, who + '.png'), 256) + sum(save(f, os.path.join(d, 'walk_%02d.png' % i), 128) for i, f in enumerate(fr)); print(who, W, H, round(kb), 'KB'); rows.append([base] + fr)
if len(sys.argv) > 2:
    P = Image.new('RGB', (5 * 380, 520 * len(rows)), (40, 60, 90))
    for j, r in enumerate(rows):
        for i, f in enumerate(r): P.paste(f, (i * 380 + 190 - f.width // 2, j * 520 + 515 - f.height), f)
    P.save(sys.argv[2], quality=90)
