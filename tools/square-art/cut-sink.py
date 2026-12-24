"""Cuts Justin's picture of the father leaning over the sink into two drawings that fit on top of each other:
assets/sprites/dadSink.png (him and the sink) and bathSink.png (the same sink alone, painted in where his hands were).
Run: python3 -I tools/square-art/cut-sink.py PICTURE.jpeg [preview.jpg]     (needs numpy, scipy, Pillow)"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(src).astype(np.int16); low = a.min(-1)
lab, _ = nd.label(low > 238); rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); bg = np.isin(lab, rim[rim > 0])
size = np.bincount(lab.ravel()); gap = lab[930:1070, 880:1060]   # the white between his two arms
for i in np.unique(gap):
    if i and i not in rim and size[i] > 3000: bg |= lab == i
bg |= nd.binary_dilation(bg, iterations=2) & (low > 205) & ((a[..., 0] - low) < 22)
fg = ~bg; q, _ = nd.label(fg); fg &= q == np.bincount((q * fg).ravel())[1:].argmax() + 1

# The sink alone. Points are measured on the crop from (880, 980), drawn at twice the size.
OX, OY, Z = 880, 980, 2
P = lambda pts: [tuple(p) for p in pts]
c = src.crop((OX, OY, 1600, 1450)).resize((1440, 940), Image.LANCZOS)
def curve(pts, n=24):   # smooth line through the points
    p = [pts[0], *pts, pts[-1]]; out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(tuple(.5 * (2 * p[i][k] + (p[i + 1][k] - p[i - 1][k]) * t + (2 * p[i - 1][k] - 5 * p[i][k] + 4 * p[i + 1][k] - p[i + 2][k]) * t * t + (3 * p[i][k] - p[i - 1][k] - 3 * p[i + 1][k] + p[i + 2][k]) * t ** 3) for k in (0, 1)))
    return out + [pts[-1]]
top = curve([(66, 440), (78, 385), (130, 338), (225, 294), (330, 268), (470, 254), (620, 247), (740, 244)])
inner = curve([(860, 288), (700, 288), (520, 292), (370, 306), (240, 340), (165, 378), (152, 405), (190, 430), (300, 450), (450, 462), (640, 465), (900, 458)])
front = curve([(66, 440), (110, 470), (240, 495), (450, 508), (700, 506), (900, 496)]); lip = curve([(80, 575), (120, 608), (200, 630), (400, 646), (640, 652), (760, 648)])
p = Image.new('RGB', c.size, (232, 226, 216)); d = ImageDraw.Draw(p)
d.polygon(inner + [(1000, 380)], fill=(206, 200, 189)); d.polygon(P([(240, 345), (470, 300), (860, 290), (840, 330), (480, 345), (260, 400)]), fill=(186, 183, 176))
d.polygon(front + lip[::-1], fill=(228, 221, 209)); d.polygon(P([(70, 470), (200, 505), (230, 630), (110, 600)]), fill=(204, 203, 199)); d.polygon(P([(300, 575), (560, 600), (560, 648), (300, 640)]), fill=(212, 205, 194))
d.polygon(lip + [(760, 940), (0, 940)], fill=(188, 186, 182)); d.polygon(P([(330, 690), (640, 700), (640, 780), (420, 760)]), fill=(204, 198, 188)); p = p.filter(ImageFilter.GaussianBlur(9)); d = ImageDraw.Draw(p)
INK = (28, 25, 24)
for line, w in ((inner, 5), (top, 9), (lip, 9)): d.line(line, fill=INK, width=w, joint='curve')
d.line(front[20:-40], fill=(250, 248, 243), width=6)
HANDS = [P([(-10, -10), (120, -10), (215, 140), (350, 318), (470, 368), (560, 402), (652, 436), (656, 470), (600, 474), (632, 520), (640, 640), (610, 672), (560, 640), (552, 690), (505, 712), (440, 704), (370, 690), (335, 620), (300, 545), (225, 460), (-10, 250)]),
         P([(140, -10), (380, -10), (480, 150), (650, 172), (735, 246), (690, 262), (700, 330), (660, 348), (560, 292), (430, 270), (375, 250), (260, 130)])]
m = Image.new('L', c.size, 0); dm = ImageDraw.Draw(m); [dm.polygon(h, fill=255) for h in HANDS]; m = m.filter(ImageFilter.GaussianBlur(5))
body = Image.new('L', c.size, 0); ImageDraw.Draw(body).polygon(top + [(1440, 200), (1440, 940), (60, 940)], fill=255)   # nothing of his arms above the rim
full = Image.composite(p, c, m).resize((720, 470), Image.LANCZOS); sink = src.copy(); sink.paste(full, (OX, OY))
s = fg.copy(); M = np.asarray(m.resize((720, 470))) > 60; B = np.asarray(body.resize((720, 470))) > 128
s[OY:OY + 470, OX:OX + 720] = np.where(M, B, s[OY:OY + 470, OX:OX + 720]); s[:, :880] = False; s[:980] = False
s[1300:, :970] = False; q, _ = nd.label(s); s &= q == np.bincount((q * s).ravel())[1:].argmax() + 1

yy, xx = np.nonzero(fg); x0, x1, y0, y1 = xx.min(), xx.max(), yy.min(), yy.max(); H, F = 512, 6; S = (H - F - 4) / (y1 - y0); W = int(np.ceil((x1 - x0) * S)) + 8; W += W % 2
print('canvas', W, H, 'scale %.4f' % S, 'sink middle %.0f of %d' % ((np.nonzero(s[1900:])[1].mean() - x0) * S + 4, W)); out = []
for n, im, k in (('dadSink', src, fg), ('bathSink', sink, s)):
    al = np.clip((nd.gaussian_filter(k.astype(np.float32), .7) - .35) / .5, 0, 1); r = np.dstack([np.asarray(im) * al[..., None], al * 255]).clip(0, 255).astype(np.uint8)
    r = np.asarray(Image.fromarray(r, 'RGBA').resize((W, H), Image.LANCZOS, box=(x0 - 4 / S, y1 - (H - F) / S, x0 - 4 / S + W / S, y1 + F / S)) if y1 + F / S <= r.shape[0] else None).astype(np.float32)
    r[..., :3] = np.where(r[..., 3:] > 0, r[..., :3] * 255 / np.maximum(r[..., 3:], 1), 0); r = Image.fromarray(r.clip(0, 255).round().astype(np.uint8), 'RGBA'); out.append(r)
    r.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f'{ROOT}/assets/sprites/{n}.png')
if len(sys.argv) > 2:
    v = Image.new('RGB', (W * 4, H * 2), (90, 120, 150)); [v.paste(r.resize((W * 2, H * 2)), (i * W * 2, 0), r.resize((W * 2, H * 2))) for i, r in enumerate(out)]; v.save(sys.argv[2])
