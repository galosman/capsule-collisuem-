"""Cut a full set of 8 sheets (white ground, 4096x1024: walk, idle-1..3, attack-1..2, hit, ko) into assets/sprites/<id>/.
Made for the prologue's Lucien and Seraphina. Run: python3 -I tools/cut-prologue-people.py SHEETS_DIR ID [preview.jpg]
One scale for every sheet; standing frames are lined up on their shoes, walk on the hips, the fall on its cell."""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC, ID = sys.argv[1], sys.argv[2]
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{REPO}/assets/sprites/{ID}'; os.makedirs(OUT, exist_ok=True)
DBG = os.environ.get('DBG'); LOOSE = ID != 'lucien'   # nobody else wears white, so every pale pocket is a gap
H = 512   # canvas height
def figures(name, n):
    a = np.asarray(Image.open(f'{SRC}/{name}.jpeg').convert('RGB')).astype(np.int16)
    low = a.min(-1); bgc = low > 243
    lab, k = nd.label(bgc)
    rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); rim = rim[rim > 0]
    bg = np.isin(lab, rim)
    size = np.bincount(lab.ravel()); mean = nd.minimum(low, lab, np.arange(k + 1)) if k else []
    # pockets between arm / braid / legs: pure white and touching no cream shirt
    for i in np.flatnonzero(size > 120):
        if i == 0 or i in rim: continue
        m = lab == i; med = np.median(low[m]); warm = (a[..., 0] - a[..., 2])[m].mean(); y, x = nd.center_of_mass(m)
        gap = med >= (244 if LOOSE else 249) and abs(warm) < (5 if LOOSE else 2.2) and size[i] > (90 if LOOSE else 160)   # a cream shirt is warm, the paper behind is neutral
        if DBG: print('   pocket', name, size[i], 'med %d warm %.1f at %d,%d' % (med, warm, x, y), 'GAP' if gap else 'keep')
        if gap: bg |= m
    bg |= nd.binary_dilation(bg, iterations=2) & (low > 205)       # JPEG fringe
    fg = ~bg; lab, k = nd.label(nd.binary_dilation(fg, iterations=2)); size = np.bincount((lab * fg).ravel()); size[0] = 0
    big = sorted(np.argsort(size)[-n:], key=lambda i: nd.center_of_mass(lab == i)[1])
    cx = {i: nd.center_of_mass(lab == i)[1] for i in big}; own = {i: [i] for i in big}
    boxes = {i: nd.find_objects((lab == i).astype(int))[0][1] for i in big}
    for i in np.flatnonzero(size > 40):
        if i in big or not name.startswith('attack'): continue       # loose bits are the swing's strokes; elsewhere they are a neighbour's hair
        x = nd.center_of_mass(lab == i)[1]; own[min(big, key=lambda b: max(boxes[b].start - x, x - boxes[b].stop, 0))].append(i)
    out = []
    for i in big:
        m = np.isin(lab, own[i]) & fg; body = (lab == i) & fg
        out.append((a.astype(np.uint8), m, body))
    return out
def crop(fig, ax, feet, S, W, F):
    a, m, _ = fig; al = nd.gaussian_filter(m.astype(np.float32), 0.7)
    al = np.clip((al - 0.35) / 0.5, 0, 1) * (al > 0.05)
    im = Image.fromarray(np.dstack([a, (al * 255).astype(np.uint8)]), 'RGBA')
    # premultiply so the white ground can't bleed into the edge
    p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:] / 255
    im = Image.fromarray(p.round().astype(np.uint8), 'RGBA')
    w, h = W / S, H / S; x0 = ax - w / 2; y0 = feet - (H - F) / S
    im = im.transform((W, H), Image.AFFINE, (1 / S, 0, x0, 0, 1 / S, y0), Image.BICUBIC) if S > .9 else im.crop((round(x0), round(y0), round(x0 + w), round(y0 + h))).resize((W, H), Image.LANCZOS)
    q = np.asarray(im).astype(np.float32); al = q[..., 3:]; q[..., :3] = np.where(al > 0, q[..., :3] * 255 / np.maximum(al, 1), 0)
    return Image.fromarray(np.clip(q, 0, 255).round().astype(np.uint8), 'RGBA')
def shoes(b):
    yy, xx = np.nonzero(b); y1 = yy.max(); f = xx[yy > y1 - 90]; return (f.min() + f.max()) / 2, y1
def head(b):
    yy, xx = np.nonzero(b); y0 = yy.min(); f = xx[yy < y0 + 150]; return (f.min() + f.max()) / 2
sets = {'walk': (['walk'], 4), 'idle': (['idle-1', 'idle-2', 'idle-3'], 4), 'attack': (['attack-1', 'attack-2'], 6), 'hit': (['hit'], 6), 'ko': (['ko'], 6)}
figs = {}
for k, (sh, n) in sets.items():
    figs[k] = []
    for s in sh:
        fs = figures(s, n); c = 4096 / n
        for j, f in enumerate(fs):
            sx, y1 = shoes(f[2]); yy, xx = np.nonzero(f[1]); hx = head(f[2])
            figs[k].append(dict(fig=f, sx=sx, y1=y1, hx=hx, cell=(j + .5) * c, box=(xx.min(), yy.min(), xx.max(), yy.max())))
            print(s, j, 'shoes %.0f head %.0f cell %.0f' % (sx, hx, (j + .5) * c), [int(v) for v in figs[k][-1]['box']], int(f[2].sum()))
off = np.mean([f['hx'] - f['sx'] for f in figs['idle']])
for k, L in figs.items():
    for f in L: f['ax'] = f['hx'] - off if k == 'walk' else f['sx']
    if k == 'ko':   # planted for three frames, then the drawing's own drift inside its cell
        d = np.mean([f['sx'] - f['cell'] for f in L[:3]])
        for f in L[3:]: f['ax'] = f['cell'] + d
ground = {k: np.median([f['y1'] for f in L]) for k, L in figs.items()}
F = 6; top = max(max(f['y1'], 0) - f['box'][1] for L in figs.values() for f in L); S = (H - F - 4) / top
half = max(max(f['ax'] - f['box'][0], f['box'][2] - f['ax']) for L in figs.values() for f in L); W = int(np.ceil(half * S)) * 2 + 4
print('scale %.4f canvas %d x %d' % (S, W, H), 'standing', np.mean([f['y1'] - f['box'][1] for f in figs['idle']]) * S)
frames = {k: [crop(f['fig'], f['ax'], f['y1'], S, W, F) for f in L] for k, L in figs.items()}
def save(im, p): im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(p)
for k, L in frames.items():
    for j, im in enumerate(L[1:] if k == 'attack' else L): save(im, f'{OUT}/{k}_{j:02d}.png')   # the attack starts moving at once: its first drawing just stands
save(frames['idle'][7], f'{REPO}/assets/sprites/{ID}.png')
json.dump({'foot': F, 'files': {}, 'height': H, 'width': W}, open(f'{OUT}/canvas.json', 'w'))
if len(sys.argv) > 3:
    s = Image.new('RGB', (12 * W // 2, 5 * H // 2), (90, 120, 95))
    for r, (k, L) in enumerate(frames.items()):
        for j, im in enumerate(L): t = im.resize((W // 2, H // 2), Image.LANCZOS); s.paste(t, (j * W // 2, r * H // 2), t)
    s.save(sys.argv[3], quality=90)
