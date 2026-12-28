# Cuts Justin's sheets of ice Therma ("Therma, Ice Cold") into assets/sprites/thermaIce/.
#   python3 -I tools/cut-ice-therma.py /mnt/project-files/commanders/therma-ice/sheets [preview.jpg]
# Drawings in a row on magenta, facing right, all of them on one line. A new sheet = save it there, one line in LOOPS (COUNT if
# it isn't six, TALL = how high she stands on that sheet, TOUCH = where two drawings touch), run it again, copy the printed
# numbers into the manifest.
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

SRC = sys.argv[1]; PREV = sys.argv[2] if len(sys.argv) > 2 else None
ASSETS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets')
ID = 'thermaIce'
LOOPS = {'idle': [('idle', i) for i in range(6)], 'ice': [('ice', i) for i in range(6)],
         'walk': [('walk', i) for i in range(4)], 'hit': [('hit', i) for i in range(4)], 'ko': [('ko', i) for i in range(5)]}
COUNT = {'walk': 4, 'hit': 4, 'ko': 5}
TALL = {'walk': 1282, 'hit': 1282, 'ko': 1282}                 # pixels on the sheet; not listed = the first drawing of idle
TOUCH = {'ko': [(1903, 1286), (1905, 1307), (1893, 1315), (1881, 1321), (1868, 1338)]}   # her hand against the next drawing's shoe
STAND = 509                                # how tall she stands in the files, the same as fire Therma
W, H, F = 420, 545, 10                     # one canvas for all; F = room under her feet
H_STAND = 2.3                              # how tall she is in the game

def key(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    M = np.median(a[:40].reshape(-1, 3), 0)
    m = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / min(M[0], M[2])
    al = np.clip(1 - m, 0, 1); al[m < .22] = 1                # her hair leans to violet, keep it solid
    rgb = np.clip((a - (1 - al)[..., None] * M) / np.maximum(al, .12)[..., None], 0, 255)
    rim = ndi.binary_dilation(al < .9, iterations=4)          # no violet edge around her hair and jacket
    over = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, 255) * rim
    rgb[..., 0] -= over; rgb[..., 2] -= over
    body = ndi.binary_dilation(ndi.binary_opening(al > .9, iterations=3), iterations=5)
    soft = np.clip((al - .3) / .4, 0, 1)
    mist = ~body & (a[..., 1] > 24)                           # her breath in the cold: pale blue, see-through
    rgb[mist] = (214, 238, 255); soft = np.where(mist, np.clip(a[..., 1] / 190, 0, .75), soft)
    return np.dstack([rgb, soft * 255]).astype(np.uint8)

def split(name, px):
    if name in TOUCH:
        gap = Image.new('L', (px.shape[1], px.shape[0])); ImageDraw.Draw(gap).line(TOUCH[name], fill=255, width=6); px[np.asarray(gap) > 0, 3] = 0
    n = COUNT.get(name, 6); on = px[..., 3] > 24; lab, k = ndi.label(px[..., 3] > 150 if name in TOUCH else ndi.binary_dilation(on, iterations=2))
    big = np.argsort(ndi.sum(on, lab, range(1, k + 1)))[::-1][:n] + 1; com = ndi.center_of_mass(on, lab, big)
    own = np.zeros(on.shape, int)
    for i, (_, b) in enumerate(sorted((c[1], b) for c, b in zip(com, big))): own[lab == b] = i + 1
    near = ndi.distance_transform_edt(own == 0, return_distances=False, return_indices=True)   # breath belongs to whoever stands closest
    own = own[near[0], near[1]] * on; out = []
    for i in range(n):
        p = px.copy(); p[own != i + 1] = 0; ys, xs = np.nonzero(p[..., 3] > 200)
        low = np.nonzero((p[ys.max() - 100:ys.max(), :, 3] > 200).any(0))[0]
        out.append((p, (low.min() + low.max()) / 2, ys.max(), ys.min()))
    return out

sheets = {s: split(s, key(Image.open(os.path.join(SRC, s + '.jpg')))) for s in {s for l in LOOPS.values() for s, _ in l}}
T0 = sheets['idle'][0][2] - sheets['idle'][0][3]

def place(s, i):
    p, mid, feet, _ = sheets[s][i]; Z = STAND / TALL.get(s, T0); im = Image.fromarray(p); im = im.resize((round(im.width * Z), round(im.height * Z)), Image.LANCZOS)
    x, y = round(mid * Z - W / 2), round(feet * Z - (H - F)); return im.crop((x, y, x + W, y + H))

def save(im, path):
    im.quantize(192, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True); return os.path.getsize(path) / 1024

out = os.path.join(ASSETS, 'sprites', ID); os.makedirs(out, exist_ok=True)
for f in os.listdir(out): os.remove(os.path.join(out, f))
rows = {n: [place(*c) for c in l] for n, l in LOOPS.items()}
kb = sum(save(f, os.path.join(out, f'{n}_{i:02d}.png')) for n, r in rows.items() for i, f in enumerate(r)) + save(rows['idle'][0], out + '.png')
# the portrait: teeth chattering, frost on her jacket, on a cold dark ground
p, mid, feet, top = sheets['ice'][1]; c = Image.fromarray(p).crop((round(mid) - 215, top - 20, round(mid) + 215, top + 410)).resize((512, 512), Image.LANCZOS)
yy, xx = np.mgrid[:512, :512]; g = np.clip(1 - np.hypot(xx - 300, yy - 300) / 420, 0, 1)[..., None] ** 1.3
face = Image.fromarray((np.array([10, 16, 28]) * (1 - g) + np.array([48, 122, 176]) * g).astype(np.uint8)); face.paste(c, (0, 0), c); face.save(os.path.join(ASSETS, 'portraits', ID + '.jpg'), quality=90)
u = H_STAND / STAND; print(f'{W}x{H}, {kb:.0f} KB, "h": {H * u:.3f}, "y0": {-F * u:.4f}')
for n, r in rows.items():
    for i, f in enumerate(r):
        b = f.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
        if b[0] <= 0 or b[1] <= 0 or b[2] >= W or b[3] >= H: print('CUT OFF', n, i, b)
if PREV:
    P = Image.new('RGB', (6 * W, len(rows) * H), (46, 62, 84))
    for j, r in enumerate(rows.values()):
        for i, f in enumerate(r): P.paste(f, (i * W, j * H), f)
    P.resize((P.width * 2 // 3, P.height * 2 // 3), Image.LANCZOS).save(PREV, quality=90)
