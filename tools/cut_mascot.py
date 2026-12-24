"""Cut the bear + tabby mascot photo (soft fur on a green screen) into transparent parts.
usage: python tools/cut_mascot.py asset/mascot.jpg stickers"""
import sys, json
import numpy as np, cv2
from PIL import Image
src, out = sys.argv[1:3]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); H, W = im.shape[:2]
r, g, b = im[..., 0], im[..., 1], im[..., 2]; m = np.maximum(r, b); d = np.maximum(g - m, 0); t = d / np.maximum(g, 1)
bg = ((t > .74) & (g > 60)).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(bg, connectivity=4)
for i in range(1, n):
    if st[i, 4] < 60: bg[lab == i] = 0
# local strength of the screen, so the soft ground shadow is treated as screen too
w = cv2.GaussianBlur(bg.astype(np.float32), (0, 0), 9); dom = cv2.GaussianBlur(d * bg, (0, 0), 9) / np.maximum(w, 1e-4)
def band(k): return cv2.dilate(bg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1))) > 0
near = band(9); green_props = np.zeros((H, W), bool)
gp = np.zeros((H, W), np.uint8)
for q in [[(1018, 580), (1056, 665), (1052, 694), (988, 694), (992, 648)], [(388, 640), (456, 640), (456, 702), (388, 702)]]: cv2.fillPoly(gp, [np.array(q, np.int32)], 1)   # tree, green gift
green_props = gp > 0
near = np.where(green_props, band(1), near)
a = np.where(near, np.clip(1.06 - 1.14 * d / np.maximum(dom, 40), 0, 1), 1.0); a[bg > 0] = 0
rgb = im.copy(); K = cv2.GaussianBlur(im * bg[..., None], (0, 0), 9) / np.maximum(w, 1e-4)[..., None]
un = np.clip((im - (1 - a[..., None]) * K) / np.maximum(a[..., None], .2), 0, 255); rgb = np.where(near[..., None], un, rgb)
# green light reflected on fur, eyes and bell (the bow, tree and gift stay green)
keep = green_props.copy(); keep[165:290, 415:535] = True
lim = np.maximum(rgb[..., 0], rgb[..., 2]); fix = (~keep) | (near & ~green_props); rgb[..., 1] = np.where(fix, np.minimum(rgb[..., 1], lim), rgb[..., 1])

# colour of the outermost hairs comes from the fur just inside, so no screen colour is left on the rim
core = ((a > .97) & ~band(5)).astype(np.float32); w5 = cv2.GaussianBlur(core, (0, 0), 4); fur = cv2.GaussianBlur(rgb * core[..., None], (0, 0), 4) / np.maximum(w5, 1e-4)[..., None]
use = np.clip((band(7).astype(np.float32)), 0, 1); use = cv2.GaussianBlur(use, (0, 0), 1.2) * (w5 > .004) * ~green_props
rgb = rgb * (1 - use[..., None]) + fur * use[..., None]
lim2 = rgb[..., 0] * .6 + rgb[..., 2] * .4 + 4; soft = band(12) & ~green_props; rgb[..., 1] = np.where(soft, np.minimum(rgb[..., 1], lim2), rgb[..., 1])

def curve(pts, n=10):   # smooth closed line through the points (Catmull-Rom)
    p = np.array(pts, np.float32); o = []
    for i in range(len(p)):
        a0, a1, a2, a3 = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for k in range(n):
            t = k / n; o.append(.5 * (2 * a1 + (a2 - a0) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t * t + (3 * a1 - a0 - 3 * a2 + a3) * t ** 3))
    return np.array(o)
def poly(pts, soft=1.1):
    k = np.zeros((H, W), np.uint8); cv2.fillPoly(k, [np.round(curve(pts) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return cv2.GaussianBlur(k, (0, 0), soft).astype(np.float32) / 255
def main_part(A):       # drop loose crumbs
    n, lab, st, _ = cv2.connectedComponentsWithStats((A > .08).astype(np.uint8), connectivity=8)
    return A * cv2.GaussianBlur((lab == 1 + st[1:, 4].argmax()).astype(np.float32), (0, 0), .6)
red = np.clip((im[..., 0] - 1.9 * np.maximum(im[..., 1], im[..., 2]) - 4) / 26, 0, 1)
hat = poly([(400, 175), (440, 105), (540, 72), (640, 95), (690, 140), (600, 150), (480, 190), (420, 235), (400, 345), (368, 345), (372, 290)]) * red
scarf = poly([(742, 480), (800, 500), (860, 508), (935, 490), (938, 545), (850, 560), (752, 556)]) * red
tint = cv2.GaussianBlur(np.maximum(hat, scarf), (0, 0), .7)
res = {}
def save(name, mask, whole=False):
    A = a * mask; A = A if whole else main_part(A); ys, xs = np.where(A > .06); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    c, q = rgb[y0:y1, x0:x1], A[y0:y1, x0:x1, None] * 255
    i = Image.fromarray(np.dstack([np.where(q > 1, c, 255).clip(0, 255), q]).round().astype(np.uint8), 'RGBA'); i.save(f'{out}/{name}.webp', quality=90, method=4)
    t_ = (tint * A)[y0:y1, x0:x1, None] * 255
    Image.fromarray(np.dstack([np.full(c.shape, 255.), t_]).round().astype(np.uint8), 'RGBA').save(f'{out}/{name}_t.webp', quality=60, method=4)
    res[name] = round(i.height / i.width, 3); return i

duo = poly([(330, 60), (560, 40), (800, 90), (1000, 250), (1030, 470), (1022, 555), (1003, 584), (984, 606), (957, 634), (946, 660), (928, 682), (880, 684), (830, 700), (760, 692), (700, 680), (650, 675), (630, 688), (600, 703), (540, 702), (500, 690), (470, 672), (453, 645), (444, 630), (425, 632), (390, 600), (400, 500), (320, 420)])
bear = poly([(330, 60), (560, 40), (800, 90), (800, 200), (764, 232), (745, 250), (741, 285), (740, 318), (734, 346), (721, 376), (707, 402), (692, 424), (689, 446), (702, 466), (735, 484), (750, 500), (757, 522), (755, 545), (744, 564), (734, 582), (738, 615), (734, 648), (716, 672), (680, 680), (640, 684), (600, 704), (540, 704), (400, 704), (320, 420)])
cat = poly([(768, 246), (757, 246), (751, 258), (751, 280), (760, 304), (760, 320), (744, 354), (729, 388), (716, 412), (713, 432), (724, 462), (742, 486), (753, 502), (759, 525), (757, 548), (750, 572), (747, 600), (750, 632), (744, 655), (741, 672), (752, 690), (830, 702), (960, 700), (1040, 600), (1050, 440), (1010, 260), (900, 250), (815, 275)])
bearhead = poly([(330, 60), (560, 40), (800, 90), (800, 200), (764, 232), (745, 250), (741, 285), (740, 318), (734, 346), (721, 376), (704, 404), (680, 428), (645, 446), (590, 456), (530, 452), (480, 432), (440, 415), (380, 430), (320, 420)])
k = np.zeros((H, W), np.uint8); cv2.circle(k, (795, 556), 25, 255, -1, cv2.LINE_AA); bell = k / 255.
cathead = np.maximum(poly([(768, 246), (757, 246), (751, 258), (751, 280), (760, 304), (760, 320), (744, 354), (729, 388), (716, 412), (713, 432), (724, 462), (742, 484), (754, 500), (758, 522), (756, 542), (800, 553), (860, 553), (926, 537), (931, 505), (950, 470), (975, 430), (1010, 330), (1000, 270), (900, 250), (815, 275)]), bell)
save('m_all', np.ones((H, W), np.float32), True); save('m_duo', duo); save('m_bear', bear * duo); save('m_cat', cat * duo); h = save('m_bearhead', bearhead); save('m_cathead', cathead)
s_ = 180; i = Image.new('RGBA', (s_, s_)); h.thumbnail((s_, s_), Image.LANCZOS); i.paste(h, ((s_ - h.width) // 2, (s_ - h.height) // 2)); i.save(f'{out}/../icon.png', optimize=True)
print(json.dumps(res))
