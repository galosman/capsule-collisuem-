"""Cut the Quota beast (Justin's cat and dog): sprites petBeastBig (his 9 sheets on magenta, facing right) and petBeast (the two as house pets, his picture on white).
Run: python3 -I tools/cut-petbeast.py /mnt/project-files/quota-beast [preview.jpg]   (needs numpy, pillow, scipy)
A redrawn sheet = same file name in sheets/, run it again and copy the printed h / y0 into the manifest.
idle1..3 + walk have 4 drawings of 1024 px, the other sheets 6 smaller ones: those are scaled by UP. Everybody stands in the middle of their cell."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = sys.argv[1]; PREV = sys.argv[2] if len(sys.argv) > 2 else None; OUT = f'{REPO}/assets/sprites/petBeastBig'
sys.path.insert(0, f'{REPO}/tools'); from sprite_palette import save
SCALE, UP, STAND, H_STAND, H_PAIR = .42, 914 / 640, 914, 3.3, 1.75   # height on the sheets, in the game, and of the two as pets
SETS = {'idle': ['idle1', 'idle2', 'idle3'], 'walk': ['walk'], 'windup': ['windup'], 'attack': ['attack'], 'hit': ['hit'], 'ko': ['ko'], 'ult': ['ult']}
def key(c):   # magenta away; the cat's purple fire is much less pink than the ground, so it stays
    pink = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1], 0, 255); al = np.clip((236 - pink) / 118, 0, 1); al[al < .08] = 0; a = np.maximum(al, .08)[..., None]
    rgb = np.where(al[..., None] < 1, (c - np.array([254, 1, 252]) * (1 - a)) / a, c).clip(0, 255)
    haze = (al < .97) & (rgb[..., 0] > rgb[..., 2] - 8) & (np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] > 24); g = rgb.mean(-1) * .75; rgb[haze] = g[haze][:, None]   # grey smoke that took on the ground's pink
    edge = nd.distance_transform_edt(al > .05) < 5; spill = edge & (np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] > 12) & (rgb.max(-1) < 190)   # a pink rim on the dark outline
    g = rgb.mean(-1) * .8; rgb[spill] = g[spill][:, None]; return rgb, al
figs = {}
for name, files in SETS.items():
    figs[name] = []
    for f in files:
        c = np.asarray(Image.open(f'{SRC}/sheets/{f}.jpeg').convert('RGB')).astype(np.float32); n = 4 if c.shape[0] > 900 else 6; W = c.shape[1] / n; k = SCALE * (1 if n == 4 else UP)
        rgb, al = key(c); lab, _ = nd.label(al > .4, np.ones((3, 3))); size = np.bincount(lab.ravel()); size[0] = 0; ob = nd.find_objects(lab)
        for j in sorted(np.argsort(size)[-n:], key=lambda j: ob[j - 1][1].start):
            i = len(figs[name]) % n if n == 6 else [q for q in range(4) if q * W <= (ob[j - 1][1].start + ob[j - 1][1].stop) / 2 < (q + 1) * W][0]
            near = nd.binary_dilation(lab == j, iterations=26); near[:, :int(i * W)] &= (lab == j)[:, :int(i * W)]; me = al * near * ~np.isin(lab, [x for x in np.argsort(size)[-n:] if x != j])   # sparks and smoke close by come along
            ys, xs = np.nonzero(me > .05); figs[name].append((np.dstack([rgb, me * 255]), (i + .5) * W, ob[j - 1][0].stop, xs.min(), xs.max() + 1, ys.min(), ys.max() + 1, k))
every = [f for r in figs.values() for f in r]
HALF = int(np.ceil(max(max(f[1] - f[3], f[4] - f[1]) * f[7] for f in every))) + 3; F = int(np.ceil(max((f[6] - f[2]) * f[7] for f in every))) + 3; T = int(np.ceil(max((f[2] - f[5]) * f[7] for f in every))) + 3
def shrink(p, k, dx, dy, size):   # premultiplied, so no dark or pink rims
    p = p.copy(); p[..., :3] *= p[..., 3:] / 255; q = np.asarray(Image.fromarray(p.round().clip(0, 255).astype(np.uint8), 'RGBA').resize((max(1, round(p.shape[1] * k)), max(1, round(p.shape[0] * k))), Image.LANCZOS)).astype(np.float32).copy()
    q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0); o = Image.new('RGBA', size); o.paste(Image.fromarray(q.clip(0, 255).astype(np.uint8), 'RGBA'), (dx, dy)); return o
def place(f): p, ax, g, x0, x1, y0, y1, k = f; return shrink(p[y0:y1, x0:x1], k, round(HALF + (x0 - ax) * k), round(T - (g - y0) * k), (2 * HALF, T + F))
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(f'{OUT}/{f}')
ims = {n: [place(f) for f in r] for n, r in figs.items()}
kb = save(ims['idle'][0], OUT + '.png') + sum(save(im, f'{OUT}/{n}_{i:02d}.png') for n, r in ims.items() for i, im in enumerate(r))
H = T + F; print('petBeastBig', (2 * HALF, H), round(kb), 'KB', '"h":', round(H_STAND * H / (STAND * SCALE), 3), '"y0":', round(-F / H, 4))
# the two as house pets
c = np.asarray(Image.open(f'{SRC}/cat-and-dog-reference.jpg').convert('RGB')).astype(np.float32); low = c.min(-1); lab, _ = nd.label(low > 246); rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); size = np.bincount(lab.ravel())
paper = np.isin(lab, rim[rim > 0]); ob = nd.find_objects(lab); print('closed white areas', [(int(j), int(size[j]), ob[j - 1][1].start, ob[j - 1][0].start) for j in np.argsort(size)[::-1][1:9] if j])
for j in np.argsort(size)[::-1][1:30]:   # gaps between the legs and the tail: pure white, unlike the fur
    if j and j not in rim and size[j] > 1000 and low[lab == j].mean() > 250: paper |= lab == j
al = np.where(paper, 0, 1).astype(np.float32); far = nd.distance_transform_edt(~paper); band = (far > 0) & (far < 4); al[band] = np.clip((252 - low[band]) / 110, .0, 1)
l2, _ = nd.label((al > .3), np.ones((3, 3))); s2 = np.bincount(l2.ravel()); s2[0] = 0; me = nd.binary_dilation(l2 == s2.argmax(), iterations=3); al *= me
rgb = np.where(al[..., None] > .02, (c - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .02), 0).clip(0, 255); ys, xs = np.nonzero(al > .05); p = np.dstack([rgb, al * 255])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
k = 420 / p.shape[0]; pair = shrink(p, k, 3, 3, (round(p.shape[1] * k) + 6, 426)); print('petBeast', pair.size, round(save(pair, f'{REPO}/assets/sprites/petBeast.png')), 'KB', '"h":', H_PAIR)
if PREV:
    W, Hh = ims['idle'][0].size; flat = [ims['idle'][:6], ims['idle'][6:], ims['walk'] + [pair], ims['windup'], ims['attack'], ims['hit'], ims['ko'], ims['ult']]; P = Image.new('RGB', (W * 6, Hh * len(flat)), (90, 160, 90))
    for j, r in enumerate(flat):
        for i, im in enumerate(r): P.paste(im, (W * i, Hh * j), im)
    P.save(PREV, quality=88)
