# Sera's dad, stand-in 2 (v2.140): the head from Justin's clip on the old stand-in (dad-stand-in.py), white stained shirt, dark
# trousers, the arm cracked and glowing. Until Justin draws him standing.
#   python3 -I tools/square-art/dad-from-clip.py OLD_FIGURE.png FRAME_81_OF_THE_CLIP.png      (720 x 1280 frame)
import sys, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ni
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
A = np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(float); H, W = A.shape[:2]
Y, X = np.mgrid[0:H, 0:W]
# braces off: cloth from both sides across the strap
for x0, x1 in ((45, 59), (106, 122)):
    ys = np.arange(89, 228); l, r = (ni.gaussian_filter1d(np.maximum(A[ys, x, :3], 112), 7, axis=0) for x in (x0 - 2, x1 + 2)); t = ((np.arange(x0, x1 + 1) - x0) / (x1 - x0))[None, :, None]
    A[ys[0]:ys[-1] + 1, x0:x1 + 1, :3] = np.where(A[ys[0]:ys[-1] + 1, x0:x1 + 1, 3:] > 200, l[:, None] * (1 - t) + r[:, None] * t, A[ys[0]:ys[-1] + 1, x0:x1 + 1, :3])
rgb = A[..., :3]; lum = rgb.mean(2); sat = rgb.max(2) - rgb.min(2); red = rgb[..., 0] - rgb[..., 1]
random.seed(7); st = Image.new('L', (W, H), 0); d = ImageDraw.Draw(st)
for i in range(34): x, y, r = random.randint(20, W - 20), random.randint(100, 226), random.randint(2, 7); d.ellipse([x - r, y - r * .8, x + r, y + r], fill=random.randint(50, 130))
fo = [((47, 118), (57, 150)), ((58, 128), (50, 172)), ((46, 176), (57, 214)), ((120, 122), (109, 156)), ((108, 140), (118, 184)), ((121, 178), (110, 216)), ((45, 100), (52, 112)), ((122, 100), (114, 112))]
[d.line(q, fill=200, width=2) for q in fo]   # folds where the braces were
st = np.array(st.filter(ImageFilter.GaussianBlur(1.1))) / 255.
skin = (red > 26) & (lum > 60)
shirt = (Y > 88) & (Y < 228) & ~((Y > 196) & ((X < 34) | (X > 124))) & ~skin
g = np.clip((lum - 18) / 120, 0, 1.12)[..., None]; cream = np.array([232, 220, 194]) * g * (1 - st[..., None] * .5) + np.array([24, 18, 14]) * (1 - np.clip(g, 0, 1))
A[..., :3] = np.where(shirt[..., None], cream, rgb)
pants = (Y > 244) & (Y < 434) & (X > 30) & (X < 135); A[..., :3] = np.where(pants[..., None], A[..., :3] * [.5, .52, .62], A[..., :3])
arm = (X > 118) & (Y > 196) & (Y < 312) & (red > 12)
glow = Image.new('L', (W, H), 0); d = ImageDraw.Draw(glow)
for i in range(7):
    x, y = 126 + random.random() * 26, 206 + random.random() * 12; p = [(x, y)]
    for k in range(9): x += random.uniform(-7, 8); y += random.uniform(6, 13); p.append((x, y))
    d.line(p, fill=255, width=1)
core = np.array(glow) / 255. * arm; soft = np.array(glow.filter(ImageFilter.GaussianBlur(2.4))) / 255. * 2.2 * arm
A[..., :3] = np.where(arm[..., None], A[..., :3] * [1.25, 1.3, 1.1] + 10, A[..., :3]); A[..., :3] += soft[..., None] * [190, 50, 24]; A[..., :3] = A[..., :3] * (1 - core[..., None]) + core[..., None] * np.array([255, 150, 92])
old = Image.fromarray(A.clip(0, 255).astype(np.uint8))
# the head: a rough outline, then whatever of the wall is still inside it is flooded away from the edge
F = Image.open(sys.argv[2]).convert('RGB').crop((150, 120, 560, 900)); poly = [(78, 180), (92, 60), (170, 44), (290, 38), (372, 110), (374, 220), (312, 262), (296, 330), (270, 384), (238, 392), (228, 440), (196, 440), (160, 390), (138, 330), (122, 296), (96, 250)]
m = Image.new('L', F.size, 0); ImageDraw.Draw(m).polygon(poly, fill=255); m = np.array(m) > 0; f = np.array(F).astype(float); fl = f.mean(2)
wall = m & (fl > 112) & (np.abs(f[..., 0] - f[..., 1]) < 34) & ~((np.mgrid[0:F.size[1], 0:F.size[0]][1] > 150) & (np.mgrid[0:F.size[1], 0:F.size[0]][1] < 292) & (np.mgrid[0:F.size[1], 0:F.size[0]][0] > 130) & (np.mgrid[0:F.size[1], 0:F.size[0]][0] < 372))
lab, n = ni.label(wall | ~m); keep = m & (lab != lab[0, 0]); lab, n = ni.label(ni.binary_opening(keep, iterations=1)); keep = lab == 1 + np.argmax(np.bincount(lab.ravel())[1:])
al = Image.fromarray((ni.binary_fill_holes(keep) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)); hd = Image.fromarray((f * [1.12, 1.1, 1.08]).clip(0, 255).astype(np.uint8)).convert('RGBA'); hd.putalpha(al)
hd = hd.crop(hd.getbbox()); s = 116 / hd.height; hd = hd.resize((round(hd.width * s), 116), Image.LANCZOS)
ed = ni.binary_erosion(np.array(old)[..., 3] > 127, iterations=2); top = np.array(old); rim = (Y >= 89) & (Y < 100) & ~ed & (X > 40) & (X < 126); top[rim, :3] = (26, 20, 18); cut = Y < 89; top[cut, 3] = 0
out = Image.new('RGBA', (W, H + 14)); out.paste(Image.fromarray(top), (0, 14)); out.alpha_composite(hd, (84 - hd.width // 2 - 3, 20))
bb = out.getbbox(); out = out.crop(bb); a = np.array(out); a[..., 3] = np.where(a[..., 3] > 127, 255, 0); Image.fromarray(a).save(os.path.join(ROOT, 'assets/sprites/seraDad.png')); print(out.size)
Image.open(sys.argv[2]).convert('RGB').crop((185, 130, 545, 490)).resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, 'assets/portraits/seraDad.jpg'), quality=86)
