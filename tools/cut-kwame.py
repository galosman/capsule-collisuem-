"""Cut Kwame's sheets (Justin's: 6 drawings in a row on white, facing right) into assets/sprites/kwame.png + kwame/<state>_NN.png.
Run: python3 -I tools/cut-kwame.py /mnt/project-files/kwame/sheets [preview.jpg]   (needs numpy, pillow, scipy)
A redrawn sheet = same file name, run it again and copy the printed h / y0 into the manifest.
walk.jpeg has 4 drawings on magenta; afterwards copy walk_*.png to /mnt/project-files/walks/before/kwame and run tools/smooth-walks.py, it makes the even walk of them. In idle, hit and walk he faces LEFT on the sheets, so those are mirrored (MIRROR).
Paper = what reaches the rim plus every closed gap over 232 (rope loops, dart ring, under the arms). His collar and the dart are darker, so they stay."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = sys.argv[1]; PREV = sys.argv[2] if len(sys.argv) > 2 else None; OUT = f'{REPO}/assets/sprites/kwame'
SCALE, GROUND, STAND, H_STAND = .45, 978, 911, 2.36   # ground line + crown to feet on the sheets, height in the game
FALL = [362, 1058, 1704, 2335, 3035, 3730]            # where the falling man stands in his cell (elsewhere: the middle of his boots)
MIRROR = {'idle', 'hit', 'walk'}
figs = {}
for name in ['idle', 'hit', 'ko', 'windup', 'attack', 'walk']:
    if not os.path.exists(f'{SRC}/{name}.jpeg'): continue
    c = np.asarray(Image.open(f'{SRC}/{name}.jpeg').convert('RGB')).astype(np.float32); low = c.min(-1)
    pink = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1], 0, 255) if name == 'walk' else None
    if pink is not None: low = np.where(pink > 150, 255, 0).astype(np.float32)
    lab, n = nd.label(low > 232); size = np.bincount(lab.ravel()); paper = size > 45; paper[0] = False
    for x, y in {'attack': [(2133, 301), (2766, 248)]}.get(name, []):   # the shine on the thrown dart
        o = nd.find_objects(lab); paper[[i + 1 for i, q in enumerate(o) if abs(q[1].start - x) < 4 and abs(q[0].start - y) < 4]] = False
    out = paper[lab]; al = np.where(out, 0, 1).astype(np.float32); band = nd.binary_dilation(out, iterations=3) & ~out; far = nd.distance_transform_edt(~out)
    al[band] = np.maximum(np.clip((248 - low[band]) / 120, 0, 1), np.clip((far[band] - 1.5) / 2, 0, 1))
    rgb = np.where(al[..., None] > .02, (c - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .02), 0).clip(0, 255)
    if pink is not None:
        al = np.where(pink < 26, 1, np.clip(1 - pink / 250, 0, 1)); al[al < .1] = 0; a = np.maximum(al, .1)[..., None]
        rgb = ((c - np.array([254, 0, 254]) * (1 - a)) / a).clip(0, 255); lid = rgb[..., 1:2] + 14; rgb[..., 0:1] = np.where(pink[..., None] >= 26, np.minimum(rgb[..., 0:1], lid), rgb[..., 0:1]); rgb[..., 2:3] = np.where(pink[..., None] >= 26, np.minimum(rgb[..., 2:3], lid), rgb[..., 2:3])
        glow = (far < 14) & (rgb[..., 2] > rgb[..., 1] + 1) & (rgb[..., 0] > rgb[..., 1] + 2)   # pink that crept into the rope
        rgb[..., 0] = np.where(glow, np.minimum(rgb[..., 0], rgb[..., 1] + 14), rgb[..., 0]); rgb[..., 2] = np.where(glow, rgb[..., 1] - 6, rgb[..., 2]).clip(0)
        dim = nd.gaussian_filter(((rgb[..., 2] > rgb[..., 1] + 3) & (al > .9)).astype(np.float32), 5) > .5; dim[:590] = False   # the far leg is drawn washed out: as dark as the near one, or it flickers
        k = nd.gaussian_filter(nd.binary_dilation(dim, iterations=4).astype(np.float32), 2)[..., None] * (al > 0)[..., None]; rgb = (rgb - k * np.array([32, 28, 40])).clip(0, 255)
    l, m = nd.label(al > .15, np.ones((3, 3))); s = np.bincount(l.ravel()); s[0] = 0; big = sorted(np.argsort(s)[-(4 if name == 'walk' else 6):], key=lambda k: np.nonzero((l == k).any(0))[0].mean())
    print(name, 'left out:', sorted([int(v) for i, v in enumerate(s) if i not in big and v > 40])[::-1]); figs[name] = []
    for i, k in enumerate(big):
        me = nd.binary_dilation(l == k, iterations=2) & np.isin(l, [0, k]); ys, xs = np.nonzero(me & (al > .02)); foot = np.nonzero((l == k)[GROUND - 70:GROUND + 10].any(0))[0]
        ax = FALL[i] if name == 'ko' else np.nonzero(me[430:540])[1].mean() + 8 if name == 'walk' else (foot.min() + foot.max()) / 2; g = 948 if name == 'ko' else GROUND
        figs[name].append((np.dstack([rgb, al * me * 255]), ax, g, xs.min(), xs.max() + 1, ys.min(), ys.max() + 1))
figs['throw'] = figs.pop('windup') + figs.pop('attack')
every = [f for r in figs.values() for f in r]
HALF = int(np.ceil(max(max(f[1] - f[3], f[4] - f[1]) for f in every))) + 6; F = max(f[6] - f[2] for f in every) + 6; H = F + max(f[2] - f[5] for f in every) + 6
size = (round(2 * HALF * SCALE), round(H * SCALE))
def place(f):
    p, ax, g, x0, x1, y0, y1 = f; o = np.zeros((H, 2 * HALF, 4), np.float32); ty, tx = H - F - (g - y0), round(HALF + x0 - ax); o[ty:ty + y1 - y0, tx:tx + x1 - x0] = p[y0:y1, x0:x1]
    o[..., :3] *= o[..., 3:] / 255; q = np.asarray(Image.fromarray(o.round().astype(np.uint8), 'RGBA').resize(size, Image.LANCZOS)).astype(np.float32).copy()
    q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0); return Image.fromarray(q.clip(0, 255).astype(np.uint8), 'RGBA')
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(f'{OUT}/{f}')
sys.path.insert(0, f'{REPO}/tools'); from sprite_palette import save
ims = {n: [place(f).transpose(Image.FLIP_LEFT_RIGHT) if n in MIRROR else place(f) for f in r] for n, r in figs.items()}
kb = save(ims['idle'][0], OUT + '.png') + sum(save(im, f'{OUT}/{n}_{i:02d}.png') for n, r in ims.items() for i, im in enumerate(r))
p, ax, g, x0, x1, y0, y1 = figs['idle'][0]; f = Image.fromarray(p[y0 - 4:y0 + 476, int(ax) - 160:int(ax) + 174].astype(np.uint8), 'RGBA').resize((234, 336), Image.LANCZOS); kb += save(f, OUT + '/face.png')   # head and shoulders for the talk box
h = H_STAND * H / STAND; print('canvas', size, round(kb), 'KB', '"h":', round(h, 3), '"y0":', round(-h * F / H, 4))
if PREV:
    W, T = size; flat = [(j, i % 6, im) for j, r in enumerate([ims['idle'], ims['hit'], ims['ko'], ims['throw'][:6], ims['throw'][6:]] + ([ims['walk']] if 'walk' in ims else [])) for i, im in enumerate(r)]
    P = Image.new('RGB', (W * 6, T * (flat[-1][0] + 1)), (90, 160, 90))
    for j, i, im in flat: P.paste(im, (W * i, T * j), im)
    P.save(PREV, quality=90)
