# v2.96 Quota aura art, from Justin's two Gemini sheets (originals: /mnt/project-files/ink-wash/aura/).
#   python3 -I tools/cut-power-sheet.py aura  AURA_SHEET.jpg  assets/fx/aura.webp    the 8-frame flame loop (4 x 2, white on black)
#   python3 -I tools/cut-power-sheet.py power POWER_SHEET.jpg assets/fx/power.webp   stones, lightning, ring, cracked air (black on white)
# `power` prints the POWER_CELLS table for src/aura.js. Needs Pillow, numpy, scipy.
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageOps
from scipy import ndimage as nd

kind, src, dst = sys.argv[1:4]
im = ImageOps.exif_transpose(Image.open(src)).convert('L')
if kind == 'aura':
    im.resize((2048, 1536), Image.LANCZOS).point(lambda v: 0 if v < 14 else v).convert('RGB').save(dst, 'WEBP', quality=78, method=6)
    sys.exit()

W, H = im.size; K = W / 2000                     # the boxes and lines below are in a 2000 x 1500 view of the sheet
NAMES = [['stone0', 'stone1', 'stone2', 'stone3'], ['bolt', 'branch', 'ring', 'glass']]
SOLID = {'stone0', 'stone1', 'stone2', 'stone3', 'bolt', 'branch'}   # light areas inside belong to the drawing
CLOSE = {'bolt': [(262, 905, 330, 905)], 'branch': [(768, 862, 806, 862)]}   # outlines the drawing leaves open at the top
PLACE = {'stone0': (0, 0, .62), 'stone1': (0, 0, .62), 'stone2': (0, 0, .56), 'stone3': (0, 0, .56), 'bolt': (0, 0, .72), 'branch': (0, 0, .72), 'ring': (0, 0, .72), 'glass': (0, 0, .78)}
full = np.asarray(im).astype(np.float32)
# which cell a drawing belongs to: the ink is wider than its cell, so whole blobs are assigned by their centre
ink = full < 225
lab, n = nd.label(nd.binary_dilation(ink, iterations=5)); cy = np.zeros(n + 1); cx = np.zeros(n + 1)
for i, (y, x) in enumerate(nd.center_of_mass(np.ones_like(full), lab, range(1, n + 1)), 1): cy[i], cx[i] = y, x
parts = []
for r in range(2):
    for c in range(4):
        name = NAMES[r][c]; ids = [i for i in range(1, n + 1) if int(cy[i] // (H / 2)) == r and int(cx[i] // (W / 4)) == c]
        mask = np.isin(lab, ids); ys, xs = np.where(mask); y0, y1, x0, x1 = max(0, ys.min() - 6), ys.max() + 7, max(0, xs.min() - 6), xs.max() + 7
        g = np.where(mask, full, 255)[y0:y1, x0:x1]; dark = np.clip((246 - g) / 200, 0, 1)
        alpha = dark; lum = np.zeros_like(g)
        if name in SOLID:
            wall = Image.fromarray(((g < 150) * 255).astype(np.uint8)); d = ImageDraw.Draw(wall)
            for a, b, e, f in CLOSE.get(name, []): d.line([(a * K - x0, b * K - y0), (e * K - x0, f * K - y0)], fill=255, width=4)
            w = nd.binary_closing(np.pad(np.asarray(wall) > 0, 8), iterations=2)
            reg, m = nd.label(~w); solid = (reg != reg[0, 0])[8:-8, 8:-8]
            if name.startswith('stone'): solid = nd.binary_opening(solid, iterations=3)     # dust and drips stay see-through
            soft = nd.gaussian_filter(solid.astype(np.float32), 0.8); alpha = np.maximum(dark if name.startswith('stone') else np.clip((225 - g) / 150, 0, 1), soft); lum = np.where(soft > 0.3, g, 0)
        k = PLACE[name][2]; size = (max(1, round(g.shape[1] * k)), max(1, round(g.shape[0] * k)))
        a = Image.fromarray((alpha * 255).astype(np.uint8)).resize(size, Image.LANCZOS); l = Image.fromarray((lum * (alpha > 0)).astype(np.uint8)).resize(size, Image.LANCZOS)
        parts.append((name, Image.merge('RGBA', (l, l, l, a))))
AW, AH, PAD = 1536, 896, 14; atlas = Image.new('RGBA', (AW, AH)); x = y = PAD; row = 0
for name, p in sorted(parts, key=lambda q: -q[1].size[1]):
    if x + p.size[0] + PAD > AW: x = PAD; y += row + PAD; row = 0
    assert y + p.size[1] <= AH, 'the atlas is full'
    atlas.paste(p, (x, y)); print(f"  {name}: [{x}, {y}, {p.size[0]}, {p.size[1]}],"); x += p.size[0] + PAD; row = max(row, p.size[1])
print('used height', y + row)
atlas.save(dst, 'WEBP', quality=80, method=6)
