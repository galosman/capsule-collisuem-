#!/usr/bin/env python3
"""Cut Justin's sprite sheets into frames for assets/sprites/<id>/.

POSES (several different poses of ONE character side by side, any spacing):

  python3 -I tools/slice-sheet.py SHEET.png <id> idle,attack,hit [--preview out.png]

  Poses are named left to right, top row first. Each pose is found by itself;
  poses are lined up on their FEET, so the body stays put when a weapon swings
  out. The pose named 'idle' also becomes <id>.png. --skip drops poses (e.g. the
  idle frames that start/end an attack sheet). Then list the poses under
  "frames" in manifest.json. Every file of the id is padded to one shared canvas.

LOOPS (an animation: N frames in equal grid cells, possibly over several sheets):

  python3 -I tools/slice-sheet.py A.jpg,B.jpg,C.jpg <id> --loop idle --grid 4 [--preview out.png]

  Each sheet is cut into --grid equal columns (x --rows rows), in reading order,
  sheets one after another. Every frame keeps the SAME crop box (the union of
  all frames, in cell coordinates), so the drawing's own registration is kept
  and the loop does not wobble. Writes <id>/<loop>_00.png ... and the first
  frame as <id>.png (idle only). Then add "loops": {"<loop>": {"n": N, "fps": 8}}.
  A later loop drawn in the same cell framing (e.g. Kira's ULT after her idle):
  add --like idle so it keeps the idle loop's scale and feet spot; ground effects
  below the feet get room and the tool prints the manifest h / y0 to use.

Backgrounds: transparent sheets are used as they are. Flat backgrounds (white,
grey, paper; JPEG is fine) are keyed out by a flood fill from the border that
also eats the soft red rim image generators paint around figures and stops at
the ink outline. --holes also clears enclosed background pockets (e.g. between
an arm on the hip and the body); off by default because white cloth could go.
Specks (ink dots, sparks) smaller than --speck of the biggest piece are dropped.
Output: scaled to --height px tall, quantized to 256 colours (~40-60 KB each).
"""
import sys, os, argparse
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument('sheets', help='one sheet, or several joined by commas')
ap.add_argument('id')
ap.add_argument('poses', nargs='?', default='', help='pose names left to right (pose mode)')
ap.add_argument('--loop', help='loop name (loop mode), e.g. idle')
ap.add_argument('--grid', type=int, default=0, help='columns per sheet (loop mode)')
ap.add_argument('--rows', type=int, default=1)
ap.add_argument('--out', default='assets/sprites')
ap.add_argument('--tol', type=int, default=26, help='colour distance counted as background')
ap.add_argument('--halo', type=int, default=18, help='r-g and r-b margin that counts as halo')
ap.add_argument('--holes', action='store_true')
ap.add_argument('--speck', type=float, default=0.004)
ap.add_argument('--height', type=int, default=512)
ap.add_argument('--preview')
ap.add_argument('--like', help='loop mode: reuse the scale + feet spot of an earlier loop of this id (same cell framing)')
ap.add_argument('--skip', default='', help='pose names to drop (e.g. repeated idle frames on an attack sheet)')
o = ap.parse_args()


def mx(mask, k):
    return np.asarray(Image.fromarray(mask.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(k))) > 0


def key(a):
    """RGBA uint8 array -> (rgb fixed, alpha) with the background removed."""
    a = a.copy()
    rgb = a[..., :3].astype(np.int16)
    alpha = a[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # red rim: strongly red, or a pale pink (g ~ b); skin tones (g well above b) are not halo
    halo = (r - g > o.halo) & (r - b > o.halo) & ((r > g * 1.6) | ((np.abs(g - b) < 18) & (r > 190)))
    border = np.concatenate([alpha[0], alpha[-1], alpha[:, 0], alpha[:, -1]])
    flat = (border > 200).mean() > 0.5
    if flat:
        edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
        dist = np.abs(rgb - np.median(edge, axis=0)).max(-1)
        near = dist < o.tol
        cand = near | halo
        m = Image.fromarray(np.pad(cand, 1, constant_values=True).astype(np.uint8) * 255, 'L').copy()
        ImageDraw.floodfill(m, (0, 0), 128)
        isbg = np.asarray(m)[1:-1, 1:-1] == 128
        if o.holes:   # enclosed pockets of (almost exactly) the background colour
            pocket = (dist < o.tol * 0.35) & ~isbg
            for p in pieces_of(pocket):
                if p['n'] > 0.0003 * pocket.size: isbg[p['sel']] = True
    else:
        cand = halo
        isbg = alpha < 12
    for _ in range(6):   # eat the halo rim from the outside in
        isbg |= mx(isbg, 3) & cand
    if flat:             # JPEG fringe: one more ring of light background-ish pixels
        isbg |= mx(isbg, 3) & (dist < o.tol * 1.6)
    red = mx(isbg, 5) & ~isbg & (r > g * 1.25 + 8) & (r > b * 1.25 + 8)   # rim left in the outline -> ink
    ink = np.minimum(g, b).astype(np.uint8)
    for c in range(3): a[..., c] = np.where(red, ink, a[..., c])
    al = np.where(isbg, 0, 255 if flat else alpha).astype(np.uint8)
    return a, al


def pieces_of(fg):
    """Connected pieces of a bool mask (flood-fill labelling)."""
    H, W = fg.shape
    img = Image.fromarray(fg.astype(np.uint8) * 255, 'L').copy()
    todo = fg.copy(); out = []
    while True:
        idx = np.flatnonzero(todo)
        if not len(idx): break
        y, x = divmod(int(idx[0]), W)
        ImageDraw.floodfill(img, (x, y), 100)
        sel = (np.asarray(img) == 100) & todo
        todo &= ~sel
        yy, xx = np.nonzero(sel)
        out.append(dict(n=len(yy), box=(xx.min(), yy.min(), xx.max(), yy.max()), cx=xx.mean(), cy=yy.mean(), sel=(yy, xx)))
        img.paste(0, mask=Image.fromarray(sel.astype(np.uint8) * 255))
    out.sort(key=lambda p: -p['n'])
    return out


def save(img, path):
    img.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path)


def unify(foot=0):
    """Every frame of an id must share one canvas (the billboard has one plane). Frames are saved with the feet
    centred; `foot` = px between the feet line and the bottom edge (effects drawn below the feet, e.g. ground
    rings). <id>/canvas.json remembers the folder's shared foot; every file is padded to the widest, the tallest
    head room and the deepest foot room, so they all line up."""
    import json
    meta_f = f'{out}/canvas.json'
    meta = json.load(open(meta_f)) if os.path.exists(meta_f) else {'foot': 0, 'files': {}}
    files = [f'{out}/{n}' for n in sorted(os.listdir(out)) if n.endswith('.png')] + [f'{o.out}/{o.id}.png']
    ims = {f: Image.open(f) for f in files if os.path.exists(f)}
    feet = {f: meta['files'].get(os.path.basename(f), meta['foot']) for f in ims}
    for f in new_files: feet[f] = foot
    W = max(i.width for i in ims.values())
    F = max(feet.values()); top = max(im.height - feet[f] for f, im in ims.items())
    for f, im in ims.items():
        if im.width == W and im.height - feet[f] == top and feet[f] == F: continue
        c = Image.new('RGBA', (W, top + F), (0, 0, 0, 0))
        c.alpha_composite(im.convert('RGBA'), ((W - im.width) // 2, top - (im.height - feet[f])))
        save(c, f)
    json.dump({'foot': F, 'files': {}, 'height': top + F, 'width': W}, open(meta_f, 'w'))
    print(f'canvas {W} x {top + F}, feet {F} px above the bottom, {len(ims)} files')
    if top + F != o.height or F:
        print(f'manifest: scale h by {(top + F) / o.height:.4f} of its {o.height}-px value and set "y0": -(h * {F / (top + F):.4f})')


new_files = []


def preview(frames):
    if not o.preview: return
    cols = min(len(frames), 6)
    fw = max(f.width for f in frames)
    rows = (len(frames) + cols - 1) // cols
    sh = Image.new('RGBA', (cols * (fw + 16) + 16, rows * (o.height + 16) + 16), (60, 90, 60, 255))
    for i, f in enumerate(frames):
        sh.alpha_composite(f, (16 + (i % cols) * (fw + 16), 16 + (i // cols) * (o.height + 16)))
    sh.save(o.preview)


out = f'{o.out}/{o.id}'
os.makedirs(out, exist_ok=True)
sheets = [np.asarray(Image.open(p).convert('RGBA')) for p in o.sheets.split(',')]

if o.loop:
    if not o.grid: sys.exit('--loop needs --grid N (columns per sheet)')
    cells = []
    for s in sheets:
        H, W = s.shape[:2]; cw, ch = W // o.grid, H // o.rows
        for rr in range(o.rows):
            for cc in range(o.grid):
                cells.append(s[rr * ch:(rr + 1) * ch, cc * cw:(cc + 1) * cw])
    keyed = []
    for c in cells:
        a, al = key(c)
        ps = pieces_of(al > 24)
        keepm = np.zeros(al.shape, bool)
        for p in ps:
            if p['n'] >= ps[0]['n'] * o.speck: keepm[p['sel']] = True
        al = np.where(keepm, al, 0).astype(np.uint8)
        keyed.append((a, al))
    import json
    sj = f'{out}/sheet.json'
    sheet = json.load(open(sj)) if os.path.exists(sj) else {}
    boxes = []
    for _, al in keyed:
        yy, xx = np.nonzero(al > 24); boxes.append((xx.min(), yy.min(), xx.max() + 1, yy.max() + 1))
    U = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    if o.like:   # same artist framing as an earlier loop: same scale, same feet spot in the cell
        ref = sheet[o.like]; scale, fx, feetY = ref['scale'], ref['fx'], ref['feetY']
    else:
        feet = []   # one anchor for the whole loop: the mean feet x, so the loop keeps the art's own registration
        for _, al in keyed:
            yy, xx = np.nonzero(al > 24); y1 = yy.max(); feet.append(xx[yy >= y1 - (y1 - yy.min()) * 0.12].mean())
        fx = int(round(np.mean(feet))); feetY = int(U[3]); scale = o.height / (U[3] - U[1])
        sheet[o.loop] = {'scale': scale, 'fx': fx, 'feetY': feetY}
        json.dump(sheet, open(sj, 'w'))
    half = max(fx - U[0], U[2] - fx)
    box = (fx - half, U[1], fx + half, max(U[3], feetY))   # feet centred; room below the feet for ground effects
    size = (max(1, round((box[2] - box[0]) * scale)), max(1, round((box[3] - box[1]) * scale)))
    foot = round((box[3] - feetY) * scale)
    frames = []
    for i, (a, al) in enumerate(keyed):
        rgba = np.dstack([np.where(al[..., None] > 0, a[..., :3], 0).astype(np.uint8), al])
        img = Image.fromarray(rgba, 'RGBA').crop(box).resize(size, Image.LANCZOS)
        name = f'{out}/{o.loop}_{i:02d}.png'
        save(img, name); new_files.append(name)
        if i == 0 and o.loop == 'idle': save(img, f'{o.out}/{o.id}.png'); new_files.append(f'{o.out}/{o.id}.png')
        frames.append(img)
    unify(foot)
    preview(frames)
    print(f'{len(frames)} frames, box {box} -> {size}, foot {foot}')
    print(f'manifest: "loops": {{"{o.loop}": {{"n": {len(frames)}, "fps": 8}}}}')
    sys.exit(0)

# ---------------- pose mode ----------------
poses = [p for p in o.poses.split(',') if p]
if not poses: sys.exit('name the poses (idle,attack,hit) or use --loop')
a, alpha = key(sheets[0])
H, W = alpha.shape
pieces = pieces_of(alpha > 24)
keep = [p for p in pieces if p['n'] >= pieces[0]['n'] * o.speck]
bodies = sorted(keep[:len(poses)], key=lambda p: (round(p['cy'] / (H / 2)), p['cx']))
if len(bodies) < len(poses):
    sys.exit(f'found {len(bodies)} figures, expected {len(poses)}')


def gap(p, q):
    x0, y0, x1, y1 = q['box']
    dx = max(x0 - p['cx'], 0, p['cx'] - x1); dy = max(y0 - p['cy'], 0, p['cy'] - y1)
    return dx * dx + dy * dy


masks = [np.zeros((H, W), bool) for _ in poses]
for p in keep:   # each speck/piece joins the nearest body
    i = min(range(len(poses)), key=lambda k: gap(p, bodies[k]) if p is not bodies[k] else -1)
    masks[i][p['sel']] = True

# poses line up on their FEET (centre of the bottom 12% of the figure)
boxes, feet = [], []
for mk in masks:
    yy, xx = np.nonzero(mk); x0, y0, x1, y1 = xx.min(), yy.min(), xx.max() + 1, yy.max() + 1
    boxes.append((x0, y0, x1, y1))
    feet.append(int(xx[yy >= y1 - (y1 - y0) * 0.12].mean()))
half = max(max(f - b[0], b[2] - f) for f, b in zip(feet, boxes))
UW = 2 * half; UH = max(b[3] - b[1] for b in boxes)
scale = o.height / UH
frames = []
skip = set(o.skip.split(','))
for name, mk, (x0, y0, x1, y1), fx in zip(poses, masks, boxes, feet):
    if name in skip: continue
    al = np.where(mk, alpha, 0).astype(np.uint8)
    rgba = np.dstack([np.where(al[..., None] > 0, a[..., :3], 0).astype(np.uint8), al])
    fig = Image.fromarray(rgba, 'RGBA').crop((x0, y0, x1, y1))
    canvas = Image.new('RGBA', (UW, UH), (0, 0, 0, 0))
    canvas.paste(fig, (half - (fx - x0), UH - (y1 - y0)))
    img = canvas.resize((max(1, round(UW * scale)), o.height), Image.LANCZOS)
    save(img, f'{out}/{name}.png'); new_files.append(f'{out}/{name}.png')
    if name == 'idle': save(img, f'{o.out}/{o.id}.png'); new_files.append(f'{o.out}/{o.id}.png')
    frames.append(img)
    print(name, 'box', (x0, y0, x1, y1), '->', img.size, f'body {(y1 - y0) / UH:.3f} of union')
unify()
preview(frames)
print('manifest "frames":', [p for p in poses if p != 'idle' and p not in skip])
