# Stand-in pictures for the end of Sera's prologue (v2.139), composed from sprites until Justin's own pictures arrive.
#   python3 -I tools/square-art/stand-ins.py      writes assets/cutscenes/sera_{dad,floor,tree}.jpg
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import math, os, random
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); S = os.path.join(ROOT, 'assets/sprites'); OUT = os.path.join(ROOT, 'assets/cutscenes')
W, H = 1600, 900
def spr(p, h, ang=0, dim=1.0, tint=(255, 255, 255), shut=()):
    im = Image.open(os.path.join(S, p)).convert('RGBA'); im = im.crop(im.getbbox())
    for x0, y0, x1, y1, c in shut: q = ImageDraw.Draw(im); q.rectangle([x0, y0, x1, y1], fill=c); q.line([(x0, y1 - 1), ((x0 + x1) // 2, y1), (x1, y1 - 1)], fill=(34, 24, 22, 255))   # closed eyes
    im = im.resize((int(im.width * h / im.height), h), Image.LANCZOS)
    a = im.getchannel('A'); c = ImageChops.multiply(im.convert('RGB'), Image.new('RGB', im.size, tuple(int(t * dim) for t in tint))); c.putalpha(a)
    return c.rotate(ang, expand=True, resample=Image.BICUBIC)
def put(bg, im, cx, cy, shade=0.5, off=(14, 18), blur=14):
    x, y = int(cx - im.width / 2), int(cy - im.height / 2); sh = Image.new('L', bg.size, 0); sh.paste(im.getchannel('A').point(lambda v: int(v * shade)), (x + off[0], y + off[1])); sh = sh.filter(ImageFilter.GaussianBlur(blur))
    bg.paste((8, 8, 16), (0, 0), sh); bg.paste(im, (x, y), im)
def glow(bg, cx, cy, r, col, k):
    m = Image.new('L', (W // 4, H // 4), 0); ImageDraw.Draw(m).ellipse([(cx - r) / 4, (cy - r) / 4, (cx + r) / 4, (cy + r) / 4], fill=int(255 * k)); m = m.filter(ImageFilter.GaussianBlur(r / 9)).resize((W, H)); bg.paste(Image.new('RGB', bg.size, col), (0, 0), m)
def vignette(bg, k):
    m = Image.new('L', (W // 4, H // 4), int(255 * k)); ImageDraw.Draw(m).ellipse([20, -10, W // 4 - 20, H // 4 + 10], fill=0); m = m.filter(ImageFilter.GaussianBlur(45)).resize((W, H)); bg.paste((4, 4, 10), (0, 0), m)
MID = (800, 560)   # both lying-down pictures: head to the right, same spot

def floor():
    rnd = random.Random(3); bg = Image.new('RGB', (W, H), (60, 72, 84)); d = ImageDraw.Draw(bg); t = 100
    for y in range(9):
        for x in range(16):
            v = rnd.randint(-7, 7); c = (122 + v, 140 + v, 150 + v) if (x + y) % 2 else (84 + v, 102 + v, 116 + v); d.rectangle([x * t + 3, y * t + 3, x * t + t - 3, y * t + t - 3], fill=c)
            if rnd.random() < .16: a, b = x * t + rnd.randint(10, 80), y * t; d.line([(a, b), (a + 14, b + 40), (a - 6, b + 66), (a + 10, b + 98)], fill=(48, 60, 72), width=2)
    d.rounded_rectangle([-120, -160, 330, 560], 90, fill=(206, 214, 214), outline=(22, 26, 34), width=8); d.rounded_rectangle([-120, -120, 278, 512], 70, fill=(150, 168, 174), outline=(70, 84, 94), width=5)
    d.polygon([(1290, 60), (1500, 30), (1530, 210), (1318, 250)], fill=(150, 84, 72), outline=(22, 26, 34)); [d.line([(1300 + i * 40, 66 - i * 6), (1326 + i * 40, 244 - i * 8)], fill=(120, 62, 56), width=4) for i in range(1, 5)]
    for x, y, a in ((420, 760, 0), (1330, 700, 1)): d.rounded_rectangle([x, y, x + 84, y + 34], 12, fill=(70, 104, 74), outline=(18, 24, 24), width=4); d.rounded_rectangle([x + 82, y + 9, x + 112, y + 25], 4, fill=(70, 104, 74), outline=(18, 24, 24), width=4)
    put(bg, spr('seraDad.png', 760, -84, .8, (225, 235, 255), shut=((96, 43, 108, 48, (186, 136, 108, 255)), (117, 44, 125, 50, (170, 122, 98, 255)))), 770, 290); put(bg, spr('seraphinaYoung/ko_05.png', 390, 6, .9, (232, 238, 255)), *MID)
    glow(bg, 860, 430, 420, (220, 232, 255), .16); vignette(bg, .92); return bg

def tree():
    rnd = random.Random(8); bg = Image.new('RGB', (W, H), (88, 122, 62)); d = ImageDraw.Draw(bg)
    for i in range(9000):
        x, y, l, a = rnd.randint(0, W), rnd.randint(0, H), rnd.randint(10, 26), rnd.uniform(-2.3, -.8); g = rnd.randint(-26, 30); d.line([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)], fill=(88 + g, 124 + g, 58 + g // 2), width=2)
    for i in range(90):
        x, y = rnd.randint(0, W), rnd.randint(0, H); c = rnd.choice([(250, 244, 220), (240, 190, 90), (224, 120, 110)]); d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=c)
    # roots of the tree on the left, light falling through the leaves
    d.polygon([(-20, 200), (150, 330), (330, 372), (170, 396), (260, 520), (90, 450), (-20, 700)], fill=(92, 66, 48), outline=(30, 22, 18))
    put(bg, spr('seraphina.png', 650, -80, 1.0, (255, 250, 238)), MID[0] - 10, MID[1] - 50, shade=.55)
    dap = Image.new('L', (W // 2, H // 2), 0); q = ImageDraw.Draw(dap)
    for i in range(150): x, y, r = rnd.randint(0, W // 2), rnd.randint(0, H // 2), rnd.randint(6, 26); q.ellipse([x - r, y - r * .8, x + r, y + r * .8], fill=rnd.randint(40, 96))
    bg.paste((255, 240, 178), (0, 0), dap.filter(ImageFilter.GaussianBlur(5)).resize((W, H)).point(lambda v: v * 7 // 10))
    fr = Image.new('RGBA', (W, H), (0, 0, 0, 0)); q = ImageDraw.Draw(fr)
    for bx, by, n, sp in ((200, 10, 300, 330), (1360, 0, 330, 420), (1500, 900, 150, 300), (100, 900, 150, 300)):
        for i in range(n):
            x, y, a, l = rnd.gauss(bx, sp * .55), rnd.gauss(by, sp * .42), rnd.uniform(0, 6.28), rnd.randint(26, 46); ca, sa = math.cos(a) * l, math.sin(a) * l; g = rnd.randint(-18, 26)
            q.polygon([(x - ca, y - sa), (x - sa * .4, y + ca * .4), (x + ca, y + sa), (x + sa * .4, y - ca * .4)], fill=(52 + g, 92 + g, 44 + g // 2, 255), outline=(20, 34, 20, 255))
    q.ellipse([560, 280, 1180, 900], fill=(0, 0, 0, 0))   # no leaf on her
    bg.paste(fr, (0, 0), fr.filter(ImageFilter.GaussianBlur(2))); glow(bg, 820, 260, 420, (255, 244, 200), .16); vignette(bg, .35); return bg

def dad():
    bg = Image.new('RGB', (W, H), (26, 24, 34)); d = ImageDraw.Draw(bg)
    for x in range(0, W, 130): d.line([(x, 0), (x, 720)], fill=(20, 18, 27), width=4)
    d.rectangle([0, 716, W, H], fill=(30, 24, 26)); [d.line([(x, 716), (800 + (x - 800) * 1.7, H)], fill=(18, 14, 17), width=4) for x in range(0, W + 1, 160)]
    d.rectangle([560, 60, 1060, 730], fill=(12, 11, 16)); d.rectangle([584, 84, 1036, 730], fill=(120, 134, 138))
    for y in range(84, 730, 54): d.line([(584, y), (1036, y)], fill=(92, 106, 112), width=3)
    for x in range(584, 1036, 54): d.line([(x, 84), (x, 730)], fill=(92, 106, 112), width=3)
    d.rounded_rectangle([596, 150, 700, 290], 8, fill=(176, 194, 198), outline=(30, 32, 40), width=6); d.line([(612, 280), (690, 160)], fill=(214, 226, 228), width=5)
    glow(bg, 810, 230, 330, (255, 232, 180), .42)
    d.polygon([(584, 730), (1036, 730), (1240, H), (420, H)], fill=(104, 96, 88)); glow(bg, 810, 820, 240, (255, 226, 172), .18)
    put(bg, spr('seraDad.png', 900, 5, .86, (255, 236, 220)), 830, 580, shade=.8, off=(10, 14), blur=20)
    d = ImageDraw.Draw(bg); d.polygon([(1036, 70), (1186, 22), (1186, 838), (1036, 740)], fill=(66, 46, 40), outline=(14, 10, 12)); d.polygon([(1062, 120), (1162, 92), (1162, 400), (1062, 396)], outline=(38, 26, 24), width=5); d.polygon([(1062, 440), (1162, 448), (1162, 770), (1062, 710)], outline=(38, 26, 24), width=5); d.ellipse([1048, 404, 1068, 426], fill=(196, 160, 90))
    vignette(bg, .95); return bg
for n, f in (('floor', floor), ('tree', tree), ('dad', dad)): f().save(os.path.join(OUT, 'sera_' + n + '.jpg'), quality=84); print(n)
