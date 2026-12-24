"""Cut a green-screen sticker sheet into separate transparent WebP files.
usage: python tools/cut_sheet.py sheet.jpg out_dir prefix   (needs opencv-python and pillow)"""
import sys, os, json
import numpy as np, cv2
from PIL import Image

def cut(path, out, prefix, seed_area=5000, scale=2):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    border = np.concatenate([im[:6].reshape(-1, 3), im[-6:].reshape(-1, 3)])
    key = np.median(border, 0); dom = key[1] - max(key[0], key[2])
    d = (g - np.maximum(r, b)) / dom                      # 1 = pure screen, 0 = no green cast
    hard = (d > .55) & (np.abs(im - key).sum(2) < 260)
    # ignore specks of "screen" inside the art; keep real holes
    n, lab, st, _ = cv2.connectedComponentsWithStats(hard.astype(np.uint8), connectivity=4)
    for i in range(1, n):
        if st[i, 4] < 14 and d[lab == i].max() < .75: hard[lab == i] = False
    band = cv2.dilate(hard.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=3).astype(bool)
    a = np.where(band, np.clip(1 - d * 1.08, 0, 1), 1.0); a[hard & (d > .8)] = 0
    # the art has a white die-cut edge, so remove the green cast there completely
    rgb = im.copy(); m = np.maximum(r, b); lift = band & (g > m)
    rgb[..., 1] = np.where(lift, m, g)
    un = np.clip((rgb - (1 - a[..., None]) * np.array([key[0], min(key[1], max(key[0], key[2])), key[2]])) / np.maximum(a[..., None], .15), 0, 255)
    rgb = np.where(band[..., None], un, rgb); rgb[a == 0] = 255
    # pinholes where the screen shines through but is blurred: too small to cut, so paint them like the paper edge
    n, lab, st, _ = cv2.connectedComponentsWithStats(((d > .3) & (a > .2)).astype(np.uint8), connectivity=8)
    for i in range(1, n):
        if st[i, 4] < 60 and d[lab == i].max() > .36:
            one = (lab == i).astype(np.uint8); ring = (cv2.dilate(one, np.ones((9, 9), np.uint8)) > 0) & (cv2.dilate(one, np.ones((5, 5), np.uint8)) == 0)
            if (im[ring].min(1) > 200).mean() < .6: continue   # green that belongs to the drawing
            q = cv2.dilate((lab == i).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; q &= (d > .05) & (a > .2)
            rgb[q] = 253
    # pieces: big components are stickers, small detached bits join the nearest one
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > .5).astype(np.uint8), connectivity=8)
    big = [i for i in range(1, n) if st[i, 4] >= seed_area]
    dist = np.stack([cv2.distanceTransform((lab != i).astype(np.uint8), cv2.DIST_L2, 5) for i in big])
    near = dist.argmin(0); owner = np.full(lab.shape, -1); owner[lab > 0] = -1
    for k, i in enumerate(big): owner[lab == i] = k
    for i in range(1, n):
        if i in big or st[i, 4] < 12: continue
        ys, xs = np.where(lab == i); q = dist[:, ys, xs].min(1).argmin(); owner[lab == i] = q
    boxes = []
    for k in range(len(big)):
        ys, xs = np.where(owner == k); boxes.append((k, xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    H = im.shape[0]; rows = []                             # reading order
    for bx in sorted(boxes, key=lambda q: (q[2] + q[4]) / 2):
        cy = (bx[2] + bx[4]) / 2
        if rows and cy - rows[-1][0] < H * .13: rows[-1][1].append(bx)
        else: rows.append([cy, [bx]])
    os.makedirs(out, exist_ok=True); res = []
    for k, x0, y0, x1, y1 in [q for r_ in rows for q in sorted(r_[1], key=lambda q: q[1])]:
        p = 3; x0, y0, x1, y1 = max(0, x0 - p), max(0, y0 - p), min(im.shape[1], x1 + p), min(H, y1 + p)
        mine = cv2.dilate((owner[y0:y1, x0:x1] == k).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=2) > 0
        al = np.where(mine, a[y0:y1, x0:x1], 0); pm = np.dstack([rgb[y0:y1, x0:x1] * al[..., None], al * 255])
        pm = np.clip(cv2.resize(pm.astype(np.float32), None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC), 0, 255)
        A = pm[..., 3:]; c = np.where(A > 1, pm[..., :3] * 255 / np.maximum(A, 1), 255); soft = cv2.GaussianBlur(c.astype(np.float32), (0, 0), 1.2); c = np.clip(c + (c - soft) * .5, 0, 255)
        name = f'{prefix}{len(res) + 1:02d}'; img = Image.fromarray(np.dstack([c, A]).round().astype(np.uint8), 'RGBA'); img.save(f'{out}/{name}.webp', quality=86, method=4)
        res.append([name, round(img.height / img.width, 3)])
    return res

if __name__ == '__main__': print(json.dumps(cut(*sys.argv[1:4])))
