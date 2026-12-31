# v2.251 a sitting drawing (`perch`) out of the standing one: seen from the front, somebody on a stool has no thighs, only knees.
# Takes the strip between hip and knee out and closes the gap. Usage: python3 -I tools/cut-perch.py [preview.png]
import sys, os
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sprites')
# id: (source drawing, hip line, knee line) as shares of the picture's height
WHO = {'seraphina': ('idle_00', 0.70, 0.79), 'lucienHealer': ('idle_00', 0.595, 0.745)}
out = []
for who, (src, hip, knee) in WHO.items():
    im = Image.open(os.path.join(ROOT, who, src + '.png')); assert im.mode == 'P', 'palette picture expected'
    p, rgba = np.asarray(im), np.asarray(im.convert('RGBA')).astype(int); alpha = rgba[..., 3]; h = p.shape[0]; a, b = int(h * hip), int(h * knee); clear = p[alpha == 0][0]
    new = np.full_like(p, clear); new[b:] = p[b:]
    red = (alpha > 0) & (rgba[..., 0] > 1.55 * rgba[..., 1]) & (rgba[..., 0] > 1.55 * rgba[..., 2]) & (rgba[..., 0] > 60) if who == 'seraphina' else np.zeros_like(alpha, bool)
    red[:a] = False; new[red] = clear; ys, xs = np.nonzero(red); ys2 = ys + b - a - 3; k = ys2 < h; new[ys2[k], xs[k]] = p[ys[k], xs[k]]   # the cape hangs down whole
    top, ta = p[:a + 6], alpha[:a + 6]; y = b - a - 3; part = new[y:y + a + 6]; part[ta > 0] = top[ta > 0]   # the coat lies over the knees
    q = Image.fromarray(new, 'P'); q.putpalette(im.getpalette()); q.save(os.path.join(ROOT, who, 'perch.png'), transparency=im.info['transparency']); out.append(q.convert('RGBA'))
if len(sys.argv) > 1:
    W = sum(i.width for i in out); p = Image.new('RGBA', (W, max(i.height for i in out)), (120, 120, 120, 255)); x = 0
    for i in out: p.alpha_composite(i, (x, 0)); x += i.width
    p.convert('RGB').save(sys.argv[1])
