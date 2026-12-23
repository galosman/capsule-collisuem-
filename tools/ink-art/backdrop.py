#!/usr/bin/env python3
"""Turns a wide painting that fades to white paper at the bottom into a see-through backdrop (assets/ink/back-<id>.webp).
Usage: python3 -I tools/ink-art/backdrop.py PICTURE id [start 0-1: where the paper begins, default 0.60] [keep 0-1: part of the height to keep, default 0.86]
Prints the size for BACKDROPS in src/inkScenery.js."""
import sys, os
import numpy as np
from PIL import Image
src, name = sys.argv[1:3]; start = float(sys.argv[3]) if len(sys.argv) > 3 else .60; keep = float(sys.argv[4]) if len(sys.argv) > 4 else .86
im = Image.open(src).convert('RGB'); W, H = im.size
im = im.crop((int(W * .012), 0, int(W * .988), int(H * keep))); im = im.resize((1536, round(1536 * im.height / im.width)), Image.LANCZOS)
a = np.asarray(im).astype(np.float32); h, w, _ = a.shape; y = np.linspace(0, 1, h)[:, None]
paint = np.clip((1 - a.min(2) / 255) * 2.6, 0, 1)                    # bare paper = 0
low = np.clip((y - start) / .12, 0, 1)                               # only below `start`: the sky may be bright
al = 1 - low * (1 - paint)
rgb = np.where(y[..., None] > start, (a - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .05), a)   # take the white out of the mist
end = np.clip((1 - y) / (1 - start - .1), 0, 1); al *= end * end * (3 - 2 * end) * np.clip(y / .1, 0, 1) ** .8
out = np.dstack([np.clip(rgb, 0, 255), al * 255]).astype(np.uint8)
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/ink/back-%s.webp' % name)
Image.fromarray(out, 'RGBA').save(dst, quality=82, method=6); print(name, w, h, os.path.getsize(dst) // 1024, 'KB')
