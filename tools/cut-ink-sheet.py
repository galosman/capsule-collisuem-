#!/usr/bin/env python3
# Cuts Justin's ink sheet (black ink on white, 4 x 3 drawings) into the battle-effect atlas assets/fx/ink.webp.
# Usage: python3 -I tools/cut-ink-sheet.py /mnt/project-files/ink-wash/ink-effects-sheet.jpg assets/fx/ink.webp
# The atlas is one grey picture, 4 x 3 cells of 512 px: white = ink, black = nothing. Colours are added in src/inkFx.js.
import sys
from PIL import Image, ImageOps
import numpy as np
src, out = sys.argv[1], sys.argv[2]
L = np.asarray(ImageOps.exif_transpose(Image.open(src)).convert('L')).astype(np.int16)
H, W = L.shape; k = W / 2000
ink = Image.fromarray((np.clip((240 - L) / 205, 0, 1) * 255).astype(np.uint8))   # paper and JPEG specks drop out
# drawing boxes on the sheet seen at 2000 x 1500, cut between neighbours by hand (they aren't centred in even cells)
BOX = {
  'curve': (30, 40, 490, 470), 'line': (510, 40, 1010, 470), 'cross': (1040, 40, 1480, 470), 'ring': (1515, 40, 1990, 470),
  's0': (100, 590, 420, 900), 's1': (540, 540, 960, 950), 's2': (1005, 510, 1488, 1000), 's3': (1496, 495, 2000, 1008),
  'crack': (10, 1050, 498, 1480), 'smoke': (560, 985, 930, 1495), 'burst': (995, 1003, 1508, 1500), 'wave': (1515, 1050, 1995, 1480)
}
ORDER = list(BOX); CELL, PAD = 512, 10
def trim(im):
    b = im.point(lambda v: 255 if v > 40 else 0).getbbox(); return im.crop(b)
def fit(im, w, h):
    s = min(w / im.width, h / im.height); return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
atlas = Image.new('L', (CELL * 4, CELL * 3))
for i, name in enumerate(ORDER):
    im = ink.crop(tuple(round(v * k) for v in BOX[name])); x, y = i % 4 * CELL, i // 4 * CELL
    if name == 'line':   # laid flat (a stroke from left to right); the free half of the cell holds three loose drops
        im = fit(trim(im.rotate(-29.5, Image.BICUBIC, expand=True)), CELL - 2 * PAD, 236); atlas.paste(im, (x + (CELL - im.width) // 2, y + (256 - im.height) // 2))
        for n, b in enumerate([(1612, 572, 1645, 604), (1708, 902, 1734, 932), (1855, 902, 1884, 932)]):
            d = fit(ink.crop(tuple(round(v * k) for v in b)), 120, 120); atlas.paste(d, (x + n * 160 + (160 - d.width) // 2, y + 256 + (160 - d.height) // 2))
        continue
    im = fit(trim(im), CELL - 2 * PAD, CELL - 2 * PAD); atlas.paste(im, (x + (CELL - im.width) // 2, y + (CELL - im.height) // 2))
atlas.save(out, quality=82, method=6)
# the straight slash alone, as black ink with transparency: the brush stroke behind the ULT cut-in band
st = trim(ink.crop(tuple(round(v * k) for v in BOX['line'])).rotate(-29.5, Image.BICUBIC, expand=True)).resize((900, 260), Image.LANCZOS)
rgba = Image.new('RGBA', st.size, (18, 15, 12, 255)); rgba.putalpha(st); rgba.save(out.replace('ink.webp', 'stroke.webp'), quality=80, method=6)
print(atlas.size)
