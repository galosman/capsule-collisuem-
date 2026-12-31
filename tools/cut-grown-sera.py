"""Cut grown Seraphina's sheets (Justin's, white ground) into assets/sprites/seraphina.png + seraphina/.
Run: python3 -I tools/cut-grown-sera.py /mnt/project-files/commanders/seraphina-grown [preview.jpg]
Sheets: idle, attack, hit, ko, slam (6 cells of 832 px), walk (4 cells of 1024 px, drawn 1024/832 bigger). She stands on the same
spot of every cell, so the cells line the drawings up; only the walk is set down on its lowest shoe. Prints the manifest numbers."""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC = sys.argv[1]; REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{REPO}/assets/sprites/seraphina'
SHEETS = {'idle': (6, 397), 'attack': (6, 397), 'hit': (6, 397), 'ko': (6, 397), 'slam': (6, 397), 'walk': (4, 543)}   # drawings, where she stands in a cell
GROUND, K = 806, .625          # the ground line of the 832 px cells, scale to the game's picture
STAND, H_STAND = 700, 2.3      # her height in the idle drawing (px in the sheet), and in the game

KEEP = {('hit', 1): (415, 212), ('hit', 0): (478, 596), ('hit', 3): (476, 610), ('hit', 4): (487, 592), ('walk', 3): (547, 342), ('walk', 1): (463, 299), ('walk', 0): [(716, 919), (739, 919)], ('walk', 2): (765, 915)}   # white that is hers: teeth, shine on the armour
DROP = {('slam', 4): (7.5, 14), ('slam', 0): (7.5, 14)}   # pale pockets in the lightning loops: how blue paper may look there, how big a pocket has to be
def key(a, keep=(), drop=None):
    """white ground -> alpha, with the white taken back out of the soft edges and glows"""
    c = a.astype(np.float32); low = c.min(-1); lab, n = nd.label(low > 238); size = np.bincount(lab.ravel())
    rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); tint = nd.mean(c.max(-1) - low, lab, np.arange(n + 1))
    y = np.array([p[0] for p in nd.center_of_mass(np.ones_like(lab), lab, np.arange(n + 1))]) / a.shape[0]
    paper = (size > 60) & (np.nan_to_num(tint) < np.where(y < .32, 6.7, 5.6)) & (np.arange(n + 1) > 0)   # pockets of paper (hair, arms, cape holes); the white of the fire leans blue
    if drop: paper |= (size > drop[1]) & (np.nan_to_num(tint) < drop[0]) & (y > .6) & (np.arange(n + 1) > 0)
    for x, y in keep: paper[np.unique(lab[y - 9:y + 10, x - 14:x + 15])] = False
    out = np.isin(lab, rim[rim > 0]) | paper[lab]
    al = np.where(out, 0, 1).astype(np.float32); band = nd.binary_dilation(out, iterations=3) & ~out
    al[band] = np.clip((250 - low[band]) / 130, 0, 1); far = nd.distance_transform_edt(~out); al = np.where(band, np.maximum(al, np.clip((far - 1.5) / 2, 0, 1)), al)
    glow = (c[..., 2] - c[..., 0] > 14) & (low > 120)                                  # the fire's pale outer glow: see-through as far as it is pale
    near = nd.distance_transform_edt(~out) < 26; g = np.clip((252 - low) / 110, 0, 1); al = np.where(glow & near, np.minimum(al, np.maximum(g, np.clip((far - 12) / 14, 0, 1))), al)
    rgb = np.where(al[..., None] > .02, (c - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .02), 0).clip(0, 255)
    lab, n = nd.label(al > .15); size = np.bincount(lab.ravel()); al = np.where((lab > 0) & (size[lab] < 30), 0, al)   # specks
    return np.dstack([rgb, al * 255])

figs = {}
for name, (n, ax) in SHEETS.items():
    im = np.asarray(Image.open(f'{SRC}/{name}.jpeg').convert('RGB')); cw = im.shape[1] // n; figs[name] = []
    for i in range(n):
        k = KEEP.get((name, i), []); q = key(im[:, i * cw:(i + 1) * cw], k if isinstance(k, list) else [k], DROP.get((name, i))); s = 832 / cw; solid = q[..., 3] > 128
        if name == 'attack' and i == 2: q[..., 3] *= np.clip((cw - 1 - np.arange(cw)) / 70, 0, 1)[None]      # the blast runs into the edge of its cell
        foot = np.nonzero(solid.sum(1) > 6)[0].max() if name == 'walk' else GROUND
        ys, xs = np.nonzero(q[..., 3] > 20); figs[name].append((q, ax, foot, s * K, (xs.min() - ax) * s, (xs.max() - ax) * s, (ys.min() - foot) * s, (ys.max() - foot) * s))
allf = [f for v in figs.values() for f in v]
half = max(max(-f[4], f[5]) for f in allf); up = max(-f[6] for f in allf); down = max(f[7] for f in allf)
W, F = 2 * int(np.ceil(half * K)) + 4, int(np.ceil(down * K)) + 2; H = F + int(np.ceil(up * K)) + 2
def place(f):
    q, ax, foot, s, *_ = f; p = q.copy(); p[..., :3] *= p[..., 3:] / 255; im = Image.fromarray(p.round().clip(0, 255).astype(np.uint8), 'RGBA')
    im = im.transform((W * 2, H * 2), Image.AFFINE, (.5 / s, 0, ax - W / 2 / s, 0, .5 / s, foot - (H - F) / s), Image.BICUBIC).resize((W, H), Image.BOX)
    p = np.asarray(im).astype(np.float32); p[..., :3] = np.where(p[..., 3:] > 0, p[..., :3] * 255 / np.maximum(p[..., 3:], 1), 0)
    return Image.fromarray(p.round().clip(0, 255).astype(np.uint8), 'RGBA')
def save(im, path, n): im.quantize(n, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True); return os.path.getsize(path) / 1024
os.makedirs(OUT, exist_ok=True); rows = []; kb = 0
for name, v in figs.items():
    r = [place(f) for f in v]; rows.append(r); kb += sum(save(f, f'{OUT}/{name}_{i:02d}.png', 192) for i, f in enumerate(r))
kb += save(rows[0][0], OUT + '.png', 256)
u = H_STAND / (STAND * K); print(f'{W}x{H}, {kb:.0f} KB, "h": {H * u:.2f}, "y0": {-F * u:.3f}')
if len(sys.argv) > 2:
    P = Image.new('RGB', (6 * W, len(rows) * H), (46, 62, 84))
    for j, r in enumerate(rows):
        for i, f in enumerate(r): P.paste(f, (i * W, j * H), f)
    P.resize((P.width // 2, P.height // 2), Image.LANCZOS).save(sys.argv[2], quality=90)
    A = Image.new('RGB', (3 * W, H), (46, 62, 84))
    for i, f in enumerate([rows[0][3], rows[1][2], rows[4][0]]): A.paste(f, (i * W, 0), f)
    A.save(sys.argv[2] + '.close.png')
