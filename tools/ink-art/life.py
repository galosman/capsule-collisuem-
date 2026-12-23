#!/usr/bin/env python3
"""Cuts Justin's sheet of living things (4 x 4 on white: crow, cat, lantern, banner, one 4-frame loop per row) into
assets/ink/life.webp, 4 x 4 cells of 256 px. Usage: python3 -I tools/ink-art/life.py SHEET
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
sheet = Image.new('RGBA', (OUT * 4, OUT * 4))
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
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/ink/life.webp'); sheet.save(dst, quality=84, method=6); print(os.path.getsize(dst) // 1024, 'KB')
