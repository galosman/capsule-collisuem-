"""Cut grown Lucien's sheet (Justin's, one row of 6 on white) into assets/sprites/lucienGrown.png + lucienGrown/pose_NN.png.
Run: python3 -I tools/cut-grown-lucien.py /mnt/project-files/commanders/lucien/grown/poses.png [preview.png]
Drawings: standing, wind-up, punch, hit, step, on the knees. manifest.json builds every state from them ("reuse").
A real walk sheet: cut it the same way into walk_NN.png, add a `walk` loop and drop the `walk` line in "reuse"."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{REPO}/assets/sprites/lucienGrown'
ANCHOR = [262, 740, 1235, 1930, 2412, 2890]   # x of the spot she stands on, per drawing (px in the sheet)
GROUND, K, STAND, H_STAND = 744, .625, 678, 2.25   # ground line, scale to the game's picture, her height in the sheet and in the game

c = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32); low = c.min(-1)
lab, n = nd.label(low > 238); size = np.bincount(lab.ravel()); ids = np.arange(n + 1)
rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); warm = nd.mean(c[..., 0] - c[..., 2], lab, ids)
paper = (size > 60) & (warm < 2.5) & (ids > 0)   # closed pockets of paper (braids, arms); the white of the shirt is warmer
paper[rim[rim > 0]] = True; out = paper[lab]
al = np.where(out, 0, 1).astype(np.float32); band = nd.binary_dilation(out, iterations=3) & ~out; far = nd.distance_transform_edt(~out)
al[band] = np.maximum(np.clip((250 - low[band]) / 130, 0, 1), np.clip((far[band] - 1.5) / 2, 0, 1))
al[384:412, 1110:1188] = 0   # a speed line that touches her back hand in the punch
rgb = np.where(al[..., None] > .02, (c - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .02), 0).clip(0, 255)
lab, n = nd.label(al > .3, np.ones((3, 3))); size = np.bincount(lab.ravel()); size[0] = 0; big = sorted(np.argsort(size)[-6:], key=lambda k: np.nonzero(lab == k)[1].mean())
figs = []
for k, ax in zip(big, ANCHOR):   # only the figure itself: speed lines and splatter are loose pieces
    m = nd.binary_dilation(lab == k, iterations=2); ys, xs = np.nonzero(m); figs.append((np.dstack([rgb, al * m * 255]), ax, xs.min() - ax, xs.max() - ax, ys.min(), ys.max()))
half = max(max(-f[2], f[3]) for f in figs); W = 2 * int(np.ceil(half * K)) + 4
F = int(np.ceil((max(f[5] for f in figs) - GROUND) * K)) + 2; H = F + int(np.ceil((GROUND - min(f[4] for f in figs)) * K)) + 2
def place(f):
    p = f[0].copy(); p[..., :3] *= p[..., 3:] / 255; im = Image.fromarray(p.round().clip(0, 255).astype(np.uint8), 'RGBA')
    im = im.transform((W * 2, H * 2), Image.AFFINE, (.5 / K, 0, f[1] - W / 2 / K, 0, .5 / K, GROUND - (H - F) / K), Image.BICUBIC).resize((W, H), Image.BOX)
    p = np.asarray(im).astype(np.float32); p[..., :3] = np.where(p[..., 3:] > 0, p[..., :3] * 255 / np.maximum(p[..., 3:], 1), 0)
    return Image.fromarray(p.round().clip(0, 255).astype(np.uint8), 'RGBA')
def save(im, path): im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True); return os.path.getsize(path) / 1024
os.makedirs(OUT, exist_ok=True); r = [place(f) for f in figs]; kb = sum(save(f, f'{OUT}/pose_{i:02d}.png') for i, f in enumerate(r)) + save(r[0], OUT + '.png')
y, s = 40, 300; Image.open(sys.argv[1]).convert('RGB').crop((275 - s // 2, y, 275 + s // 2, y + s)).resize((512, 512), Image.LANCZOS).save(f'{REPO}/assets/portraits/lucienGrown.jpg', quality=88)
u = H_STAND / (STAND * K); print(f'{W}x{H}, {kb:.0f} KB, "h": {H * u:.2f}, "y0": {-F * u:.3f}')
if len(sys.argv) > 2:
    P = Image.new('RGB', (3 * W, 2 * H), (90, 120, 90))
    for i, f in enumerate(r): P.paste(f, (i % 3 * W, i // 3 * H), f)
    P.save(sys.argv[2])
