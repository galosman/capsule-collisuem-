"""Cut Valen's sheets (Justin's, six drawings in a row each, facing right) into assets/sprites/valen.png + valen/<state>_NN.png.
Run: python3 -I tools/cut-valen.py /mnt/project-files/commanders/valen/sheets [preview.jpg]   (needs numpy, pillow, scipy)
Sheets: idle, idle-arm, windup, attack, hit, ko on white, walk on pink. The 6th ko drawing isn't used: its sword is cut off at the edge.
A redrawn sheet = same file name, run it again and copy the printed numbers into the manifest.
White paper behind silver armour: only paper that reaches the edge of the sheet goes, plus closed gaps that are big AND as white as
the paper (PAPER). SHOW=1 lists the closed gaps with size, whiteness and place, x,y in the sheet."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{REPO}/assets/sprites/valen'; SRC = sys.argv[1]; PREV = sys.argv[2] if len(sys.argv) > 2 else None
K, STAND, H_STAND = .5, 950, 2.75        # scale of the white sheets, his height on them, his height in the game (a head taller than everybody)
GROUND, K_WALK = 986, .613               # ground line on the white sheets; the walk is drawn smaller
# In `attack` the blade of the 4th drawing lies on the 5th one's cape: the blade goes to the 4th, and the 5th isn't used.
BLADE = [(2650, 531), (2750, 583), (2820, 611), (2900, 645), (2950, 670), (2988, 698), (2950, 699), (2915, 692), (2850, 665), (2775, 634), (2700, 597), (2650, 570)]
GAPS = {'attack': [(2538, 560), (2536, 769), (2481, 789), (2605, 707)]}   # closed gaps that are paper although they look like bright steel
KNEES = [338, 1050, 1705, 2410, 3078, 3745]   # ko: x of the spot he stands or kneels on
STATES = {'idle': [('idle', i) for i in range(6)] + [('idle-arm', i) for i in range(6)], 'walk': [('walk', i) for i in range(6)],
          'raise': [('windup', i) for i in range(6)], 'attack': [('attack', i) for i in (0, 1, 2, 3, 5)], 'hit': [('hit', i) for i in range(6)], 'ko': [('ko', i) for i in range(5)]}
load = lambda s: np.asarray(Image.open(f'{SRC}/{s}.jpg').convert('RGB')).astype(np.float32)

def white(s):
    c = load(s); low = c.min(-1); lab, n = nd.label(low > 236); size = np.bincount(lab.ravel()); mean = nd.mean(low, lab, np.arange(n + 1))
    paper = np.zeros(n + 1, bool); rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); paper[rim[rim > 0]] = True
    paper |= ((size > 700) & (mean > 249.5) | (size > 1200) & (mean > 248.4)) & (np.arange(n + 1) > 0)
    for x, y in GAPS.get(s, []): paper[min((i for i in range(1, n + 1) if size[i] > 250), key=lambda i, C=nd.center_of_mass(np.ones_like(low), lab, np.arange(n + 1)): np.hypot(C[i][1] - x, C[i][0] - y))] = True
    if os.environ.get('SHOW'): print(s, [(int(size[i]), round(float(mean[i]), 1), [int(v) for v in nd.center_of_mass(lab == i)][::-1], bool(paper[i])) for i in range(1, n + 1) if size[i] > 600])
    out = paper[lab]; al = np.where(out, 0, 1).astype(np.float32); band = nd.binary_dilation(out, iterations=3) & ~out; far = nd.distance_transform_edt(~out)
    al[band] = np.maximum(np.clip((248 - low[band]) / 120, 0, 1), np.clip((far[band] - 1.5) / 2, 0, 1))
    return np.where(al[..., None] > .02, (c - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .02), 0).clip(0, 255), al

def pink(s):
    c = load(s); M = np.median(c[:30].reshape(-1, 3), 0); m = (np.minimum(c[..., 0], c[..., 2]) - c[..., 1]) / (min(M[0], M[2]) - M[1])
    al = np.clip(1 - m, 0, 1); al[m < .22] = 1; rgb = np.clip((c - (1 - al)[..., None] * M) / np.maximum(al, .12)[..., None], 0, 255)
    return rgb, np.clip((al - .35) / .4, 0, 1)

def split(s):
    rgb, al = (pink if s == 'walk' else white)(s); own = al > .5
    if s == 'attack':
        im = Image.new('L', own.shape[::-1]); d = ImageDraw.Draw(im); d.polygon(BLADE, fill=255); blade = np.asarray(im) > 0
        cut = nd.binary_dilation(blade, iterations=3) & ~blade & (np.arange(own.shape[1]) > 2735); al[cut] = 0; own = al > .5
        right = (np.arange(own.shape[1]) > 2732)[None, :] & ~blade; al4 = np.where(right & (np.arange(own.shape[1]) < 3372)[None, :], 0, al)   # the 5th drawing leaves
        al = al4; own = al > .5
    lab, n = nd.label(nd.binary_erosion(own, iterations=1)); size = np.bincount(lab.ravel()); size[0] = 0
    big = sorted(np.argsort(size)[-(5 if s == 'attack' else 6):], key=lambda k: np.nonzero(lab == k)[1].mean()); figs = []
    for k in big:   # only the figure itself: splatter is loose pieces
        m = nd.binary_dilation(lab == k, iterations=2); ys, xs = np.nonzero(m); f = al * m; G = ys.max() if s == 'walk' else GROUND
        zone = f[G - (70 if s != 'walk' else 55):G - 8]; feet = np.nonzero((zone > .5).any(0))[0]; ax = KNEES[len(figs)] if s == 'ko' else (feet.min() + feet.max()) / 2
        figs.append((np.dstack([rgb, f * 255]), ax, G - 6 if s == 'walk' else G, xs.min(), xs.max() + 1, ys.min(), ys.max() + 1, K_WALK if s == 'walk' else K))
    if s == 'attack': figs.insert(4, None)
    return figs

sheets = {s: split(s) for s in {s for l in STATES.values() for s, _ in l}}
rows = {n: [sheets[s][i] for s, i in l] for n, l in STATES.items()}; every = [f for r in rows.values() for f in r]
W = 2 * int(np.ceil(max(max(f[1] - f[3], f[4] - f[1]) * f[7] for f in every))) + 6
F = int(np.ceil(max((f[6] - f[2]) * f[7] for f in every))) + 2; H = F + int(np.ceil(max((f[2] - f[5]) * f[7] for f in every))) + 3
def place(f):
    p, ax, g, x0, x1, y0, y1, k = f; q = p[y0:y1, x0:x1].copy(); q[..., :3] *= q[..., 3:] / 255; w, h = max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k))
    s = np.dstack([np.asarray(Image.fromarray(q[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)]).clip(0, 255); s[..., :3] = (s[..., :3] / (np.maximum(s[..., 3:], 1) / 255)).clip(0, 255)
    o = np.zeros((H, W, 4), np.uint8); ty, tx = max(0, H - F - round((g - y0) * k)), max(0, W // 2 + round((x0 - ax) * k)); h, w = min(h, H - ty), min(w, W - tx); o[ty:ty + h, tx:tx + w] = s[:h, :w].astype(np.uint8); return Image.fromarray(o)
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(f'{OUT}/{f}')
def save(im, p): im.quantize(224, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(p, optimize=True); return os.path.getsize(p) / 1024
ims = {n: [place(f) for f in r] for n, r in rows.items()}
kb = save(ims['idle'][0], OUT + '.png') + sum(save(im, f'{OUT}/{n}_{i:02d}.png') for n, r in ims.items() for i, im in enumerate(r))
h = H_STAND * H / (STAND * K); print('canvas', W, H, round(kb), 'KB', '"h":', round(h, 3), '"y0":', round(-h * F / H, 4))
if PREV:
    P = Image.new('RGB', (W * 12, H * len(ims)), (90, 130, 90))
    for j, r in enumerate(ims.values()):
        for i, im in enumerate(r): P.paste(im, (W * i, H * j), im)
    P.resize((P.width * 2 // 5, P.height * 2 // 5), Image.LANCZOS).save(PREV, quality=90)
