import cv2, numpy as np, sys
# usage: blackout.py src out.jpg [paper]
src, out, mode = sys.argv[1], sys.argv[2], sys.argv[3]
im = cv2.imread(src); h, w = im.shape[:2]; s = min(h, w)
im = im[(h-s)//2:(h-s)//2+s, (w-s)//2:(w-s)//2+s]
im = cv2.resize(im, (1024, 1024), interpolation=cv2.INTER_AREA)
if mode == 'paper':
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    # 1) flood from the border with a floating tolerance: follows the paper's vignette, stops at ink
    blur = cv2.GaussianBlur(im, (5, 5), 0)
    ff = np.zeros((1026, 1026), np.uint8)
    flags = 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8)
    for t in range(0, 1024, 16):
        for (x, y) in ((t, 0), (t, 1023), (0, t), (1023, t)):
            if ff[y + 1, x + 1] == 0 and hsv[y, x, 1] < 110 and hsv[y, x, 2] > 120:
                cv2.floodFill(blur, ff, (x, y), 0, (5, 5, 5), (5, 5, 5), flags)
    m = (ff[1:-1, 1:-1] > 0).astype(np.uint8)
    # 2) enclosed paper pockets (between arms etc.): clearly paper-coloured and not tiny
    paper = ((hsv[..., 2] > 205) & (hsv[..., 1] < 45)).astype(np.uint8)
    paper = cv2.morphologyEx(paper, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(paper)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 600: m[lab == i] = 1
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6)[..., None]
    dark = np.array([24, 15, 10], np.float32)  # near-black (BGR)
    im = (im.astype(np.float32) * (1 - a) + dark * a).astype(np.uint8)
im = cv2.resize(im, (512, 512), interpolation=cv2.INTER_AREA)
cv2.imwrite(out, im, [cv2.IMWRITE_JPEG_QUALITY, 86])
