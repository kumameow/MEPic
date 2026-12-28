'use strict';
/* MEPic – crop, straighten and freehand cut-out.
   The original photo stays in `images`; the result is registered as a new image that remembers where it came from. */

const rootOf = id => { let im = images.get(id); while (im && (im.from || im.rtOf)) { id = im.rtOf || im.from.img; im = images.get(id); } return id; };
const cropRoot = id => { let im = images.get(id); while (im && im.from) { id = im.from.img; im = images.get(id); } return id; }; // a retouched photo is cropped as it looks now
const CROP_RATIOS = [['free', 'อิสระ'], ['orig', 'เท่ารูปเดิม'], ['1:1', '1:1'], ['4:5', '4:5'], ['3:4', '3:4'], ['4:3', '4:3'], ['9:16', '9:16'], ['16:9', '16:9']];
let C = null; // { img, W, H, a, box, ratio, mode, pts, v, drag }

const cropInside = (x, y) => { const c = Math.cos(-C.a), s = Math.sin(-C.a); return Math.abs(x * c - y * s) <= C.W / 2 + .5 && Math.abs(x * s + y * c) <= C.H / 2 + .5; };
const cropValid = b => cropInside(b.x, b.y) && cropInside(b.x + b.w, b.y) && cropInside(b.x, b.y + b.h) && cropInside(b.x + b.w, b.y + b.h);
const cropRatio = () => C.ratio === 'free' ? null : C.ratio === 'orig' ? C.W / C.H : C.ratio.split(':').reduce((a, b) => a / b);
// largest box of ratio q around a centre that still lies inside the (rotated) photo
function cropFit(q, cx = 0, cy = 0, max = Infinity) {
  let lo = 0, hi = Math.min(max, C.W + C.H); const at = k => { const w = k * Math.sqrt(q), h = k / Math.sqrt(q); return { x: cx - w / 2, y: cy - h / 2, w, h }; };
  if (cropValid(at(hi))) return at(hi);
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; cropValid(at(m)) ? lo = m : hi = m; } return at(lo);
}
function openCrop(mode = 'crop') {
  const ph = curPhoto(); if (!ph) return; const im = images.get(ph.img), f = im.from, img = cropRoot(ph.img), src = images.get(img);
  C = { img, W: src.w, H: src.h, a: f ? f.a : 0, ratio: f && f.ratio || 'free', mode, pts: [], box: null, drag: null };
  C.box = f && f.box ? { ...f.box } : cropFit(cropRatio() || C.W / C.H);
  $('#cropAng').value = $('#cropDeg').value = +(C.a * 180 / Math.PI).toFixed(1); $('#crop').showModal(); syncCrop();
}
function syncCrop() {
  $('#cropMode').replaceChildren(...[['crop', 'ครอปสี่เหลี่ยม'], ['cut', 'กรรไกรตัดอิสระ']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(C.mode === k), onclick: () => { C.mode = k; C.pts = []; syncCrop(); } }, t)));
  $('#cropRatios').hidden = C.mode !== 'crop';
  $('#cropRatios').replaceChildren(...CROP_RATIOS.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(C.ratio === k), onclick: () => { C.ratio = k; const q = cropRatio(); if (q) C.box = cropFit(q); syncCrop(); } }, t)));
  $('#cropNote').textContent = C.mode === 'crop' ? 'ลากมุมเพื่อครอป ลากในกรอบเพื่อเลื่อน' : 'ลากนิ้วหรือเมาส์วนรอบสิ่งที่อยากตัด แล้วจะได้เป็นชิ้นวางซ้อนบนเฟรมได้';
  $('#cropOk').textContent = C.mode === 'crop' ? 'ใช้รูปที่ครอป' : 'ตัดออกมา'; $('#cropOk').disabled = C.mode === 'cut' && C.pts.length < 8;
  drawCrop();
}
function cropAngle(deg) {
  C.a = Math.max(-180, Math.min(180, deg || 0)) * Math.PI / 180; C.pts = [];
  if (!cropValid(C.box)) { const b = C.box, cx = b.x + b.w / 2, cy = b.y + b.h / 2, q = b.w / b.h; C.box = cropInside(cx * 1.02, cy * 1.02) ? cropFit(q, cx, cy, Math.sqrt(b.w * b.h)) : cropFit(q); if (C.box.w < C.W * .08) C.box = cropFit(q); }
  syncCrop();
}
function cutPath(pts, f = p => p) { const P = new Path2D(), n = pts.length, q = pts.map(f), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = mid(q[n - 1], q[0]); P.moveTo(...s); for (let i = 0; i < n; i++) P.quadraticCurveTo(...q[i], ...mid(q[i], q[(i + 1) % n])); P.closePath(); return P; }
function drawCrop() {
  const cv = $('#cropCv'), r = cv.parentElement.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), w = r.width, hh = r.height; if (!w || !hh) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(hh * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); }
  const x = cv.getContext('2d'), c = Math.abs(Math.cos(C.a)), s = Math.abs(Math.sin(C.a)), v = C.v = Math.min((w - 44) / (C.W * c + C.H * s), (hh - 44) / (C.W * s + C.H * c));
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.setLineDash([]); x.clearRect(0, 0, w, hh); x.translate(w / 2, hh / 2);
  const photo = () => { x.save(); x.rotate(C.a); x.drawImage(images.get(C.img).prev, -C.W * v / 2, -C.H * v / 2, C.W * v, C.H * v); x.restore(); };
  photo(); const b = { x: C.box.x * v, y: C.box.y * v, w: C.box.w * v, h: C.box.h * v }, shade = P => { const o = new Path2D(); o.rect(-w, -hh, w * 2, hh * 2); o.addPath(P); x.fillStyle = '#2a1a10a8'; x.fill(o, 'evenodd'); };
  if (C.mode === 'cut') {
    if (C.pts.length > 2) { const P = cutPath(C.pts, p => [p[0] * v, p[1] * v]); if (!C.drag) shade(P); x.lineWidth = 5; x.strokeStyle = '#fffaf0'; x.stroke(P); x.lineWidth = 2.5; x.strokeStyle = '#b5472f'; x.setLineDash([8, 6]); x.stroke(P); }
    return;
  }
  const P = new Path2D(); P.rect(b.x, b.y, b.w, b.h); shade(P); x.strokeStyle = '#fffaf0'; x.lineWidth = 2; x.stroke(P); x.lineWidth = .8; x.beginPath();
  for (const k of [1 / 3, 2 / 3]) { x.moveTo(b.x + b.w * k, b.y); x.lineTo(b.x + b.w * k, b.y + b.h); x.moveTo(b.x, b.y + b.h * k); x.lineTo(b.x + b.w, b.y + b.h * k); } x.stroke();
  for (const [i, j] of cropHandles()) { x.beginPath(); x.arc(b.x + b.w * i, b.y + b.h * j, 9, 0, TAU); x.fillStyle = '#fffaf0'; x.fill(); x.strokeStyle = '#6d4a34'; x.lineWidth = 3; x.stroke(); }
}
const cropHandles = () => [[0, 0], [1, 0], [0, 1], [1, 1], ...(cropRatio() ? [] : [[.5, 0], [.5, 1], [0, .5], [1, .5]])];
const cropPt = e => { const r = $('#cropCv').getBoundingClientRect(); return [(e.clientX - r.left - r.width / 2) / C.v, (e.clientY - r.top - r.height / 2) / C.v]; };
{
  const cv = $('#cropCv');
  cv.addEventListener('pointerdown', e => {
    if (C.drag) return; const p = cropPt(e); try { cv.setPointerCapture(e.pointerId); } catch { }
    if (C.mode === 'cut') { C.pts = [p]; C.drag = { id: e.pointerId }; return; }
    const b = C.box, near = cropHandles().map(q => [q, Math.hypot(p[0] - b.x - b.w * q[0], p[1] - b.y - b.h * q[1]) * C.v]).sort((m, n) => m[1] - n[1])[0];
    if (near[1] < 30) C.drag = { id: e.pointerId, q: near[0], p, b: { ...b } }; else if (p[0] > b.x && p[0] < b.x + b.w && p[1] > b.y && p[1] < b.y + b.h) C.drag = { id: e.pointerId, p, b: { ...b } };
  });
  cv.addEventListener('pointermove', e => {
    const d = C && C.drag; if (!d || d.id !== e.pointerId) return; const p = cropPt(e);
    if (C.mode === 'cut') { const l = C.pts[C.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) * C.v > 5) C.pts.push(p); return drawCrop(); }
    const dx = p[0] - d.p[0], dy = p[1] - d.p[1], b = d.b, min = Math.min(C.W, C.H) * .05, set = n => { if (n.w >= min && n.h >= min && cropValid(n)) { C.box = n; return true; } };
    if (!d.q) { set({ ...b, x: b.x + dx, y: b.y + dy }) || set({ ...C.box, x: b.x + dx }) || set({ ...C.box, y: b.y + dy }); return drawCrop(); }
    const [i, j] = d.q, q = cropRatio();
    const make = (mx, my) => { let l = b.x, t = b.y, r = b.x + b.w, o = b.y + b.h; if (i === 0) l += mx; if (i === 1) r += mx; if (j === 0) t += my; if (j === 1) o += my; if (q) { const w = r - l, hh = w / q; if (j === 0) t = o - hh; else o = t + hh; } return { x: l, y: t, w: r - l, h: o - t }; };
    // follow the pointer as far as the photo allows
    if (!set(make(dx, dy))) { let lo = 0, hi = 1; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2, n = make(dx * m, dy * m); cropValid(n) && n.w >= min && n.h >= min ? lo = m : hi = m; } set(make(dx * lo, dy * lo)); }
    drawCrop();
  });
  const end = e => { if (!C || !C.drag || C.drag.id !== e.pointerId) return; C.drag = null; syncCrop(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}
/* renders a box (and optional outline) of the original photo into a new image */
function deriveImage(box, pts) {
  const src = images.get(C.img), k = Math.min(1, 4096 / Math.max(box.w, box.h)), c = mkCanvas(box.w * k, box.h * k), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  if (pts) x.clip(cutPath(pts, p => [(p[0] - box.x) * k, (p[1] - box.y) * k]));
  x.scale(k, k); x.translate(-box.x, -box.y); x.rotate(C.a); x.drawImage(src.el, -C.W / 2, -C.H / 2, C.W, C.H);
  const id = register(c, c.width, c.height), im = images.get(id); im.from = { img: C.img, a: C.a, box: pts ? null : { ...box }, ratio: C.ratio }; if (pts) im.poly = pts.map(p => [(p[0] - box.x) / box.w - .5, (p[1] - box.y) / box.h - .5]); return id;
}
function applyCrop() {
  const L = curLayer(), ph = curPhoto(), cell = sel && sel.k === 'cell' ? cellGeom(doc)[sel.i] : null;
  if (C.mode === 'crop') {
    const id = deriveImage(C.box), q = C.box.w / C.box.h; $('#crop').close();
    return change(() => { Object.assign(ph, { img: id, z: 1, ox: 0, oy: 0 }); if (L) { const a = L.w * L.h; L.w = Math.sqrt(a * q); L.h = L.w / q; if (L.st === 'cut') L.st = 'none'; } else ph.r = 0; });
  }
  const xs = C.pts.map(p => p[0]), ys = C.pts.map(p => p[1]), c = Math.abs(Math.cos(C.a)), s = Math.abs(Math.sin(C.a)), mx = (C.W * c + C.H * s) / 2, my = (C.W * s + C.H * c) / 2;
  const l = Math.max(-mx, Math.min(...xs)), t = Math.max(-my, Math.min(...ys)), r = Math.min(mx, Math.max(...xs)), b = Math.min(my, Math.max(...ys)), box = { x: l, y: t, w: r - l, h: b - t };
  if (box.w * C.v < 16 || box.h * C.v < 16) return toast('ชิ้นเล็กเกินไป ลองวนเส้นให้กว้างขึ้น');
  const id = deriveImage(box, C.pts), q = box.w / box.h, area = L ? L.w * L.h : Math.min(cell.w * cell.h * .6, 220000), w = Math.sqrt(area * q); $('#crop').close();
  if (L) return change(() => { Object.assign(L, { w, h: w / q, st: 'cut', mask: 'rect' }); Object.assign(ph, { img: id, z: 1, ox: 0, oy: 0, r: 0 }); });
  addLayer({ t: 'p', ph: { ...clone(ph), img: id, z: 1, ox: 0, oy: 0, r: 0 }, w, h: w / q, st: 'cut', x: cell.cx, y: cell.cy, r: 0 }); toast('ได้ชิ้นที่ตัดแล้ว ลากไปวางซ้อนตรงไหนก็ได้');
}
$('#cropAng').oninput = e => { $('#cropDeg').value = e.target.value; cropAngle(+e.target.value); };
$('#cropDeg').oninput = e => { $('#cropAng').value = e.target.value; cropAngle(+e.target.value); };
$('#cropTurn').onclick = () => { let d = Math.round(C.a * 180 / Math.PI + 90); if (d > 180) d -= 360; $('#cropAng').value = $('#cropDeg').value = d; C.a = d * Math.PI / 180; C.pts = []; C.box = cropFit(cropRatio() || C.box.h / C.box.w); syncCrop(); };
$('#cropReset').onclick = () => { C.ratio = 'free'; C.a = 0; C.pts = []; $('#cropAng').value = $('#cropDeg').value = 0; C.box = cropFit(C.W / C.H); syncCrop(); };
$('#cropOk').onclick = applyCrop; $('#cropNo').onclick = () => $('#crop').close();
new ResizeObserver(() => { if (C && $('#crop').open) drawCrop(); }).observe($('#cropCv').parentElement);
