"""Former King Cassius calls the arrows (v2.259, Justin: "putting his arm up like aim ... fire arm down").
Built from ONE of Justin's drawings (the first of the KO row, the only one where the king stands with a free arm): the free arm is cut off at
the shoulder, turned, and put back behind the pauldron. `aim` = arm goes up (the last drawing is held until the arrows land), `fire` = it comes down.
A redrawn sheet from Justin: cut it with tools/cut-royals.py as `aim` and `fire` loops and drop this tool.
  python3 -I tools/cassius-aim.py [preview.png]"""
import sys, os, math
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sprite_palette import save
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sprites', 'cassius')
K = 3                      # worked on three times as big, so turned lines stay clean
SHOULDER = (266, 117)
CUT = [(258, 124), (263, 128), (272, 128), (279, 126), (300, 135), (345, 180), (345, 200), (318, 206), (296, 194), (280, 178), (256, 160), (252, 139)]
FEET = 284
src = Image.open(os.path.join(D, 'ko_00.png')).convert('RGBA')
W, H = src.size
mask = Image.new('L', src.size, 0); ImageDraw.Draw(mask).polygon(CUT, fill=255)
from scipy import ndimage   # only the arm itself: the tip of the axe reaches into the cut
import numpy as np
lab, _ = ndimage.label((np.asarray(src)[..., 3] > 100) & (np.asarray(mask) > 0)); n = lab[160, 290]
mask = Image.fromarray(((lab == n) * 255).astype(np.uint8))
none = Image.new('RGBA', src.size)
arm, body = Image.composite(src, none, mask), Image.composite(none, src, mask)
big = lambda im: im.resize((W * K, H * K), Image.LANCZOS)
ARM, BODY = big(arm), big(body)
def pose(turn, lean, trail=0):
    c = (SHOULDER[0] * K, SHOULDER[1] * K); out = Image.new('RGBA', BODY.size)
    if trail:   # brush lines where the hand came from
        d = ImageDraw.Draw(out)
        for r, a in ((97, 1.0), (90, .8), (82, .6)):
            box = [c[0] - r * K, c[1] - r * K, c[0] + r * K, c[1] + r * K]; a0 = 58 - turn
            d.arc(box, a0 - trail * a, a0 - 9, fill=(250, 248, 240, 235), width=5); d.arc(box, a0 - trail * a * .7, a0 - 9, fill=(40, 36, 40, 230), width=2)
    out.alpha_composite(ARM.rotate(turn, Image.BICUBIC, center=c)); out.alpha_composite(BODY)
    out = out.transform(out.size, Image.AFFINE, (1, -lean, lean * FEET * K, 0, 1, 0), Image.BICUBIC)   # leans back or forward, the feet stay
    out = out.resize((W, H), Image.LANCZOS); out.putalpha(out.getchannel('A').point(lambda v: 255 if v > 118 else 0)); return out
LOOPS = {
    'aim': [(12, 0), (58, .03), (98, .08), (116, .12), (107, .10), (109, .10)],
    'fire': [(120, .13), (104, .08), (56, -.02, 46), (16, -.07, 60), (6, -.08), (14, -.04)],
}
if __name__ == '__main__':
    rows = []
    for name, list_ in LOOPS.items():
        row = [pose(*p) for p in list_]; rows.append(row)
        for i, im in enumerate(row): save(im, os.path.join(D, f'{name}_{i:02d}.png'))
    if len(sys.argv) > 1:
        sheet = Image.new('RGB', (W * 6, H * 2), (200, 200, 190))
        for y, row in enumerate(rows):
            for x, im in enumerate(row): sheet.paste(im, (x * W, y * H), im)
        sheet.save(sys.argv[1])
