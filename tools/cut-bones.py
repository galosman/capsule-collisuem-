"""Cut one skeleton out of Justin's ULT sheet for Valen into assets/sprites/boneSoldier.png (running, drawing 10) + boneSoldier/rise.png (climbing out, drawing 9).
Run: python3 -I tools/cut-bones.py /mnt/project-files/commanders/valen/sheets/ult.jpg [preview.png]   (numpy, pillow)
They overlap Valen's cape and his fire, so they are cut along hand-drawn outlines (x, y inside the last four drawings of the sheet)."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, f'{REPO}/tools'); from sprite_palette import save
RUN = [(721,386),(724,376),(735,371),(746,370),(760,374),(769,383),(772,397),(768,412),(762,420),(757,434),(757,438),(762,445),(760,453),(772,470),(780,478),(818,479),(834,473),(845,471),(856,480),(859,490),(855,503),(850,501),(842,504),(838,495),(820,493),(795,495),(782,497),(773,491),(769,482),(757,464),(747,455),(740,463),(733,478),(727,483),(722,493),(708,493),(704,486),(688,491),(688,501),(700,505),(710,506),(711,514),(704,527),(713,535),(714,541),(722,547),(738,557),(746,565),(746,574),(741,583),(738,592),(723,640),(722,645),(728,650),(740,652),(754,660),(757,667),(750,672),(735,671),(722,663),(705,664),(697,658),(698,648),(703,645),(706,630),(722,590),(724,580),(720,568),(712,561),(697,552),(694,568),(689,560),(686,560),(668,583),(667,565),(660,561),(650,572),(642,590),(637,602),(620,603),(585,634),(588,640),(587,662),(580,663),(578,642),(573,636),(572,625),(582,621),(610,600),(617,588),(632,577),(641,560),(652,543),(648,532),(639,526),(640,517),(652,503),(650,498),(655,492),(667,493),(667,482),(664,470),(664,455),(669,440),(675,431),(640,440),(636,446),(618,486),(622,495),(626,510),(625,521),(619,521),(615,515),(612,522),(603,527),(597,520),(588,510),(588,500),(596,490),(604,487),(606,475),(622,440),(627,433),(650,427),(674,415),(678,409),(688,410),(697,416),(712,413),(729,408),(722,398)]
RISE = [(242,392),(245,383),(258,376),(274,376),(288,383),(296,397),(297,412),(291,422),(289,438),(293,441),(300,447),(301,455),(297,468),(301,490),(309,497),(311,507),(325,540),(332,546),(336,557),(338,573),(334,579),(322,576),(316,582),(312,570),(318,556),(317,548),(302,515),(294,508),(295,500),(289,476),(286,480),(283,495),(275,515),(268,519),(258,510),(250,512),(247,525),(256,527),(268,527),(271,540),(276,547),(274,556),(300,590),(308,594),(315,600),(317,612),(312,622),(303,645),(284,645),(292,622),(291,608),(283,590),(262,566),(268,575),(265,580),(258,579),(248,605),(240,612),(232,620),(224,626),(228,610),(224,585),(218,590),(214,575),(210,595),(203,620),(218,648),(215,655),(198,655),(180,612),(175,602),(166,603),(158,585),(160,572),(170,562),(168,510),(167,500),(172,490),(185,480),(202,455),(208,442),(212,437),(225,437),(240,433),(252,428),(252,420),(243,405)]
HOLE = [(212,465),(200,480),(184,498),(182,505),(181,560),(192,574),(196,585),(200,572),(203,552),(212,528),(224,516),(217,492)]   # between his arm and his ribs
im = Image.open(sys.argv[1]).convert('RGB'); X0 = int(im.width / 12 * 8); S = 4
def cut(poly, hole=None, fade=None):
    xs, ys = [p[0] for p in poly], [p[1] for p in poly]; x0, y0, x1, y1 = min(xs) - 3, min(ys) - 3, max(xs) + 4, max(ys) + 4; w, h = x1 - x0, y1 - y0
    m = Image.new('L', (w * S, h * S)); d = ImageDraw.Draw(m); at = lambda P: [((x - x0 + .5) * S, (y - y0 + .5) * S) for x, y in P]; d.polygon(at(poly), fill=255)
    if hole: d.polygon(at(hole), fill=0)
    al = np.asarray(m.filter(ImageFilter.GaussianBlur(2)).resize((w, h), Image.LANCZOS)).astype(np.float32)
    c = np.asarray(im.crop((X0 + x0, y0, X0 + x1, y1))).astype(np.float32); r, g, b = c[..., 0], c[..., 1], c[..., 2]
    pink = np.clip((np.minimum(r, b) - g) / 255, 0, 1); al *= np.clip(1 - (pink - .12) / .3, 0, 1)   # what is left of the pink ground between the bones
    c[..., 0] = np.where(pink > .03, np.minimum(r, g * .95), r); c[..., 2] = np.where(pink > .03, np.minimum(b, g * 1.05 + 6), b)
    c = np.clip((c - 24) * 1.12 + 20, 0, 255)
    if fade: al *= np.clip((fade[1] - np.arange(y0, y1)) / (fade[1] - fade[0]), 0, 1)[:, None]
    return Image.fromarray(np.dstack([c, al]).astype(np.uint8)), x0, y0
W, H = 348, 312
def place(fig, ax, ground):
    p, x0, y0 = fig; o = Image.new('RGBA', (W, H)); o.paste(p, (W // 2 - (ax - x0), H - 6 - (ground - y0))); return o
run, rise = place(cut(RUN), 690, 670), place(cut(RISE, HOLE, (612, 652)), 240, 650)
out = f'{REPO}/assets/sprites/boneSoldier'; os.makedirs(out, exist_ok=True); print(round(save(run, out + '.png') + save(rise, out + '/rise.png')), 'KB')
if len(sys.argv) > 2:
    p = Image.new('RGB', (W * 2, H), (120, 110, 90)); p.paste(run, (0, 0), run); p.paste(rise, (W, 0), rise); p.resize((W * 4, H * 2)).save(sys.argv[2])
