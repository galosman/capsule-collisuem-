# Cuts Justin's nine sheets of fire Therma ("Therma, Glasses Off") into assets/sprites/thermaFire/.
#   python3 -I tools/cut-fire-therma.py /mnt/project-files/commanders/therma-fire/sheets [preview.jpg]
# Six drawings in a row on magenta (the walk: four), facing right. A redrawn sheet = same file name, run it again, then copy
# the printed numbers into the manifest.
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

SRC = sys.argv[1]; PREV = sys.argv[2] if len(sys.argv) > 2 else None
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'sprites')
ID = 'thermaFire'
# loop: [(sheet, drawing), ...]
LOOPS = {
    'idle': [('idle1', 0), ('idle2', 1), ('idle2', 2), ('idle1', 2), ('idle1', 3)],
    'attack': [('burst', i) for i in range(6)],
    'charge': [('charge', i) for i in (0, 2, 3, 4, 5)],          # drawing 2 has its legs the other way round
    'hit': [('hit', i) for i in range(6)],
    'ko': [('ko', i) for i in range(6)],
    'cool': [('cooldown', i) for i in range(6)],
    'walk': [('walk', i) for i in range(4)],
    'jet': [('flamethrower', i) for i in range(6)],              # arms up, four times holding it, letting go; the game draws the fire
}
COUNT = {'walk': 4}                       # drawings on a sheet, else 6
FEET = {'cooldown': 1208, 'walk': 1346}; SCALE = {'cooldown': .85, 'walk': .63}      # these are drawn larger; all others stand on line 1133
K = .7                                    # size of the files
W, H, F, STAND = 800, 790, 14, 727       # one canvas for all, before K: middle = halfway between her feet at rest
H_STAND = 2.3                             # how tall she is in the game

def key(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    M = np.median(a[:40].reshape(-1, 3), 0)
    m = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / min(M[0], M[2])
    al = np.clip(1 - m, 0, 1); al[m < .22] = 1                # her hair leans to violet, keep it solid
    rgb = np.clip((a - (1 - al)[..., None] * M) / np.maximum(al, .12)[..., None], 0, 255)
    over = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, 255) * (al < .9)     # no violet left in smoke and edges
    rgb[..., 0] -= over; rgb[..., 2] -= over
    rim = ndi.binary_dilation(al < .9, iterations=7) & (rgb[..., 0] > 170) & (rgb[..., 0] - rgb[..., 1] > 50) & (rgb[..., 2] > rgb[..., 1] * .55)
    rgb[..., 2] = np.where(rim, rgb[..., 1] * .45, rgb[..., 2])                           # the glow around the flames: orange, not pink
    soft = np.clip((al - .3) / .4, 0, 1)
    return np.dstack([rgb, soft * 255]).astype(np.uint8)

def poly(shape, pts):
    im = Image.new('L', (shape[1], shape[0]), 0); ImageDraw.Draw(im).polygon(pts, fill=255); return np.asarray(im) > 0

def split(name, px):
    """six pictures of the whole sheet, each with only one figure in it"""
    N = COUNT.get(name, 6); on = px[..., 3] > 40; own = np.zeros(on.shape, int); parts = []
    X = np.arange(on.shape[1])[None, :]
    if name == 'ko':     # drawings 3 to 6 touch each other: cut along their outlines by hand
        A = lambda *p: [(1030 + x / 5, 1010 + y / 5) for x, y in p]; B = lambda *p: [(1355 + x / 5, 1010 + y / 5) for x, y in p]
        shoe4 = poly(on.shape, A((152, 60), (650, 60), (650, 480), (372, 345), (330, 335), (152, 332)))
        arm = poly(on.shape, B((200, -10), (385, -10), (395, 90), (440, 140), (512, 235), (562, 288), (640, 272), (705, 300), (757, 345), (788, 372), (778, 450), (700, 490), (590, 495), (470, 400), (400, 358), (290, 290), (215, 212)))
        leg = poly(on.shape, B((50, 345), (135, 195), (240, 190), (420, 110), (620, 30), (740, 60), (960, 60), (960, 480), (800, 420), (500, 392), (230, 402)))
        six = poly(on.shape, [(1925, 1125), (1925, 1083), (1946, 1062), (1967, 1060), (1980, 1050), (1980, 1125)]) | (X > 1980)
        five = ((leg | (X > 1546)) & ~arm)
        lab, n = ndi.label(on & ~shoe4 & ~five & ~six)
        area = ndi.sum(on, lab, range(1, n + 1)); big = np.argsort(area)[::-1][:4] + 1
        com = ndi.center_of_mass(on, lab, big)
        for i, (_, b) in enumerate(sorted((c[1], b) for c, b in zip(com, big))): own[lab == b] = i + 1
        own[shoe4 & on & (own == 0)] = 4; own[five & on] = 5; own[six & on] = 6
    else:                # sparks and smoke belong to whoever stands closest
        lab, n = ndi.label(ndi.binary_dilation(on, iterations=2))
        area = ndi.sum(on, lab, range(1, n + 1)); big = np.argsort(area)[::-1][:N] + 1
        com = ndi.center_of_mass(on, lab, big)
        for i, (_, b) in enumerate(sorted((c[1], b) for c, b in zip(com, big))): own[lab == b] = i + 1
        near = ndi.distance_transform_edt(own == 0, return_distances=False, return_indices=True)
        own = own[near[0], near[1]] * on
    for i in range(N):
        p = px.copy(); p[own != i + 1] = 0
        if name == 'ko' and i == 4: p[leg & arm] = (38, 40, 54, 255)     # her leg goes on behind the arm that lay over it
        ys, xs = np.nonzero(p[..., 3] > 128); parts.append((p, xs.min(), xs.max(), ys.min(), ys.max()))
    return parts

if __name__ == '__main__':
    sheets = {}
    for l in LOOPS.values():
        for s, _ in l:
            if s not in sheets: sheets[s] = split(s, key(Image.open(os.path.join(SRC, s + '.jpg'))))
    if os.environ.get('LOOK'):
        for s, ps in sheets.items(): print(s, [(int(a[2] - a[1]), int(a[4] - a[3]), 'feet', int(a[4])) for a in ps])
        for s, ps in sheets.items():
            W = 6 * 430; im = Image.new('RGB', (W, 480), (70, 90, 80))
            for i, (p, x0, x1, y0, y1) in enumerate(ps):
                c = Image.fromarray(p[y0:y1 + 1, x0:x1 + 1]); c.thumbnail((420, 470)); im.paste(c, (i * 430, 5), c)
            im.save(f'/tmp/fs/look_{s}.jpg')
        sys.exit()

    def place(sheet, i, loop):
        p, x0, x1, y0, y1 = sheets[sheet][i]; k = SCALE.get(sheet, 1); feet = FEET.get(sheet, 1133)
        low = np.nonzero((p[feet - 90:feet + 8, :, 3] > 128).any(0))[0]
        if loop == 'ko' and i: mid = (x0 + x1) / 2                  # on the ground: in the middle of the tile
        elif loop == 'walk': mid = (low.min() + low.max()) / 2
        else: mid = low.min() + 163 / k                             # her back foot stays where it is
        im = Image.fromarray(p); z = K * k; w, h = round(W * K), round(H * K)
        return im.transform((w, h), Image.Transform.AFFINE, (1 / z, 0, mid - w / 2 / z, 0, 1 / z, feet - (H - F) * K / z), Image.Resampling.BICUBIC) if z > .95 else \
            im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS).crop((round(mid * z - w / 2), round(feet * z - (H - F) * K), round(mid * z - w / 2) + w, round(feet * z - (H - F) * K) + h))

    def save(im, path):
        im.quantize(192, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True); return os.path.getsize(path) / 1024

    os.makedirs(os.path.join(OUT, ID), exist_ok=True)
    for f in os.listdir(os.path.join(OUT, ID)): os.remove(os.path.join(OUT, ID, f))
    # the portrait: the last drawing of the hit sheet, on a dark ground with the light of her fire
    p, x0, x1, y0, y1 = sheets['hit'][5]
    c = Image.fromarray(p).crop((x0 + 75, y0 - 14, x0 + 405, y0 + 316)).resize((512, 512), Image.LANCZOS); yy, xx = np.mgrid[:512, :512]
    g = np.clip(1 - np.hypot(xx - 300, yy - 330) / 420, 0, 1)[..., None] ** 1.3
    face = Image.fromarray((np.array([22, 14, 20]) * (1 - g) + np.array([176, 62, 18]) * g).astype(np.uint8)); face.paste(c, (0, 0), c)
    face.save(os.path.join(os.path.dirname(OUT), 'portraits', ID + '.jpg'), quality=90)
    rows = {n: [place(s, i, n) for s, i in l] for n, l in LOOPS.items()}
    kb = sum(save(f, os.path.join(OUT, ID, f'{n}_{i:02d}.png')) for n, r in rows.items() for i, f in enumerate(r))
    kb += save(rows['idle'][0], os.path.join(OUT, ID + '.png'))
    u = H_STAND / STAND
    print(f'{round(W * K)}x{round(H * K)}, {kb:.0f} KB, "h": {H * u:.3f}, "y0": {-F * u:.4f}', {n: len(r) for n, r in rows.items()})
    for n, r in rows.items():
        for i, f in enumerate(r):
            b = f.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox()
            if b[0] <= 0 or b[1] <= 0 or b[2] >= f.width or b[3] >= f.height: print('CUT OFF', n, i, b)
    if PREV:
        w, h = rows['idle'][0].size; P = Image.new('RGB', (6 * w, len(rows) * h), (46, 62, 84)); d = ImageDraw.Draw(P)
        for j, r in enumerate(rows.values()):
            for i, f in enumerate(r): P.paste(f, (i * w, j * h), f); d.line([(i * w + w // 2, j * h), (i * w + w // 2, j * h + 30)], fill=(255, 255, 0), width=3)
        P.resize((P.width // 3, P.height // 3), Image.LANCZOS).save(PREV, quality=90)
