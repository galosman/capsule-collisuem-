"""Cut Sora's nine sheets (Justin's: 4 or 6 drawings in a row on magenta, facing right) into assets/sprites/sora.png + sora/<state>_NN.png,
the talk-box face and the advisor portrait.
Run: python3 -I tools/cut-sora.py /mnt/project-files/sora/sheets [preview.jpg]   (needs numpy, pillow, scipy)
A redrawn sheet = same file name, run it again and copy the printed h / y0 into the manifest.
Sheets: idle, idle-listen (finger to the earpiece), idle-notes (writing) = one idle loop; walk (two real strides, so no smooth-walks);
hit; windup + attack = one loop `strike`; heal; ko. Every loose bit (sparks, crosses, the dropped device) goes with the nearest drawing."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = sys.argv[1]; PREV = sys.argv[2] if len(sys.argv) > 2 else None; OUT = f'{REPO}/assets/sprites/sora'
SCALE, STAND, H_STAND = .42, 974, 2.28   # crown to feet on the idle sheet, height in the game
# sheet: (drawings, size against the idle sheet)
SHEETS = {'idle': (4, 1), 'idle-listen': (4, 1.008), 'idle-notes': (4, .98), 'walk': (4, 1), 'hit': (6, .975), 'windup': (6, 1), 'attack': (6, 1), 'heal': (6, .98), 'ko': (6, 1)}
figs = {}
for name, (count, zoom) in SHEETS.items():
    c = np.asarray(Image.open(f'{SRC}/{name}.jpeg').convert('RGB')).astype(np.float32)
    pink = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1], 0, 255)
    al = np.where(pink < 26, 1, np.clip(1 - pink / 245, 0, 1)); al[al < .12] = 0; a = np.maximum(al, .12)[..., None]
    rgb = ((c - np.array([254, 0, 254]) * (1 - a)) / a).clip(0, 255)
    spill = (pink >= 26) | (nd.distance_transform_edt(pink < 150) < 4)   # no magenta left in edges and glows
    lid = rgb[..., 1] + 24
    for k in (0, 2):
        both = spill & (rgb[..., 0] > lid) & (rgb[..., 2] > lid); rgb[..., k] = np.where(both, lid, rgb[..., k])
    soft = (al < .97) & (rgb[..., 2] > 200) & (rgb[..., 0] > rgb[..., 1]); rgb[..., 0] = np.where(soft, rgb[..., 1], rgb[..., 0])   # glows stay blue, not lilac
    l, _ = nd.label(al > .12, np.ones((3, 3))); s = np.bincount(l.ravel()); s[0] = 0; boxes = nd.find_objects(l)
    big = sorted(np.argsort(s)[-count:], key=lambda k: boxes[k - 1][1].start)
    owner = {int(k): i for i, k in enumerate(big)}
    for k in np.nonzero(s > 25)[0]:
        if int(k) in owner: continue
        x = (boxes[k - 1][1].start + boxes[k - 1][1].stop) / 2
        owner[int(k)] = min(range(count), key=lambda i: max(boxes[big[i] - 1][1].start - x, x - boxes[big[i] - 1][1].stop, 0))
    cell = c.shape[1] / count; mine = [np.isin(l, [k for k, o in owner.items() if o == i]) for i in range(count)]
    def feet(m):
        b = np.nonzero(m.any(1))[0].max(); x = np.nonzero(m[b - 60:b + 1].any(0))[0]; return (x.min() + x.max()) / 2
    ref = 0 if name == 'ko' else count - 1; off = feet(l == big[ref]) - cell * (ref + .5)   # the standing drawing
    figs[name] = []
    for i, m in enumerate(mine):
        body = l == big[i]; ys, xs = np.nonzero(m); g = np.nonzero(body.any(1))[0].max() + 1
        if name.startswith('idle'): ax = feet(body)
        elif name == 'walk': ax = np.nonzero(body[430:560])[1].mean() + 4
        else: ax = cell * (i + .5) + off
        im = Image.fromarray(np.dstack([rgb * (al * m)[..., None], al * m * 255]).round().astype(np.uint8)[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')
        k = SCALE * zoom; im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        figs[name].append((im, (ax - xs.min()) * k, (g - ys.min()) * k))   # premultiplied, anchor x, ground line
    print(name, 'pieces per drawing:', [sum(1 for o in owner.values() if o == i) for i in range(count)])
every = [f for r in figs.values() for f in r]
HALF = int(np.ceil(max(max(ax, im.width - ax) for im, ax, g in every))) + 4
TOP = int(np.ceil(max(g for im, ax, g in every))) + 4; LOW = int(np.ceil(max(im.height - g for im, ax, g in every))) + 4
def place(f):
    im, ax, g = f; o = Image.new('RGBA', (2 * HALF, TOP + LOW)); o.paste(im, (round(HALF - ax), round(TOP - g)))
    q = np.asarray(o).astype(np.float32).copy(); q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0)
    return Image.fromarray(q.clip(0, 255).astype(np.uint8), 'RGBA')
loops = {'idle': figs['idle'] + figs['idle-listen'] + figs['idle-notes'], 'walk': figs['walk'], 'hit': figs['hit'], 'strike': figs['windup'] + figs['attack'], 'heal': figs['heal'], 'ko': figs['ko']}
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(f'{OUT}/{f}')
sys.path.insert(0, f'{REPO}/tools'); from sprite_palette import save
ims = {n: [place(f) for f in r] for n, r in loops.items()}
kb = save(ims['idle'][0], OUT + '.png') + sum(save(im, f'{OUT}/{n}_{i:02d}.png') for n, r in ims.items() for i, im in enumerate(r))
# head and shoulders of the first idle drawing: the talk box, and the advisor portrait on its blue card
im, ax, g = figs['idle'][0]; big = Image.open(f'{SRC}/idle.jpeg'); flat = ims['idle'][0]; top = round(TOP - g)
face = flat.crop((HALF - 67, top - 2, HALF + 73, top + 199)).resize((234, 336), Image.LANCZOS); kb += save(face, OUT + '/face.png')
card = Image.new('RGBA', (512, 512))
for y in range(512):
    t = y / 511; card.paste(tuple(round(a + (b - a) * t) for a, b in zip((36, 47, 78), (60, 78, 118))) + (255,), (0, y, 512, y + 1))
bust = flat.crop((HALF - 93, top - 12, HALF + 99, top + 180)).resize((512, 512), Image.LANCZOS); card.alpha_composite(bust); card.convert('RGB').save(f'{REPO}/assets/portraits/sora.jpg', quality=88)
h = H_STAND * (TOP + LOW) / (STAND * SCALE); print('canvas', flat.size, round(kb), 'KB', '"h":', round(h, 3), '"y0":', round(-h * LOW / (TOP + LOW), 4))
if PREV:
    W, T = flat.size; rows = [ims['idle'][:6], ims['idle'][6:], ims['walk'], ims['hit'], ims['strike'][:6], ims['strike'][6:], ims['heal'], ims['ko']]
    P = Image.new('RGB', (W * 6, T * len(rows)), (90, 160, 90))
    for j, r in enumerate(rows):
        for i, x in enumerate(r): P.paste(x, (W * i, T * j), x)
    P.save(PREV, quality=90)
