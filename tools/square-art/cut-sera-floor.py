"""Cuts Justin's two sheets of young Seraphina on the floor (6 figures each, one row on white).
  sad    → assets/sprites/seraphinaYoung/{bend,kneel,sit,lean,lie}.png, on the canvas of her other drawings (508x512). The last
           figure has no bag, so the one from the kneeling drawing lies on the floor behind her.
  happy  → assets/sprites/seraHappy.png + seraHappy/idle_00..05.png (on her stomach, feet kicking, one blink)
Run: python3 -I tools/square-art/cut-sera-floor.py SAD.jpeg HAPPY.jpeg [preview.jpg]     (needs numpy, scipy, Pillow)"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/assets/sprites'
W, H, FEET = 508, 512, 509
def figures(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.int16); low = a.min(-1)
    lab, _ = nd.label(low > 236); rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); size = np.bincount(lab.ravel()); bg = np.isin(lab, rim[rim > 0])
    for i in np.flatnonzero(size > 60):   # white between arm and body or between strands of hair, not eyes and paper
        if i and i not in rim:
            m = lab == i; around = nd.binary_dilation(m, iterations=7) & (low <= 236); y, x = nd.center_of_mass(m)
            v = 'gap' if np.median(low[m]) >= 246 and size[i] > 350 else 'keep'; print(os.path.basename(path), 'pocket', size[i], 'x %d y %d white %d' % (x, y, np.median(low[m])), v)
            if v == 'gap': bg |= m
    bg |= nd.binary_dilation(bg, iterations=2) & (low > 200) & ((a[..., 0] - low) < 26)
    fg = ~bg; lab, _ = nd.label(nd.binary_dilation(fg, iterations=3)); size = np.bincount((lab * fg).ravel()); size[0] = 0; out = []
    for i in sorted(np.argsort(size)[-6:], key=lambda i: nd.center_of_mass(lab == i)[1]):
        m = (lab == i) & fg; yy, xx = np.nonzero(m); out.append((m, xx.min(), yy.min(), xx.max(), yy.max()))
    return a.astype(np.float32), out
def put(a, m, S, cx, bottom, w=W, h=H, feet=FEET):
    al = np.clip((nd.gaussian_filter(m.astype(np.float32), .7) - .35) / .5, 0, 1); p = np.dstack([a * al[..., None], al * 255]).clip(0, 255).astype(np.uint8)
    # shrink first, then place: a plain affine this far down would skip pixels
    y0, x0 = int(bottom - feet / S), int(cx - w / S / 2); ch, cw = int(h / S), int(w / S); big = np.zeros((ch, cw, 4), np.uint8)
    ys, xs = max(0, y0), max(0, x0); part = p[ys:y0 + ch, xs:x0 + cw]; big[ys - y0:ys - y0 + part.shape[0], xs - x0:xs - x0 + part.shape[1]] = part
    q = np.asarray(Image.fromarray(big, 'RGBA').resize((w, h), Image.LANCZOS)).astype(np.float32); q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0)
    return Image.fromarray(q.clip(0, 255).round().astype(np.uint8), 'RGBA')
def save(im, path):
    os.makedirs(os.path.dirname(path), exist_ok=True); im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path)
a, f = figures(sys.argv[1]); S = 503 / (f[0][4] - f[0][2]); print('sad scale %.3f' % S, [t[1:] for t in f]); ims = []
for n, (m, x0, y0, x1, y1) in zip(('stand', 'bend', 'kneel', 'sit', 'lean', 'lie'), f):
    im = put(a, m, S, (x0 + x1) / 2, y1)
    if n == 'lie':
        k = f[2]; X, Y = np.meshgrid(np.arange(a.shape[1]), np.arange(a.shape[0])); r, g, b = a[..., 0], a[..., 1], a[..., 2]
        brown = k[0] & (X > k[1] - 5) & (X < 1612) & (Y > 752) & (Y < 920) & (r - g < 62); q, _ = nd.label(brown); brown = nd.binary_closing(q == np.bincount((q * brown).ravel())[1:].argmax() + 1, iterations=4) & k[0]; bag = put(a, brown, S, 1550, 915); on = Image.new('RGBA', (W, H)); on.alpha_composite(bag.rotate(-8, center=(W / 2, FEET), resample=Image.BICUBIC), (0, 0)); base = Image.new('RGBA', (W, H)); sx, sy = -132, -40
        base.paste(on, (sx, sy)); base.alpha_composite(im); im = base
    ims.append(im)
    if n != 'stand': save(im, f'{ROOT}/seraphinaYoung/{n}.png')
a, f = figures(sys.argv[2]); S = .43; w, h = 400, 260; print('happy', [t[1:] for t in f]); floor = max(t[4] for t in f); hap = []
step = (f[5][3] - f[0][3]) / 5   # the drawings are evenly spaced; the paper's end keeps them in line
for i, (m, x0, y0, x1, y1) in enumerate(f):
    im = put(a, m, S, x1 - 400, y1, w, h, h - 4); hap.append(im); save(im, f'{ROOT}/seraHappy/idle_0{i}.png')
save(hap[0], f'{ROOT}/seraHappy.png')
if len(sys.argv) > 3:
    v = Image.new('RGB', (W * 6, H + h), (90, 120, 150)); [v.paste(q, (i * W, 0), q) for i, q in enumerate(ims)]; [v.paste(q, (i * W, H), q) for i, q in enumerate(hap)]; v.resize((W * 4, (H + h) * 2 // 3)).save(sys.argv[3])
