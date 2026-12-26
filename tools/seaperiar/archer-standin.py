# Stand-in for Seaperiar's water archers until Justin's drawing comes: the market lookout turned into water, with a bow.
#   python3 -I tools/seaperiar/archer-standin.py      Real art = put it at assets/sprites/waterArcher.png, this script is done then.
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'sprites')
im = Image.open(os.path.join(ROOT, 'mkLookout.png')).convert('RGBA'); W, H = im.size
pad = int(W * 0.3); big = Image.new('RGBA', (W + pad, H)); big.paste(im, (0, 0)); W += pad
a = np.asarray(big).astype(np.float32) / 255
lum = a[..., :3] @ np.array([.3, .59, .11], np.float32); lum = np.clip((lum - .04) / .5, 0, 1) ** .75
dark, mid, light = (np.array(c, np.float32) / 255 for c in ((10, 46, 78), (46, 150, 190), (214, 250, 255)))
t = lum[..., None]; col = np.where(t < .5, dark + (mid - dark) * t * 2, mid + (light - mid) * (t - .5) * 2)
y, x = np.mgrid[0:H, 0:W].astype(np.float32); k = y / H
flow = .5 + .5 * np.sin(y / H * 60 + 2.4 * np.sin(x / W * 14)); col += (flow[..., None] ** 6) * .22 * np.array([.5, .9, 1], np.float32)
al = a[..., 3].copy(); al[(k > .8) & (np.sin(x / W * 46) * .06 + .9 < k)] = 0   # the legs run out into the water
out = Image.fromarray((np.clip(np.dstack([col, al]), 0, 1) * 255).astype(np.uint8), 'RGBA')
d = Image.new('RGBA', (W, H)); g = ImageDraw.Draw(d); cx, cy, r = int(W * .60), int(H * .33), int(H * .27); w = max(4, H // 60)
box = (cx - r // 2, cy - r, cx + r // 2, cy + r)
g.arc(box, -88, 88, fill=(150, 236, 255, 255), width=w); g.line([(cx, cy - r), (cx - r // 5, cy), (cx, cy + r)], fill=(225, 252, 255, 255), width=max(2, w // 3))
g.line([(cx - r // 5, cy), (cx + int(r * .85), cy)], fill=(235, 255, 255, 255), width=max(3, w // 2)); e = cx + int(r * .85); g.polygon([(e + w * 3, cy), (e - w, cy - w * 2), (e - w, cy + w * 2)], fill=(235, 255, 255, 255))
edge = Image.new('RGBA', (W, H), (8, 30, 52, 255)); edge.putalpha(d.getchannel('A').filter(ImageFilter.MaxFilter(5))); out.alpha_composite(edge); out.alpha_composite(d)
out = out.crop(out.getchannel('A').getbbox()); s = 420 / out.height; out = out.resize((round(out.width * s), 420), Image.LANCZOS)
out.quantize(200, method=Image.Quantize.FASTOCTREE).save(os.path.join(ROOT, 'waterArcher.png')); print(out.size)
