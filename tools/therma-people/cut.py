#!/usr/bin/env python3
"""Justin's four sheets of Therma City's people (5 per sheet, on old paper, with labels and pencil lines around them) -> assets/sprites/tc<Name>.png
python3 -I tools/therma-people/cut.py SHEETS_DIR [preview.jpg] [ids]        (originals: /mnt/project-files/therma-city/people-sheets/)
Paper is cut away from the outside in, up to the black ink line. HOLES = spots of paper closed in by an arm or a cable,
KEEP = thin things the pencil-line cleaner would eat (antennas). All in pixels of a 2000 wide sheet.
Needs numpy, scipy, Pillow."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
TALL, HIGH = 2.34, 512
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'sprites')
SHEETS = {   # name: x range on the sheet
    '16-20': {'tcIsaiah': (85, 445), 'tcKwame': (470, 790), 'tcDevon': (840, 1225), 'tcJelani': (1220, 1535), 'tcEli': (1575, 1912)},
    '21-25': {'tcLin': (130, 415), 'tcElena': (480, 810), 'tcPriya': (850, 1160), 'tcAstrid': (1222, 1548), 'tcNadia': (1572, 1922)},
    '31-35': {'tcSora': (108, 440), 'tcAdriana': (440, 815), 'tcYara': (862, 1172), 'tcMaeve': (1222, 1552), 'tcNalani': (1566, 1895)},
    '36-40': {'tcTing': (105, 438), 'tcRafi': (465, 800), 'tcCarlos': (820, 1180), 'tcLuca': (1200, 1558), 'tcJem': (1583, 1905)}}
HOLES = {
    'tcIsaiah': [(238, 890), (361, 561)], 'tcKwame': [(626, 895), (516, 551)], 'tcDevon': [(918, 517)], 'tcJelani': [(1392, 891), (1322, 572), (1296, 765), (1438, 329)],
    'tcLin': [(236, 902)], 'tcElena': [(630, 903)], 'tcPriya': [(966, 909), (905, 568)], 'tcAstrid': [(1335, 894), (1290, 517), (1481, 541), (1326, 330)], 'tcNadia': [(1667, 527)],
    'tcSora': [(401, 544)], 'tcMaeve': [(1464, 545), (1411, 336)], 'tcTing': [(163, 572), (392, 525), (423, 384)], 'tcRafi': [(536, 481), (519, 553)], 'tcCarlos': [(1094, 550)], 'tcLuca': [(1299, 505)]}
KEEP = {'tcKwame': [(474, 392, 505, 460), (676, 296, 698, 360)], 'tcMaeve': [(1255, 260, 1278, 380), (1524, 354, 1549, 395)], 'tcAstrid': [(1520, 390, 1545, 445)], 'tcTing': [(400, 312, 422, 385)], 'tcJelani': [(1224, 638, 1238, 700)]}

def cut(im, x0, x1, who, K):
    c = im[int(150 * K):int(1022 * K), int(x0 * K):int(x1 * K)].astype(np.float32); oy, ox = 150, x0
    at = lambda b: (slice(max(0, int((b[1] - oy) * K)), int((b[3] - oy) * K)), slice(max(0, int((b[0] - ox) * K)), int((b[2] - ox) * K)))
    lum = c.mean(-1); sat = c.max(-1) - c.min(-1)
    pale = (lum > 150) & (sat < 46)                                                          # paper, and the grey wash under the feet
    edge = np.zeros(pale.shape, bool); edge[0] = edge[-1] = True; edge[:, 0] = edge[:, -1] = True
    lab, _ = nd.label(nd.binary_erosion(pale, iterations=1) | (pale & edge)); out = np.isin(lab, np.setdiff1d(np.unique(lab[edge]), [0]))
    for x, y in HOLES.get(who, []):
        i = lab[int((y - oy) * K), int((x - ox) * K)]
        if i: out |= lab == i
        else: print('no paper at', who, x, y)
    out = nd.binary_dilation(out, iterations=1) & pale; body = ~out
    solid = nd.binary_opening(body, np.hypot(*np.ogrid[-4:5, -4:5]) <= 4.3); solid = nd.binary_dilation(solid, iterations=5) & body
    for b in KEEP.get(who, []): solid[at(b)] |= body[at(b)]
    lab, n = nd.label(solid); size = np.bincount(lab.ravel()); size[0] = 0; solid = lab == size.argmax()
    d = nd.distance_transform_edt(solid); paper = np.array([244, 239, 226], np.float32)
    a = np.where(solid, np.clip((232 - lum) / 120, 0, 1), 0); a = np.where(d > 3, 1, np.maximum(a, np.clip((d - 1.6) / 1.4, 0, 1))) * solid     # soft rim: how much ink covers the paper
    rgb = np.where(a[..., None] > .05, (c - paper * (1 - a[..., None])) / np.maximum(a[..., None], .05), 0).clip(0, 255)
    ys, xs = np.nonzero(a > .3); return np.dstack([rgb, a * 255])[ys.min() - 1:ys.max() + 2, max(0, xs.min() - 1):xs.max() + 2]

def small(p, k):
    pre = p.copy(); pre[..., :3] *= pre[..., 3:] / 255; f = Image.fromarray(pre.round().clip(0, 255).astype(np.uint8), 'RGBA')
    q = np.asarray(f.resize((round(f.width * k), round(f.height * k)), Image.LANCZOS)).astype(np.float32); q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0)
    return Image.fromarray(q.clip(0, 255).astype(np.uint8), 'RGBA')

if __name__ == '__main__':
    only = sys.argv[3].split(',') if len(sys.argv) > 3 else None; show = []
    for sheet, people in SHEETS.items():
        if only and not set(only) & set(people): continue
        im = np.asarray(Image.open(os.path.join(sys.argv[1], sheet + '.jpg')).convert('RGB')); K = im.shape[1] / 2000
        for who, (x0, x1) in people.items():
            if only and who not in only: continue
            p = cut(im, x0, x1, who, K); f = small(p, HIGH / (815 * K)); path = os.path.join(OUT, who + '.png')     # 815 = the tallest one, so everybody keeps their size
            f.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True); show.append(f)
            print('  "%s": {"h": %.2f, "smooth": true, "lazy": true},' % (who, TALL * f.height / HIGH), os.path.getsize(path) // 1024, 'KB', f.size)
    if len(sys.argv) > 2:
        n = min(5, len(show)); P = Image.new('RGB', (n * 270, 525 * -(-len(show) // n)), (230, 60, 160))
        for i, f in enumerate(show): P.paste(f, (i % n * 270 + 135 - f.width // 2, i // n * 525 + 520 - f.height), f)
        P.save(sys.argv[2], quality=92)
