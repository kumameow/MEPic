"""Cut a white-background sticker sheet (grid, caption under each picture) into transparent WebP files
with an even white die-cut rim. usage: python tools/cut_white.py sheet.jpg out_dir prefix   (needs opencv-python and pillow)"""
import sys, os, json
import numpy as np, cv2
from PIL import Image

COLS, RIM, PAD = 10, 11, 4
CAPTIONS = [(306, 340), (612, 646), (930, 964), (1228, 1262), (1496, 1530)]   # y range of each caption row (2752 x 1536 sheet)
disk = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))

def cut(path, out, prefix, seed_area=2500, thr=70):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); H, W = im.shape[:2]
    ink = (255 - im.min(2) > thr).astype(np.uint8)          # drawing, without the soft shadow around it
    n, lab, st, cen = cv2.connectedComponentsWithStats(ink, connectivity=8)
    row = lambda y: sum(y > c[1] for c in CAPTIONS)
    caption = lambda i: any(a - 9 <= st[i, 1] and st[i, 1] + st[i, 3] <= b + 9 for a, b in CAPTIONS) and st[i, 3] < 46
    def shadow(i):                                          # grey slivers of the drop shadow
        x, y, w, h, area = st[i]; q = im[y:y + h, x:x + w][lab[y:y + h, x:x + w] == i]
        return area < 900 and np.median(q.max(1) - q.min(1)) < 26 and q.min() > 110
    keep = [i for i in range(1, n) if st[i, 4] >= 10 and not caption(i) and not shadow(i)]
    big = [i for i in keep if st[i, 4] >= seed_area]
    cell = lambda i: (row(cen[i][1]), min(COLS - 1, int(cen[i][0] * COLS / W)))
    cells = {}
    for i in keep:
        q = i if i in big else min(big, key=lambda b: np.hypot(*(np.clip(cen[i], st[b, :2], st[b, :2] + st[b, 2:4]) - cen[i])))
        cells.setdefault(cell(q), []).append(i)
    os.makedirs(out, exist_ok=True); res = {}
    for k in sorted(cells):
        s = st[cells[k]]; m = RIM + PAD + 8
        x0, y0 = s[:, 0].min() - m, s[:, 1].min() - m; x1, y1 = (s[:, 0] + s[:, 2]).max() + m, (s[:, 1] + s[:, 3]).max() + m
        ix = np.clip(np.arange(x0, x1), 0, W - 1); iy = np.clip(np.arange(y0, y1), 0, H - 1)
        art = np.isin(lab, cells[k])[np.ix_(iy, ix)].astype(np.uint8)
        art[:, np.arange(x0, x1) != ix] = 0; art[np.arange(y0, y1) != iy] = 0
        def solid(a):                                       # fill everything enclosed
            f = np.pad(a, 1); cv2.floodFill(f, None, (0, 0), 2); return (f[1:-1, 1:-1] != 2).astype(np.uint8)
        body = solid(art)
        rim = solid(cv2.morphologyEx(cv2.dilate(body, disk(RIM)), cv2.MORPH_CLOSE, disk(9)))
        # smooth the outline, keep edges soft by one pixel
        A = np.clip((cv2.GaussianBlur(rim.astype(np.float32), (0, 0), 2.6) - .5) * 3.2 + .5, 0, 1)
        ins = cv2.GaussianBlur(cv2.dilate(body, disk(2)).astype(np.float32), (0, 0), .8)[..., None]
        rgb = im[np.ix_(iy, ix)] * ins + 255 * (1 - ins)
        ys, xs = np.where(A > 0); b = slice(ys.min() - 1, ys.max() + 2), slice(xs.min() - 1, xs.max() + 2)
        rgb, A = rgb[b], A[b]; rgb[A == 0] = 255
        img = Image.fromarray(np.dstack([rgb, A * 255]).round().clip(0, 255).astype(np.uint8), 'RGBA')
        img = img.resize((img.width * 3 // 2, img.height * 3 // 2), Image.LANCZOS)
        name = f'{prefix}{k[0] * COLS + k[1] + 1:02d}'; img.save(f'{out}/{name}.webp', quality=88, method=4); res[name] = round(img.height / img.width, 3)
    return res

if __name__ == '__main__': print(json.dumps(cut(*sys.argv[1:4])))
