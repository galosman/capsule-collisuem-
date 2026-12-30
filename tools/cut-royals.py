"""Cut the sheets of Valen's two undead royals (Justin's: 6 rows of 6 drawings on white, facing right) into assets/sprites/<id>.png + <id>/<state>_NN.png.
Run: python3 -I tools/cut-royals.py firstMaiden /mnt/project-files/commanders/first-maiden/sheets/all.jpg [preview.jpg]   (needs numpy, pillow, scipy)
     python3 -I tools/cut-royals.py cassius /mnt/project-files/commanders/cassius/sheets/all.jpg [preview.jpg]
A redrawn sheet = same grid, run it again and copy the printed numbers into the manifest.
Only paper goes: what reaches the edge of the sheet, plus closed gaps as white as the paper (between arm and body). SHOW=1 lists the closed gaps."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); WHO, SRC = sys.argv[1:3]; OUT = f'{REPO}/assets/sprites/{WHO}'; PREV = sys.argv[3] if len(sys.argv) > 3 else None
STAND, H_STAND = {'firstMaiden': (252, 2.3), 'cassius': (256, 2.5)}[WHO]     # crown to feet on the sheet, and in the game
# row: state, top, bottom, ground line, where she stands inside her cell
ROWS = [('idle', 0, 289, 283, 212), ('raise', 290, 590, 572, 200), ('attack', 595, 868, 858, 165), ('hit', 869, 1160, 1146, 190), ('walk', 1161, 1460, 1436, 200), ('ko', 1465, 1728, 1700, 175)]
if WHO == 'cassius': ROWS = [('idle', 0, 289, 278, 195), ('raise', 290, 590, 568, 195), ('attack', 595, 865, 853, 170), ('hit', 866, 1155, 1140, 190), ('walk', 1156, 1450, 1432, 195), ('ko', 1455, 1728, 1700, 185)]
c = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32); low = c.min(-1); CELL = c.shape[1] / 6
lab, n = nd.label(low > 238); size = np.bincount(lab.ravel()); mean = nd.mean(low, lab, np.arange(n + 1)); paper = np.zeros(n + 1, bool)
rim = np.unique(np.concatenate([lab[:3].ravel(), lab[-3:].ravel(), lab[:, :3].ravel(), lab[:, -3:].ravel()])); paper[rim[rim > 0]] = True
blue = nd.mean(c[..., 2] - c[..., 0], lab, np.arange(n + 1)); o = [None] + nd.find_objects(lab)
head = np.array([bool(q) and 1490 < q[0].start < 1575 for q in o])   # the white hair inside her crown as she falls
paper |= (size > 60) & (mean > 243.5) & (blue < (3.5 if WHO == 'firstMaiden' else 4.2)) & ~head & (np.arange(n + 1) > 0)   # the light of the lantern is blue, paper isn't
for x, y in {'firstMaiden': [(2132, 697), (2134, 1007), (1313, 352), (1699, 352), (925, 353)]}.get(WHO, []): paper[[i for i in range(1, n + 1) if size[i] > 60 and abs(o[i][1].start - x) < 3 and abs(o[i][0].start - y) < 3]] = True
if os.environ.get('SHOW'):
    for i in range(1, n + 1):
        if 60 < size[i] < 90000: print(int(size[i]), round(float(mean[i]), 1), round(float(blue[i]), 1), o[i][1].start, o[i][0].start, bool(paper[i]))
out = paper[lab]; al = np.where(out, 0, 1).astype(np.float32); band = nd.binary_dilation(out, iterations=3) & ~out; far = nd.distance_transform_edt(~out)
al[band] = np.maximum(np.clip((250 - low[band]) / 110, 0, 1), np.clip((far[band] - 1.5) / 2, 0, 1))
rgb = np.where(al[..., None] > .02, (c - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .02), 0).clip(0, 255)
figs = {}
for name, y0, y1, g, ax in ROWS:
    zone = np.zeros_like(out); zone[y0:y1] = True; l, m = nd.label(nd.binary_dilation((al > .15) & zone, iterations=2)); s = np.bincount(l.ravel()); s[0] = 0
    big = sorted(np.argsort(s)[-6:], key=lambda k: np.nonzero((l == k).any(0))[0].mean()); figs[name] = []
    for i, k in enumerate(big):
        ys, xs = np.nonzero((l == k) & (al > .1)); figs[name].append((np.dstack([rgb, al * (l == k) * 255]), round(CELL * i + ax), g, xs.min(), xs.max() + 1, ys.min(), ys.max() + 1))
every = [f for r in figs.values() for f in r]
W = 2 * max(max(f[1] - f[3], f[4] - f[1]) for f in every) + 4; F = max(f[6] - f[2] for f in every) + 2; H = F + max(f[2] - f[5] for f in every) + 2
def place(f):
    p, ax, g, x0, x1, y0, y1 = f; o = np.zeros((H, W, 4), np.uint8); ty, tx = H - F - (g - y0), W // 2 + x0 - ax; o[ty:ty + y1 - y0, tx:tx + x1 - x0] = p[y0:y1, x0:x1].astype(np.uint8); return Image.fromarray(o)
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(f'{OUT}/{f}')
from scipy.cluster.vq import kmeans2, vq
def save(im, p):   # own palette: Pillow's octree turned their muted blues and reds grey
    a = np.asarray(im).astype(np.float32); a[a[..., 3] < 4] = 0; q = a.reshape(-1, 4); see = q[q[:, 3] > 0]; w = np.array([1, 1, 1, .7], np.float32)
    pal = kmeans2(see[np.random.default_rng(1).choice(len(see), min(9000, len(see)), replace=False)] * w, 239, iter=12, minit='++', seed=1)[0] / w
    pal = np.vstack([[0, 0, 0, 0], pal]).clip(0, 255).round().astype(np.uint8); idx = np.zeros(len(q), np.uint8); idx[q[:, 3] > 0] = 1 + vq(see * w, pal[1:].astype(np.float32) * w)[0]
    o = Image.fromarray(idx.reshape(a.shape[:2])); o.putpalette(pal[:, :3].tobytes()); o.save(p, optimize=True, transparency=pal[:, 3].tobytes()); return os.path.getsize(p) / 1024
ims = {n: [place(f) for f in r] for n, r in figs.items()}
kb = save(ims['idle'][0], OUT + '.png') + sum(save(im, f'{OUT}/{n}_{i:02d}.png') for n, r in ims.items() for i, im in enumerate(r))
h = H_STAND * H / STAND; print('canvas', W, H, round(kb), 'KB', '"h":', round(h, 3), '"y0":', round(-h * F / H, 4))
if PREV:
    P = Image.new('RGB', (W * 6, H * 6), (90, 130, 90))
    for j, r in enumerate(ims.values()):
        for i, im in enumerate(r): P.paste(im, (W * i, H * j), im)
    P.save(PREV, quality=92)
