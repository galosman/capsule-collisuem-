#!/usr/bin/env python3
"""The passers-by of Therma City: everybody cut.py made except her four assistants (Kwame, Sora, Rafi, Nadia), twice, in other clothes (so nobody meets their own twin), all on one sheet
assets/ink/crowd-therma.webp for src/crowd.js (8 across, 4 down, 144 x 256 each, feet in the middle of the bottom edge).
python3 -I tools/therma-people/crowd.py [preview.jpg]      Run it again after cut.py. Hair, skin and faces stay as Justin drew them.
Needs numpy, scipy, Pillow."""
import os, sys
import numpy as np
from PIL import Image
TOWN = 'south' if '--south' in sys.argv else 'therma'; sys.argv = [a for a in sys.argv if a != '--south']   # --south = the South's own people (v2.239), crowd-south.webp
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); CW, CH, COLS = 144, 256, 8
# who: [first outfit, second outfit], each (turn of the colour wheel in degrees, colour that dark and grey cloth is dyed with)
WHO = {
    'tcIsaiah': [(0, (58, 84, 110)), (0, (122, 62, 52))], 'tcDevon': [(0, (96, 62, 48)), (0, (60, 92, 84))], 'tcJelani': [(170, (60, 70, 100)), (80, (90, 60, 60))],
    'tcEli': [(0, (104, 84, 62)), (0, (62, 96, 78))], 'tcLin': [(130, (150, 60, 80)), (-90, (60, 120, 110))], 'tcElena': [(0, (60, 90, 120)), (0, (120, 70, 90))], 'tcPriya': [(0, (60, 110, 110)), (0, (130, 70, 60))],
    'tcAstrid': [(0, (130, 80, 50)), (0, (90, 70, 120))], 'tcAdriana': [(-120, (60, 80, 100)), (90, (80, 70, 60))],
    'tcYara': [(130, (90, 80, 80)), (-70, (80, 80, 90))], 'tcMaeve': [(80, (60, 60, 90)), (-110, (80, 70, 60))], 'tcNalani': [(120, (90, 80, 70)), (-150, (60, 90, 80))], 'tcTing': [(130, (90, 80, 90)), (-90, (70, 90, 80))],
    'tcCarlos': [(180, (80, 80, 90)), (28, (90, 70, 60))], 'tcLuca': [(-60, (70, 80, 100)), (100, (100, 80, 70))], 'tcJem': [(120, (70, 80, 110)), (-90, (110, 80, 60))]}

if TOWN == 'south': WHO = {   # work clothes: coal, rust, moss, washed-out blue
    'ldnCoalman': [(0, (92, 74, 58)), (0, (70, 82, 92))], 'ldnWasher': [(0, (104, 72, 62)), (0, (70, 90, 80))], 'ldnDocker': [(0, (96, 70, 52)), (0, (64, 84, 66))], 'slumWorker': [(0, (62, 78, 100)), (0, (108, 66, 54))],
    'slumMother': [(0, (70, 88, 74)), (0, (110, 72, 78))], 'slumOldMan': [(0, (78, 82, 98)), (0, (86, 92, 66))], 'slumCook': [(0, (62, 82, 104)), (0, (112, 78, 52))], 'slumScrapper': [(0, (70, 82, 88)), (0, (102, 70, 60))]}

ORANGE = {'tcCarlos': .62, 'tcNalani': .66}                                         # orange or yellow cloth: skin is only what is paler than this
CALM, DYED = .55, .42                                                                       # how strong turned and dyed colours may get: a street, not a carnival

def dress(p, turn, dye, most=.74):
    c = p[..., :3].astype(np.float32) / 255; hi, lo = c.max(-1), c.min(-1); sat = np.where(hi > 0, (hi - lo) / np.maximum(hi, 1e-3), 0); y = np.arange(p.shape[0])[:, None] / p.shape[0]
    hsv = np.asarray(Image.fromarray(p[..., :3]).convert('HSV')).copy(); hue = hsv[..., 0].astype(np.float32) * 360 / 255
    skin = (hue < 42) & (sat > .22) & (sat < most) & (hi > .2); below = np.clip((y - .165) / .02, 0, 1) * np.ones(p.shape[1])          # chin and up: not touched
    turned = hsv.copy(); turned[..., 0] = np.round((hue + turn) % 360 * 255 / 360); t = np.asarray(Image.fromarray(turned, 'HSV').convert('RGB')).astype(np.float32) / 255
    lum = c @ np.array([.3, .59, .11], np.float32); t = lum[..., None] + (t - (t @ np.array([.3, .59, .11], np.float32))[..., None]) * CALM    # as light as the cloth was
    wheel = below * ~skin * np.clip((sat - .25) / .12, 0, 1); c = c * (1 - wheel[..., None]) + t * wheel[..., None]
    lum = c @ np.array([.3, .59, .11], np.float32); d = np.array(dye, np.float32) / 255; d = d / (d @ np.array([.3, .59, .11], np.float32))
    grey = below * np.clip((.42 - sat) / .14, 0, 1) * np.clip((lum - .1) / .08, 0, 1) * np.clip((.62 - lum) / .12, 0, 1) * np.where(skin & (sat > .36), 0, 1)
    c = c * (1 - grey[..., None]) + np.clip(lum[..., None] * (1 - DYED + d * DYED) * 1.12, 0, 1) * grey[..., None]; q = p.copy(); q[..., :3] = (c * 255).clip(0, 255); return q

sheet = Image.new('RGBA', (COLS * CW, len(WHO) * 2 // COLS * CH)); names = list(WHO)
for i, who in enumerate(names * 2):
    im = Image.open(os.path.join(ROOT, 'assets', 'sprites', who + '.png')).convert('RGBA'); p = dress(np.asarray(im), *WHO[who][i // len(names)], ORANGE.get(who, .74))
    a = p[..., 3] > 128; h = p.shape[0]; xs = np.nonzero(a[int(h * .93):].any(0))[0]; mid = (xs[0] + xs[-1]) / 2; k = (CH - 6) / 518 if TOWN == 'therma' else (CH - 22) / h
    pre = p.astype(np.float32); pre[..., :3] *= pre[..., 3:] / 255; f = Image.fromarray(pre.astype(np.uint8), 'RGBA').resize((round(im.width * k), round(h * k)), Image.LANCZOS); q = np.asarray(f).astype(np.float32)
    q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0); f = Image.fromarray(q.clip(0, 255).astype(np.uint8), 'RGBA')
    cell = Image.new('RGBA', (CW, CH)); cell.paste(f, (round(CW / 2 - mid * k), CH - 2 - f.height)); sheet.paste(cell, (i % COLS * CW, i // COLS * CH))
out = os.path.join(ROOT, 'assets', 'ink', 'crowd-' + TOWN + '.webp'); sheet.save(out, quality=84, method=6, alpha_quality=90); print(sheet.size, os.path.getsize(out) // 1024, 'KB')
if len(sys.argv) > 1: b = Image.new('RGB', sheet.size, (120, 130, 150)); b.paste(sheet, (0, 0), sheet); b.save(sys.argv[1], quality=90)
