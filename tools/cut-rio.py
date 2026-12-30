"""Cut Rio's standing sheet (Justin's: 4 drawings in a row on magenta, wings in four positions) into assets/sprites/rio.png + rio/idle_NN.png and
the portrait. Run: python3 -I tools/cut-rio.py /mnt/project-files/rio/sheets [preview.jpg]   (needs numpy, pillow, scipy)
Only this one sheet exists so far; attack, skill, hit, knock-out and ULT borrow from it (manifest `reuse`). A new sheet = one line in SHEETS, and the loop in the manifest."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = sys.argv[1]; PREV = sys.argv[2] if len(sys.argv) > 2 else None; OUT = f'{REPO}/assets/sprites/rio'
SCALE, H_STAND = .42, 2.42   # size of the pictures; crown of the hat to the feet in the game
SHEETS = {'idle': 4}
figs, stand = {}, 0
for name, count in SHEETS.items():
    c = np.asarray(Image.open(f'{SRC}/{name}.jpg').convert('RGB')).astype(np.float32)
    pink = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1], 0, 255)
    al = np.where(pink < 30, 1, np.clip(1 - pink / 245, 0, 1)); al[al < .12] = 0; a = np.maximum(al, .12)[..., None]
    rgb = ((c - np.array([254, 0, 254]) * (1 - a)) / a).clip(0, 255)
    spill = (pink >= 30) | (nd.distance_transform_edt(pink < 150) < 4); lid = rgb[..., 1] + 22
    for k in (0, 2):
        both = spill & (rgb[..., 0] > lid) & (rgb[..., 2] > lid); rgb[..., k] = np.where(both, lid, rgb[..., k])
    l, _ = nd.label(al > .12, np.ones((3, 3))); s = np.bincount(l.ravel()); s[0] = 0; boxes = nd.find_objects(l)
    big = sorted(np.argsort(s)[-count:], key=lambda k: boxes[k - 1][1].start); owner = {int(k): i for i, k in enumerate(big)}
    for k in np.nonzero(s > 120)[0]:
        if int(k) in owner: continue
        b = boxes[k - 1]; x = (b[1].start + b[1].stop) / 2
        owner[int(k)] = min(range(count), key=lambda i: max(boxes[big[i] - 1][1].start - x, x - boxes[big[i] - 1][1].stop, 0))
    figs[name] = []
    for i in range(count):
        m = np.isin(l, [k for k, o in owner.items() if o == i]); body = l == big[i]; ys, xs = np.nonzero(m); g = np.nonzero(body.any(1))[0].max() + 1
        bx = np.nonzero(body[g - 60:g].any(0))[0]; ax = (bx.min() + bx.max()) / 2 - 10
        hat = int(np.nonzero(body[:, int(ax) - 40:int(ax) + 20].any(1))[0].min()); stand = stand or g - hat
        im = Image.fromarray(np.dstack([rgb * (al * m)[..., None], al * m * 255]).round().astype(np.uint8)[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')
        im = im.resize((round(im.width * SCALE), round(im.height * SCALE)), Image.LANCZOS); figs[name].append((im, (ax - xs.min()) * SCALE, (g - ys.min()) * SCALE)); print(name, i, 'hat to feet', g - hat)
every = [f for r in figs.values() for f in r]
HALF = int(np.ceil(max(max(ax, im.width - ax) for im, ax, g in every))) + 3
TOP = int(np.ceil(max(g for im, ax, g in every))) + 3; LOW = int(np.ceil(max(im.height - g for im, ax, g in every))) + 3
def place(f):
    im, ax, g = f; o = Image.new('RGBA', (2 * HALF, TOP + LOW)); o.paste(im, (round(HALF - ax), round(TOP - g)))
    q = np.asarray(o).astype(np.float32).copy(); q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0)
    return Image.fromarray(q.clip(0, 255).astype(np.uint8), 'RGBA')
os.makedirs(OUT, exist_ok=True)
sys.path.insert(0, f'{REPO}/tools'); from sprite_palette import save
ims = {n: [place(f) for f in r] for n, r in figs.items()}; kb = save(ims['idle'][0], OUT + '.png') + sum(save(im, f'{OUT}/{n}_{i:02d}.png') for n, r in ims.items() for i, im in enumerate(r))
card = Image.new('RGBA', (512, 512))
for y in range(512):
    t = y / 511; card.paste(tuple(round(a + (b - a) * t) for a, b in zip((66, 38, 24), (150, 92, 52))) + (255,), (0, y, 512, y + 1))
flat = ims['idle'][1]; top = round(TOP - stand * SCALE); bust = flat.crop((HALF - 100, top - 14, HALF + 100, top + 186)).resize((512, 512), Image.LANCZOS); card.alpha_composite(bust); card.convert('RGB').save(f'{REPO}/assets/portraits/rio.jpg', quality=88)
h = H_STAND * (TOP + LOW) / (stand * SCALE); print('canvas', flat.size, round(kb), 'KB', '"h":', round(h, 3), '"y0":', round(-h * LOW / (TOP + LOW), 4))
if PREV:
    W, T = flat.size; P = Image.new('RGB', (W * 4 + 512, max(T, 512)), (90, 160, 90))
    for i, x in enumerate(ims['idle']): P.paste(x, (W * i, 0), x)
    P.paste(card.convert('RGB'), (W * 4, 0)); P.save(PREV, quality=90)
