"""save(image, path): RGBA to a 240 colour PNG with a palette of its own (k-means). Pillow's octree turns muted blues and reds grey. Returns KB."""
import os
import numpy as np
from PIL import Image
from scipy.cluster.vq import kmeans2, vq
def save(im, p):
    a = np.asarray(im).astype(np.float32); a[a[..., 3] < 4] = 0; q = a.reshape(-1, 4); see = q[q[:, 3] > 0]; w = np.array([1, 1, 1, .7], np.float32)
    pal = kmeans2(see[np.random.default_rng(1).choice(len(see), min(9000, len(see)), replace=False)] * w, 239, iter=12, minit='++', seed=1)[0] / w
    pal = np.vstack([[0, 0, 0, 0], pal]).clip(0, 255).round().astype(np.uint8); idx = np.zeros(len(q), np.uint8); idx[q[:, 3] > 0] = 1 + vq(see * w, pal[1:].astype(np.float32) * w)[0]
    o = Image.fromarray(idx.reshape(a.shape[:2])); o.putpalette(pal[:, :3].tobytes()); o.save(p, optimize=True, transparency=pal[:, 3].tobytes()); return os.path.getsize(p) / 1024
