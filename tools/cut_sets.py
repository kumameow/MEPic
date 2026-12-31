"""Cut the owner's white-background sticker sheets (titles, numbers, die-cut lines and shadows are left out)
into transparent WebP files with an even white rim.
usage: python -X utf8 tools/cut_sets.py folder_with_sheets out_dir      prints "id:height/width:Thai name" per category
The sheet list with the position and Thai name of every sticker is in tools/sets.txt (needs opencv-python and pillow)."""
import json, pathlib, re, sys
from concurrent.futures import ProcessPoolExecutor
import cv2
import numpy as np
from PIL import Image

K = 2752 / 2576                      # positions in sets.txt are written for a 2576 px wide view
RIM = 11
disk = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))

def read_list():
    sheets = []
    for ln in (pathlib.Path(__file__).parent / 'sets.txt').read_text(encoding='utf8').splitlines():
        ln = ln.strip()
        if not ln or ln[0] == '#': continue
        if ln[0] == '=':
            key, pattern, reach, name = [t.strip() for t in ln[1:].split('|')]; sheets.append(dict(key=key, file=pattern, reach=int(reach), name=name, no=[], fix=[], white=[], hole=[], items=[]))
        elif ln[0] == '-': sheets[-1]['no'].append([int(t) for t in ln[1:].split()])
        elif ln[0] == '!': sheets[-1]['fix'].append(ln[1:].split())
        elif ln[0] == '*': sheets[-1]['white'].append(ln[1:].strip())
        elif ln[0] == '^': sheets[-1]['hole'].append(ln[1:].strip())
        else:
            pos, name = ln.split(' ', 1); sheets[-1]['items'].append(([int(t) for t in pos.split(',')], name.strip()))
    return sheets

def solid(a):                        # fill everything enclosed
    f = np.pad(a, 1); cv2.floodFill(f, None, (0, 0), 2); return (f[1:-1, 1:-1] != 2).astype(np.uint8)

def cut(job):
    S, src, out = job; path = next(p for p in pathlib.Path(src).iterdir() if S['file'] in p.name)
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32).copy(); H, W = im.shape[:2]
    for kind, *v in S['fix']:
        x0, y0, x1, y1 = [round(int(t) * K) for t in v[:4]]; q = im[y0:y1, x0:x1]
        if kind == 'plain': q[:] = np.linspace(im[y0:y1, x0 - 3], im[y0:y1, x1 + 3], x1 - x0, axis=1)
        if kind == 'hue':            # turn pink cloth into another colour
            h = cv2.cvtColor(q.round().astype(np.uint8), cv2.COLOR_RGB2HSV); m = ((h[..., 0] > 155) | (h[..., 0] < 3)) & (h[..., 1] > 25); h[..., 0][m] = int(v[4]); q[m] = cv2.cvtColor(h, cv2.COLOR_HSV2RGB)[m]
    sat = im.max(2) - im.min(2); light = im.max(2); ink = 255 - im.min(2) > 60
    grey = (sat < 45) & (light > 105); where = np.zeros(ink.shape, bool); safe = where.copy()       # drop shadows are pale and grey
    for kind, *v in S['fix']:
        a, b, c, d = [round(int(t) * K) for t in v[:4]]
        if kind == 'shade': where[b:d, a:c] = True
        if kind == 'keep': safe[b:d, a:c] = True
    grey &= where; ink &= ~grey
    ink = ink.astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(ink, connectivity=8); dt = cv2.distanceTransform(ink, cv2.DIST_L2, 5)
    keep, drop = [], []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 6: drop.append(i); continue
        s = slice(y, y + h), slice(x, x + w); m = lab[s] == i; cx, cy = (x + w / 2) / K, (y + h / 2) / K
        c, v, t = np.median(sat[s][m]), np.median(light[s][m]), dt[s][m].max()
        text = any(p <= cx <= r and q <= cy <= b for p, q, r, b in S['no'])
        digit = S['key'] == 'boy' and v < 60 and 30 <= h <= 52 and w <= 52 and c < 25
        line = c < 45 and t < 3.2 and (max(w, h) > 60 or v > 110 or where[y, x]) and not safe[y, x]
        shade = v > 110 and ((c < 30 and a < 2500) or (c < 62 and t < 7 and a < 6000 and a < .3 * w * h))
        if not (text or digit or line or shade) and w * h > 9000 and a < .3 * w * h:   # a die-cut line runs around something much bigger
            inner = np.bincount(lab[s][solid(m.astype(np.uint8)) > 0], minlength=n); inner[[0, i]] = 0; line = inner.max() > 3 * a
        (drop if text or digit or line or shade else keep).append(i)
    clean = cv2.dilate((np.isin(lab, drop) & (lab > 0)).astype(np.uint8), disk(2)) > 0
    clean |= cv2.dilate((grey & (light < 250)).astype(np.uint8), disk(1)) > 0
    own = {k: [] for k in range(len(S['items']))}; rest = []
    for i in keep:
        cx, cy = (st[i, 0] + st[i, 2] / 2) / K, (st[i, 1] + st[i, 3] / 2) / K
        k = next((k for k, (p, _) in enumerate(S['items']) if len(p) == 4 and p[0] <= cx <= p[2] and p[1] <= cy <= p[3]), None)
        if k is None and st[i, 4] >= 1500:
            d, q = min((np.hypot(cx - p[0], cy - p[1]), q) for q, (p, _) in enumerate(S['items']) if len(p) == 2)
            if d < S['reach']: k = q
        if k is None: rest.append(i)
        else: own[k].append(i)
    big = [i for v in own.values() for i in v]; home = {i: k for k, v in own.items() for i in v}
    m = np.isin(lab, big); d, ix = cv2.distanceTransformWithLabels((~m).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    lut = np.zeros(ix.max() + 1, int); lut[ix[m]] = lab[m]
    for i in rest:                   # small bits go with the sticker beside them
        x, y, w, h = st[i, :4]; s = slice(y, y + h), slice(x, x + w); dd = np.where(lab[s] == i, d[s], 1e9); p = np.unravel_index(dd.argmin(), dd.shape)
        if dd[p] <= (18 if S['key'] in ('mag', 'par') else 62) and st[i, 4] < 1500: own[home[lut[ix[s][p]]]].append(i)
    res = []
    for k, (pos, name) in enumerate(S['items']):
        if name[0] == '-': continue
        assert own[k], (S['key'], name)
        b = st[own[k]]; g = RIM + 14; x0, y0, x1, y1 = b[:, 0].min() - g, b[:, 1].min() - g, (b[:, 0] + b[:, 2]).max() + g, (b[:, 1] + b[:, 3]).max() + g
        ix_, iy_ = np.clip(np.arange(x0, x1), 0, W - 1), np.clip(np.arange(y0, y1), 0, H - 1); cell = np.ix_(iy_, ix_)
        art = np.isin(lab, own[k])[cell].astype(np.uint8); art[:, np.arange(x0, x1) != ix_] = 0; art[np.arange(y0, y1) != iy_] = 0
        body = solid(art); rim = solid(cv2.morphologyEx(cv2.dilate(body, disk(RIM)), cv2.MORPH_CLOSE, disk(9)))
        A = np.clip((cv2.GaussianBlur(rim.astype(np.float32), (0, 0), 2.6) - .5) * 3.2 + .5, 0, 1)
        full = solid(cv2.morphologyEx(body, cv2.MORPH_CLOSE, disk(6)))      # pale parts open at the edge keep their colour
        ins = cv2.GaussianBlur(cv2.dilate(full, disk(2)).astype(np.float32), (0, 0), .8)[..., None]
        pic = im[cell].copy(); pic[clean[cell] & (cv2.dilate(body, disk(2)) == 0)] = 255        # shadows and lines outside the drawing
        if name in S['white']: pic[(pic.max(2) - pic.min(2) < 40) & (pic.max(2) > 130) & (cv2.erode(body, disk(8)) > 0)] = 255
        if name in S['hole']:
            h = cv2.morphologyEx(((pic.min(2) > 225) & (body > 0)).astype(np.uint8), cv2.MORPH_OPEN, disk(12)); A *= 1 - cv2.GaussianBlur(cv2.dilate(h, disk(2)).astype(np.float32), (0, 0), .9)
        rgb = pic * ins + 255 * (1 - ins)
        ys, xs = np.where(A > 0); c = slice(ys.min() - 1, ys.max() + 2), slice(xs.min() - 1, xs.max() + 2)
        rgb, A = rgb[c], A[c]; rgb[A == 0] = 255
        img = Image.fromarray(np.dstack([rgb, A * 255]).round().clip(0, 255).astype(np.uint8), 'RGBA')
        f = min(1.6, max(1, 520 / max(img.size))); img = img.resize((round(img.width * f), round(img.height * f)), Image.LANCZOS)
        id_ = f"{S['key']}{len(res) + 1:02d}"; img.save(f'{out}/{id_}.webp', quality=88, method=4); res.append(f'{id_}:{round(img.height / img.width, 3)}:{name}')
    return S['key'], S['name'], '|'.join(res)

if __name__ == '__main__':
    pathlib.Path(sys.argv[2]).mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as e: print(json.dumps(list(e.map(cut, [(s, *sys.argv[1:3]) for s in read_list()])), ensure_ascii=False))
