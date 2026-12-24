'use strict';
/* MEPic – drawing kit + stickers. Every sticker here is original vector art drawn in code. */

const TAU = Math.PI * 2;
const INK = '#3b2a2a';
let RS = 1; // current render scale (canvas shadows ignore transforms, so they are multiplied by this)

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const P2 = (() => { const m = new Map(); return d => { let p = m.get(d); if (!p) m.set(d, p = new Path2D(d)); return p; }; })();

const HEART = 'M50 90C20 68 7 51 7 33C7 19 18 9 30 9C39 9 46 14 50 22C54 14 61 9 70 9C82 9 93 19 93 33C93 51 80 68 50 90Z';
function starD(n, R, r, cx = 50, cy = 50, rot = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const q = i % 2 ? r : R, a = rot + i * Math.PI / n;
    d += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(2) + ' ' + (cy + Math.sin(a) * q).toFixed(2);
  }
  return d + 'Z';
}
const SPARK = 'M50 4C53 36 64 47 96 50C64 53 53 64 50 96C47 64 36 53 4 50C36 47 47 36 50 4Z';
const CLOUD = 'M26 78C12 78 4 69 4 58C4 47 12 39 23 39C25 25 36 16 49 16C62 16 72 24 75 36C87 36 96 45 96 57C96 69 87 78 75 78Z';

/* Pen: small wrapper so a sticker can be drawn twice – once as a fat outline (die-cut edge), once for real */
class Pen {
  constructor(ctx, ghost) { this.x = ctx; this.ghost = ghost; this.k = 1; }
  do(path, fill, st, sw) {
    const c = this.x;
    c.lineJoin = c.lineCap = 'round';
    if (this.ghost) {
      c.fillStyle = c.strokeStyle = this.ghost;
      c.lineWidth = ((st ? sw || 3 : 0) * this.k + 10) / this.k;
      if (fill) c.fill(path);
      c.stroke(path);
      return this;
    }
    if (fill) { c.fillStyle = fill; c.fill(path); }
    if (st) { c.strokeStyle = st; c.lineWidth = sw || 3; c.stroke(path); }
    return this;
  }
  p(d, fill, st, sw) { return this.do(P2(d), fill, st, sw); }
  l(d, st, sw) { return this.do(P2(d), null, st, sw); }
  e(x, y, rx, ry, fill, rot = 0, st, sw) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return this.do(p, fill, st, sw); }
  c(x, y, r, fill, st, sw) { return this.e(x, y, r, r, fill, 0, st, sw); }
  r(x, y, w, h, q, fill, st, sw) { return this.do(roundPoly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], q), fill, st, sw); }
  at(x, y, rot, s, fn) {
    const c = this.x, k = this.k;
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); this.k = k * s;
    fn(this); this.k = k; c.restore(); return this;
  }
  t(txt, x, y, size, font, fill, st, sw) {
    const c = this.x;
    c.font = `${size}px "${font}", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (this.ghost) { c.strokeStyle = c.fillStyle = this.ghost; c.lineWidth = (st ? sw : 0) + 10; c.strokeText(txt, x, y); return this; }
    if (st) { c.strokeStyle = st; c.lineWidth = sw; c.strokeText(txt, x, y); }
    c.fillStyle = fill; c.fillText(txt, x, y); return this;
  }
}

function roundPoly(pts, r) {
  const p = new Path2D(), n = pts.length;
  if (!(r > 0)) { pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; }
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    const l1 = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const cos = ((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1])) / l1 / l2;
    const half = Math.acos(Math.max(-1, Math.min(1, cos))) / 2;
    const cut = Math.min(r / Math.tan(half), l1 / 2, l2 / 2), rr = cut * Math.tan(half);
    const s = [b[0] + (a[0] - b[0]) / l1 * cut, b[1] + (a[1] - b[1]) / l1 * cut];
    i ? p.lineTo(s[0], s[1]) : p.moveTo(s[0], s[1]);
    p.arcTo(b[0], b[1], c[0], c[1], rr);
  }
  p.closePath(); return p;
}

/* Mask shapes, centred on 0,0 */
const SHAPES = {
  rect: 'สี่เหลี่ยม', round: 'มุมมน', circle: 'วงกลม', heart: 'หัวใจ', star: 'ดาว', flower: 'ดอกไม้', hex: 'หกเหลี่ยม',
  arch: 'ซุ้มโค้ง', cloud: 'เมฆ', diamond: 'ข้าวหลามตัด', scallop: 'ขอบหยัก', blob: 'หยดน้ำ', ticket: 'ตั๋ว', tri: 'สามเหลี่ยม'
};
function shapePath(kind, w, h, q = 0) {
  const x = -w / 2, y = -h / 2, m = Math.min(w, h);
  const box = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const from = (d, bx = 0, by = 0, bw = 100, bh = 100) => {
    const p = new Path2D(); p.addPath(P2(d), new DOMMatrix([w / bw, 0, 0, h / bh, x - bx * w / bw, y - by * h / bh])); return p;
  };
  const p = new Path2D();
  switch (kind) {
    case 'round': return roundPoly(box, q || m * .12);
    case 'circle': p.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); return p;
    case 'heart': return from(HEART, 7, 9, 86, 81);
    case 'cloud': return from(CLOUD, 4, 16, 92, 62);
    case 'blob': return from('M52 3C76 1 97 17 97 42C98 60 88 66 86 80C82 96 62 99 46 97C24 96 4 82 3 58C2 40 14 34 20 22C26 10 38 4 52 3Z');
    case 'star': { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .27 : .52; pts.push([Math.cos(a) * r * w, (Math.sin(a) * r + .03) * h]); } return roundPoly(pts, m * .03); }
    case 'hex': return roundPoly([[-.25 * w, y], [.25 * w, y], [w / 2, 0], [.25 * w, h / 2], [-.25 * w, h / 2], [x, 0]], q);
    case 'diamond': return roundPoly([[0, y], [w / 2, 0], [0, h / 2], [x, 0]], q);
    case 'tri': return roundPoly([[0, y], [w / 2, h / 2], [x, h / 2]], q || m * .05);
    case 'arch': { const r = Math.min(w / 2, h * .6); p.moveTo(x, h / 2); p.lineTo(x, y + r); p.ellipse(0, y + r, w / 2, r, 0, Math.PI, TAU); p.lineTo(w / 2, h / 2); p.closePath(); return p; }
    case 'flower': case 'scallop': {
      const n = kind === 'flower' ? 6 : 16, amp = kind === 'flower' ? .07 : .025, N = 240;
      for (let i = 0; i < N; i++) { const a = i / N * TAU, r = .5 - amp + amp * (Math.abs(Math.cos(a * n / 2)) * 2 - 1); const X = Math.cos(a) * r * w, Y = Math.sin(a) * r * h; i ? p.lineTo(X, Y) : p.moveTo(X, Y); }
      p.closePath(); return p;
    }
    case 'ticket': { const r = m * .11; p.moveTo(x, y); p.lineTo(-x, y); p.lineTo(-x, -r); p.arc(-x, 0, r, -Math.PI / 2, Math.PI / 2, true); p.lineTo(-x, -y); p.lineTo(x, -y); p.lineTo(x, r); p.arc(x, 0, r, Math.PI / 2, -Math.PI / 2, true); p.closePath(); return p; }
  }
  return roundPoly(box, q);
}

/* ---------- sticker building blocks ---------- */
function face(g, x, y, s, k = 'smile', col = INK) {
  return g.at(x, y, 0, s, g => {
    if (k === 'happy') g.l('M-15 0Q-11 -6 -7 0', col, 2.4).l('M7 0Q11 -6 15 0', col, 2.4);
    else if (k === 'sleep') g.l('M-15 -1Q-11 4 -7 -1', col, 2.4).l('M7 -1Q11 4 15 -1', col, 2.4);
    else if (k === 'wink') g.c(-11, 0, 2.8, col).l('M7 0Q11 -5 15 0', col, 2.4);
    else g.c(-11, 0, 2.8, col).c(11, 0, 2.8, col).c(-10, -1, .9, '#fff').c(12, -1, .9, '#fff');
    if (k === 'wow') g.e(0, 8, 2.6, 3.4, col);
    else if (k === 'cat') g.l('M-6 6Q-3 10 0 6Q3 10 6 6', col, 2.2);
    else g.l('M-4 5Q0 10 4 5', col, 2.2);
    g.e(-18, 6, 4, 2.6, '#ff8fa3aa').e(18, 6, 4, 2.6, '#ff8fa3aa');
  });
}
function flower(g, x, y, r, n, petal, mid, fat = .42) {
  for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2; g.e(x + Math.cos(a) * r * .56, y + Math.sin(a) * r * .56, r * .46, r * fat * .78, petal, a); }
  return g.c(x, y, r * .27, mid);
}
const leaf = (g, x, y, rot, s, col, vein) => g.at(x, y, rot, s, g => { g.p('M0 0C8 -14 26 -14 38 0C26 14 8 14 0 0Z', col); if (vein) g.l('M3 0H28', vein, 1.6); });
function animal(g, o) {
  const f = o.f;
  if (o.e === 'cat') g.p('M17 50L19 15Q20 11 24 14L46 31Z', f).p('M83 50L81 15Q80 11 76 14L54 31Z', f).p('M23 34L25 22L36 30Z', o.i).p('M77 34L75 22L64 30Z', o.i);
  if (o.e === 'round') g.c(22, 31, 14, f).c(78, 31, 14, f).c(22, 31, 7.5, o.i).c(78, 31, 7.5, o.i);
  if (o.e === 'long') g.e(35, 23, 9, 22, f, -.12).e(65, 23, 9, 22, f, .12).e(35, 24, 4.2, 14, o.i, -.12).e(65, 24, 4.2, 14, o.i, .12);
  if (o.e === 'big') g.c(17, 46, 17, f).c(83, 46, 17, f).c(17, 46, 10, o.i).c(83, 46, 10, o.i);
  if (o.pre) o.pre(g);
  g.e(50, 58, 37, 31, f);
  if (o.mask) o.mask(g);
  if (o.e === 'flop') g.e(16, 53, 9, 20, o.i, .25).e(84, 53, 9, 20, o.i, -.25);
  if (o.m) g.e(50, 68, 15, 11, o.m);
  face(g, 50, 57, 1.12, o.k || 'smile');
  if (o.n) g.e(50, 61, 4, 2.8, o.n);
  if (o.post) o.post(g);
}
const bow = (g, x, y, s, a, b) => g.at(x, y, 0, s, g => g.p('M0 0C-14 -22 -40 -24 -42 -10C-43 -2 -43 4 -41 11C-38 24 -14 20 0 0Z', a).p('M0 0C14 -22 40 -24 42 -10C43 -2 43 4 41 11C38 24 14 20 0 0Z', a).l('M-10 -3L-28 -9M-10 3L-27 9M10 -3L28 -9M10 3L27 9', b, 2.5).r(-9, -9, 18, 18, 7, b));
const steam = (g, col) => g.l('M38 22Q33 16 38 10T38 -1M52 22Q47 16 52 10T52 -1M66 22Q61 16 66 10T66 -1', col, 3);
const tapeD = (() => { let d = 'M2 0L98 0'; for (let i = 1; i <= 6; i++) d += `L${i % 2 ? 100 : 97.5} ${i * 4}`; d += 'L2 24'; for (let i = 5; i >= 0; i--) d += `L${i % 2 ? 0 : 2.5} ${i * 4}`; return d + 'Z'; })();
function tape(g, a, paint) {
  g.p(tapeD, a);
  if (g.ghost) return;
  g.x.save(); g.x.clip(P2(tapeD)); paint(g); g.x.restore();
}
const bubble = (g, txt, a, b, font = 'Mitr', size = 22) => g.p('M14 14H86Q97 14 97 26V54Q97 66 86 66H46L28 82L31 66H14Q3 66 3 54V26Q3 14 14 14Z', a, b, 3).t(txt, 50, 41, size, font, b);
const badge = (g, txt, a, b, size = 24, font = 'Mitr') => g.r(3, 5, 94, 30, 15, a).t(txt, 50, 21, size, font, b);

/* ---------- stickers: id → [category, box height ratio, default colours, draw(g, a, b)] ---------- */
const STICKERS = {
  // hearts & sparkle
  heart: ['heart', 1, ['#ff5c7a'], (g, a) => g.p(HEART, a).e(27, 29, 9, 5.5, '#ffffffb0', -.7)],
  heartface: ['heart', 1, ['#ff9db5'], (g, a) => { g.p(HEART, a); face(g, 50, 42, 1.15, 'happy'); }],
  heartline: ['heart', 1, ['#ff5c7a'], (g, a) => g.l('M50 88C20 66 9 50 9 33C9 20 19 11 30 11C40 11 47 17 50 26C54 15 62 10 71 11C82 13 92 22 90 36C88 54 70 72 46 91', a, 5)],
  heartpix: ['heart', 1, ['#ff4d6d'], (g, a) => g.p('M20 14H40V24H60V14H80V24H90V54H80V64H70V74H60V84H40V74H30V64H20V54H10V24H20Z', a).p('M20 24H30V34H20Z', '#fff')],
  hearts3: ['heart', 1, ['#ff7a94', '#ffc2cf'], (g, a, b) => { g.at(4, 30, -.2, .5, g => g.p(HEART, a)).at(44, 6, .15, .5, g => g.p(HEART, b)).at(50, 54, .1, .36, g => g.p(HEART, a)); }],
  heartarrow: ['heart', 1, ['#ff5c7a', '#8a5a44'], (g, a, b) => g.l('M4 78L96 24', b, 4).p('M98 22L82 22L91 36Z', b).l('M4 78L4 66M4 78L16 80M12 73L12 62M12 73L23 75', b, 3).at(15, 14, 0, .7, g => g.p(HEART, a))],
  heartlock: ['heart', 1, ['#f7b733', '#8a5a14'], (g, a, b) => g.l('M32 34V22Q32 6 50 6Q68 6 68 22V34', b, 7).at(8, 18, 0, .84, g => g.p(HEART, a)).c(50, 52, 6, b).p('M47 54H53L56 70H44Z', b)],
  heartwing: ['heart', .8, ['#ff7a94', '#eaf4ff'], (g, a, b) => { const w = 'M34 40C26 14 10 8 2 16C8 18 8 22 4 26C10 27 10 32 7 36C13 37 14 42 13 46C20 46 28 48 34 50Z'; g.p(w, b, '#9cc4ea', 2).at(100, 0, 0, 1, g => { g.x.scale(-1, 1); g.p(w, b, '#9cc4ea', 2); }).at(25, 14, 0, .5, g => g.p(HEART, a)); }],
  sparkle: ['heart', 1, ['#ffc83d'], (g, a) => g.p(SPARK, a)],
  sparkles: ['heart', 1, ['#ffc83d'], (g, a) => g.at(2, 22, 0, .7, g => g.p(SPARK, a)).at(60, 2, 0, .36, g => g.p(SPARK, a)).at(66, 62, 0, .28, g => g.p(SPARK, a))],
  star: ['heart', 1, ['#ffcf3f'], (g, a) => g.do(shapeAt('star', 50, 50, 92, 92), a, a, 6)],
  starface: ['heart', 1, ['#ffd75e'], (g, a) => { g.do(shapeAt('star', 50, 50, 90, 90), a, a, 9); face(g, 50, 52, .95); }],
  shoot: ['heart', .8, ['#ffcf3f', '#8fb8ff'], (g, a, b) => g.l('M8 66Q32 52 52 40M18 76Q40 62 58 52M6 50Q28 40 46 30', b, 4).at(44, 0, .25, .52, g => g.do(shapeAt('star', 50, 50, 92, 92), a, a, 8))],
  burst: ['heart', 1, ['#ff8a3d'], (g, a) => g.p(starD(12, 47, 36), a)],
  crown: ['heart', .8, ['#ffc83d', '#ff5c7a'], (g, a, b) => g.p('M10 66L5 20L29 40L50 8L71 40L95 20L90 66Q50 76 10 66Z', a).c(5, 19, 5, b).c(50, 8, 5, b).c(95, 19, 5, b).c(50, 55, 5, b).c(27, 55, 3.5, '#fff').c(73, 55, 3.5, '#fff')],
  bow: ['heart', .8, ['#ff9ebb', '#f0648c'], (g, a, b) => { g.p('M44 42L26 74L36 70L42 78L52 46ZM56 42L74 74L64 70L58 78L48 46Z', b); bow(g, 50, 32, 1.1, a, b); }],
  bowblk: ['heart', .8, ['#35303a', '#5a5262'], (g, a, b) => { g.p('M44 42L26 74L36 70L42 78L52 46ZM56 42L74 74L64 70L58 78L48 46Z', b); bow(g, 50, 32, 1.1, a, b); }],
  kiss: ['heart', .7, ['#e8415f'], (g, a) => g.p('M4 34C18 20 30 6 40 8C46 9 48 13 50 13C52 13 54 9 60 8C70 6 82 20 96 34C84 52 68 64 50 64C32 64 16 52 4 34Z', a).p('M14 34C30 30 40 31 50 33C60 31 70 30 86 34C70 40 60 40 50 39C40 40 30 40 14 34Z', '#fff5')],

  // animals
  cat: ['animal', 1, ['#ffb765'], (g, a) => animal(g, { f: a, e: 'cat', i: '#ffd9c2', k: 'cat', post: g => g.l('M50 28V38M41 29V36M59 29V36', '#d97f2c', 3.4).l('M8 58L22 61M8 70L22 68M92 58L78 61M92 70L78 68', INK, 1.8) })],
  catblk: ['animal', 1, ['#4a4453'], (g, a) => { animal(g, { f: a, e: 'cat', i: '#8d7f98' }); g.c(37.7, 57, 5.4, '#ffe066').c(62.3, 57, 5.4, '#ffe066').e(37.7, 57, 2, 4.4, INK).e(62.3, 57, 2, 4.4, INK).l('M44 65Q47 69 50 65Q53 69 56 65', '#ffc2cf', 2.4); }],
  catwht: ['animal', 1, ['#fffaf2'], (g, a) => animal(g, { f: a, e: 'cat', i: '#ffc0cb', k: 'sleep', mask: g => g.p('M50 27C66 27 82 38 86 52C72 54 58 46 50 27Z', '#c9b8a8'), n: '#ff8fa3' })],
  dog: ['animal', 1, ['#f6d6a8'], (g, a) => animal(g, { f: a, e: 'flop', i: '#a8713f', m: '#fff6e8', n: INK, post: g => g.p('M46 72H54V78Q50 84 46 78Z', '#ff7f93') })],
  bear: ['animal', 1, ['#b98357'], (g, a) => animal(g, { f: a, e: 'round', i: '#e8c39c', m: '#f3dcc0', n: INK })],
  polar: ['animal', 1, ['#f4f8fc'], (g, a) => animal(g, { f: a, e: 'round', i: '#c9dcec', m: '#fff', n: '#48586b', k: 'happy', post: g => g.p('M16 76Q50 96 84 76L86 86Q50 106 14 86Z', '#ee5b5b').p('M66 86L78 83L80 99L68 99Z', '#d64545') })],
  panda: ['animal', 1, ['#ffffff'], (g, a) => { animal(g, { f: a, e: 'round', i: '#2f2b35', pre: g => g.c(22, 31, 14, '#2f2b35').c(78, 31, 14, '#2f2b35'), mask: g => g.e(36, 56, 9, 11, '#2f2b35', .5).e(64, 56, 9, 11, '#2f2b35', -.5) }); g.c(37.7, 56, 3, '#fff').c(62.3, 56, 3, '#fff').e(50, 64, 4, 2.8, '#2f2b35'); }],
  bunny: ['animal', 1, ['#fff4f4'], (g, a) => animal(g, { f: a, e: 'long', i: '#ffb3c4', k: 'smile', n: '#ff8fa3' })],
  bunnypk: ['animal', 1, ['#ffc6d6'], (g, a) => animal(g, { f: a, e: 'long', i: '#ff8fae', k: 'wink', post: g => bow(g, 68, 32, .38, '#fff', '#ff5c7a') })],
  pig: ['animal', 1, ['#ffb9c7'], (g, a) => animal(g, { f: a, e: 'cat', i: '#ff93a8', k: 'happy', post: g => g.e(50, 66, 13, 9, '#ff93a8').e(45, 66, 2.4, 3.4, '#c95a72').e(55, 66, 2.4, 3.4, '#c95a72') })],
  frog: ['animal', 1, ['#8ecb5a'], (g, a) => { g.c(28, 33, 14, a).c(72, 33, 14, a).e(50, 60, 41, 29, a).c(28, 32, 9, '#fff').c(72, 32, 9, '#fff').c(29, 33, 5, INK).c(71, 33, 5, INK).l('M28 62Q50 80 72 62', INK, 3.2).e(20, 63, 6, 4, '#ff8fa3aa').e(80, 63, 6, 4, '#ff8fa3aa'); }],
  chick: ['animal', 1, ['#ffdc5c'], (g, a) => { g.l('M50 24Q44 12 36 14M50 24Q52 10 62 10', a, 5).e(50, 58, 36, 34, a).e(15, 62, 8, 13, '#f7c331', .5).e(85, 62, 8, 13, '#f7c331', -.5); g.c(38, 52, 3, INK).c(62, 52, 3, INK).p('M43 58L57 58L50 68Z', '#ff8a3d').e(29, 61, 5, 3.2, '#ff8fa3aa').e(71, 61, 5, 3.2, '#ff8fa3aa').l('M42 92V97M58 92V97', '#ff8a3d', 4); }],
  koala: ['animal', 1, ['#a9b4c4'], (g, a) => animal(g, { f: a, e: 'big', i: '#e9d6e0', post: g => g.e(50, 63, 6, 8.5, '#4b4a5a') })],
  fox: ['animal', 1, ['#f58a4b'], (g, a) => animal(g, { f: a, e: 'cat', i: '#5a3a33', mask: g => g.p('M14 62C28 58 42 62 50 72C58 62 72 58 86 62C82 80 66 89 50 89C34 89 18 80 14 62Z', '#fff4e6'), n: INK })],
  tiger: ['animal', 1, ['#ffb03b'], (g, a) => animal(g, { f: a, e: 'round', i: '#fff0d6', m: '#fff6e6', n: '#d8646e', post: g => g.l('M50 29V39M40 30L42 37M60 30L58 37M15 54L24 56M15 65L24 64M85 54L76 56M85 65L76 64', INK, 3.6) })],
  cow: ['animal', 1, ['#ffffff'], (g, a) => animal(g, { f: a, pre: g => g.e(13, 44, 12, 7, a, .5).e(87, 44, 12, 7, a, -.5).p('M30 32Q22 22 26 13Q34 18 38 28Z', '#e6cfa8').p('M70 32Q78 22 74 13Q66 18 62 28Z', '#e6cfa8'), mask: g => g.p('M50 27C68 27 84 40 87 56C74 62 60 52 62 40C62 34 54 32 50 27Z', '#4a4148'), m: '#ffc4c9', post: g => g.e(45, 65, 2, 2.6, '#b8606e').e(55, 65, 2, 2.6, '#b8606e') })],
  elephant: ['animal', 1, ['#9fb6d6'], (g, a) => { g.c(20, 44, 19, a).c(80, 44, 19, a).c(20, 44, 12, '#f7c5d0').c(80, 44, 12, '#f7c5d0').e(50, 48, 29, 29, a); g.l('M50 58V76Q50 90 62 89Q70 88 69 80', a, 14).l('M45 70H54M46 78H55', '#7d96ba', 2).c(38, 48, 3.2, INK).c(62, 48, 3.2, INK).e(31, 56, 5, 3.2, '#ff8fa3aa').e(69, 56, 5, 3.2, '#ff8fa3aa').p('M38 21Q50 12 62 21L50 34Z', '#ffc83d').c(50, 23, 3, '#ee5b5b'); }],
  paw: ['animal', 1, ['#8a6250'], (g, a) => g.e(20, 42, 10, 13, a, -.35).e(40, 24, 10, 14, a, -.1).e(62, 24, 10, 14, a, .1).e(81, 42, 10, 13, a, .35).p('M50 46C64 46 80 64 78 77C76 90 62 88 50 85C38 88 24 90 22 77C20 64 36 46 50 46Z', a)],
  bee: ['animal', .9, ['#ffd23f'], (g, a) => { g.e(44, 24, 12, 18, '#d8efffdd', -.4).e(66, 24, 12, 18, '#d8efffdd', .4).e(52, 54, 36, 26, a); g.l('M54 30V78M70 35V73', INK, 8); g.c(30, 50, 3, INK).l('M24 59Q28 63 33 59', INK, 2.4).e(37, 58, 4, 2.6, '#ff8fa3aa').l('M26 32Q20 20 14 22M34 30Q32 18 26 14', INK, 2.6); }],
  butterfly: ['animal', .9, ['#8f7bf0', '#ffc2e0'], (g, a, b) => g.p('M50 44C44 10 10 4 6 24C4 40 24 50 50 48Z', a).p('M50 44C56 10 90 4 94 24C96 40 76 50 50 48Z', a).p('M50 48C26 48 14 62 22 76C32 88 48 72 50 52Z', b).p('M50 48C74 48 86 62 78 76C68 88 52 72 50 52Z', b).c(24, 26, 6, '#fff9').c(76, 26, 6, '#fff9').l('M50 34V72', INK, 5).l('M50 34Q46 20 38 16M50 34Q54 20 62 16', INK, 2)],
  whale: ['animal', .85, ['#6fb1e8'], (g, a) => { g.p('M6 46C6 26 26 18 44 20C66 22 74 40 82 42C88 42 88 30 84 20C94 22 98 34 94 48C90 70 66 80 40 78C18 76 6 64 6 46Z', a).p('M8 54C22 62 50 62 66 62C56 76 42 79 34 77C20 75 10 66 8 54Z', '#e9f5ff').c(24, 46, 3, INK).l('M14 53Q18 57 23 54', INK, 2.2).l('M36 14Q34 4 24 6M36 14Q38 4 48 6', '#9fd4ff', 4); }],

  // food
  strawberry: ['food', 1, ['#f2495c'], (g, a) => { g.p('M50 95C26 84 10 58 14 40C18 26 34 24 50 28C66 24 82 26 86 40C90 58 74 84 50 95Z', a).p('M50 30L30 40L32 27L16 24L34 18L38 8L50 17L62 8L66 18L84 24L68 27L70 40Z', '#5bb450'); [[32, 50], [50, 46], [68, 50], [40, 63], [60, 63], [50, 78]].forEach(p => g.e(p[0], p[1], 1.8, 3, '#ffe9a8')); }],
  cherry: ['food', 1, ['#e23a4e'], (g, a) => g.l('M32 60Q38 30 62 12Q64 40 70 64', '#6b8f3c', 4).p('M62 12C74 2 90 8 94 20C82 26 68 24 62 12Z', '#7cbf4d').c(30, 72, 19, a).c(71, 77, 18, a).e(24, 65, 5, 3.5, '#fff9', -.6).e(65, 70, 5, 3.5, '#fff9', -.6)],
  lemon: ['food', .8, ['#ffdf4f'], (g, a) => { g.p('M6 40C12 36 14 14 48 12C82 12 86 34 95 40C86 46 82 68 48 68C14 68 12 44 6 40Z', a).p('M66 13C74 0 88 0 94 6C88 18 76 20 66 13Z', '#7cbf4d'); face(g, 48, 40, 1); }],
  orange: ['food', 1, ['#ff9a33'], (g, a) => { g.c(50, 50, 44, a).c(50, 50, 37, '#fff3dc').c(50, 50, 34, '#ffb455'); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; g.l(`M50 50L${50 + Math.cos(t) * 35} ${50 + Math.sin(t) * 35}`, '#fff3dc', 3.4); } }],
  melon: ['food', .7, ['#ff5d6c'], (g, a) => { g.p('M3 12H97C97 42 76 66 50 66C24 66 3 42 3 12Z', '#4ea35a').p('M9 12H91C90 38 72 59 50 59C28 59 10 38 9 12Z', '#e6f5cf').p('M14 12H86C85 35 69 53 50 53C31 53 15 35 14 12Z', a); [[30, 24], [50, 22], [70, 24], [40, 36], [60, 36]].forEach(p => g.e(p[0], p[1], 2, 3.4, INK)); }],
  avocado: ['food', 1, ['#5f9a45'], (g, a) => { g.p('M50 4C64 4 68 22 74 38C84 52 86 60 84 70C80 88 66 96 50 96C34 96 20 88 16 70C14 60 16 52 26 38C32 22 36 4 50 4Z', a).p('M50 12C60 12 62 28 68 42C76 54 78 62 76 70C73 82 62 89 50 89C38 89 27 82 24 70C22 62 24 54 32 42C38 28 40 12 50 12Z', '#e4efa0').c(50, 66, 17, '#a5673f').e(44, 60, 5, 3.4, '#fff6', -.6); face(g, 50, 38, .7, 'happy'); }],
  mango: ['food', .85, ['#ffbe2e'], (g, a) => { g.e(50, 62, 46, 19, '#eef4f7').e(50, 59, 40, 14, '#fff').p('M12 56Q14 36 32 36Q46 36 48 58Q30 68 12 56Z', '#fffdf6', '#e8dfcc', 2).p('M46 58C46 36 62 22 78 28C92 34 92 54 82 64Q64 70 46 58Z', a).l('M58 38L72 62M66 31L82 56M52 48L62 64', '#f29a13', 2.6); [[22, 46], [30, 42], [36, 50], [26, 54]].forEach(p => g.e(p[0], p[1], 1.6, 1, '#d9a441')); }],
  thaitea: ['food', 1, ['#f08a3c'], (g, a) => g.l('M56 20L64 2L76 4', '#ff5c7a', 5).p('M22 22H78L70 94Q50 100 30 94Z', '#fff').p('M25 38H75L69.5 90Q50 95 30.5 90Z', a).p('M24 27H76L74.8 40Q62 34 50 40T25.2 40Z', '#fff3e0').r(33, 46, 15, 15, 3, '#fff6').r(52, 54, 14, 14, 3, '#fff6').r(18, 17, 64, 9, 4, '#dff0f7')],
  boba: ['food', 1, ['#d9a77c'], (g, a) => { g.l('M54 22L60 1', '#7cc6b8', 7).p('M20 26H80L72 92Q50 100 28 92Z', a).p('M20 26H80L78 42Q50 50 22 42Z', '#f6e3cf').p('M16 28Q16 14 50 14Q84 14 84 28Z', '#eef7f5'); [[34, 88], [44, 90], [55, 90], [66, 88], [38, 79], [50, 81], [62, 79]].forEach(p => g.c(p[0], p[1], 4.6, '#4a2e25')); face(g, 50, 57, 1); }],
  coffee: ['food', 1, ['#ffffff', '#7a4a32'], (g, a, b) => { steam(g, '#cbb8aa'); g.l('M74 46Q94 44 92 58Q90 72 70 70', a, 8).p('M14 36H80V60Q80 86 56 88H38Q14 86 14 60Z', a).e(47, 37, 33, 7, b).e(47, 92, 40, 5, '#e6dcd3'); face(g, 47, 60, 1, 'happy'); }],
  icecream: ['food', 1, ['#ffb3c8', '#fff1c9'], (g, a, b) => { g.p('M30 50L50 98L70 50Z', '#e3a765').l('M38 54L56 82M50 52L62 68M62 54L44 82M50 52L38 68', '#c98847', 2.2).c(38, 42, 18, b).c(62, 42, 18, a).c(50, 25, 18, a).c(50, 6, 5, '#e23a4e').l('M42 20L46 23M54 30L58 27M58 18L55 21M44 31L40 29', '#fff', 2.8); }],
  popsicle: ['food', 1, ['#ff8a9b', '#ffd36e'], (g, a, b) => { g.r(44, 72, 12, 26, 6, '#e3bd8b').p('M24 34Q24 4 50 4Q76 4 76 34V72Q76 78 70 78H30Q24 78 24 72Z', a).p('M24 50Q37 42 50 50T76 50V72Q76 78 70 78H30Q24 78 24 72Z', b).l('M35 24V38', '#fff9', 5); }],
  donut: ['food', 1, ['#ff9ebb'], (g, a) => { g.c(50, 50, 45, '#dda15e').p('M50 8C74 6 92 28 90 50C92 66 78 70 72 80C62 92 50 84 40 90C26 92 20 78 12 68C4 52 10 34 22 22C30 12 40 8 50 8Z', a).c(50, 50, 15, '#dda15e'); g.c(50, 50, 12, '#fff'); [[30, 30, '#fff'], [48, 20, '#7cc6f2'], [70, 28, '#ffe066'], [78, 50, '#fff'], [66, 72, '#7cc6f2'], [36, 74, '#ffe066'], [22, 54, '#7cc6f2']].forEach((p, i) => g.at(p[0], p[1], i, 1, g => g.l('M-4 0L4 0', p[2], 4))); }],
  cake: ['food', 1, ['#ffc2d1'], (g, a) => { g.l('M50 26V10', '#7cc6f2', 5).p('M50 0Q57 8 50 12Q43 8 50 0Z', '#ffb02e').r(14, 34, 72, 54, 9, '#fff3dc').p('M14 42Q14 28 28 28H72Q86 28 86 42V52Q80 62 74 52Q68 44 62 54Q56 64 50 54Q44 44 38 54Q32 62 26 52Q20 46 14 54Z', a).e(50, 90, 46, 6, '#d9ecf2'); face(g, 50, 71, .95, 'happy'); [[28, 26], [72, 26]].forEach(p => g.c(p[0], p[1], 6, '#e23a4e')); }],
  cupcake: ['food', 1, ['#b7a4f5'], (g, a) => g.p('M18 56H82L72 94Q50 99 28 94Z', '#ffcf7d').l('M34 60L38 93M50 60V95M66 60L62 93', '#eba94c', 3).p('M14 58C6 46 18 38 24 38C22 24 36 20 42 22C44 8 60 10 60 20C74 18 80 30 76 38C90 40 92 54 84 60Q50 68 14 58Z', a).c(50, 9, 6, '#e23a4e').l('M30 46L36 48M52 34L58 32M66 48L72 46M46 50L50 54', '#fff', 3)],
  toast: ['food', 1, ['#ffe2ae'], (g, a) => { g.p('M18 44C2 34 10 10 34 10H66C90 10 98 34 82 44V84Q82 92 74 92H26Q18 92 18 84Z', '#c98847').p('M24 41C12 32 18 16 36 16H64C82 16 88 32 76 41V80Q76 86 70 86H30Q24 86 24 80Z', a).r(39, 24, 22, 17, 4, '#ffd23f'); face(g, 50, 60, 1.1); }],
  egg: ['food', .85, ['#ffc52e'], (g, a) => { g.p('M30 14C48 2 66 12 78 16C96 22 98 46 88 58C78 72 62 66 50 74C36 82 14 78 8 60C2 42 14 24 30 14Z', '#fff', '#eadfce', 2).c(48, 42, 20, a); face(g, 48, 41, .8, 'happy'); }],
  sushi: ['food', .75, ['#ff8a5c'], (g, a) => { g.r(12, 32, 76, 36, 16, '#fff', '#e6e0d4', 2).p('M6 36C6 16 26 10 50 10C76 10 94 18 94 36Q92 44 82 40Q50 32 18 40Q8 44 6 36Z', a).l('M26 17L20 33M44 12L38 31M62 12L58 31M78 17L76 34', '#ffc3a4', 3.4); face(g, 50, 50, .85); }],
  pizza: ['food', 1, ['#ffcf5c'], (g, a) => g.p('M8 22Q50 0 92 22L52 96Q50 99 48 96Z', a).l('M9 22Q50 1 91 22', '#d98f45', 11).c(38, 38, 8, '#e4533f').c(62, 40, 8, '#e4533f').c(50, 64, 7, '#e4533f').l('M50 28L54 32M34 54L38 56M64 56L60 58', '#5bb450', 3.4)],
  mushroom: ['food', 1, ['#ee5b5b'], (g, a) => { g.p('M34 52H66L70 86Q50 98 30 86Z', '#fff2dd').p('M4 54C4 24 26 6 50 6C74 6 96 24 96 54Q50 66 4 54Z', a).c(30, 34, 8, '#fff').c(56, 22, 7, '#fff').c(76, 42, 7, '#fff').c(50, 45, 5, '#fff'); face(g, 50, 74, .8); }],

  // nature
  sun: ['nature', 1, ['#ffc02e'], (g, a) => { for (let i = 0; i < 12; i++) g.at(50, 50, i * TAU / 12, 1, g => g.l('M35 0H44', a, 6)); g.c(50, 50, 28, a); face(g, 50, 50, .95, 'happy'); }],
  moon: ['nature', 1, ['#ffd86b'], (g, a) => { g.p('M66 6C40 6 16 26 16 52C16 78 38 96 62 94C74 93 84 87 90 78C62 82 46 64 46 46C46 28 54 14 66 6Z', a).l('M26 54Q30 58 34 54', INK, 2.4).at(66, 26, 0, .24, g => g.p(SPARK, a)).at(82, 48, 0, .14, g => g.p(SPARK, a)); }],
  cloud: ['nature', .85, ['#ffffff'], (g, a) => g.p(CLOUD, a)],
  cloudface: ['nature', .85, ['#cfe6fb'], (g, a) => { g.p(CLOUD, a); face(g, 50, 53, 1.05); }],
  rainbow: ['nature', .7, ['#ff7a7a'], (g, a) => { [a, '#ffb35c', '#ffe26b', '#8fd694', '#7db8f5'].forEach((c, i) => g.l(`M${12 + i * 7} 56A${38 - i * 7} ${40 - i * 7} 0 0 1 ${88 - i * 7} 56`, c, 7.4)); [16, 84].forEach(x => g.c(x - 6, 58, 8, '#fff').c(x + 6, 58, 8, '#fff').c(x, 52, 8, '#fff')); }],
  drop: ['nature', 1, ['#7cc6f2'], (g, a) => { g.p('M50 5C62 28 80 44 80 64C80 82 66 94 50 94C34 94 20 82 20 64C20 44 38 28 50 5Z', a).e(34, 64, 4, 9, '#fff9', .2); face(g, 52, 64, .95); }],
  snow: ['nature', 1, ['#8cc8f2'], (g, a) => { for (let i = 0; i < 6; i++) g.at(50, 50, i * TAU / 6, 1, g => g.l('M0 0H43M20 0L30 -10M20 0L30 10M32 0L39 -7M32 0L39 7', a, 4.4)); }],
  snowman: ['nature', 1, ['#ee5b5b'], (g, a) => { g.c(50, 70, 27, '#fff', '#d5e6f2', 2).c(50, 36, 20, '#fff', '#d5e6f2', 2); g.r(33, 3, 34, 16, 3, '#41506b').r(26, 16, 48, 6, 3, '#41506b').c(43, 34, 2.4, INK).c(57, 34, 2.4, INK).p('M49 38L66 42L49 44Z', '#ff8a3d').p('M32 50Q50 60 68 50L69 58Q50 68 31 58Z', a).p('M60 58L70 56L72 74L62 74Z', a).c(50, 74, 2.4, INK).c(50, 84, 2.4, INK); }],
  daisy: ['nature', 1, ['#ffffff', '#ffc52e'], (g, a, b) => { flower(g, 50, 50, 48, 10, a, b, .3); }],
  daisyface: ['nature', 1, ['#ffd0de', '#fff0b8'], (g, a, b) => { flower(g, 50, 50, 50, 8, a, b, .4); g.c(50, 50, 20, b); face(g, 50, 49, .72, 'happy'); }],
  flower5: ['nature', 1, ['#ff8fae', '#ffe066'], (g, a, b) => flower(g, 50, 52, 48, 5, a, b, .52)],
  flowerblue: ['nature', 1, ['#7fb0f5', '#fff3b0'], (g, a, b) => flower(g, 50, 52, 48, 5, a, b, .52)],
  tulip: ['nature', 1, ['#ff7f93'], (g, a) => { g.l('M50 50V96', '#6fae57', 5); leaf(g, 50, 92, -2.3, .95, '#7cbf62'); leaf(g, 50, 92, -.85, .95, '#6fae57'); g.p('M26 14Q36 18 40 26Q44 12 50 6Q56 12 60 26Q64 18 74 14Q82 52 50 56Q18 52 26 14Z', a).l('M40 26Q38 40 44 52M60 26Q62 40 56 52', '#0002', 2.4); }],
  rose: ['nature', 1, ['#e8415f'], (g, a) => { g.l('M50 56V97', '#5d9c4c', 5); leaf(g, 50, 82, -.5, .8, '#6fae57'); leaf(g, 50, 88, -2.6, .8, '#6fae57'); g.p('M18 28C18 8 36 2 50 4C64 2 82 8 82 28C82 50 66 62 50 62C34 62 18 50 18 28Z', a).l('M50 30C44 30 42 22 50 20C62 18 66 34 52 40C36 44 28 26 40 14M30 44C42 54 66 52 72 32', '#0003', 3); }],
  sunflower: ['nature', 1, ['#ffc02e'], (g, a) => { for (let i = 0; i < 16; i++) g.at(50, 50, i * TAU / 16, 1, g => g.p('M18 0C26 -9 40 -7 47 0C40 7 26 9 18 0Z', a)); g.c(50, 50, 23, '#7a4a2e').c(50, 50, 15, '#5e3722'); }],
  frangi: ['nature', 1, ['#fffdf5', '#ffc93f'], (g, a, b) => { for (let i = 0; i < 5; i++) g.at(50, 52, i * TAU / 5 - Math.PI / 2, 1, g => { g.p('M0 0C10 -20 38 -22 47 -6C48 6 26 12 0 0Z', a, '#f0e3c4', 1.5); g.p('M0 0C8 -11 20 -13 27 -8C22 2 10 4 0 0Z', b); }); }],
  leaf: ['nature', 1, ['#7cbf62', '#4c8c43'], (g, a, b) => { g.p('M10 92C4 50 30 10 92 8C94 60 62 98 18 84Z', a).l('M10 94Q36 60 74 26M36 66L38 42M36 66L62 64M52 48L54 30M52 48L74 46', b, 3); }],
  branch: ['nature', 1, ['#7fae7a'], (g, a) => { g.l('M50 97Q46 50 54 6', a, 3.4); for (let i = 0; i < 5; i++) { const y = 82 - i * 16; leaf(g, 50 + i * .5, y, -.55, .88 - i * .09, a); leaf(g, 50 + i * .5, y - 5, -2.6, .88 - i * .09, a); } }],
  clover: ['nature', 1, ['#5fb760'], (g, a) => { g.l('M50 52Q54 78 66 94', '#478f49', 5); for (let i = 0; i < 4; i++) g.at(50, 46, i * TAU / 4 + Math.PI / 4, 1, g => g.at(-19, -44, 0, .38, g => g.p(HEART, a)).l('M0 -8V-24', '#478f49', 2)); }],
  cactus: ['nature', 1, ['#6db56b'], (g, a) => { g.l('M22 34V46Q22 56 36 56M78 26V40Q78 50 64 50', a, 13).p('M34 26Q34 4 50 4Q66 4 66 26V76H34Z', a); flower(g, 60, 8, 11, 5, '#ff8fae', '#ffe066', .5); g.p('M26 70H74L69 95H31Z', '#e58a5c').r(22, 66, 56, 10, 4, '#f09b6c'); face(g, 50, 42, .8); }],
  palm: ['nature', 1, ['#4fa36a'], (g, a) => { g.l('M44 94Q46 60 56 34', '#a8743f', 8); [[-2.9, 1], [-2.2, .9], [-1.2, .9], [-.4, 1], [.25, .9], [2.75, .9]].forEach(p => leaf(g, 56, 32, p[0], p[1] * 1.05, a)); g.c(53, 37, 5, '#7b4e2b').c(61, 38, 5, '#7b4e2b').e(46, 95, 32, 4, '#f3d79c'); }],
  shell: ['nature', 1, ['#ffb8a8'], (g, a) => g.p('M50 88L38 94L36 80C10 70 2 40 14 26C22 10 78 10 86 26C98 40 90 70 64 80L62 94Z', a).l('M50 82V18M43 80L28 22M57 80L72 22M38 78L12 38M62 78L88 38', '#e98a78', 3)],
  wave: ['nature', .5, ['#5fb0e8'], (g, a) => g.p('M2 46V26Q12 4 28 8Q40 12 34 22Q30 16 24 22Q22 32 36 32Q42 6 60 8Q74 12 67 22Q62 16 57 22Q56 32 70 32Q76 12 88 10Q100 12 97 24Q92 18 90 26V46Z', a)],
  fire: ['nature', 1, ['#ff7a2e'], (g, a) => { g.p('M52 4C56 22 82 38 82 64C82 84 68 96 50 96C32 96 18 84 18 64C18 48 28 40 32 28C38 32 40 38 42 42C50 34 54 20 52 4Z', a).p('M52 46C54 56 68 62 68 76C68 88 60 94 50 94C40 94 32 88 32 76C32 66 38 62 40 56C44 58 46 60 46 62C50 58 52 52 52 46Z', '#ffd23f'); }],

  // things & travel
  camera: ['thing', .85, ['#4b5a7a'], (g, a) => g.p('M34 18L40 8H60L66 18Z', a).r(4, 16, 92, 60, 11, a).r(4, 34, 92, 24, 0, '#f3e7d6').c(50, 46, 22, '#fff').c(50, 46, 17, '#2e3447').c(50, 46, 9, '#6d8fd6').c(44, 40, 3.6, '#fff').r(12, 22, 13, 7, 3, '#ffd23f').c(84, 25, 4, '#ff5c7a')],
  film: ['thing', .5, ['#2f2b35'], (g, a) => { g.r(0, 4, 100, 42, 3, a); for (let i = 0; i < 9; i++) g.r(4 + i * 10.8, 7, 6, 5, 1, '#fff').r(4 + i * 10.8, 38, 6, 5, 1, '#fff'); [[5, '#ffb3c8'], [37, '#ffe08a'], [69, '#a8d8f0']].forEach(p => g.r(p[0], 15, 26, 20, 2, p[1])); }],
  cassette: ['thing', .7, ['#ff9a5c'], (g, a) => g.r(3, 4, 94, 62, 8, a).r(12, 11, 76, 36, 5, '#fff7ea').r(12, 17, 76, 5, 0, '#7cc6b8').r(24, 26, 52, 17, 8, '#3b3442').c(36, 34.5, 6, '#fff').c(64, 34.5, 6, '#fff').p('M26 66L31 53H69L74 66Z', '#3b344266')],
  plane: ['thing', .8, ['#ffffff', '#5fa8e8'], (g, a, b) => g.p('M60 34L36 4H48L78 34ZM58 46L30 76H42L76 46Z', b).p('M14 40L4 22H14L28 34H80Q96 34 97 41Q96 48 80 48H26Q18 48 14 40Z', a, b, 2.5).c(82, 40, 2.6, b).c(70, 40, 2.6, b).c(58, 40, 2.6, b).c(46, 40, 2.6, b)],
  paperplane: ['thing', .8, ['#eaf4ff', '#a9cdf0'], (g, a, b) => g.p('M4 38L96 4L72 74L46 50Z', a).p('M96 4L46 50L42 74L56 59Z', b).l('M34 62Q20 72 6 70', '#8aa9c8', 2.4)],
  suitcase: ['thing', 1, ['#ffb03b'], (g, a) => g.l('M38 24V8H62V24', '#8a5a34', 6).r(10, 22, 80, 66, 10, a).l('M28 22V88M72 22V88', '#d98514', 6).c(26, 92, 5, INK).c(74, 92, 5, INK).at(38, 42, 0, .24, g => g.p(HEART, '#fff'))],
  tuktuk: ['thing', .85, ['#3f8fd8', '#ffcf3f'], (g, a, b) => g.p('M12 18Q12 8 24 8H70Q80 8 84 18L88 24H10Z', b).l('M18 22V52M52 22V52M80 22L88 48', INK, 4).p('M6 46H52V56H60V44H86Q96 46 96 60V68H6Z', a).r(12, 36, 26, 14, 5, '#ee5b5b').r(6, 58, 90, 5, 0, b).c(24, 70, 11, INK).c(24, 70, 5, '#fff').c(80, 70, 11, INK).c(80, 70, 5, '#fff').c(92, 54, 4, '#fff7c2')],
  car: ['thing', .75, ['#ff7f7f'], (g, a) => g.p('M22 32L32 12Q34 8 40 8H64Q70 8 73 12L84 32Z', a).p('M30 32L37 16H50V32ZM54 32V16H65L76 32Z', '#d8efff').r(4, 30, 92, 28, 10, a).c(26, 58, 11, INK).c(26, 58, 5, '#fff').c(74, 58, 11, INK).c(74, 58, 5, '#fff').c(90, 42, 4, '#ffe680').r(5, 40, 7, 6, 2, '#ffd0d0')],
  pin: ['thing', 1, ['#ff5252'], (g, a) => g.e(50, 94, 16, 4, '#0002').p('M50 94C40 72 18 58 18 36C18 18 32 5 50 5C68 5 82 18 82 36C82 58 60 72 50 94Z', a).c(50, 36, 13, '#fff')],
  balloon: ['thing', 1, ['#ff7a94'], (g, a) => g.l('M50 70Q42 80 50 88T48 99', '#a08c8c', 2.4).e(50, 37, 30, 34, a).p('M44 70H56L50 63Z', a).e(38, 24, 5, 9, '#fff9', .5)],
  balloons: ['thing', 1, ['#ff7a94', '#7db8f5'], (g, a, b) => g.l('M26 52Q38 80 50 98M50 44V98M75 52Q62 80 50 98', '#a08c8c', 2).e(25, 32, 18, 22, b).e(75, 32, 18, 22, '#ffd23f').e(50, 26, 20, 24, a).e(43, 16, 3.4, 6, '#fff9', .5).e(19, 23, 3, 5, '#fff9', .5).e(69, 23, 3, 5, '#fff9', .5)],
  gift: ['thing', 1, ['#7cc6b8', '#ff6b81'], (g, a, b) => { g.r(12, 44, 76, 48, 5, a).r(6, 30, 88, 18, 5, a).r(6, 44, 88, 5, 0, '#0001').r(43, 30, 14, 62, 0, b); bow(g, 50, 20, .62, b, '#d94660'); }],
  partyhat: ['thing', 1, ['#8f7bf0'], (g, a) => g.p('M50 12L82 86Q50 98 18 86Z', a).l('M40 38L58 46M32 56L68 70M26 74L54 86', '#ffd23f', 6).c(50, 11, 9, '#ff7a94')],
  popper: ['thing', 1, ['#ffc83d'], (g, a) => { g.p('M6 95L32 40L62 70Z', a).l('M24 58L46 78M16 74L30 86', '#ff7a94', 6); [['#ff5c7a', 52, 24], ['#7db8f5', 74, 44], ['#8fd694', 82, 18], ['#b7a4f5', 38, 12], ['#ff8a3d', 90, 66]].forEach((p, i) => g.at(p[1], p[2], i, 1, g => i % 2 ? g.c(0, 0, 4.4, p[0]) : g.r(-5, -3, 10, 6, 1, p[0]))); g.l('M50 48Q60 40 56 30M60 58Q72 60 80 54', '#ff5c7a', 3.4); }],
  tree: ['thing', 1, ['#3f9a5c'], (g, a) => { g.r(43, 80, 14, 16, 2, '#8a5a34').p('M50 10L72 38H62L82 60H70L92 84H8L30 60H18L38 38H28Z', a).at(38, 0, 0, .24, g => g.p(starD(5, 48, 22), '#ffd23f')); [['#ff5c7a', 48, 34], ['#ffd23f', 38, 54], ['#7db8f5', 62, 56], ['#ff5c7a', 30, 76], ['#ffd23f', 54, 74], ['#ff8a3d', 74, 77]].forEach(p => g.c(p[1], p[2], 4.4, p[0])); }],
  ghost: ['thing', 1, ['#ffffff'], (g, a) => { g.p('M16 90V44C16 20 30 6 50 6C70 6 84 20 84 44V90Q76 98 70 88Q62 80 56 90Q50 98 44 90Q38 80 30 88Q24 98 16 90Z', a, '#ddd6ea', 2.5); face(g, 50, 42, 1.2, 'wow'); }],
  pumpkin: ['thing', .95, ['#ff8f2e'], (g, a) => { g.p('M46 22Q44 8 56 4L60 10Q54 14 56 22Z', '#5d9c4c').e(24, 54, 20, 32, a).e(76, 54, 20, 32, a).e(50, 54, 26, 35, '#ff9f47').p('M28 44L42 48L30 54ZM72 44L58 48L70 54Z', INK).p('M28 64L38 68L44 64L50 69L56 64L62 68L72 64Q64 82 50 82Q36 82 28 64Z', INK); }],
  krathong: ['thing', .95, ['#6fae57', '#ff8fc0'], (g, a, b) => { g.l('M50 42V16', '#ffcf7d', 5).p('M50 2Q57 11 50 16Q43 11 50 2Z', '#ffb02e').l('M36 46L30 20M64 46L70 20', '#a8743f', 2.4).c(30, 19, 2.6, '#ff6b3d').c(70, 19, 2.6, '#ff6b3d'); for (let i = 0; i < 7; i++) g.at(50, 62, -Math.PI + .35 + i * (Math.PI - .7) / 6, 1, g => g.p('M8 0C16 -11 32 -9 40 0C32 9 16 11 8 0Z', i % 2 ? b : '#ffc2de')); for (let i = 0; i < 6; i++) g.p(`M${8 + i * 14} 62L${15 + i * 14} 48L${22 + i * 14} 62Z`, '#8cc873'); g.p('M6 60H94Q88 86 50 86Q12 86 6 60Z', a).l('M4 90Q14 84 24 90T44 90T64 90T84 90T97 88', '#7cc6f2', 3.4); }],
  lantern: ['thing', 1, ['#e23a3a', '#ffcf3f'], (g, a, b) => g.l('M50 2V14M50 76V96M44 80V94M56 80V94', b, 3).e(50, 45, 38, 28, a).l('M50 17V73M34 20Q22 45 34 70M66 20Q78 45 66 70', '#b32525', 2.4).r(36, 12, 28, 8, 3, b).r(36, 70, 28, 8, 3, b)],
  gradcap: ['thing', .8, ['#35405e'], (g, a) => g.p('M24 38V58Q50 74 76 58V38Z', a).p('M50 8L97 30L50 52L3 30Z', '#4a5880').l('M50 30L86 38V58', '#ffcf3f', 3.4).p('M82 56H90L92 72H80Z', '#ffcf3f')],
  letter: ['thing', .75, ['#fff4e4', '#ff7a94'], (g, a, b) => g.r(4, 6, 92, 62, 6, a, '#dcc4a4', 2.5).l('M6 10L50 44L94 10', '#dcc4a4', 2.5).at(37, 27, 0, .26, g => g.p(HEART, b))],
  music: ['thing', 1, ['#6a5af0'], (g, a) => g.l('M34 74V20L80 10V64', a, 7).p('M34 20L80 10V24L34 34Z', a).e(24, 76, 14, 10, a, -.3).e(70, 66, 14, 10, a, -.3)],
  book: ['thing', .8, ['#7db8f5'], (g, a) => g.p('M50 18Q28 4 4 12V68Q28 62 50 74Q72 62 96 68V12Q72 4 50 18Z', a).p('M50 20Q30 8 10 15V61Q30 57 50 67Q70 57 90 61V15Q70 8 50 20Z', '#fff').l('M50 20V67M18 26Q30 22 42 28M18 38Q30 34 42 40M58 28Q70 22 82 26M58 40Q70 34 82 38', '#c7d6e6', 2.6)],
  glasses: ['thing', .4, ['#2f2b35'], (g, a) => g.l('M2 12L10 8M98 12L90 8M42 14Q50 8 58 14', a, 5).p('M8 6H42Q46 36 26 36Q8 36 8 6ZM58 6H92Q92 36 74 36Q54 36 58 6Z', a).l('M16 12L24 24M66 12L74 24', '#fff7', 4)],

  // washi tape
  tape: ['tape', .24, ['#ffe08acc'], (g, a) => tape(g, a, () => { })],
  tapestripe: ['tape', .24, ['#ffb3c8', '#fff'], (g, a, b) => tape(g, a, g => { for (let i = -2; i < 12; i++) g.l(`M${i * 10} 26L${i * 10 + 12} -2`, b, 4); })],
  tapedot: ['tape', .24, ['#9ed8cd', '#fff'], (g, a, b) => tape(g, a, g => { for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) g.c(i * 10 + (j % 2 ? 5 : 0), 4 + j * 8, 2.1, b); })],
  tapegrid: ['tape', .24, ['#fff6e6', '#ff8a6b'], (g, a, b) => tape(g, a, g => { for (let i = 0; i < 17; i++) g.l(`M${i * 6} 0V24`, b, 1); for (let j = 0; j < 5; j++) g.l(`M0 ${j * 6}H100`, b, 1); })],
  tapeheart: ['tape', .24, ['#d6c8ff', '#7d62e0'], (g, a, b) => tape(g, a, g => { for (let i = 0; i < 7; i++) g.at(4 + i * 14, 7, 0, .1, g => g.p(HEART, b)); })],
  tapecheck: ['tape', .24, ['#ffffff', '#34303a'], (g, a, b) => tape(g, a, g => { for (let i = 0; i < 17; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.p(`M${i * 6} ${j * 6}h6v6h-6Z`, b); })],
  tapeflower: ['tape', .24, ['#cfe8b9', '#fff'], (g, a, b) => tape(g, a, g => { for (let i = 0; i < 7; i++) flower(g, 8 + i * 14, 12, 6.5, 5, b, '#ffc52e', .5); })],
  clip: ['tape', 1, ['#7a8aa3'], (g, a) => g.l('M62 26V70Q62 84 50 84Q38 84 38 70V22Q38 8 52 8Q68 8 68 24V74Q68 94 50 94Q30 94 30 74V34', a, 5)],
  pushpin: ['tape', 1, ['#ee5b5b'], (g, a) => g.l('M50 60V96', '#8d98a8', 4).p('M32 10H68L64 20L68 42Q80 48 80 60H20Q20 48 32 42L36 20Z', a).l('M42 22L40 42', '#fff8', 5)],
  note: ['tape', 1, ['#fff0a3'], (g, a) => g.p('M6 6H94V74L74 94H6Z', a).p('M94 74L74 94V74Z', '#e6cf6a').l('M20 28H78M20 44H78M20 60H60', '#0002', 2.4)],

  // doodles
  arrow: ['doodle', .7, ['#35303a'], (g, a) => g.l('M6 58Q36 4 88 34M88 34L70 14M88 34L64 46', a, 5)],
  arrowloop: ['doodle', .8, ['#ff6b4a'], (g, a) => g.l('M6 60C30 70 62 52 54 28C48 12 30 20 36 36C44 56 72 56 92 34M92 34L74 34M92 34L88 52', a, 4.6)],
  circle: ['doodle', .8, ['#ee4d4d'], (g, a) => g.l('M60 8C26 2 4 20 6 42C8 66 36 76 62 72C88 68 98 50 94 34C88 12 60 4 34 14', a, 4)],
  under: ['doodle', .3, ['#ffb02e'], (g, a) => g.l('M4 12Q50 2 96 8M10 22Q50 14 82 18', a, 5)],
  wavy: ['doodle', .25, ['#5fa8e8'], (g, a) => g.l('M4 12Q12 0 20 12T36 12T52 12T68 12T84 12T97 10', a, 5)],
  rays: ['doodle', .7, ['#ffb02e'], (g, a) => g.l('M50 26V5M28 32L16 14M72 32L84 14M14 48L2 40M86 48L98 40', a, 6)],
  squig: ['doodle', .5, ['#ff7a94'], (g, a) => g.l('M4 40L18 10L30 40L44 10L56 40L70 10L82 40L95 12', a, 5)],
  spiral: ['doodle', 1, ['#6a5af0'], (g, a) => g.l('M50 52C46 46 56 42 60 50C64 62 46 70 38 58C28 42 48 26 64 36C84 48 74 82 48 82C20 82 10 50 26 30C40 12 70 10 86 26', a, 4.6)],
  xoxo: ['doodle', .35, ['#ff5c7a'], (g, a) => g.l('M4 6L22 28M22 6L4 28M54 6L72 28M72 6L54 28', a, 4.6).c(38, 17, 10, null, a, 4.6).c(87, 17, 10, null, a, 4.6)],
  brackets: ['doodle', .8, ['#35303a'], (g, a) => g.l('M4 22V4H22M78 4H96V22M96 58V76H78M22 76H4V58', a, 4)],
  flowerline: ['doodle', 1, ['#ff8a3d'], (g, a) => { for (let i = 0; i < 6; i++) g.at(50, 50, i * TAU / 6, 1, g => g.l('M11 -4C22 -20 44 -14 42 0C44 14 22 20 11 4', a, 4)); g.c(50, 50, 9, null, a, 4); }],
  smile: ['doodle', 1, ['#ffd23f'], (g, a) => g.c(50, 50, 44, a, INK, 4).e(36, 40, 4, 8, INK).e(64, 40, 4, 8, INK).l('M24 58Q50 88 76 58', INK, 4.6)],

  // words
  wlove: ['word', .4, ['#ff5c7a', '#ffffff'], (g, a, b) => badge(g, 'LOVE', a, b)],
  wcute: ['word', .4, ['#ffd23f', '#3b2a2a'], (g, a, b) => badge(g, 'น่ารัก!', a, b, 20)],
  wbest: ['word', .4, ['#7db8f5', '#ffffff'], (g, a, b) => badge(g, 'BEST DAY', a, b, 17)],
  wtravel: ['word', .4, ['#3f9a7a', '#fff6d6'], (g, a, b) => badge(g, 'ออกเดินทาง', a, b, 15)],
  wyum: ['word', .8, ['#ffffff', '#e8415f'], (g, a, b) => bubble(g, 'อร่อย!', a, b)],
  whello: ['word', .8, ['#e2f3ff', '#2f6fb0'], (g, a, b) => bubble(g, 'สวัสดี', a, b)],
  womg: ['word', .8, ['#ffe066', '#3b2a2a'], (g, a, b) => bubble(g, 'OMG!', a, b, 'Mitr', 24)],
  wmiss: ['word', .8, ['#ffe3ec', '#d9476c'], (g, a, b) => bubble(g, 'คิดถึง', a, b, 'Itim', 25)],
  wwow: ['word', 1, ['#ff6b4a', '#ffffff'], (g, a, b) => g.p(starD(14, 49, 36), a).at(50, 52, -.15, 1, g => g.t('WOW', 0, 0, 25, 'Mitr', b))],
  wnew: ['word', 1, ['#6a5af0', '#ffffff'], (g, a, b) => g.p(starD(18, 48, 41), a).at(50, 52, -.15, 1, g => g.t('ใหม่!', 0, 0, 24, 'Mitr', b))],
  whbd: ['word', .6, ['#ff7a94', '#ffffff'], (g, a, b) => g.t('Happy', 50, 18, 26, 'Pacifico', a, b, 6).t('Birthday', 50, 42, 24, 'Pacifico', a, b, 6)],
  w555: ['word', .5, ['#ff8a3d', '#ffffff'], (g, a, b) => g.at(50, 26, -.08, 1, g => g.t('5555', 0, 0, 38, 'Mitr', a, b, 7))],
  wfighting: ['word', .4, ['#35303a', '#ffe066'], (g, a, b) => badge(g, 'สู้ ๆ นะ', a, b, 20)],
  wthank: ['word', .5, ['#e8415f', '#ffffff'], (g, a, b) => g.t('ขอบคุณนะ', 50, 25, 22, 'Itim', a, b, 6)]
};
function shapeAt(kind, cx, cy, w, h) { const p = new Path2D(); p.addPath(shapePath(kind, w, h), new DOMMatrix([1, 0, 0, 1, cx, cy])); return p; }

const STICKER_CATS = { all: 'ทั้งหมด', heart: 'หัวใจ & วิ้ง', animal: 'สัตว์', food: 'ของกิน', nature: 'ธรรมชาติ', thing: 'ของ & เทศกาล', tape: 'เทป & คลิป', doodle: 'ลายเส้น', word: 'คำพูด' };

/* draw a sticker centred on x,y, `size` wide */
function drawSticker(ctx, id, x, y, size, rot = 0, cols, outline, flip) {
  const s = STICKERS[id]; if (!s) return;
  const a = (cols && cols[0]) || s[2][0], b = (cols && cols[1]) || s[2][1];
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.scale(size / 100 * (flip ? -1 : 1), size / 100); ctx.translate(-50, -50 * s[1]);
  if (outline) {
    ctx.save(); ctx.shadowColor = '#0003'; ctx.shadowBlur = size * .025 * RS; ctx.shadowOffsetY = size * .01 * RS;
    s[3](new Pen(ctx, '#fff'), a, b); ctx.restore();
    ctx.save(); s[3](new Pen(ctx, '#fff'), a, b); ctx.restore();
  }
  s[3](new Pen(ctx), a, b);
  ctx.restore();
}
