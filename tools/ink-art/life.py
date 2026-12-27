#!/usr/bin/env python3
"""Cuts Justin's sheet of living things (4 x 4 on white: crow, cat, lantern, banner, one 4-frame loop per row) into
assets/ink/life.webp, 4 x 8 cells of 256 px. Usage: python3 -I tools/ink-art/life.py SHEET SHEET2
SHEET2 (v2.178, on flat magenta) fills the lower four rows: sitting crow + take-off, tasselled lantern, chimney smoke, laundry.
Only the outer paper is removed, so the white in the cat and the banner stays. Frames are lined up on one point each
(beak, feet, hook, pole), so nothing jumps. src/inkLife.js holds where those points are."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
src = Image.open(sys.argv[1]).convert('RGB'); K = src.width / 1932          # the points below were read off at 1932 px
A = np.asarray(src).astype(np.int16); C = src.width // 4; OUT = 256
# row: (where the point goes in the cell 0-1, points of the 4 frames, scale)
ROWS = [
    ((.93, .56), [(419, 290), (893, 228), (1381, 222), (1870, 268)], .92),  # beak; the body still bobs a little
    ((.5, .965), [(240, 896), (723, 896), (1206, 896), (1689, 896)], .98),  # ground under the cat
    ((.5, .02), [(271, 981), (724, 981), (1177, 981), (1660, 981)], 1.0),   # the hook the lantern hangs on
    ((.15, .985), [(107, 1888), (582, 1888), (1065, 1888), (1548, 1888)], 1.0)]  # foot of the pole
sheet = Image.new('RGBA', (OUT * 4, OUT * 8))
for r, (at, pts, sc) in enumerate(ROWS):
    for c in range(4):
        a = A[r * C:(r + 1) * C, c * C:(c + 1) * C]; lo, hi = a.min(2), a.max(2); h, w = lo.shape
        paper = (lo > 236) & (hi - lo < 14)
        if r == 1:                                                            # the grey shadow under the cat is paper too
            y = np.arange(h)[:, None] + r * C; paper |= (lo > 165) & (hi - lo < 22) & (y > 880 * K)
        full, paper = paper, nd.binary_erosion(paper, iterations=4, border_value=1) if r == 1 else paper   # small gaps in the cat's outline stay shut
        lab, n = nd.label(paper); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        out = np.isin(lab, list(edge))
        if r == 1: out = nd.binary_dilation(out, iterations=5) & full
        if r != 1:                                                            # holes: between the crow's legs, inside the lantern's handle, between pole and cloth
            for i in range(1, n + 1):
                if i not in edge and (lab == i).sum() > 60 and lo[lab == i].mean() > 246: out |= lab == i
        solid = ~out; lab, n = nd.label(solid); size = nd.sum(solid, lab, range(1, n + 1)); solid = np.isin(lab, [i + 1 for i, s in enumerate(size) if s > 400])
        near = nd.binary_dilation(~solid, iterations=3)                       # soft edge: take the paper out of the rim
        al = np.where(solid, 1.0, 0.0); al = np.where(solid & near, np.clip((255 - lo) / 110.0, 0, 1), al)
        rgb = np.where((near & solid)[..., None], (a - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .15), a).clip(0, 255)
        im = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA')
        s = OUT / C * sc; px, py = pts[c][0] * K - c * C, pts[c][1] * K - r * C
        im = im.resize((round(w * s), round(h * s)), Image.LANCZOS); cell = Image.new('RGBA', (OUT, OUT))
        if r == 1:                                                            # a soft shadow of our own
            sh = Image.new('L', (OUT, OUT)); ImageDraw.Draw(sh).ellipse([OUT * .12, OUT * .93, OUT * .88, OUT * .995], fill=95)
            cell.paste((12, 12, 18, 255), (0, 0, OUT, OUT)); cell.putalpha(sh.filter(ImageFilter.GaussianBlur(3)))
        lay = Image.new('RGBA', (OUT, OUT)); lay.paste(im, (round(at[0] * OUT - px * s), round(at[1] * OUT - py * s))); cell.alpha_composite(lay)
        sheet.paste(cell, (c * OUT, r * OUT))

# ---- second sheet: points read off at 2000 px wide ----
def keyed(im):                                                                # flat magenta out, and its pink spill off the edges
    a = np.asarray(im.convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; over = np.minimum(r, b) - g
    al = np.clip(1 - (over - 14) / 120, 0, 1); al[al < .12] = 0; near = nd.binary_dilation(al < .99, iterations=3); cap = np.maximum(over, 0) * near
    rgb = np.stack([r - cap, g, b - cap], -1); rgb = np.where(al[..., None] > 0, (rgb - 0) , 0)
    lab, n = nd.label(al > .3); size = nd.sum(al > .3, lab, range(1, n + 1)); keep = nd.binary_dilation(np.isin(lab, [i + 1 for i, q in enumerate(size) if q > 90]), iterations=2)
    return Image.fromarray(np.dstack([rgb, al * keep * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
two = Image.open(sys.argv[2]); k = two.width / 2000; two = keyed(two)
def place(col, row, box, pt, at, sc, flip=False):                             # box = cut-out, pt = the point that goes to `at` in the cell, sc = cell px per sheet px
    f = two.crop([round(v * k) for v in box]); w, h = round((box[2] - box[0]) * sc), round((box[3] - box[1]) * sc)
    pre = np.asarray(f).astype(np.float32); pre[..., :3] *= pre[..., 3:] / 255; f = Image.fromarray(pre.round().astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS)
    q = np.asarray(f).astype(np.float32); q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0); f = Image.fromarray(q.clip(0, 255).astype(np.uint8), 'RGBA')
    x = (pt[0] - box[0]) * sc
    if flip: f, x = f.transpose(Image.FLIP_LEFT_RIGHT), w - x
    cell = Image.new('RGBA', (OUT, OUT)); cell.paste(f, (round(at[0] * OUT - x), round(at[1] * OUT - (pt[1] - box[1]) * sc))); sheet.paste(cell, (col * OUT, row * OUT))
for c, (box, pt) in enumerate([((115, 60, 420, 250), (270, 155)), ((610, 5, 910, 270), (765, 170)), ((1065, 20, 1435, 260), (1245, 160)), ((1600, 60, 1920, 275), (1760, 130))]): place(c, 4, box, pt, (.5, .5), .68, True)   # turned to face right, like the first crow
for c, (box, pt) in enumerate([((130, 278, 315, 550), (299, 282)), ((675, 278, 820, 565), (780, 282)), ((1190, 278, 1365, 552), (1207, 282)), ((1650, 278, 1815, 556), (1786, 282))]): place(c, 5, box, pt, (.5, .02), .8)
for c, (box, bottom) in enumerate([((222, 700, 292, 779), 252), ((702, 670, 806, 779), 748), ((1192, 655, 1322, 779), 1246), ((1682, 632, 1836, 779), 1748)]): place(c, 6, box, (bottom, 779), (.5, .985), 232 / (box[3] - box[1]) if c else 200 / 79)   # smoke without its chimney; the game grows it
for c, (box, foot) in enumerate([((50, 895, 460, 1102), 82), ((550, 895, 960, 1102), 582), ((1550, 895, 1960, 1102), 1582), ((1050, 878, 1460, 1102), 1082)]): place(c, 7, box, (foot, 1097), (.09, .985), .61)     # order 1, 2, 4, 3: drawing 3 is the gust that throws everything over the line
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/ink/life.webp'); sheet.save(dst, quality=76, method=6); print(os.path.getsize(dst) // 1024, 'KB')
