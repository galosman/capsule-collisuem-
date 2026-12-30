"""Build even walks (like Seraphina's: long stride, legs passing, long stride with the OTHER leg, legs passing; the body sinks in the strides)
for Kwame, steady Therma, ice Therma (and fire Therma, only lined up) out of the drawings we have. Run AFTER their own cutters:
python3 -I tools/smooth-walks.py /mnt/project-files/walks/before [preview.png] [out folder]   (needs numpy, pillow, scipy)
SRC holds the walk drawings as the cutters made them (<id>/walk_NN.png). A character whose sheet is redrawn with two real strides = take the line out here."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = sys.argv[1]; PREV = sys.argv[2] if len(sys.argv) > 2 else None; OUT = sys.argv[3] if len(sys.argv) > 3 else f'{REPO}/assets/sprites'
sys.path.insert(0, f'{REPO}/tools'); from sprite_palette import save
def load(k, i):   # premultiplied
    a = np.asarray(Image.open(f'{SRC}/{k}/walk_{i:02d}.png').convert('RGBA')).astype(np.float32); a = a.copy(); a[..., :3] *= a[..., 3:] / 255; return a
def sample(a, x, y): return np.stack([nd.map_coordinates(a[..., c], [y, x], order=1, cval=0) for c in range(4)], -1)
def legs(a, hip, ground, top, foot, dl, dr, drop=0, soft=16):
    """move the feet dl / dr pixels sideways (growing from the hip down; top / foot = x of the line between the legs) and sink the body by drop"""
    H, W = a.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); ys = np.where(Y < hip + drop, Y - drop, np.where(Y > ground, Y, hip + (Y - hip - drop) * (ground - hip) / (ground - hip - drop)))
    t = np.clip((ys - hip) / (ground - hip), 0, 1); xs = X.copy()
    if dr > dl:   # apart: solve every row exactly, the cloth between the legs stretches
        for y in range(H):
            fx = np.arange(W, dtype=np.float32); q = np.clip((fx - (top + (foot - top) * t[y, 0])) / soft + .5, 0, 1); q = q * q * (3 - 2 * q); xs[y] = np.interp(fx, fx + t[y, 0] * (dl + (dr - dl) * q), fx)
        return sample(a, xs, ys)
    for _ in range(12): s = np.clip((xs - (top + (foot - top) * t)) / soft + .5, 0, 1); s = s * s * (3 - 2 * s); xs = X - t * (dl + (dr - dl) * s)
    return sample(a, xs, ys)
def shift(a, dx, dy, shape=None):
    o = np.zeros((*(shape or a.shape[:2]), 4), np.float32); H, W = o.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); return sample(a, X - dx, Y - dy)
def over(top, low): return top + low * (1 - top[..., 3:] / 255)
def clean(a):   # Therma's suit was cut with torn edges: round them off and draw the ink line again
    al = a[..., 3] / 255; soft = np.clip((nd.gaussian_filter((al > .5).astype(np.float32), 2.2) - .5) * 2.6 + .5, 0, 1); body = al > .5; lum = a[..., :3].mean(-1); dark = nd.gaussian_filter(((lum < 95) & body).astype(np.float32), 5) > .42 * nd.gaussian_filter(body.astype(np.float32), 5) + .05
    dark[:118] = False; idx = nd.distance_transform_edt(~nd.binary_erosion(body, iterations=2), return_indices=True)[1]; rgb = a[..., :3][idx[0], idx[1]]
    edge = np.clip(1 - (nd.distance_transform_edt(soft > .5) - 1) / 1.8, 0, 1)[..., None]; ink = np.array([18, 18, 30], np.float32); rgb = rgb * (1 - edge * .85) + ink * edge * .85
    new = np.concatenate([rgb * soft[..., None], soft[..., None] * 255], -1); return np.where(dark[..., None], new, a)
def upper(a, hem, hands):   # everything above the jacket's hem (points x, y), and the hands (x0, y0, x1, y1)
    H, W = a.shape[:2]; Y, X = np.mgrid[0:H, 0:W]; line = np.interp(np.arange(W), [p[0] for p in hem], [p[1] for p in hem]); m = np.clip((line[None] - Y) / 3 + .5, 0, 1)
    for x0, y0, x1, y1 in hands: m = np.maximum(m, (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1))
    return a * m[..., None]
def trousers(i, belt, box):   # fire Therma's legs: whole trousers without a jacket over them, the glow of her hands taken out
    a = load('thermaFire', i); a[:belt] = 0; a[:, :box[0]] = 0; a[:, box[1]:] = 0; a[:330, :box[2]] = 0; a[:330, box[3]:] = 0; a[:266, :box[2] + 34] = 0; a[:272, box[3] - 32:] = 0
    warm = a[..., 0] > a[..., 2] - 8; warm[470:] = False; a[..., 0] = np.where(warm, a[..., 1] * .95, a[..., 0]); a[..., 2] = np.where(warm, np.maximum(a[..., 2], a[..., 1] * 1.35), a[..., 2]); a[..., :3] *= [.9, 1.02, .98]; return a
def below(a, y, x0, x1): a = a.copy(); a[:y, :x0] = 0; a[:y, x1:] = 0; return a   # nothing of the trousers beside the jacket
walks = {}
walks['thermaFire'] = [shift(load('thermaFire', i), d, 0) for i, d in enumerate([0, -2, 4, 6])]   # she slid back 15 pixels and jumped forward again
# Kwame: only one long stride was drawn, the other one is a half step: widen it, sink both strides
k = [load('kwame', i) for i in range(4)]
walks['kwame'] = [legs(k[0], 215, 421, 250, 262, -4, 4, 9, 40), k[1], legs(k[3], 215, 421, 245, 218, -26, 24, 12, 44), k[2]]
# steady Therma: every stride was the same leg, two strides stood side by side, no bob
t = [clean(load('therma', i)) for i in range(6)]; ts = t[0].shape[:2]
f0, f2 = trousers(0, 240, (120, 430, 205, 330)), trousers(2, 240, (120, 430, 205, 330))
hem0 = [(0, 290), (248, 280), (262, 284), (296, 292), (304, 262), (342, 262), (347, 286), (360, 288), (576, 288)]; hands0 = [(195, 270, 238, 335), (380, 250, 430, 310)]
top = upper(t[0], hem0, hands0)
walks['therma'] = [over(shift(top, 0, 13), legs(shift(f0, 31, -14, ts), 250, 526, 312, 312, 14, -20, 0, 70)), t[1], over(shift(top, 0, 13), legs(shift(f2, 44, -13, ts), 250, 526, 308, 318, 18, -26, 0, 80)), t[4]]
# ice Therma: the second stride was the same leg again
c = [load('thermaIce', i) for i in range(4)]
hem = [(0, 290), (148, 286), (165, 290), (196, 293), (204, 268), (234, 262), (240, 284), (262, 287), (420, 286)]
walks['thermaIce'] = [c[0], c[1], over(upper(c[2], hem, []), below(below(below(legs(shift(f2, -48, -4, c[0].shape[:2]), 262, 535, 216, 224, 26, -34, 0, 100), 284, 0, 259), 273, 194, 250), 262, 194, 232)), c[3]]
rows = []
for n, w in walks.items():
    os.makedirs(f'{OUT}/{n}', exist_ok=True); ims = []
    for f in os.listdir(f'{OUT}/{n}'):
        if f.startswith('walk_'): os.remove(f'{OUT}/{n}/{f}')
    for i, a in enumerate(w):
        a = a.copy(); a[..., :3] = np.where(a[..., 3:] > 1, a[..., :3] * 255 / np.maximum(a[..., 3:], 1), 0); im = Image.fromarray(a.clip(0, 255).round().astype(np.uint8), 'RGBA'); save(im, f'{OUT}/{n}/walk_{i:02d}.png'); ims.append(im)
    rows.append(ims)
if PREV:
    P = Image.new('RGB', (4 * 576, sum(r[0].height for r in rows)), (225, 215, 195)); y = 0
    for r in rows:
        for i, im in enumerate(r): P.paste(im, (i * 576, y), im)
        y += r[0].height
    P.save(PREV)
