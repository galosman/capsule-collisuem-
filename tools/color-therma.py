#!/usr/bin/env python3
"""Colours Therma's grey ink drawings (v2.100): skin, black hair, black suit, white shirt (v2.102, Justin: her real look).

  python3 -I tools/color-therma.py GREY_DIR OUT_DIR [frame ...]
  python3 -I tools/color-therma.py --closeup ULT_SHEET GREY_DIR OUT_DIR

GREY_DIR = the grey originals (/mnt/project-files/commanders/therma-grey-originals/therma). Skin and shirt are the same white
in them, so TAGS says by hand which light patch is what. A patch id = its number in scipy.ndimage.label over the light
pixels (see patches()). K skin, W shirt / cuffs / teeth, G loose glasses lens, H background that was left between arm and
body (cut out; painted swirls in it stay). Tuples = a point (x, y) in the frame. Untagged light = shine on hair or suit.
Needs Pillow, numpy, scipy."""
import sys, os
from PIL import Image
import numpy as np
from scipy import ndimage as N

TAGS = {
 'idle_00': dict(K=[23,43,50,57,65,83,67,68,62,63,40,53,174], W=[96,100,92,172], H=[74,80,153]),
 'idle_01': dict(K=[33,44,53,51,46,57,58,63,81,159], W=[90,94,87,158], H=[76,75,132,155]),
 'idle_02': dict(K=[30,54,55,53,57,60,61,70,155], W=[81,86,91,100,83,154,152,139], H=[68,63,136,153]),
 'idle_03': dict(K=[33,58,59,60,69,162], W=[85,93,92,161], H=[68,64,144,160]),
 'idle_04': dict(K=[28,38,52,65,57,49,62,66,67,79,190], W=[93,98,97,187], H=[77,73,155]),
 'idle_05': dict(K=[30,37,41,45,46,54,62,70,122,164,168], W=[97,86,133,145,138,128,140,163], H=[125]),
 'idle_06': dict(K=[27,48,49,56,62,117,151,154], W=[76,79,84,126,134,138,150], H=[119]),
 'idle_07': dict(K=[26,53,54,58,148,144,150], W=[77,82,93,145,141], H=[122]),
 'idle_08': dict(K=[24,46,47,50,57,146,141,152], W=[80,85,94,143,138], H=[125]),
 'idle_09': dict(K=[27,47,53,65,66,73,76,78,79,190], W=[97,101,125,107,188], H=[167]),
 'idle_10': dict(K=[28,44,54,65,68,74,56,81,82,200], W=[105,110,137,113,196], H=[90,87,176]),
 'idle_11': dict(K=[38,57,59,64,71,61,73,75,78,60,184], W=[104,107,128,102,182], H=[85,82,165]),
 'ult_00': dict(K=[23,53,60,69,66,73,70,58,51,83,79,71,104,108,194], W=[117,126,118,193], H=[93,95,179,192]),
 'ult_01': dict(K=[30,58,76,84,91,98,179], W=[85,94,109,117,176], G=[88,89], H=[67,68,90,95,152]),
 'ult_02': dict(K=[20,35,40,137,158], W=[63,66,148,133], G=[172,(217,306)], H=[102]),
 'ult_03': dict(K=[19,124,138], W=[67,70,122,130], G=[174,(245,306)]),
 'ult_04': dict(K=[33,42,65,91,92,94,99,101,105,168], W=[74,84,116,167], G=[190,(246,309)], H=[146]),
 'ult_05': dict(K=[46,64,134,137,138,144,145,148,242], W=[108,116,164,237], G=[282,(248,314)]),
 'ult_06': dict(K=[29,42,95,108,113,115,202], W=[66,81,124,200], G=[241,(295,307)], H=[153,57]),
 'ult_07': dict(K=[22,32,122,133], W=[61,71,119,127], G=[182,(244,307)]),
 'ult_08': dict(K=[31,43,44,57,159,181], W=[71,76,86,157,175,172], G=[213,(245,306)]),
 'ult_09': dict(K=[27,41,80,87,96,101,170], W=[69,75,97,123,169], G=[102,100], H=[146,168]),
 'ult_10': dict(K=[31,50,59,63,66,60,70,71,72,77,183], W=[97,106,116,102,181], H=[90,89,162]),
 'ult_11': dict(K=[34,49,58,62,69,59,67,70,75,76,181], W=[102,109,117,103,177], H=[90,84,162]),
 'walk_00': dict(K=[24,38,44,45,51,151,162,175,168], W=[68,74,163,149]),
 'walk_01': dict(K=[31,49,52,53,58,141,149,145], W=[70,75,88,129,139,142], H=[119,162]),
 'walk_02': dict(K=[29,41,53,56,66,161,168,173], W=[75,80,97,159,169]),
 'walk_03': dict(K=[28,41,49,50,53,181,185], W=[75,84,101,162,178]),
 'walk_04': dict(K=[28,35,40,44,55,68,134,144,139], W=[69,74,133,137], H=[112,153]),
 'walk_05': dict(K=[22,35,40,41,43,49,154,170,172,183], W=[65,72,87,153,164]),
 'hit_00': dict(K=[26,30,44,45,49,65,72,99,102,121,148,(123,100)], W=[78,123,96,114,135,155], H=[151]),
 'hit_01': dict(K=[36,45,56,60,70,107,158,154,194,89], W=[88,114,141,150,166,204,128], H=[195]),
 'hit_02': dict(K=[20,26,34,41,43,55,58,137,155,156,159,214], W=[53,70,72,86,134,210]),
 'hit_03': dict(K=[28,38,43,48,57,165,174,176,178,180,182,184,194], W=[68,89,64,160,161]),
 'hit_04': dict(K=[25,33,37,46,56,66,83,44,54,59,62,67,197], W=[112,126,110,195], H=[69,76,172]),
 'hit_05': dict(K=[27,46,52,53,59,68,74,78,117,163,165,167], W=[94,98,121,129,135,125,162], H=[119]),
 'ko_00': dict(K=[20,24,37,44,45,76,149], W=[87,89,102,115,134,143,152,147]),
 'ko_01': dict(K=[72,80,98,114,129,116,158,236], W=[119,139,146,150,166,196,232], H=[186]),
 'ko_02': dict(K=[31,49,55,59,79,80,76,214,234,215,232,236,240], W=[68,88,93,151,157,160,203,212], H=[156]),
 'ko_03': dict(K=[34,51,52,70,75,77,94,100,72,92,105,211,223,236,250], W=[42,103,125,226,209], H=[173]),
 'ko_04': dict(K=[56,61,88,90,99,92,111,173,198], W=[85,108,126,128,132,133,145,178,197], H=[153]),
 'ko_05': dict(K=[66,82,83,95,122,133,174,197], W=[76,117,140,158,160,173,103,178,202], H=[101,177]),
}
# Points above and the boxes below count from the figure's own corner (x0, y0 = first solid pixel - 4).
# Jacket inside the head box: (x0, y0, x1, y1). Eyes in the ULT frames (she takes her glasses off): left, right centre; glow or not.
JACKET = {'hit_00': [(140, 85, 999, 999)], 'hit_01': [(126, 85, 999, 999)], 'hit_03': [(0, 86, 140, 999)], 'ko_01': [(0, 80, 134, 999), (175, 103, 212, 999)],
  'ko_02': [(0, 66, 169, 999), (198, 104, 227, 999)], 'ko_03': [(0, 104, 306, 999)], 'ko_04': [(0, 105, 354, 999)], 'ko_05': [(434, 180, 999, 999)]}
EYES = {0: (86, 54, 110, 55, 0), 1: (92, 59, 114, 61, .6), 2: (128, 55, 151, 56, 1), 3: (157, 55, 180, 55, 1), 4: (155, 55, 180, 56, 1), 5: (157, 64, 181, 65, 1),
  6: (205, 55, 230, 56, 1), 7: (155, 55, 180, 56, 1), 8: (156, 55, 180, 56, 1), 9: (90, 56, 114, 58, 0), 10: (88, 56, 112, 57, 0), 11: (85, 56, 109, 57, 0)}
HEAD = {'ko_02': (160, 0, 275, 122), 'ko_03': (263, 0, 385, 136), 'ko_04': (294, 0, 410, 130), 'ko_05': (376, 95, 490, 195), 'ko_01': (110, 0, 226, 112)}
NECK = {'hit_03': [(140, 70), (170, 90), (165, 112), (157, 134), (150, 118), (145, 108)]}   # neck and shirt are one patch here

RAMP = {
 'K': [(0,(34,14,14)),(70,(104,56,46)),(130,(190,122,94)),(185,(233,172,138)),(228,(250,205,172)),(255,(255,224,196))],
 'W': [(0,(14,16,28)),(90,(82,96,132)),(170,(176,192,220)),(225,(238,241,248)),(255,(255,254,250))],
 'G': [(0,(20,20,30)),(120,(90,130,150)),(255,(206,240,250))],
 # Her blacks keep some shine. Hair leans to violet (hue 290), the suit to blue (hue 222), both too little to notice: the
 # recolours in src/skins.js tell them apart by that, and turn them into the brown hair + blue suit of v2.100.
 'hair': [(0,(7,6,7)),(45,(23,20,24)),(110,(56,48,59)),(190,(98,85,103)),(255,(124,107,130))],
 'suit': [(0,(5,6,9)),(35,(20,23,32)),(75,(42,48,64)),(120,(66,75,98)),(190,(86,97,124)),(255,(100,112,142))],
 'iris': [(0,(15,8,9)),(45,(50,28,25)),(110,(120,72,54)),(190,(200,142,104)),(255,(246,208,170))],
}
def ramp(name, L):
    p = RAMP[name]; xs = [a for a, _ in p]
    return np.stack([np.interp(L, xs, [c[i] for _, c in p]) for i in range(3)], -1)
def patches(a):
    L = a[..., :3].astype(int).mean(2)
    return N.label((a[..., 3] > 120) & (L > 172))[0]

def colour(a, name, maps=False):
    from PIL import ImageDraw
    t = TAGS[name]; f = a.astype(np.float32); L = f[..., :3].mean(2); lab = patches(a); solid = a[..., 3] > 120
    ch = f[..., :3].max(2) - f[..., :3].min(2); ink = not name.startswith(('idle', 'ult')); teal = (f[..., 2] - f[..., 0] > 14) & (ch > 14)
    ys, xs = np.where(solid); x0, y0 = xs.min() - 4, max(0, ys.min() - 4); Y, X = np.mgrid[:a.shape[0], :a.shape[1]]
    def mask(k):
        m = np.zeros(L.shape, bool)
        for i in t.get(k, []):
            if isinstance(i, tuple): i = lab[i[1] + y0, i[0] + x0]
            if i: m |= lab == i
        return m
    K, W, G, H = (mask(k) for k in 'KWGH')
    # a bit of the collar that was cut out by mistake
    gap = N.label(N.binary_fill_holes(solid) & ~solid & (Y > y0 + 84) & (Y < y0 + 128) & N.binary_dilation(W | K, iterations=9))[0]; gs = np.bincount(gap.ravel()); gap = (gap > 0) & (gs[gap] > 30)
    if name in ('idle_05', 'hit_04', 'hit_05'): W |= gap; L[gap] = 236; f[gap] = (236, 236, 236, 255); solid |= gap; print(name, 'collar', gap.sum())
    if name in NECK:
        p = Image.new('L', L.shape[::-1]); ImageDraw.Draw(p).polygon([(x + x0, y + y0) for x, y in NECK[name]], fill=1)
        n = np.array(p).astype(bool) & W; W &= ~n; K |= n
    if name == 'ult_04':   # a swirl touches the shirt here
        W &= ~((X > x0 + 191) & (Y > y0 + 100) & (Y < y0 + 215))
    # the head: everything dark in here is hair, glasses or lashes
    if name in HEAD: b = HEAD[name]; hx0, hy0, hx1, hy1 = b[0] + x0, b[1] + y0, b[2] + x0, b[3] + y0
    else:
        top = K & (Y < y0 + 105); fl, n = N.label(top); face = fl == (1 + np.argmax(N.sum(top, fl, range(1, n + 1))))
        fy, fx = np.where(face & (Y < y0 + 96)); hx0, hx1, hy0, hy1 = fx.min() - 55, fx.max() + 42, 0, y0 + 95
    head = (X >= hx0) & (X <= hx1) & (Y >= hy0) & (Y <= hy1)
    for b in JACKET.get(name, []): head &= ~((X >= b[0] + x0) & (Y >= b[1] + y0) & (X <= b[2] + x0) & (Y <= b[3] + y0))
    teal &= ~(head & (Y < hy1 - 58))
    if ink and name != 'ko_05': teal[:] = False
    seeds = [K, W, G]; d = np.stack([N.distance_transform_edt(~s) if s.any() else np.full(L.shape, 1e4) for s in seeds]); near = d.argmin(0); dist = d.min(0)
    adopt = ~(K | W | G) & (((L > 88) & (dist <= 1.5)) | ((L > 104) & (dist <= 11))) & (lab == 0)
    # grey fingers: thinner than any cloth, and nearer to the hand than to the suit
    core = N.binary_dilation(N.binary_erosion(solid & (L < 125) & ~head, iterations=5), iterations=6)
    finger = ~head & ~core & (L > 40) & (d[0] <= 16) & (d[0] < d[1] + 1) & (d[0] < N.distance_transform_edt(~core)) & (Y > y0 + 105)
    who = np.where(head, 3, 4); who[adopt] = near[adopt]; who[finger & ~(W | G) & ((lab == 0) | (L < 200))] = 0; who[K], who[W], who[G] = 0, 1, 2
    if G.any() and not head[G].all():   # the frame of the loose glasses is dark like on her nose
        gy, gx = np.where(G); e = (9, 34, 30, 8) if name == 'ult_09' else (3, 6, 3, 3) if name == 'ult_01' else (8, 18, 45, 14)
        who[(who == 4) & (X >= gx.min() - e[0]) & (X <= gx.max() + e[2]) & (Y >= gy.min() - e[1]) & (Y <= gy.max() + e[3])] = 3
    out = f.copy()
    for i, r in enumerate(('K', 'W', 'G', 'hair', 'suit')):
        m = who == i; out[..., :3][m] = ramp(r, L[m])
    # lips: the only reddish strokes in the face
    lips = (not name.startswith('ko')) & head & (X <= (fx.max() if name not in HEAD else 0)) & (who == 0) & (f[..., 0] - f[..., 1] > 16) & (L < 205); out[..., :3][lips] = out[..., :3][lips] * (1.0, .72, .74)
    # painted light (teal and amber swirls, glowing eyes) keeps its own colour, a bit stronger
    amber = ('ult_02' <= name <= 'ult_08') & (f[..., 0] - f[..., 2] > 24) & (L > 120) & (who > 2) & ~head
    fxm = (teal & (L > 60)) | amber
    big = N.label(~(K | W | G | H) & (L > 150) & solid)[0]; n = big.max() + 1; sz = np.bincount(big.ravel(), minlength=n); tint = np.bincount(big.ravel(), (ch > 11).ravel(), minlength=n)
    swirl = (big > 0) & (sz[big] > 40) & (tint[big] > .3 * sz[big]) & ~head & (not ink or name == "ko_05") & (name not in ("ult_09", "ult_10", "ult_11"))
    m = (fxm & (who != 1)) | (fxm & teal) | swirl
    if not 'ult_02' <= name <= 'ult_08' and ink is False: m &= Y < y0 + 330   # no painted light around the legs here
    g = f[..., :3].mean(2, keepdims=True); out[..., :3][m] = np.clip(g + (f[..., :3] - g) * 1.7, 0, 255)[m]
    if name.startswith('ult'):
        ex = EYES[int(name[4:])]; glow = ex[4]
        for cx, cy, rx in ((ex[0], ex[1], 6.8), (ex[2], ex[3], 5.8)):
            q = ((X - x0 - cx) / rx) ** 2 + ((Y - y0 - cy) / 3.4) ** 2; e = q < 1
            if glow:
                w = (np.clip(1.25 - q * .7, 0, 1) * glow * e * (L > 120))[..., None]; out[..., :3] = out[..., :3] * (1 - w) + np.array((222, 255, 255)) * w
                w = (np.exp(-np.maximum(q - 1, 0) * .9) * .34 * glow * (~e) * (who == 0))[..., None]; out[..., :3] = out[..., :3] * (1 - w) + np.array((120, 236, 240)) * w
            else:
                w = e & (L > 205); out[..., :3][w] = out[..., :3][w] * .35 + np.array((250, 250, 248)) * .65
                iris = (((X - x0 - cx) / 3.4) ** 2 + ((Y - y0 - cy - .5) / 3.6) ** 2 < 1) & (L > 62) & (L < 215); out[..., :3][iris] = ramp('iris', L[iris]) * (1.12, .92, .42)
    # leftover paper between arm and body
    hole = H & (ch < 16); hole = N.binary_dilation(hole, iterations=1) & (L > 110) & ~(K | W | G) & ~(fxm)
    out[..., 3][hole] = 0
    if maps: return who, m, out[..., 3], x0, y0, lips
    return np.clip(out, 0, 255).astype(np.uint8)

# The ULT close-up (src/therma glasses shot): the same colours laid over Justin's full-size sheet, first 3 cells.
def closeup(sheet, src, dst):
    S, OX, OY, BOX, UP = 1.79, -40, 50, (250, 52, 790, 502), 2   # sprite -> sheet scale and offset; the part of the cell shown; upscale
    im = Image.open(sheet).convert('RGB'); W, H = (BOX[2] - BOX[0]) * UP, (BOX[3] - BOX[1]) * UP
    for k in range(3):
        name = 'ult_%02d' % k; who, fx, al, x0, y0, lips = colour(np.array(Image.open(os.path.join(src, name + '.png')).convert('RGBA')), name, True)
        big = np.array(im.crop((k * 1024 + BOX[0], BOX[1], k * 1024 + BOX[2], BOX[3])).resize((W, H), Image.LANCZOS)).astype(np.float32); L = big.mean(2)
        a = (1 / (S * UP), 0, (BOX[0] - OX) / S, 0, 1 / (S * UP), (BOX[1] - OY) / S)
        up = lambda m: np.array(Image.fromarray((np.asarray(m, np.float32) * 255).astype(np.uint8)).transform((W, H), Image.AFFINE, a, Image.BICUBIC)).astype(np.float32) / 255
        w = np.stack([N.gaussian_filter(up(who == i), 1.6) for i in range(5)], -1); w = w ** 3; w /= w.sum(-1, keepdims=True) + 1e-6
        out = sum(w[..., i:i + 1] * ramp(r, L) for i, r in enumerate(('K', 'W', 'G', 'hair', 'suit')))
        l = N.gaussian_filter(up(lips), 2)[..., None]; out = out * (1 - l * (1 - np.array((1, .74, .76))))
        g = L[..., None]; t = (big[..., 2] - big[..., 0]); f = np.clip(np.maximum(N.gaussian_filter(up(fx), 2) * 1.3, np.clip((t - 9) / 14, 0, 1)), 0, 1)[..., None]
        out = out * (1 - f) + np.clip(g + (big - g) * 1.8, 0, 255) * f
        Y, X = np.mgrid[:H, :W]; ex = EYES[k]
        for cx, cy, rx in ((ex[0], ex[1], 6.8), (ex[2], ex[3], 5.8)):
            px, py = ((x0 + cx) * S + OX - BOX[0]) * UP, ((y0 + cy) * S + OY - BOX[1]) * UP; q = ((X - px) / (rx * S * UP)) ** 2 + ((Y - py) / (3.4 * S * UP)) ** 2
            if ex[4]:
                w1 = (np.clip(1.5 - q * .95, 0, 1) * ex[4] * np.clip((L - 95) / 60, 0, 1))[..., None]; out = out * (1 - w1) + np.array((226, 255, 255)) * w1
                w2 = (np.exp(-np.maximum(q - .8, 0) * .5) * .5 * ex[4] * np.clip((L - 60) / 90, 0, 1))[..., None] * (1 - w1); out = out * (1 - w2) + np.array((96, 232, 240)) * w2
            else:
                w1 = (np.clip((1 - q) * 5, 0, 1) * np.clip((L - 200) / 25, 0, 1) * .7)[..., None]; out = out * (1 - w1) + np.array((252, 251, 248)) * w1
                e = np.clip((1 - ((X - px) / (3.5 * S * UP)) ** 2 - ((Y - py - 1) / (3.7 * S * UP)) ** 2) * 6, 0, 1) * np.clip((L - 45) / 30, 0, 1) * np.clip((228 - L) / 20, 0, 1)
                out = out * (1 - e[..., None]) + ramp('iris', L) * (1.15, .95, .42) * e[..., None]
        al2 = np.clip((N.gaussian_filter(up(al / 255), 1.5) - .52) / .34, 0, 1)
        # paper outside her: gone, but painted light stays
        Image.fromarray(np.dstack([np.clip(out, 0, 255), al2 * 255]).astype(np.uint8)).save(os.path.join(dst, 'therma_glasses_%d.webp' % k), quality=84, method=6, alpha_quality=80)

# 256 colours, but the two blacks keep their own share of the palette: mixed up, the recolours can't tell hair from suit.
def save(a, path):
    v = a[..., :3].astype(int); pal, idx, n = [], np.zeros(a.shape[:2], np.uint8), 0
    for k in ('hair', 'suit'):
        L = np.arange(0, 256, 6); c = ramp(k, L).round().astype(int); d = np.abs(v[:, :, None, :] - c).max(-1); m = (d.min(-1) <= 2) & (a[..., 3] > 235) & (idx == 0)
        idx[m] = d.argmin(-1)[m] + n + 1; pal += [(*q, 255) for q in c]; n += len(c)
    rest = idx == 0; b = a.copy(); b[~rest] = 0
    q = Image.fromarray(b).quantize(256 - n - 1, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE); P = np.array(q.convert('RGBA'))[rest]
    u, inv = np.unique(P, axis=0, return_inverse=True); idx[rest] = inv.ravel() + n + 1
    out = Image.fromarray(idx, 'P'); out.putpalette(bytes(int(x) for c in [(0, 0, 0, 0)] + pal + [tuple(c) for c in u] for x in c), 'RGBA'); out.save(path, optimize=True)

if __name__ == '__main__':
    if sys.argv[1] == '--closeup': closeup(*sys.argv[2:5]); sys.exit()   # --closeup SHEET GREY_DIR OUT_DIR
    src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True)
    for n in sys.argv[3:] or TAGS:
        a = np.array(Image.open(os.path.join(src, n + '.png')).convert('RGBA')); save(colour(a, n), os.path.join(dst, n + '.png'))
