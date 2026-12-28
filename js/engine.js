'use strict';
/* MEPic – photo processing and rendering. The preview and the exported file go through the same render(). */

const DW = 1000; // every document is 1000 units wide
const images = new Map(); // id → { el, w, h, prev }
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

/* ---------- filters ---------- */
// b brightness, c contrast, s saturation, w warmth, t tint, hi highlights, sh shadows, fd fade, g grain, sf soft, sp sharpen, v vignette, bw, tone [shadow rgb, light rgb, amount]
const FILTERS = {
  none: ['ต้นฉบับ', {}],
  cocoa: ['โกโก้', { c: 6, s: -18, w: 26, fd: 18, tone: [[74, 46, 30], [255, 232, 200], .22] }],
  latte: ['ลาเต้', { b: 10, c: -8, s: -14, w: 20, fd: 22, tone: [[110, 78, 54], [255, 240, 220], .18] }],
  honey: ['น้ำผึ้ง', { b: 6, c: 8, s: 14, w: 34, tone: [[80, 44, 10], [255, 226, 150], .14] }],
  noel: ['คืนคริสต์มาส', { b: 2, c: 16, s: 14, w: 22, sh: -10, v: 34, tone: [[24, 48, 36], [255, 214, 160], .2] }],
  snowy: ['หิมะแรก', { b: 14, c: 4, s: -16, w: -22, hi: 10, fd: 8 }],
  peachy: ['พีช', { b: 10, c: -4, s: 6, w: 14, t: 18, fd: 10, sf: 18 }],
  clear: ['ใสกิ๊ง', { b: 12, c: 8, s: 12, sh: 20, w: -4 }],
  skin: ['ผิวนวล', { b: 12, c: -6, s: -4, w: 8, t: 8, sf: 42, sh: 14 }],
  vivid: ['สดจัด', { c: 18, s: 38, sp: 14 }],
  food: ['น่ากิน', { b: 8, c: 12, s: 26, w: 18, sp: 18 }],
  green: ['ป่าสน', { c: 8, s: -8, w: 4, t: -20, fd: 12, tone: [[20, 52, 40], [240, 240, 210], .2] }],
  sea: ['ทะเลใส', { b: 8, c: 10, s: 16, w: -18, t: -6 }],
  sunset: ['ตะวันตกดิน', { c: 10, s: 16, w: 40, t: 12, tone: [[70, 30, 70], [255, 190, 120], .22] }],
  film: ['ฟิล์มเก่า', { c: 10, s: -10, w: 12, fd: 26, g: 34, v: 24, tone: [[30, 54, 60], [255, 226, 180], .2] }],
  insta: ['อินสแตนต์', { b: 10, c: 14, s: -6, w: 10, fd: 30, v: 18, tone: [[60, 50, 90], [255, 244, 210], .2] }],
  y2k: ['ดิจิคาเมร่า', { b: 14, c: 24, s: 18, w: -8, g: 16, sp: 26 }],
  dusk: ['หม่น', { b: -8, c: 6, s: -34, w: -8, fd: 18, tone: [[44, 50, 70], [230, 214, 200], .24] }],
  sepia: ['ซีเปีย', { bw: 1, c: 4, fd: 14, tone: [[66, 40, 22], [255, 234, 200], .85] }],
  bw: ['ขาวดำ', { bw: 1, c: 14 }],
  noir: ['ขาวดำเข้ม', { bw: 1, c: 44, v: 40, g: 18 }],
  silver: ['เงิน', { bw: 1, b: 10, c: -4, fd: 20 }],
  glass: ['ผิวกระจก', { ex: 8, hi: -14, sh: 22, vi: 14, gl: 26, t: 5, w: -3 }],
  milk: ['นมสด', { ex: 14, c: -12, vi: -10, w: 4, fd: 14, gl: 18, bl: 14 }],
  seoul: ['โซล', { ex: 10, c: 4, w: -10, t: 8, vi: 10, sh: 18, fd: 8 }],
  tokyo: ['โตเกียว', { b: 6, c: -10, w: -14, t: -8, s: -12, fd: 20, g: 10 }],
  bkk: ['กรุงเทพทองคำ', { w: 30, t: 6, c: 12, vi: 24, sta: 16, sth: 62, hta: 22, hth: 11 }],
  teal: ['ทีลแอนด์ออเรนจ์', { c: 16, vi: 20, sta: 34, sth: 52, hta: 30, hth: 8 }],
  cine: ['ภาพยนตร์', { c: 14, s: -12, hi: -18, sh: 14, bl: 10, sta: 26, sth: 56, hta: 16, hth: 10, v: 22 }],
  gold: ['โกลเดนอาวร์', { ex: 6, w: 38, vi: 18, gl: 22, hta: 26, hth: 11, hi: -10 }],
  matcha: ['มัทฉะ', { b: 6, s: -14, t: -16, fd: 16, hta: 14, hth: 20 }],
  sakura: ['ซากุระ', { ex: 10, t: 24, s: -4, fd: 12, gl: 16, hta: 16, hth: 94 }],
  lilac: ['ไลแลค', { ex: 6, t: 14, w: -16, fd: 14, sta: 22, sth: 74, hta: 14, hth: 82 }],
  pop: ['ป๊อปอาร์ต', { c: 26, vi: 50, cl: 24, sp: 16 }],
  hdr: ['คมทุกมิติ', { hi: -40, sh: 40, cl: 46, vi: 20, sp: 12 }],
  haze: ['ตัดหมอก', { dh: 46, vi: 12, cl: 14 }],
  night: ['ไฟกลางคืน', { ex: 8, hi: -24, sh: 22, c: 14, vi: 20, w: -14, sta: 24, sth: 66, gl: 20 }],
  kodak: ['ฟิล์มอุ่น', { c: 8, w: 18, vi: 12, fd: 12, g: 20, hta: 18, hth: 12, sta: 10, sth: 44 }],
  fuji: ['ฟิล์มเขียว', { c: 6, w: -4, t: -12, vi: 10, fd: 14, g: 20, sta: 16, sth: 42, hta: 8, hth: 16 }],
  expired: ['ฟิล์มหมดอายุ', { fd: 34, c: -6, t: 14, g: 40, v: 20, sta: 34, sth: 78, hta: 24, hth: 13 }],
  dream: ['ในฝัน', { ex: 8, sf: 30, gl: 48, c: -8, vi: 8 }],
  mono: ['ขาวดำนุ่ม', { bw: 1, ex: 6, c: -6, fd: 12, g: 10, gl: 14 }]
};
const ADJ = [['b', 'ความสว่าง'], ['c', 'คอนทราสต์'], ['s', 'ความอิ่มสี'], ['w', 'อุณหภูมิสี'], ['t', 'โทนชมพู–เขียว'], ['hi', 'ไฮไลต์'], ['sh', 'เงา'], ['fd', 'เฟด', 0], ['sf', 'เนียนนุ่ม', 0], ['sp', 'คมชัด', 0], ['g', 'เกรนฟิล์ม', 0], ['v', 'ขอบมืด', 0],
  ['ex', 'แสงโดยรวม'], ['wh', 'จุดขาว'], ['bl', 'จุดดำ'], ['dh', 'ตัดหมอก'], ['vi', 'สีสดแบบถนอมผิว'], ['cl', 'มิติ'], ['gl', 'แสงฟุ้ง', 0], ['sta', 'ย้อมเงา', 0], ['sth', 'เฉดสีเงา', 0], ['hta', 'ย้อมไฮไลต์', 0], ['hth', 'เฉดสีไฮไลต์', 0]];
const ADJ_BASIC = ADJ.slice(0, 12);
const HUES = [['r', 'แดง', 0, '#d9483f'], ['o', 'ส้ม/ผิว', 28, '#e8923a'], ['y', 'เหลือง', 55, '#e8c93a'], ['g', 'เขียว', 115, '#5aa552'], ['a', 'ฟ้าอมเขียว', 175, '#3fae9f'], ['b', 'น้ำเงิน', 220, '#4478c9'], ['p', 'ม่วง', 270, '#8a5fc0'], ['m', 'ชมพู', 320, '#d45f9f']];
const CURVE0 = [[0, 0], [1, 1]];
function curveLut(pts) { // monotone cubic through the points, 0..1 → 0..1
  const p = [...pts].sort((a, b) => a[0] - b[0]), n = p.length, d = [], m = [], o = new Float32Array(1025);
  for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / Math.max(1e-4, p[i + 1][0] - p[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  for (let k = 0, i = 0; k < 1025; k++) { const x = k / 1024; if (x <= p[0][0]) { o[k] = p[0][1]; continue; } if (x >= p[n - 1][0]) { o[k] = p[n - 1][1]; continue; } while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, a = t * t * (3 - 2 * t); o[k] = Math.max(0, Math.min(1, p[i][1] * (1 - a) + p[i + 1][1] * a + h * t * (1 - t) * ((1 - t) * m[i] - t * m[i + 1]))); }
  return o;
}
const isCurve = c => c && Object.values(c).some(p => p && JSON.stringify(p) !== JSON.stringify(CURVE0));
function hueLut(hsl) { // per degree: hue shift (deg), saturation gain, lightness shift
  const o = new Float32Array(361 * 3), H = HUES.map(h => h[2]);
  for (let d = 0; d <= 360; d++) { let i = H.length - 1; for (let k = 0; k < H.length; k++) if (d >= H[k]) i = k; const j = (i + 1) % H.length, span = (H[j] - H[i] + 360) % 360, t0 = ((d - H[i] + 360) % 360) / span, t = t0 * t0 * (3 - 2 * t0), A = hsl[HUES[i][0]] || [0, 0, 0], B = hsl[HUES[j][0]] || [0, 0, 0]; o[d * 3] = (A[0] * (1 - t) + B[0] * t) * .45; o[d * 3 + 1] = (A[1] * (1 - t) + B[1] * t) / 100; o[d * 3 + 2] = (A[2] * (1 - t) + B[2] * t) / 100; }
  return o;
}
const hue2rgb = h => { const f = n => { const k = (n + h / 30) % 12; return 255 * (.5 - .5 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };

function mixAdj(ph) {
  const f = (FILTERS[ph.f] || FILTERS.none)[1], k = ph.fa == null ? 1 : ph.fa, o = {};
  for (const [key] of ADJ) o[key] = Math.max(-100, Math.min(100, (f[key] || 0) * k + ((ph.adj && ph.adj[key]) || 0)));
  const a = ph.adj || {}; for (const q of ['st', 'ht']) { const own = a[q + 'a'] || 0, base = (f[q + 'a'] || 0) * k; o[q + 'a'] = Math.min(100, own + base); o[q + 'h'] = own ? a[q + 'h'] || 0 : f[q + 'h'] || 0; }
  if (a.hsl && Object.values(a.hsl).some(v => v.some(Boolean))) o.hsl = a.hsl; if (isCurve(a.cur)) o.cur = a.cur;
  if (f.bw) o.bw = k; if (f.tone) o.tone = [f.tone[0], f.tone[1], f.tone[2] * k];
  return o;
}
const isPlain = A => !A.bw && !A.tone && !A.hsl && !A.cur && ADJ.every(([k]) => k === 'v' || k === 'sth' || k === 'hth' || !A[k]);
function shrink(src, w) { // smooth downscale + upscale = cheap blur that looks the same at any size
  const h = Math.max(1, src.height * w / src.width), a = mkCanvas(w, h), x = a.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, a.width, a.height);
  const b = mkCanvas(src.width, src.height), y = b.getContext('2d', { willReadFrequently: true }); y.imageSmoothingQuality = 'high'; y.drawImage(a, 0, 0, b.width, b.height); return b;
}
function processInto(cv, A) {
  const x = cv.getContext('2d', { willReadFrequently: true }), W = cv.width, H = cv.height, px = c => c.getContext('2d').getImageData(0, 0, W, H).data;
  const sharp = A.sp > 0 ? px(shrink(cv, Math.min(W * .6, 620))) : null, wide = A.cl ? px(shrink(cv, 48)) : null;
  const im = x.getImageData(0, 0, W, H), d = im.data, lut = [new Float32Array(256), new Float32Array(256), new Float32Array(256)];
  const gam = Math.pow(2, -A.b / 100 * 1.1), con = A.c >= 0 ? 1 + A.c / 100 * .9 : 1 + A.c / 100 * .65, fd = A.fd / 100, w = A.w / 100, t = A.t / 100;
  const mul = [1 + .2 * w + .05 * t, 1 + .03 * w - .12 * t, 1 - .24 * w + .05 * t], ex = Math.pow(2, (A.ex || 0) / 100 * 1.4), wh = (A.wh || 0) / 100 * .3, bl = (A.bl || 0) / 100 * .22, dh = (A.dh || 0) / 100;
  const cu = A.cur || {}, C0 = cu.m && curveLut(cu.m), CC = ['r', 'g', 'b'].map(k => cu[k] && curveLut(cu[k])), at = (L, v) => L[Math.max(0, Math.min(1024, Math.round(v * 1024)))];
  for (let c = 0; c < 3; c++) for (let i = 0; i < 256; i++) {
    let v = i / 255 * ex; if (v > .8 && ex > 1) v = .8 + .2 * (1 - Math.exp(-(v - .8) / .2)); // roll highlights off instead of clipping
    v = Math.pow(v, gam) * mul[c]; if (dh) v = (v - .16 * dh) / (1 - .22 * dh); v = (v - .5) * con + .5; const u = v < 0 ? 0 : v > 1 ? 1 : v; v += wh * u * u * u + bl * (1 - u) * (1 - u) * (1 - u); v = v * (1 - fd * .3) + fd * .19;
    if (C0) v = at(C0, v); if (CC[c]) v = at(CC[c], v); lut[c][i] = v * 255;
  }
  const sat = (1 + A.s / 100) * (1 + dh * .25), vi = (A.vi || 0) / 100, hi = A.hi / 100 * 70, sh = A.sh / 100 * 70, sp = A.sp / 100 * 1.6, cl = (A.cl || 0) / 100 * .75, T = A.tone, bw = A.bw || 0, gr = A.g / 100 * 46, HL = A.hsl && hueLut(A.hsl); let seed = 1234567;
  const sa = (A.sta || 0) / 100 * .5, ha = (A.hta || 0) / 100 * .5, SC = hue2rgb((A.sth || 0) * 3.6), HC = hue2rgb((A.hth || 0) * 3.6);
  const gScale = Math.max(1, Math.round(W / 900)), row = new Float32Array(Math.ceil(W / gScale) + 1);
  for (let i = 0, yy = 0; yy < H; yy++) {
    if (gr && yy % gScale === 0) for (let k = 0; k < row.length; k++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; row[k] = (seed / 0x7fffffff - .5) * gr; }
    for (let xx = 0; xx < W; xx++, i += 4) {
      if (!d[i + 3]) continue;
      let r = lut[0][d[i]], g = lut[1][d[i + 1]], b = lut[2][d[i + 2]];
      if (sharp) { r += (d[i] - sharp[i]) * sp; g += (d[i + 1] - sharp[i + 1]) * sp; b += (d[i + 2] - sharp[i + 2]) * sp; }
      let l = r * .299 + g * .587 + b * .114; let n = l < 0 ? 0 : l > 255 ? 1 : l / 255;
      if (wide) { const q = (d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114 - wide[i] * .299 - wide[i + 1] * .587 - wide[i + 2] * .114) * cl * 4 * n * (1 - n); r += q; g += q; b += q; l += q; n = l < 0 ? 0 : l > 255 ? 1 : l / 255; }
      if (hi || sh) { const q = hi * n * n + sh * (1 - n) * (1 - n) * (n * 1.6 + .25); r += q; g += q; b += q; l += q; }
      let ss = sat * (1 - bw);
      if (vi) { const mx = r > g ? (r > b ? r : b) : (g > b ? g : b), mn = r < g ? (r < b ? r : b) : (g < b ? g : b), q = Math.max(0, Math.min(1, (mx - mn) / 200)), skin = r > g && g > b ? .45 : 1; ss *= 1 + vi * (1 - q) * (vi > 0 ? skin : 1); }
      r = l + (r - l) * ss; g = l + (g - l) * ss; b = l + (b - l) * ss;
      if (HL) {
        const mx = r > g ? (r > b ? r : b) : (g > b ? g : b), mn = r < g ? (r < b ? r : b) : (g < b ? g : b), ch = mx - mn;
        if (ch > 1) {
          let hu = mx === r ? (g - b) / ch : mx === g ? 2 + (b - r) / ch : 4 + (r - g) / ch; hu *= 60; if (hu < 0) hu += 360; const k = (hu | 0) * 3, str = ch < 30 ? ch / 30 : 1, dH = HL[k] * str, gS = 1 + HL[k + 1] * str, dL = HL[k + 2] * str * 60;
          if (dH) { let q = (hu + dH + 360) % 360 / 60, f = q - (q | 0), a = mn + ch * f, z = mx - ch * f; switch (q | 0) { case 0: r = mx; g = a; b = mn; break; case 1: r = z; g = mx; b = mn; break; case 2: r = mn; g = mx; b = a; break; case 3: r = mn; g = z; b = mx; break; case 4: r = a; g = mn; b = mx; break; default: r = mx; g = mn; b = z; } }
          const m = r * .299 + g * .587 + b * .114; r = m + (r - m) * gS + dL; g = m + (g - m) * gS + dL; b = m + (b - m) * gS + dL;
        }
      }
      if (sa) { const q = sa * (1 - n) * (1 - n); r += (SC[0] - 128) * q; g += (SC[1] - 128) * q; b += (SC[2] - 128) * q; }
      if (ha) { const q = ha * n * n; r += (HC[0] - 128) * q; g += (HC[1] - 128) * q; b += (HC[2] - 128) * q; }
      if (T) { const a = T[2]; r += (T[0][0] + (T[1][0] - T[0][0]) * n - r) * a; g += (T[0][1] + (T[1][1] - T[0][1]) * n - g) * a; b += (T[0][2] + (T[1][2] - T[0][2]) * n - b) * a; }
      if (gr) { const q = row[(xx / gScale) | 0]; r += q; g += q; b += q; }
      d[i] = r; d[i + 1] = g; d[i + 2] = b; // clamped array
    }
  }
  x.putImageData(im, 0, 0);
  if (A.sf > 0) { const b = shrink(cv, 90); x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = A.sf / 100 * .5; x.drawImage(b, 0, 0); x.restore(); }
  if (A.gl > 0) { const b = shrink(cv, 40), g = b.getContext('2d'); g.globalCompositeOperation = 'multiply'; g.drawImage(b, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(cv, 0, 0); x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = A.gl / 100 * .6; x.drawImage(b, 0, 0); x.restore(); }
  return cv;
}
const procCache = new Map();
/* returns a drawable for the photo; full = wanted pixel width for export */
function photoSource(ph, full) {
  const im = images.get(ph.img); if (!im) return null;
  const A = mixAdj(ph);
  if (full) {
    if (isPlain(A)) return im.el;
    const w = Math.min(im.w, Math.ceil(full), 4096), c = mkCanvas(w, w * im.h / im.w), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im.el, 0, 0, c.width, c.height); return processInto(c, A);
  }
  if (isPlain(A)) return im.prev;
  const key = ph.img + JSON.stringify({ ...A, v: 0 }); let c = procCache.get(key);
  if (c) { procCache.delete(key); procCache.set(key, c); return c; }
  c = mkCanvas(im.prev.width, im.prev.height); c.getContext('2d').drawImage(im.prev, 0, 0); processInto(c, A);
  procCache.set(key, c); if (procCache.size > 32) procCache.delete(procCache.keys().next().value);
  return c;
}
const newPhoto = img => ({ img, z: 1, ox: 0, oy: 0, r: 0, f: 'none', fa: 1, adj: {} });

/* cover-fit with zoom, pan and rotation; clamps the pan so there is never an empty edge */
function fitPhoto(ph, iw, ih, w, h) {
  const a = ph.r || 0, c = Math.cos(a), s = Math.sin(a), nw = Math.abs(w * c) + Math.abs(h * s), nh = Math.abs(w * s) + Math.abs(h * c);
  const k = Math.max(nw / iw, nh / ih) * ph.z, mx = (iw * k - nw) / 2, my = (ih * k - nh) / 2;
  let X = ph.ox * w, Y = ph.oy * w, u = X * c + Y * s, v = -X * s + Y * c;
  u = Math.max(-mx, Math.min(mx, u)); v = Math.max(-my, Math.min(my, v));
  X = u * c - v * s; Y = u * s + v * c; ph.ox = X / w; ph.oy = Y / w;
  return { k, X, Y };
}
function paintPhoto(x, ph, w, h, path, opt) {
  x.save(); x.clip(path);
  let im = images.get(ph.img), src, iw, ih;
  if (ph.demo != null) { src = demoScene(ph.demo); iw = src.width; ih = src.height; } else if (im) { iw = im.w; ih = im.h; }
  if (iw) {
    const f = fitPhoto(ph, iw, ih, w, h);
    if (!src) src = photoSource(ph, opt.export ? iw * f.k * RS : 0);
    x.save(); x.translate(f.X, f.Y); x.rotate(ph.r || 0); if (ph.fx || ph.fy) x.scale(ph.fx ? -1 : 1, ph.fy ? -1 : 1);
    x.imageSmoothingQuality = 'high'; x.drawImage(src, -iw * f.k / 2, -ih * f.k / 2, iw * f.k, ih * f.k); x.restore();
    const v = ph.demo != null || im.poly ? 0 : mixAdj(ph).v;
    if (v > 0) { const g = x.createRadialGradient(0, 0, Math.min(w, h) * .3, 0, 0, Math.hypot(w, h) / 2); g.addColorStop(0, '#1a0f0800'); g.addColorStop(1, `rgba(26,15,8,${v / 100 * .85})`); x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h); }
  }
  x.restore();
}
function paintEmpty(x, w, h, path) {
  x.save(); x.fillStyle = '#ecd9bb'; x.fill(path); x.clip(path);
  const s = Math.min(w, h), r = Math.min(46, s * .16); x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
  x.strokeStyle = '#8a5a3c'; x.lineWidth = r * .16; x.lineCap = 'round'; x.beginPath(); x.moveTo(-r * .42, 0); x.lineTo(r * .42, 0); x.moveTo(0, -r * .42); x.lineTo(0, r * .42); x.stroke(); x.restore();
}

/* ---------- photo cards (used by scrapbook slots and free photos) ---------- */
const CARDS = { none: 'ไม่มีขอบ', border: 'ขอบขาว', polaroid: 'โพลารอยด์', tape: 'ติดเทป', stamp: 'แสตมป์', shadow: 'เงานุ่ม', ccircle: 'วงกลมขอบขาว', cut: 'ขอบขาวตามรอยตัด' };
function cardInner(w, h, st) {
  const m = Math.min(w, h);
  if (st === 'polaroid') return { w: w - m * .12, h: h - m * .26, y: -m * .07 };
  if (st === 'border' || st === 'tape' || st === 'ccircle') return { w: w - m * .07, h: h - m * .07, y: 0 };
  if (st === 'stamp') return { w: w - m * .16, h: h - m * .16, y: 0 };
  return { w, h, y: 0 };
}
function paintCard(x, w, h, st, mask, inner, ph) {
  if (st === 'cut') {
    const im = ph && images.get(ph.img); if (!im || !im.poly) st = 'none';
    else { const m = Math.min(w, h), a = im.poly.map(p => [p[0] * w * (ph.fx ? -1 : 1), p[1] * h]), p = cutPath(a); x.save(); x.shadowColor = '#3b241550'; x.shadowBlur = m * .05 * RS; x.shadowOffsetY = m * .02 * RS; x.lineJoin = 'round'; x.lineWidth = m * .07; x.strokeStyle = x.fillStyle = '#fffcf4'; x.stroke(p); x.restore(); return inner(w, h, shapePath('rect', w, h)); }
  }
  const n = cardInner(w, h, st), m = Math.min(w, h), sh = (b, o) => { x.shadowColor = '#3b241540'; x.shadowBlur = b * RS; x.shadowOffsetY = o * RS; };
  if (st === 'ccircle') mask = 'circle';
  x.save();
  if (st === 'stamp') {
    const p = new Path2D(), r = m * .022, q = (a, b, l, ox, oy) => { const k = Math.round(l / (r * 3.4)); for (let i = 0; i < k; i++) { const t = (i + .5) / k * l; p.moveTo(ox + a * t + r, oy + b * t); p.arc(ox + a * t, oy + b * t, r, 0, TAU); } };
    const c = mkCanvas(w * RS + 2, h * RS + 2), y = c.getContext('2d'); y.scale(RS, RS); y.translate(w / 2, h / 2); y.fillStyle = '#fffcf4'; y.fillRect(-w / 2, -h / 2, w, h);
    q(1, 0, w, -w / 2, -h / 2); q(1, 0, w, -w / 2, h / 2); q(0, 1, h, -w / 2, -h / 2); q(0, 1, h, w / 2, -h / 2); y.globalCompositeOperation = 'destination-out'; y.fill(p);
    sh(m * .03, m * .012); x.drawImage(c, -w / 2, -h / 2, c.width / RS, c.height / RS);
  } else if (st && st !== 'none') { sh(m * .05, m * .02); x.fillStyle = '#fffcf4'; x.fill(shapePath(mask || 'rect', w, h)); }
  x.restore();
  x.save(); x.translate(0, n.y); inner(n.w, n.h, shapePath(mask || 'rect', n.w, n.h)); x.restore();
  if (st === 'tape') drawSticker(x, 'tape', 0, -h / 2, Math.min(w * .4, 190), -.05, ['#e8c88ac8']);
}

/* ---------- stacked frames ----------
   doc.frs runs from the outermost frame inwards; each one sits in the window of the previous one.
   `over` frames are laid across the whole picture instead, `in` shrinks a frame by a percentage. */
const frList = doc => doc.frs || (doc.fr ? [doc.fr] : []);
function frameStack(doc) {
  const full = { x: 0, y: 0, w: DW, h: doc.H }, list = []; let r = full, pad = false;
  for (const f of frList(doc)) {
    const q = f.over ? full : r, i = Math.min(q.w, q.h) * (f.in || 0) / 100, b = { x: q.x + i, y: q.y + i, w: q.w - i * 2, h: q.h - i * 2 }; list.push({ f, b });
    if (!f.over) { const p = framePad(f.id, b.w, b.h); if (i || p.some(Boolean)) pad = true; r = { x: b.x + p[3], y: b.y + p[0], w: b.w - p[1] - p[3], h: b.h - p[0] - p[2] }; }
  }
  return { list: [...list.filter(l => !l.f.over).reverse(), ...list.filter(l => l.f.over)], inner: r, pad };
}
/* ---------- layout geometry ---------- */
function insetPoly(pts, offs) {
  let A = 0; const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
  const sg = A < 0 ? -1 : 1, L = pts.map((a, i) => { const b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, o = offs[i] * sg; return [a[0] - dy / l * o, a[1] + dx / l * o, dx, dy]; });
  return pts.map((_, i) => { const p = L[(i + n - 1) % n], q = L[i], D = p[2] * q[3] - p[3] * q[2]; if (Math.abs(D) < 1e-6) return [q[0], q[1]]; const t = ((q[0] - p[0]) * q[3] - (q[1] - p[1]) * q[2]) / D; return [p[0] + p[2] * t, p[1] + p[3] * t]; });
}
function cellGeom(doc) {
  const lay = LAYOUTS[doc.lay]; if (!lay) return [];
  const H = doc.H;
  if (lay.kind === 'scrap') {
    const k = Math.min(1, (H / DW) / lay.dr);
    return lay.cells.map(c => ({ cx: c.x * DW, cy: c.y * H, w: c.w * DW * k, h: c.h * DW * k, r: c.r, st: c.st }));
  }
  const { inner: q, pad } = frameStack(doc), e = pad ? 1 : 0, m = doc.mar, x0 = q.x + m - e, y0 = q.y + m - e, W1 = Math.max(20, q.w - m * 2 + e * 2), H1 = Math.max(20, q.h - m * 2 + e * 2), g = doc.gap / 2;
  return lay.cells.map(c => {
    if (c.p) {
      const n = c.p.length, edge = c.p.map((a, i) => { const b = c.p[(i + 1) % n]; return [0, 1].some(k => (Math.abs(a[k]) < 1e-3 && Math.abs(b[k]) < 1e-3) || (Math.abs(a[k] - 1) < 1e-3 && Math.abs(b[k] - 1) < 1e-3)) ? 0 : g; });
      const q = insetPoly(c.p.map(v => [x0 + v[0] * W1, y0 + v[1] * H1]), edge), xs = q.map(v => v[0]), ys = q.map(v => v[1]);
      const a = Math.min(...xs), b = Math.max(...xs), d = Math.min(...ys), e = Math.max(...ys), cx = (a + b) / 2, cy = (d + e) / 2;
      return { cx, cy, w: b - a, h: e - d, r: 0, path: roundPoly(q.map(v => [v[0] - cx, v[1] - cy]), doc.rad) };
    }
    let [bx, by, bw, bh] = c.b; let w = bw * W1 - (c.hole ? 0 : g * 2), h = bh * H1 - (c.hole ? 0 : g * 2); const cx = x0 + (bx + bw / 2) * W1, cy = y0 + (by + bh / 2) * H1;
    if (!c.free) w = h = Math.min(w, h);
    return { cx, cy, w, h, r: 0, path: shapePath(c.sh, w, h, doc.rad), hole: c.hole };
  });
}

/* ---------- text ---------- */
const measure = mkCanvas(1, 1).getContext('2d');
function textBox(L) {
  measure.font = `${L.size}px "${L.font}", "Anuphan", sans-serif`;
  const lines = String(L.txt || ' ').split('\n'), lh = L.size * 1.36, w = Math.max(...lines.map(s => measure.measureText(s).width), L.size * .4), p = L.bg ? L.size * .34 : 0;
  return { lines, lh, w: w + p * 2, h: lines.length * lh + p * .5, p };
}
function paintText(x, L) {
  const b = textBox(L), al = L.al || 'center';
  if (L.bg) { x.fillStyle = L.bg; x.fill(shapePath('round', b.w, b.h, L.size * .32)); }
  x.font = `${L.size}px "${L.font}", "Anuphan", sans-serif`; x.textAlign = al; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const X = al === 'left' ? -b.w / 2 + b.p : al === 'right' ? b.w / 2 - b.p : 0;
  b.lines.forEach((s, i) => {
    const Y = (i - (b.lines.length - 1) / 2) * b.lh + L.size * .04;
    if (L.sh) { const o = L.size * .07; x.fillStyle = x.strokeStyle = L.sh; if (L.sc) { x.lineWidth = L.sw; x.strokeText(s, X + o, Y + o); } x.fillText(s, X + o, Y + o); }
    if (L.gl) { x.save(); x.shadowColor = L.gl; x.shadowBlur = L.size * .35 * RS; x.fillStyle = L.gl; x.fillText(s, X, Y); x.fillText(s, X, Y); x.restore(); }
    if (L.sc && L.sw) { x.strokeStyle = L.sc; x.lineWidth = L.sw; x.strokeText(s, X, Y); }
    x.fillStyle = L.c; x.fillText(s, X, Y);
  });
}
function layerBox(L) {
  if (L.t === 's') return { w: L.s, h: L.s * (STICKERS[L.id] ? STICKERS[L.id][1] : 1) };
  if (L.t === 't') return textBox(L);
  if (L.t === 'd') return { w: L.w * L.k, h: L.h * L.k };
  return { w: L.w, h: L.h };
}
function paintLayer(x, L, opt) {
  x.save(); x.translate(L.x, L.y); x.rotate(L.r || 0); if (L.o != null) x.globalAlpha = L.o;
  if (L.t === 's') drawSticker(x, L.id, 0, 0, L.s, 0, L.c, L.out, L.fx);
  else if (L.t === 't') paintText(x, L);
  else if (L.t === 'd') { x.scale(L.k, L.k); paintStroke(x, L); }
  else paintCard(x, L.w, L.h, L.st, L.mask, (w, h, p) => paintPhoto(x, L.ph, w, h, p, opt), L.ph);
  x.restore();
}
function paintStroke(x, L) {
  const p = new Path2D(), a = L.pts; p.moveTo(a[0][0], a[0][1]);
  for (let i = 1; i < a.length - 1; i++) p.quadraticCurveTo(a[i][0], a[i][1], (a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2);
  const e = a[a.length - 1]; p.lineTo(e[0] + .01, e[1]);
  x.lineCap = x.lineJoin = 'round'; x.lineWidth = L.sw; x.strokeStyle = L.c;
  if (L.pen === 'marker') { x.globalAlpha *= .45; x.lineCap = 'butt'; x.lineWidth = L.sw * 2.2; x.stroke(p); }
  else if (L.pen === 'neon') { x.save(); x.shadowColor = L.c; x.shadowBlur = L.sw * 1.6 * RS; x.stroke(p); x.stroke(p); x.restore(); x.strokeStyle = '#fff'; x.lineWidth = L.sw * .42; x.stroke(p); }
  else if (L.pen === 'dash') { x.setLineDash([L.sw * .1, L.sw * 2.1]); x.stroke(p); }
  else if (L.pen === 'edge') { x.strokeStyle = '#fff'; x.lineWidth = L.sw * 2; x.stroke(p); x.strokeStyle = L.c; x.lineWidth = L.sw; x.stroke(p); }
  else x.stroke(p);
}

/* ---------- render ---------- */
const layerCache = {}; // cached background and frame bitmaps for the live preview
function cached(slot, key, w, h, fn) { const c = layerCache[slot]; if (c && c.key === key) return c.cv; const cv = c && c.cv.width === w && c.cv.height === h ? c.cv : mkCanvas(w, h), x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); fn(x); layerCache[slot] = { key, cv }; return cv; }
let fontTick = 0;
/* opt: { scale, mode: 'edit' | 'thumb' | 'export', transparent } */
function render(x, doc, opt) {
  const S = opt.scale, H = doc.H, live = opt.mode === 'edit', old = RS, geo = cellGeom(doc), pw = x.canvas.width, ph = x.canvas.height; RS = S; opt.export = opt.mode === 'export';
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, pw, ph); x.setTransform(S, 0, 0, S, 0, 0);
  const demo = i => ({ demo: i % DEMOS, z: 1, ox: 0, oy: 0, r: 0 });
  const photoAt = i => { const p = doc.cells[i]; return p && images.has(p.img) ? p : opt.mode === 'thumb' ? demo(i + (opt.seed || 0)) : null; };
  let first = null; if (doc.bg.k === 'blur') { const p = doc.cells.find(p => p && images.has(p.img)); first = p ? images.get(p.img).prev : opt.mode === 'thumb' ? demoScene((opt.seed || 0) % DEMOS) : null; }
  const bg = c => { c.setTransform(S, 0, 0, S, 0, 0); drawBg(c, DW, H, doc.bg, first); };
  if (!opt.transparent) { if (live) { const c = cached('bg', JSON.stringify(doc.bg) + pw + ph + fontTick + (first ? (doc.cells.find(p => p) || {}).img : ''), pw, ph, bg); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(c, 0, 0); x.setTransform(S, 0, 0, S, 0, 0); } else bg(x); }
  // photos
  const holes = geo.some(g => g.hole), cc = holes ? mkCanvas(pw, ph) : null, c = holes ? cc.getContext('2d') : x; if (holes) c.setTransform(S, 0, 0, S, 0, 0);
  geo.forEach((g, i) => {
    const p = photoAt(i); if (!p && opt.export) return;
    c.save(); c.translate(g.cx, g.cy); c.rotate(g.r);
    const inner = (w, h, path) => p ? paintPhoto(c, p, w, h, path, opt) : paintEmpty(c, w, h, path);
    if (g.path) {
      if (g.hole && doc.gap) { c.save(); c.globalCompositeOperation = 'destination-out'; const k = (g.w + doc.gap * 2) / g.w; c.scale(k, k); c.fill(g.path); c.restore(); }
      inner(g.w, g.h, g.path);
    } else paintCard(c, g.w, g.h, g.st, null, inner);
    c.restore();
  });
  if (holes) { x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(cc, 0, 0); x.setTransform(S, 0, 0, S, 0, 0); }
  const frs = frList(doc);
  if (frs.length) {
    const f = c => { for (const { f, b } of frameStack(doc).list) { c.setTransform(S, 0, 0, S, b.x * S, b.y * S); drawFrame(c, b.w, b.h, f); } };
    if (live) { const c = cached('fr', JSON.stringify(frs) + pw + 'x' + ph + fontTick, pw, ph, f); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(c, 0, 0); } else f(x);
    x.setTransform(S, 0, 0, S, 0, 0);
  }
  for (const L of doc.layers) paintLayer(x, L, opt);
  x.restore(); RS = old;
}

/* ---------- sample pictures: little scenes starring the mascots ---------- */
const DEMOS = 6, demos = [];
function demoScene(i) {
  if (demos[i]) return demos[i];
  const c = demos[i] = mkCanvas(900, 900), x = c.getContext('2d'), o = RS; RS = 1; x.scale(9, 9);
  const sky = (...a) => { const g = x.createLinearGradient(0, 0, 0, 100); a.forEach((v, k) => g.addColorStop(k / (a.length - 1), v)); x.fillStyle = g; x.fillRect(0, 0, 100, 100); };
  const hill = (y, col, a, p) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, 100); for (let k = 0; k <= 50; k++) x.lineTo(k * 2, y + Math.sin(k / 50 * TAU * a + p) * 5); x.lineTo(100, 100); x.fill(); };
  const s = (id, X, Y, z, r, col) => drawSticker(x, id, X, Y, z, r, col);
  if (i === 0) { sky('#f3c58d', '#f9e2ba', '#fbeed6'); s('sun', 72, 26, 24); hill(62, '#c79a66', 1, 0); hill(72, '#a97c50', 1.4, 2); hill(84, '#86603f', 1, 4); s('bearscarf', 38, 66, 40); }
  if (i === 1) { sky('#cfdfdc', '#eef0e4'); hill(66, '#f7f3e8', 1, 1);[8, 24, 78, 93].forEach((X, k) => s('xtree2', X, 56 + k % 2 * 5, 24, 0, [k % 2 ? '#7d9477' : '#5f7d64'])); hill(82, '#ffffff', 1.3, 2); s('tabbyscarf', 52, 64, 42); s('cloud', 74, 16, 26); }
  if (i === 2) { sky('#e2c6a2', '#f1dfc2'); x.fillStyle = '#b98a5f'; x.fillRect(0, 74, 100, 26); x.fillStyle = '#fdf4e3'; x.fillRect(12, 10, 34, 40); x.fillStyle = '#bcd3cf'; x.fillRect(15, 13, 13, 34); x.fillRect(30, 13, 13, 34); s('bearcafe', 58, 58, 46); s('cake', 22, 72, 22); }
  if (i === 3) { sky('#b9d0c6', '#e6ead2'); hill(58, '#a3b07c', 1.2, 0); hill(70, '#8a9a63', 1, 3); const r = rng(5); for (let k = 0; k < 26; k++) s(k % 3 ? 'daisy' : 'flower5', r() * 100, 72 + r() * 28, 7 + r() * 6, r(), k % 3 ? null : ['#e39a7c', '#fbe6a8']); s('tabbyflower', 48, 60, 40); }
  if (i === 4) { sky('#4a3a4a', '#8a5f58', '#d99a6c'); const r = rng(4); x.fillStyle = '#3c2d34'; for (let k = 0; k < 9; k++) { const h = 24 + r() * 30; x.fillRect(k * 12 - 2, 100 - h, 11, h); } x.fillStyle = '#f6d58a'; for (let k = 0; k < 40; k++) x.fillRect(r() * 98, 62 + r() * 36, 1.6, 2.2); s('moon', 78, 18, 18); s('duo', 46, 70, 58); }
  if (i === 5) { sky('#a9ccd2', '#d9e8df'); x.fillStyle = '#6fa9b3'; x.fillRect(0, 48, 100, 24); x.fillStyle = '#eed9b0'; x.fillRect(0, 68, 100, 32); s('palm', 80, 48, 46); s('wave', 20, 66, 34, 0, ['#bfe0e0']); s('tabbycam', 40, 66, 40); s('shell', 72, 88, 12); }
  RS = o; return c;
}
