'use strict';
/* MEPic – background patterns and frames. All original, drawn in code. */

/* ---------- patterns: [name, colours, draw(ctx, W, H, c, k)]  k = size unit ---------- */
function tile(W, H, s, fn, stagger) {
  for (let j = 0, y = 0; y < H + s; j++, y += s) for (let i = 0, x = stagger && j % 2 ? -s / 2 : 0; x < W + s; i++, x += s) fn(x, y, i, j);
}
const stk = (id, s, sz, cols, st = true) => (x, W, H, c, k) => { const r = rng(5); tile(W, H, s * k, (X, Y, i, j) => drawSticker(x, Array.isArray(id) ? id[(i + j * 2) % id.length] : id, X, Y, sz * k, (r() - .5) * .8, cols ? c.slice(1) : null), st); };
const PATTERNS = {
  dots: ['จุด', ['#f3e4cc', '#c98f5e'], (x, W, H, c, k) => { x.fillStyle = c[1]; tile(W, H, 60 * k, (X, Y) => { x.beginPath(); x.arc(X, Y, 11 * k, 0, TAU); x.fill(); }, true); }],
  gingham: ['สก็อตปิกนิก', ['#fffaf0', '#c98f5e'], (x, W, H, c, k) => { x.fillStyle = c[1]; x.globalAlpha *= .5; const s = 40 * k; for (let i = 0; i * s < W; i += 2) x.fillRect(i * s, 0, s, H); for (let i = 0; i * s < H; i += 2) x.fillRect(0, i * s, W, s); }],
  tartan: ['ทาร์ทันคริสต์มาส', ['#b83a34', '#2f5d43', '#f3dba6'], (x, W, H, c, k) => { const s = 130 * k, a = x.globalAlpha; const go = (n, f) => { for (let i = 0; i * s < n; i++) f(i * s); }; for (const v of [0, 1]) go(v ? H : W, p => { const b = (o, w, col, al) => { x.globalAlpha = a * al; x.fillStyle = col; v ? x.fillRect(0, p + o * k, W, w * k) : x.fillRect(p + o * k, 0, w * k, H); }; b(20, 50, c[1], .62); b(40, 9, '#1b2f26', .5); b(96, 5, c[2], .85); b(106, 5, c[2], .85); }); }],
  candy: ['แคนดี้เคน', ['#fffaf2', '#cf3f3a'], (x, W, H, c, k) => diag(x, W, H, c[1], 34 * k, 34 * k)],
  diag: ['ลายเฉียง', ['#ead6b8', '#f8ecd8'], (x, W, H, c, k) => diag(x, W, H, c[1], 14 * k, 26 * k)],
  stripe: ['ลายทาง', ['#fff7ea', '#d9b48c'], (x, W, H, c, k) => { x.fillStyle = c[1]; for (let i = 0; i * 64 * k < W; i++) x.fillRect(i * 64 * k, 0, 32 * k, H); }],
  check: ['ตารางหมากรุก', ['#fff7ea', '#8a5f41'], (x, W, H, c, k) => { x.fillStyle = c[1]; tile(W, H, 50 * k, (X, Y, i, j) => { if ((i + j) % 2) x.fillRect(X, Y, 50 * k, 50 * k); }); }],
  grid: ['กระดาษกราฟ', ['#fffdf6', '#dfcdb4'], (x, W, H, c, k) => { x.fillStyle = c[1]; for (let i = 1; i * 40 * k < Math.max(W, H); i++) { x.fillRect(i * 40 * k, 0, 2 * k, H); x.fillRect(0, i * 40 * k, W, 2 * k); } }],
  lined: ['กระดาษสมุด', ['#fffdf4', '#b9d3df'], (x, W, H, c, k) => { x.fillStyle = c[1]; for (let i = 1; i * 48 * k < H; i++) x.fillRect(0, i * 48 * k, W, 3 * k); x.fillStyle = '#e79a92'; x.fillRect(90 * k, 0, 3 * k, H); }],
  kraft: ['กระดาษคราฟต์', ['#c9a67c', '#a98258'], (x, W, H, c, k) => { const r = rng(3), a = x.globalAlpha; for (let i = 0; i < 900; i++) { x.globalAlpha = a * (.15 + r() * .35); x.fillStyle = r() > .5 ? c[1] : '#ecd4b0'; x.fillRect(r() * W, r() * H, (2 + r() * 14) * k, 2 * k); } }],
  snow: ['หิมะตก', ['#42614f', '#ffffff'], (x, W, H, c, k) => { const r = rng(8); tile(W, H, 95 * k, (X, Y, i, j) => { const X1 = X + (r() - .5) * 60 * k, Y1 = Y + (r() - .5) * 60 * k; if ((i * 3 + j) % 4 === 0) drawSticker(x, 'snow', X1, Y1, (34 + r() * 20) * k, r(), [c[1]]); else { x.fillStyle = c[1]; x.beginPath(); x.arc(X1, Y1, (4 + r() * 7) * k, 0, TAU); x.fill(); } }, true); }],
  knit: ['สเวตเตอร์', ['#b9433c', '#fff3dc', '#35604a'], (x, W, H, c, k) => { const s = 16 * k, art = ['.x...x...x..', 'x.x.x.x.x.x.', '...x...x...x', '............', '.....x......', '....xxx.....', '...xxxxx....', '..xxxxxxx...', '....xxx.....', '.....x......', '............', 'ooo...ooo...', '...ooo...ooo', '............']; for (let j = 0; j * s < H; j++) for (let i = 0; i * s * 1.1 < W; i++) { const q = art[j % 14][i % 12]; const X = i * s * 1.1, Y = j * s; x.fillStyle = q === 'x' ? c[1] : q === 'o' ? c[2] : '#0000000f'; x.beginPath(); x.moveTo(X, Y - s * .1); x.lineTo(X + s * .55, Y + s * .55); x.lineTo(X + s * 1.1, Y - s * .1); x.lineTo(X + s * 1.1, Y + s * .5); x.lineTo(X + s * .55, Y + s * 1.15); x.lineTo(X, Y + s * .5); x.fill(); } }],
  zig: ['ซิกแซก', ['#f7e8d0', '#c9764a'], (x, W, H, c, k) => { x.strokeStyle = c[1]; x.lineWidth = 12 * k; for (let y = 0; y < H + 60 * k; y += 56 * k) { x.beginPath(); for (let i = 0; i * 30 * k < W + 30 * k; i++) x.lineTo(i * 30 * k, y + (i % 2 ? 24 : 0) * k); x.stroke(); } }],
  wave: ['ลอนคลื่น', ['#efe0c6', '#cda780'], (x, W, H, c, k) => { x.strokeStyle = c[1]; x.lineWidth = 9 * k; for (let y = 0; y < H + 60 * k; y += 46 * k) { x.beginPath(); for (let i = 0; i < W; i += 8 * k) x.lineTo(i, y + Math.sin(i / (28 * k)) * 12 * k); x.stroke(); } }],
  scale: ['เกล็ดปลา', ['#e9d3b4', '#fff6e6'], (x, W, H, c, k) => { x.strokeStyle = c[1]; x.lineWidth = 6 * k; tile(W, H, 70 * k, (X, Y) => { x.beginPath(); x.arc(X, Y, 35 * k, 0, Math.PI); x.stroke(); }, true); }],
  tabby: ['ลายแมวสลิด', ['#b9a185', '#7b634d'], (x, W, H, c, k) => { x.strokeStyle = c[1]; x.lineCap = 'round'; const r = rng(12); tile(W, H, 80 * k, (X, Y) => { x.lineWidth = (10 + r() * 6) * k; x.beginPath(); x.moveTo(X - 34 * k, Y); x.quadraticCurveTo(X, Y + (r() * 34 - 6) * k, X + (24 + r() * 18) * k, Y); x.stroke(); }, true); }],
  terrazzo: ['หินขัด', ['#fbf2e4', '#c9764a', '#8aa083', '#6b4a34', '#e8bd6d'], (x, W, H, c, k) => { const r = rng(21); tile(W, H, 62 * k, (X, Y) => { x.fillStyle = c[1 + (r() * 4 | 0) % (c.length - 1)] || c[1]; x.save(); x.translate(X + r() * 30 * k, Y + r() * 30 * k); x.rotate(r() * 6); const s = (8 + r() * 15) * k; x.beginPath(); x.moveTo(-s, -s * .4); x.lineTo(s * .3, -s * .8); x.lineTo(s, s * .3); x.lineTo(-s * .3, s * .7); x.fill(); x.restore(); }, true); }],
  confetti: ['คอนเฟตติ', ['#fff8ec', '#d9674c', '#e8b04a', '#7fa38b', '#8d6a4e'], (x, W, H, c, k) => { const r = rng(4); tile(W, H, 58 * k, (X, Y) => { x.fillStyle = c[1 + (r() * 4 | 0) % (c.length - 1)] || c[1]; x.save(); x.translate(X + r() * 40 * k, Y + r() * 40 * k); x.rotate(r() * 6); r() > .5 ? x.fillRect(-11 * k, -4 * k, 22 * k, 8 * k) : (x.beginPath(), x.arc(0, 0, 7 * k, 0, TAU), x.fill()); x.restore(); }); }],
  ray: ['แสงกระจาย', ['#f6e2bd', '#eccb95'], (x, W, H, c) => { x.fillStyle = c[1]; const R = W + H; for (let i = 0; i < 14; i++) { const a = i * TAU / 14; x.beginPath(); x.moveTo(W / 2, H / 2); x.lineTo(W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R); x.lineTo(W / 2 + Math.cos(a + TAU / 28) * R, H / 2 + Math.sin(a + TAU / 28) * R); x.fill(); } }],
  hearts: ['หัวใจ', ['#fbe3dc', '#d9776c'], stk('heart', 90, 34, 1)],
  stars: ['ดาว', ['#5a4334', '#f0cd85'], stk(['star', 'sparkle'], 96, 32, 1)],
  paws: ['รอยเท้า', ['#f3e3cb', '#b98a62'], stk('paw', 105, 46, 1)],
  leaves: ['ใบไม้', ['#f5ecd9', '#8a9a6b', '#6f7f53'], stk('leaf', 105, 48, 1)],
  daisies: ['เดซี่', ['#cbb794', '#ffffff', '#e8a93c'], stk('daisy', 105, 56, 1)],
  mascots: ['หมี & สลิด', ['#f4e4cb'], stk(['bearpeek', 'tabbypeek'], 150, 84)],
  gingers: ['ขนมปังขิง', ['#f1dfc2'], stk(['ginger', 'cane', 'snow'], 125, 66)],
  xmasmix: ['คริสต์มาส', ['#fbf1de'], stk(['bauble', 'holly', 'stocking', 'bell', 'xtree2'], 130, 66)],
  bows: ['โบว์', ['#f6e2d8', '#b5655a', '#8f4a41'], stk('bow', 120, 60, 1)],
  berries: ['สตรอว์เบอร์รี', ['#fdeee2'], stk('strawberry', 110, 50)],
  thai: ['ดอกไทย', ['#7d2f2a', '#d6a144', '#f3d99b'], stk('thaiflower', 105, 74, 1)]
};
function diag(x, W, H, col, w, gap) {
  x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'butt'; x.beginPath();
  for (let i = -H - w; i < W + H; i += (w + gap) * 1.414) { x.moveTo(i, H + w); x.lineTo(i + H + 2 * w, -w); }
  x.stroke();
}
function drawPattern(x, W, H, id, cols) {
  const p = PATTERNS[id], c = p[1].map((d, i) => (cols && cols[i]) || d);
  x.save(); x.fillStyle = c[0]; x.fillRect(0, 0, W, H); p[2](x, W, H, c, Math.min(W, H) / 1000); x.restore();
}
function drawBg(x, W, H, bg, blurSrc) {
  if (bg.k === 'pat') return drawPattern(x, W, H, bg.id, bg.c);
  if (bg.k === 'grad') {
    const a = (bg.a == null ? 135 : bg.a) * Math.PI / 180, l = (Math.abs(Math.cos(a)) * W + Math.abs(Math.sin(a)) * H) / 2;
    const g = x.createLinearGradient(W / 2 - Math.cos(a) * l, H / 2 - Math.sin(a) * l, W / 2 + Math.cos(a) * l, H / 2 + Math.sin(a) * l);
    bg.c.forEach((c, i) => g.addColorStop(i / (bg.c.length - 1), c)); x.fillStyle = g; x.fillRect(0, 0, W, H); return;
  }
  if (bg.k === 'blur' && blurSrc) {
    const t = document.createElement('canvas'); t.width = t.height = 20;
    const c = t.getContext('2d'); c.drawImage(blurSrc, 0, 0, 20, 20);
    const t2 = document.createElement('canvas'); t2.width = t2.height = 200;
    const c2 = t2.getContext('2d'); c2.imageSmoothingQuality = 'high'; c2.drawImage(t, 1, 1, 18, 18, 0, 0, 200, 200);
    x.imageSmoothingQuality = 'high'; x.drawImage(t2, 0, 0, W, H); x.fillStyle = '#fff2'; x.fillRect(0, 0, W, H); return;
  }
  x.fillStyle = (bg.c && bg.c[0]) || '#f4e4cb'; x.fillRect(0, 0, W, H);
}

/* ---------- frames ---------- */
class FrameKit {
  constructor(x, W, H, c, pad) {
    const u = Math.min(W, H) / 100;
    Object.assign(this, { x, W, H, c, u, g: new Pen(x), i: { x: pad[3] * u, y: pad[0] * u, w: W - (pad[1] + pad[3]) * u, h: H - (pad[0] + pad[2]) * u } });
  }
  // fill everything outside the photo window. fill = colour | [patternId, colours]
  band(fill, rad = 0, shape = 'rect', line, lw = 1) {
    const { x, W, H, i, u } = this, p = new Path2D(); p.rect(-2, -2, W + 4, H + 4);
    const win = new Path2D();
    win.addPath(shape === 'rect' ? shapePath('rect', i.w, i.h, rad * u) : shapePath(shape, i.w, i.h, rad * u), new DOMMatrix([1, 0, 0, 1, i.x + i.w / 2, i.y + i.h / 2]));
    p.addPath(win);
    x.save(); x.clip(p, 'evenodd');
    if (Array.isArray(fill)) drawPattern(x, W, H, fill[0], fill[1]); else { x.fillStyle = fill; x.fillRect(0, 0, W, H); }
    x.restore();
    if (line) { x.strokeStyle = line; x.lineWidth = lw * u; x.stroke(win); }
    return this;
  }
  st(id, X, Y, s, rot, cols, out) { drawSticker(this.x, id, X, Y, s * this.u, rot || 0, cols, out); return this; }
  // positions in units from an edge: l/r/t/b anchored
  at(id, ax, ay, dx, dy, s, rot, cols, out) { return this.st(id, this.W * ax + dx * this.u, this.H * ay + dy * this.u, s, rot, cols, out); }
  box(inset, col, lw, rad = 0, dash) {
    const { x, W, H, u } = this, q = inset * u; x.save(); x.strokeStyle = col; x.lineWidth = lw * u; if (dash) { x.setLineDash(dash.map(d => d * u)); x.lineCap = 'round'; }
    const p = new Path2D(); p.addPath(shapePath('rect', W - 2 * q, H - 2 * q, rad * u), new DOMMatrix([1, 0, 0, 1, W / 2, H / 2])); x.stroke(p); x.restore(); return this;
  }
  ring(inset, step, fn) {
    const { W, H, u } = this, q = inset * u, w = W - 2 * q, h = H - 2 * q, nx = Math.max(1, Math.round(w / (step * u))), ny = Math.max(1, Math.round(h / (step * u))); let n = 0;
    for (let i = 0; i < nx; i++) fn(q + w * i / nx, q, 0, n++, i === 0);
    for (let i = 0; i < ny; i++) fn(W - q, q + h * i / ny, Math.PI / 2, n++, i === 0);
    for (let i = 0; i < nx; i++) fn(W - q - w * i / nx, H - q, Math.PI, n++, i === 0);
    for (let i = 0; i < ny; i++) fn(q, H - q - h * i / ny, -Math.PI / 2, n++, i === 0);
    return this;
  }
  around(ids, inset, step, size, jit = .5, cols, out) { const r = rng(7); return this.ring(inset, step, (X, Y, a, n) => this.st(ids[n % ids.length], X, Y, size, (r() - .5) * jit, cols, out)); }
  corners(fn) { const { x, W, H, u } = this; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { x.save(); x.translate(a * W, b * H); x.scale(a ? -u : u, b ? -u : u); fn(this.g, a, b); x.restore(); } return this; }
  txt(s, X, Y, size, font, fill, o = {}) { const { x, u } = this; x.save(); x.translate(X, Y); x.rotate(o.rot || 0); let z = size * u; if (o.max) { x.font = `${z}px "${font}"`; const m = x.measureText(s).width; if (m > o.max) z *= o.max / m; } this.g.t(s, 0, 0, z, font, fill, o.st, (o.sw || 0) * u); x.restore(); return this; }
  // caption centred in bottom band
  foot(s, size, font, fill, o = {}) { const { W, H, i } = this; return this.txt(s, W * (o.x || .5), (i.y + i.h + H) / 2 + (o.dy || 0) * this.u, size, font, fill, { max: W * .84, ...o }); }
  lights(y, sag, cols, wire = '#4b3a2c', rows = 1) {
    const { x, W, u } = this;
    for (let q = 0; q < rows; q++) {
      const n = Math.max(2, Math.round(W / (34 * u))), w = W / n, Y = (y + q * 9) * u; let c = q;
      x.strokeStyle = wire; x.lineWidth = .55 * u; x.beginPath(); x.moveTo(0, Y);
      for (let i = 0; i < n; i++) x.quadraticCurveTo(i * w + w / 2, Y + sag * 2 * u, i * w + w, Y); x.stroke();
      for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
        const t = (j + .5) / 5, X = i * w + w * t, B = Y + 4 * t * (1 - t) * sag * u, col = cols[c++ % cols.length];
        x.save(); x.shadowColor = col; x.shadowBlur = 2.6 * u * RS; x.fillStyle = col; x.beginPath(); x.ellipse(X, B + 2.6 * u, 1.35 * u, 2.1 * u, 0, 0, TAU); x.fill(); x.restore();
        x.fillStyle = wire; x.fillRect(X - .7 * u, B - .1 * u, 1.4 * u, 1.2 * u);
      }
    } return this;
  }
  bunting(y, cols, sag = 5, sz = 8) {
    const { x, W, u } = this, n = Math.round(W / (sz * 1.15 * u)); x.strokeStyle = '#8a6a50'; x.lineWidth = .5 * u; x.beginPath(); x.moveTo(0, y * u); x.quadraticCurveTo(W / 2, (y + sag * 2) * u, W, y * u); x.stroke();
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, X = W * t, Y = (y + 4 * t * (1 - t) * sag) * u, s = sz * u / 2; x.fillStyle = cols[i % cols.length]; x.beginPath(); x.moveTo(X - s, Y); x.lineTo(X + s, Y); x.lineTo(X, Y + s * 2.2); x.fill(); } return this;
  }
  hill(h, col, amp = 3, waves = 1.5, ph = 0) { const { x, W, H, u } = this; x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 60; i++) x.lineTo(W * i / 60, H - (h + Math.sin(i / 60 * TAU * waves + ph) * amp) * u); x.lineTo(W, H); x.fill(); return this; }
  bumps(col, r, inset = 0) { const { x, u } = this; x.fillStyle = col; return this.ring(inset, r * 1.7, (X, Y) => { x.beginPath(); x.arc(X, Y, r * u, 0, TAU); x.fill(); }); }
  sprinkle(cols, n, inset, kind = 'dot', size = 1.4) {
    const { x, W, H, u } = this, r = rng(11), q = inset * u; for (let i = 0; i < n; i++) {
      let X = r() * W, Y = r() * H; const s = Math.floor(r() * 4); if (s === 0) Y = r() * q; if (s === 1) Y = H - r() * q; if (s === 2) X = r() * q; if (s === 3) X = W - r() * q;
      const z = size * (.5 + r()) * u; x.fillStyle = cols[i % cols.length];
      if (kind === 'dot') { x.beginPath(); x.arc(X, Y, z, 0, TAU); x.fill(); } else if (kind === 'bit') { x.save(); x.translate(X, Y); x.rotate(r() * 6); x.fillRect(-z, -z * .4, z * 2, z * .8); x.restore(); } else drawSticker(x, kind, X, Y, z * 4, r() - .5, [cols[i % cols.length]]);
    } return this;
  }
  perforate(col, r = 1.5) { const { x, u } = this; x.save(); x.fillStyle = col; this.ring(0, r * 3, (X, Y) => { x.beginPath(); x.arc(X, Y, r * u, 0, TAU); x.fill(); }); x.restore(); return this; }
}
const XM = ['#d9483f', '#f2bf4f', '#5f9a6a', '#fbeeda', '#e08a4a'];
const FRAMES = {};
const fr = (id, name, cat, c, pad, draw) => { FRAMES[id] = { name, cat, c, pad: typeof pad === 'number' ? [pad, pad, pad, pad] : pad, draw }; };
const FRAME_CATS = { all: 'ทั้งหมด', xmas: 'คริสต์มาส', ny: 'ปีใหม่', cny: 'ตรุษจีน', val: 'วาเลนไทน์', song: 'สงกรานต์', loy: 'ลอยกระทง', hal: 'ฮาโลวีน', bday: 'วันเกิด', day: 'วันพิเศษ', pet: 'น้องหมี & น้องสลิด', cute: 'น่ารัก', plain: 'เรียบ', retro: 'เรโทร' };

// Christmas
fr('x_duo', 'หมีสลิดหิมะ', 'xmas', ['#ffffff'], 0, F => F.sprinkle(['#ffffffe0'], 60, 40, 'dot', .9).hill(13, '#e6eef0', 3, 1.5, 2).hill(9, F.c[0], 2.4, 2).at('bearsanta', 0, 1, 15, -17, 23).at('tabbydeer', 1, 1, -15, -17, 23).at('xtree2', 0, 1, 33, -14, 12).at('gift', 1, 1, -32, -10, 9, 0, ['#c9483f', '#f4e0b0']));
fr('x_peek', 'แอบมองวันคริสต์มาส', 'xmas', ['#8a5a3c', '#fbeeda'], [20, 6, 6, 6], F => F.band(F.c[0], 5, 'rect', F.c[1], 1).at('bearpeekx', .3, 0, 0, 13, 25).at('tabbypeekx', .7, 0, 0, 13, 25).at('holly', .5, 0, 0, 15, 11).sprinkle([F.c[1]], 34, 5, 'dot', .6));
fr('x_candy', 'แคนดี้เคน', 'xmas', ['#fffaf2', '#cf3f3a'], 7, F => F.band(['candy', F.c], 4, 'rect', '#fffaf2', 1.4).at('bow', .5, 0, 0, 8, 24, 0, ['#3f7d55', '#2f6040']));
fr('x_tartan', 'ทาร์ทัน', 'xmas', ['#b83a34', '#2f5d43', '#f3dba6'], 9, F => F.band(['tartan', F.c], 0, 'rect', '#f3dba6', .9).at('holly', 0, 0, 10, 9, 20, -.5).at('holly', 1, 1, -10, -9, 20, 2.7));
fr('x_garland', 'พวงมาลัยสน', 'xmas', ['#4c7a55', '#6aa06d'], 6, F => { F.ring(3.4, 3.6, (X, Y, a, n) => { for (const d of [.7, -.7, 0]) { const { x, u } = F; x.save(); x.translate(X, Y); x.rotate(a + d); x.fillStyle = n % 2 ? F.c[0] : F.c[1]; x.beginPath(); x.ellipse(0, 0, 5 * u, 1.5 * u, 0, 0, TAU); x.fill(); x.restore(); } }).ring(3.6, 13, (X, Y, a, n) => F.st(['bauble', 'baublegr', 'star', 'cane'][n % 4], X, Y, 7, n % 2 ? .3 : -.3)); F.at('bow', .5, 0, 0, 8, 22, 0, ['#cf3f3a', '#a52e2b']); });
fr('x_lights', 'ไฟกะพริบ', 'xmas', ['#4b3a2c'], 0, F => F.lights(1.5, 6, XM, F.c[0], 2));
fr('x_lightbox', 'กรอบไฟประดับ', 'xmas', ['#5a3f2e'], 8, F => { F.band(F.c[0], 3); F.box(4, '#2f2018', .5, 3); F.ring(4, 7, (X, Y, a, n) => { const { x, u } = F, c = XM[n % 5]; x.save(); x.translate(X, Y); x.rotate(a + (n % 2 ? .3 : -.3)); x.shadowColor = c; x.shadowBlur = 4 * u * RS; x.fillStyle = c; x.beginPath(); x.ellipse(0, 1.6 * u, 1.3 * u, 2.1 * u, 0, 0, TAU); x.fill(); x.restore(); }); });
fr('x_knit', 'สเวตเตอร์ถัก', 'xmas', ['#b9433c', '#fff3dc', '#35604a'], 11, F => F.band(['knit', F.c], 3, 'rect', '#fff3dc', 1.2));
fr('x_ginger', 'ขนมปังขิง', 'xmas', ['#6f452c', '#fff8ea'], 11, F => { F.band(F.c[0], 5, 'rect', F.c[1], 1.1).box(1.8, F.c[1], .8, 4, [.1, 2.2]); F.around(['ginger', 'heart', 'cane', 'star', 'snow'], 6, 17, 9.5, .6); });
fr('x_wreath', 'หน้าต่างพวงหรีด', 'xmas', ['#fbeeda', '#4c8a5a'], 12, F => { const { x, u, i } = F; const s = Math.min(i.w, i.h); F.i = { x: (F.W - s) / 2, y: (F.H - s) / 2, w: s, h: s }; F.band(F.c[0], 0, 'circle'); const R = s / 2 + 1 * u; for (let k = 0; k < 44; k++) { const t = k / 44 * TAU; x.save(); x.translate(F.W / 2 + Math.cos(t) * R, F.H / 2 + Math.sin(t) * R); x.rotate(t + (k % 2 ? 1 : 2.2)); x.fillStyle = k % 2 ? F.c[1] : '#6aa873'; x.beginPath(); x.ellipse(0, 0, 8 * u, 2.7 * u, 0, 0, TAU); x.fill(); x.restore(); } for (let k = 0; k < 12; k++) { const t = k / 12 * TAU + .2; F.st(k % 3 ? 'bauble' : 'star', F.W / 2 + Math.cos(t) * R, F.H / 2 + Math.sin(t) * R, 6, 0, k % 2 ? ['#d9483f'] : ['#f2bf4f', '#fff']); } F.st('bow', F.W / 2, F.H / 2 + R, 24, 0, ['#cf3f3a', '#a52e2b']); });
fr('x_globe', 'ลูกแก้วหิมะ', 'xmas', ['#6d8573', '#8a5a3c'], [7, 14, 21, 14], F => { const { x, u, i } = F, s = Math.min(i.w, i.h); F.i = { x: (F.W - s) / 2, y: i.y + (i.h - s) / 2, w: s, h: s }; F.band(['snow', [F.c[0], '#ffffffb0']], 0, 'circle', '#fff', 1.6); const cx = F.W / 2, b = F.i.y + s; F.g.at(cx, b - 5 * u, 0, u, g => g.p('M-29 0H29L35 19Q0 24 -35 19Z', F.c[1]).p('M-32 10L32 10L33.5 14.5H-33.5Z', '#f4cf72')); x.save(); x.globalAlpha = .75; x.strokeStyle = '#fff'; x.lineWidth = 1.8 * u; x.lineCap = 'round'; x.beginPath(); x.arc(cx, F.i.y + s / 2, s / 2 - 5 * u, 3.5, 4.2); x.stroke(); x.restore(); F.st('bearsanta', cx - s * .44, b + 1 * u, 17).st('tabbysanta', cx + s * .44, b + 1 * u, 17); });
fr('x_polaroid', 'โพลารอยด์ซานต้า', 'xmas', ['#fffaf0', '#c9483f'], [6, 6, 19, 6], F => F.band(F.c[0], .6).foot('Merry Christmas', 9, 'Pacifico', F.c[1]).at('santahat', 0, 0, 10, 8, 25, -.5).at('holly', 1, 1, -10, -10, 12, .2));
fr('x_night', 'คืนหิมะในป่าสน', 'xmas', ['#34473f', '#fff8ea'], [6, 6, 17, 6], F => { F.band(F.c[0], 4).sprinkle([F.c[1]], 90, 9, 'dot', .5).hill(8, F.c[1], 2, 1.5); for (let k = 0; k < 9; k++) F.at('xtree2', (k + .5) / 9, 1, 0, -10 - (k * 7 % 5), 9 + (k * 5 % 4), 0, [k % 2 ? '#5b7f5f' : '#80996d']); F.at('moon', 1, 0, -11, 11, 13); });
fr('x_gold', 'ทองหรูคืนคริสต์มาส', 'xmas', ['#3f2d23', '#d9ab57'], [8, 8, 17, 8], F => F.band(F.c[0], 0, 'rect', F.c[1], .6).box(2.4, F.c[1], .5).box(3.8, F.c[1], .25).foot('Merry Christmas', 8, 'Pacifico', F.c[1], { dy: -2 }).corners(g => g.at(5, 5, 0, .13, g => g.at(-50, -50, 0, 1, g => g.p(SPARK, F.c[1])))));
fr('x_stocking', 'ถุงเท้าของขวัญ', 'xmas', ['#c9483f', '#fff3dc'], [18, 4, 4, 4], F => { F.band(F.c[1], 3, 'rect', F.c[0], .8); const n = Math.max(4, Math.round(F.W / (17 * F.u))); F.x.strokeStyle = '#8a5a3c'; F.x.lineWidth = .6 * F.u; F.x.beginPath(); F.x.moveTo(0, 3 * F.u); F.x.lineTo(F.W, 3 * F.u); F.x.stroke(); for (let k = 0; k < n; k++) F.at(k % 2 ? 'stocking' : ['cane', 'bauble', 'bell'][(k >> 1) % 3], (k + .5) / n, 0, 0, 10.5, 12.5, k % 2 ? .1 : -.1, k % 4 === 1 ? ['#5c7f5f'] : null); });
fr('x_mail', 'จดหมายถึงซานต้า', 'xmas', ['#fff6e4', '#c9483f', '#4c7a55'], [7, 7, 15, 7], F => { F.band(F.c[0], 1); F.ring(1.3, 6, (X, Y, a, n, first) => { if (first) return; const { x, u } = F; x.save(); x.translate(X, Y); x.rotate(a); x.transform(1, 0, -.6, 1, 0, 0); x.fillStyle = n % 2 ? F.c[1] : F.c[2]; x.fillRect(-1.6 * u, -1.3 * u, 3.2 * u, 2.6 * u); x.restore(); }); F.foot('ถึง คุณลุงซานต้า', 6, 'Itim', '#6b4a34', { x: .4, dy: -1 }).at('santa', 1, 1, -12, -12, 15, .12, null, true); });
fr('x_deer', 'กรอบกวางเรนเดียร์', 'xmas', ['#a8764b', '#7a4e2c'], [24, 8, 8, 8], F => { F.band('#f4e4cb', 12, 'rect'); const { W, u, i } = F; F.at('antler', .5, 0, 0, 14, 33, 0, [F.c[1]]); F.g.e(i.x + 9 * u, i.y - 1 * u, 10 * u, 5 * u, F.c[0], -.5).e(W - i.x - 9 * u, i.y - 1 * u, 10 * u, 5 * u, F.c[0], .5); F.band('#0000', 12, 'rect', F.c[0], 4); F.at('rudolph', 0, 1, 11, -11, 16, -.15, null, true).at('tabbydeer', 1, 1, -11, -12, 16, .1); });
fr('x_booth', 'ตู้ถ่ายรูปคริสต์มาส', 'xmas', ['#c9483f', '#fff3dc'], [5, 5, 31, 5], F => F.band(F.c[0], 2).foot('Merry Christmas', 9.5, 'Pacifico', F.c[1], { dy: 9.7 }).at('duoxmas', .5, 1, 0, -22.4, 16.5).sprinkle([F.c[1]], 40, 5, 'dot', .55));
fr('x_boothg', 'ตู้ถ่ายรูปป่าสน', 'xmas', ['#4a6b52', '#f6e6c6'], [5, 5, 31, 5], F => F.band(F.c[0], 2).foot('holly jolly days', 8, 'Caveat', F.c[1], { dy: 9.7 }).at('beartree', .5, 1, -16, -21, 15).at('tabbygift', .5, 1, 16, -21, 15).at('xtree2', .5, 1, 0, -21, 12).sprinkle([F.c[1]], 40, 5, 'dot', .5));
fr('x_boothb', 'ตู้ถ่ายรูปโกโก้', 'xmas', ['#e9d4b4', '#7a4f35'], [5, 5, 31, 5], F => F.band(['gingham', ['#f3e4cb', '#d9b98f']], 2, 'rect', F.c[1], .6).foot('อบอุ่นหัวใจ ใส่โกโก้', 6.5, 'Itim', F.c[1], { dy: 9.7 }).at('bearcafe', .5, 1, -11, -21, 16).at('tabbycafe', .5, 1, 11, -21, 16).at('cocoa', 0, 1, 11, -9, 10).at('ginger', 1, 1, -11, -9, 9, .2));
fr('x_window', 'หน้าต่างวันหิมะ', 'xmas', ['#8a5a3c', '#ffffff'], 6, F => { const { x, W, H, u } = F; F.band(F.c[0], 1); x.fillStyle = F.c[0]; x.fillRect(W / 2 - 1.2 * u, 0, 2.4 * u, H); x.fillRect(0, H / 2 - 1.2 * u, W, 2.4 * u); F.corners((g, a, b) => { if (b) g.p('M5 5V22C10 16 16 13 24 12C32 11 38 7 42 5Z', F.c[1]); }); F.hill(4, F.c[1], 1, 2).at('wreath', .5, .5, 0, 0, 25); });
fr('x_corner', 'มุมต้นฮอลลี่', 'xmas', ['#fffaf0', '#4c8a5a'], 5, F => F.band(F.c[0], 0).box(4.4, F.c[1], .4).corners(g => { leafy(g, F.c[1]); }));
fr('x_cookie', 'ถาดคุกกี้', 'xmas', ['#f4e4cb', '#d9b98f'], 13, F => F.band(['dots', F.c], 6, 'rect', '#fff', 1.2).around(['ginger', 'cocoa', 'bearpeekx', 'cane', 'bell', 'tabbypeekx', 'stocking'], 6.6, 18, 11, .4, null, true));
fr('x_hats', 'แก๊งหมวกแดง', 'xmas', ['#5b7a60', '#fff3dc'], [6, 5, 19, 5], F => { F.band(F.c[0], 4, 'rect', F.c[1], .8); const n = Math.max(3, Math.round(F.W / (23 * F.u))); for (let k = 0; k < n; k++) F.at(k % 2 ? 'tabbypeekx' : 'bearpeekx', (k + .5) / n, 1, 0, -6.6, 21); });
function leafy(g, col) { g.at(7, 7, .78, .22, g => g.at(-50, -38, 0, 1, g => STICKERS.holly[3](g, col))); g.at(17, 5, -.1, .3, g => leaf(g, 0, 0, 0, 1, col, '#2f6640')).at(5, 17, 1.67, .3, g => leaf(g, 0, 0, 0, 1, col, '#2f6640')).c(15, 4, 1.4, '#d63d3d').c(4, 15, 1.4, '#d63d3d').c(9, 9, 2.2, '#d63d3d').c(12.4, 9.4, 1.8, '#d63d3d').c(9.4, 12.4, 1.8, '#d63d3d'); }

// New Year
fr('n_firework', 'พลุปีใหม่', 'ny', ['#3a2c33', '#f0c65a'], [6, 6, 20, 6], F => F.band(F.c[0], 3).foot('Happy New Year', 9, 'Pacifico', F.c[1]).at('firework', 0, 0, 13, 13, 22).at('firework', 1, 0, -14, 16, 26, .2, ['#e88a6a', '#fff3dc']).at('firework', 1, 1, -10, -20, 15, .1, ['#9ec4a4', F.c[1]]).sprinkle([F.c[1], '#fff'], 60, 8, 'dot', .5));
fr('n_2027', '2027 ตัวใหญ่', 'ny', ['#b5653f', '#fff3dc'], [6, 6, 30, 6], F => F.band(F.c[0], 2).foot('2027', 28, 'Mitr', F.c[1]).at('bearparty', 0, 1, 11, -13, 16).at('tabbyparty', 1, 1, -11, -13, 16));
fr('n_2570', 'สวัสดีปีใหม่ ๒๕๗๐', 'ny', ['#f4e4cb', '#a5482f'], [7, 7, 21, 7], F => F.band(F.c[0], 0, 'rect', '#cf9a45', .7).box(2.5, '#cf9a45', .4).foot('สวัสดีปีใหม่ ๒๕๗๐', 8, 'Charm', F.c[1], { dy: -1 }).corners(g => g.at(7, 7, 0, .13, g => g.at(-50, -50, 0, 1, g => STICKERS.thaiflower[3](g, '#c08a2e', '#f7e3ae')))));
fr('n_confetti', 'คอนเฟตติทอง', 'ny', ['#d9a441', '#f3d99b', '#b5653f'], 0, F => F.sprinkle([...F.c, '#fff'], 150, 22, 'bit', 1.3).at('popper', 0, 1, 11, -11, 20).at('popper', 1, 1, -11, -11, 20, -1.55));
fr('n_party', 'เคาต์ดาวน์ปาร์ตี้', 'ny', ['#4f3b30', '#f0c65a'], [8, 5, 31, 5], F => F.band(F.c[0], 2).lights(1, 3, ['#f0c65a', '#fbeeda'], '#2f2018').foot('3 · 2 · 1 · เฮ!', 10, 'Mitr', F.c[1], { dy: 9.7 }).at('duoparty', .5, 1, 0, -22.4, 16.5).at('bottle', 0, 1, 10, -12, 10, -.2).at('firework', 1, 1, -12, -12, 14));
fr('n_ticket', 'ตั๋วสู่ปีใหม่', 'ny', ['#e6b663', '#5a3a28'], [13, 8, 13, 8], F => { F.band(F.c[0], 2).box(2, F.c[1], .4, 2).txt('ADMIT ONE · YEAR 2027', F.W / 2, 7.4 * F.u, 5, 'Bebas Neue', F.c[1], { max: F.W * .8 }).foot('เดินทางสู่ปีที่ดีกว่าเดิม', 5, 'Itim', F.c[1], { dy: -.6 }).perforate('#fffaf0', 1.6); });
fr('n_booth', 'ตู้ถ่ายรูปปีใหม่', 'ny', ['#7a4f35', '#f4cf72'], [5, 5, 31, 5], F => F.band(F.c[0], 2).foot('HAPPY 2027', 11, 'Bebas Neue', F.c[1], { dy: 9.7 }).at('bearparty', .5, 1, -12, -21, 15).at('tabbyparty', .5, 1, 12, -21, 15).sprinkle([F.c[1], '#fbeeda', '#d9674c'], 60, 5, 'bit', .7));

// Chinese New Year
fr('c_cloud', 'มงคลแดงทอง', 'cny', ['#b22f2a', '#f0c65a'], 9, F => { F.band(F.c[0], 0, 'rect', F.c[1], .8).box(2, F.c[1], .6); F.corners(g => g.l('M4 15V4H15M4 11H8V8H11V4M15 4V11H11M4 15H11V11', F.c[1], .7)); F.at('lantern', 0, 0, 15, 15, 14).at('lantern', 1, 0, -15, 15, 14); });
fr('c_lantern', 'โคมจีน', 'cny', ['#f4cf72', '#b22f2a'], [17, 5, 5, 5], F => { F.band(F.c[1], 3, 'rect', F.c[0], .8); const n = Math.max(4, Math.round(F.W / (18 * F.u))); for (let k = 0; k < n; k++) F.at('lantern', (k + .5) / n, 0, 0, k % 2 ? 9.5 : 7, 14); });
fr('c_angpao', 'หมีสลิดแจกอั่งเปา', 'cny', ['#c9302f', '#f8dd9a'], [6, 6, 31, 6], F => F.band(['scale', [F.c[0], '#d9493f']], 3, 'rect', F.c[1], .8).foot('ซินเจียยู่อี่ ซินนี้ฮวดไช้', 7, 'Mitr', F.c[1], { dy: 9.7 }).at('bearangpao', .5, 1, -11, -21, 16).at('tabbyangpao', .5, 1, 11, -21, 16).at('angpao', 0, 1, 10, -15, 9, -.2).at('angpao', 1, 1, -10, -15, 9, .2));
fr('c_dragon', 'มังกรน้อย', 'cny', ['#f6e3bd', '#b22f2a'], 6, F => F.band(F.c[0], 3, 'rect', F.c[1], .9).at('dragon', 0, 1, 13, -12, 23, -.1, null, true).at('angpao', 1, 1, -9, -11, 13, .2).at('lantern', 1, 0, -10, 12, 16));
fr('c_flower', 'ดอกเหมย', 'cny', ['#a92c2c', '#f7b9b4'], 7, F => F.band(F.c[0], 2, 'rect', '#f0c65a', .7).corners(g => { g.l('M0 26Q8 14 14 12T34 3', '#6b4230', 1.5); [[8, 14, 4.6], [18, 9, 4], [28, 5, 3.4], [4, 24, 3.4]].forEach(p => flower(g, p[0], p[1], p[2], 5, F.c[1], '#f0c65a', .55)); }));

// Valentine
fr('v_hearts', 'กรอบหัวใจ', 'val', ['#d9776c', '#f4b8ae', '#fbe3dc'], 6, F => F.band(F.c[2], 4).ring(3.2, 7, (X, Y, a, n) => F.st('heart', X, Y, 6.6, n % 2 ? .25 : -.25, [F.c[n % 2]])));
fr('v_window', 'หน้าต่างหัวใจ', 'val', ['#c9675e', '#fff3ea'], 9, F => F.band(['hearts', [F.c[0], '#d98479']], 0, 'heart', F.c[1], 1.6).at('bearheart', 0, 1, 12, -12, 18).at('tabbyheart', 1, 1, -12, -12, 18));
fr('v_lace', 'ผ้าลูกไม้', 'val', ['#fffaf4', '#d99a90'], 9, F => { F.band(F.c[0], 2).bumps(F.c[0], 2.4, 9).box(5, F.c[1], .4, 1, [.1, 1.5]); F.ring(8.6, 4.1, (X, Y) => F.g.c(X, Y, .8 * F.u, F.c[1])); F.at('bow', .5, 0, 0, 8, 20, 0, ['#d9776c', '#b5564c']); });
fr('v_letter', 'จดหมายรัก', 'val', ['#fff3e2', '#b5564c'], [6, 6, 20, 6], F => F.band(F.c[0], 1).foot('รักนะ รู้ยัง', 9, 'Sriracha', F.c[1]).at('letter', 1, 1, -13, -13, 17, .15, null, true).at('hearts3', 0, 1, 10, -13, 13).box(2, F.c[1], .35, 0, [1.6, 1.4]));
fr('v_booth', 'ตู้ถ่ายรูปคู่รัก', 'val', ['#efc0b4', '#8f3f38'], [5, 5, 31, 5], F => F.band(F.c[0], 2).foot('you & me', 9, 'Pacifico', F.c[1], { dy: 9.7 }).at('bearheart', .5, 1, -10, -21, 15).at('tabbyheart', .5, 1, 10, -21, 15).sprinkle(['#d9776c', '#fff'], 26, 5, 'heart', .7));
fr('v_rose', 'กุหลาบ', 'val', ['#4a332c', '#d9675c'], 5, F => F.band(F.c[0], 0).corners(g => { leaf(g, 9, 9, .1, .36, '#6f8a5a'); leaf(g, 9, 9, 1.45, .36, '#6f8a5a'); flower(g, 9, 9, 9, 6, F.c[1], '#f3b5a8', .62); g.l('M9 9C7.6 9 7 7 9 6.6C12 6 13 10 9.6 11.4', '#a8433b', .7); }));

// Songkran
fr('s_splash', 'สาดน้ำ', 'song', ['#5fb0d0', '#d8f0f7'], 0, F => { F.hill(11, F.c[1], 2.4, 3).hill(7.5, F.c[0], 2, 3, 1.4); F.sprinkle([F.c[0], F.c[1]], 46, 20, 'dot', 1.3).at('bearwater', 0, 1, 14, -15, 22).at('tabbywater', 1, 1, -14, -15, 22); });
fr('s_flower', 'ลีลาวดี', 'song', ['#4f9fb4', '#fffdf5'], 7, F => F.band(['wave', [F.c[0], '#6db4c6']], 4, 'rect', F.c[1], .9).around(['frangi'], 3.6, 12, 11, 2));
fr('s_elephant', 'ช้างเล่นน้ำ', 'song', ['#f3d9a4', '#3f86a0'], [6, 6, 20, 6], F => F.band(F.c[0], 3, 'rect', F.c[1], .7).foot('สุขสันต์วันสงกรานต์', 7.5, 'Mitr', F.c[1], { max: F.W * .55 }).at('elephant', 0, 1, 11, -11, 18).at('watergun', 1, 1, -11, -11, 16));
fr('s_shirt', 'เสื้อลายดอก', 'song', ['#e88a4a', '#fff'], 10, F => { F.band(F.c[0], 3).around(['frangi', 'leaf', 'flower5'], 5, 10, 10, 3); F.band('#0000', 3, 'rect', F.c[1], 1); });
fr('s_booth', 'ตู้ถ่ายรูปสงกรานต์', 'song', ['#7cc0d4', '#fffdf5'], [5, 5, 31, 5], F => F.band(F.c[0], 2).foot('ชุ่มฉ่ำสงกรานต์', 7.5, 'Itim', F.c[1], { dy: 9.7 }).at('bearwater', .5, 1, -11, -21, 15).at('tabbywater', .5, 1, 11, -21, 15).at('frangi', 0, 1, 9, -9, 11).at('frangi', 1, 1, -9, -9, 11));

// Loy Krathong
fr('l_night', 'คืนเพ็ญเดือนสิบสอง', 'loy', ['#39404f', '#f6dca0'], [7, 6, 20, 6], F => { F.band(F.c[0], 3).sprinkle([F.c[1]], 50, 8, 'dot', .5).hill(9, '#4f6b80', 1.2, 3).hill(5.5, '#64859a', 1, 4, 2); F.at('krathong', .5, 1, 0, -11, 16).at('krathong', .17, 1, 0, -8, 10, 0, ['#8a9a5a', '#f0b77c']).at('krathong', .83, 1, 0, -8, 10, 0, ['#8a9a5a', '#e8a0a8']).at('moon', 1, 0, -12, 12, 16); });
fr('l_lotus', 'กลีบบัว', 'loy', ['#7d9a6a', '#eab0b4'], 8, F => F.band(F.c[0], 2, 'rect', '#f6e3b4', .8).ring(8, 6, (X, Y, a, n, f) => { if (f) return; const { x, u } = F; x.save(); x.translate(X, Y); x.rotate(a); x.scale(u, u); F.g.p('M-3 0C-4 -4 -1 -6 0 -7.4C1 -6 4 -4 3 0Z', n % 2 ? F.c[1] : '#f7d3d3'); x.restore(); }));
fr('l_couple', 'หมีสลิดลอยกระทง', 'loy', ['#5a4a5c', '#f6dca0'], [6, 6, 31, 6], F => F.band(F.c[0], 3).foot('ลอยเคราะห์ ลอยโศก', 7.5, 'Charm', F.c[1], { dy: 9.7 }).at('bearkra', .5, 1, -11, -21, 16).at('tabbykra', .5, 1, 11, -21, 16).sprinkle([F.c[1]], 50, 6, 'dot', .5));
fr('l_yipeng', 'โคมลอยยี่เป็ง', 'loy', ['#e8924a', '#ffe2a6'], 0, F => { const r = rng(9), { x, u, W, H } = F; for (let k = 0; k < 13; k++) { const t = r(), X = k % 2 ? r() * W * .24 : W - r() * W * .24, Y = t * H * .8 + 4 * u, s = (3 + r() * 5) * u; x.save(); x.translate(X, Y); x.shadowColor = F.c[1]; x.shadowBlur = 7 * u * RS; const g = x.createLinearGradient(0, -s, 0, s); g.addColorStop(0, F.c[0]); g.addColorStop(1, F.c[1]); x.fillStyle = g; x.beginPath(); x.moveTo(-s * .8, -s * .7); x.quadraticCurveTo(0, -s * 1.5, s * .8, -s * .7); x.lineTo(s * .55, s); x.lineTo(-s * .55, s); x.fill(); x.restore(); } });

// Halloween
fr('h_pumpkin', 'ฟักทอง', 'hal', ['#4b3a4f', '#f0923e'], [6, 6, 18, 6], F => { F.band(F.c[0], 3, 'rect', F.c[1], .8); const n = Math.max(4, Math.round(F.W / (17 * F.u))); for (let k = 0; k < n; k++) F.at(k % 2 ? 'ghost' : 'pumpkin', (k + .5) / n, 1, 0, -8.5, 14); F.at('bat', 0, 0, 12, 8, 14).at('bat', 1, 0, -11, 11, 11, .3); });
fr('h_web', 'ใยแมงมุม', 'hal', ['#e9ddd0'], 0, F => F.corners((g, a, b) => { if (b === 0) g.at(0, 0, 0, a ? .24 : .34, g => STICKERS.web[3](g, F.c[0])); }).at('ghost', 0, 1, 11, -11, 17, -.1).at('bearwitch', 1, 1, -14, -15, 22));
fr('h_cats', 'แม่มดหมีสลิด', 'hal', ['#d9813a', '#3f3040'], [6, 6, 31, 6], F => F.band(F.c[0], 3, 'rect', F.c[1], .8).foot('Trick or Treat', 9, 'Pacifico', F.c[1], { dy: 9.7 }).at('bearwitch', .5, 1, -11, -21, 16).at('tabbywitch', .5, 1, 11, -21, 16).at('bat', 0, 1, 11, -17, 11).at('bat', 1, 1, -11, -17, 11));
fr('h_drip', 'หยดหลอน', 'hal', ['#5b4668', '#f0923e'], [9, 4, 4, 4], F => { const { x, W, u } = F; F.band(F.c[0], 0); const r = rng(6); x.fillStyle = F.c[0]; for (let X = 3 * u; X < W; X += 6.5 * u) { const l = (4 + r() * 12) * u; x.beginPath(); x.moveTo(X - 4 * u, 8 * u); x.quadraticCurveTo(X - 2 * u, 9 * u, X - 1.7 * u, 9 * u + l); x.arc(X, 9 * u + l, 1.7 * u, Math.PI, 0, true); x.quadraticCurveTo(X + 2 * u, 9 * u, X + 4 * u, 8 * u); x.fill(); } F.at('pumpkin', 1, 1, -10, -9, 17, .1).at('catblk', 0, 1, 10, -9, 16); });

// Birthday
fr('b_bunting', 'ธงราว', 'bday', ['#d9775c', '#eebc62', '#8aa88b', '#fff3dc', '#a0714a'], 0, F => F.bunting(1, F.c).at('balloons', 1, 1, -12, -15, 22).at('cake', 0, 1, 11, -11, 18));
fr('b_party', 'ปาร์ตี้หมีสลิด', 'bday', ['#f3d3b4', '#8a4a33'], [6, 6, 31, 6], F => F.band(['confetti', [F.c[0], '#d9674c', '#e8b04a', '#7fa38b', '#fff']], 3, 'rect', '#fff', 1).foot('Happy Birthday', 9.5, 'Pacifico', F.c[1], { dy: 9.7, st: '#fff', sw: 1.6 }).at('bearparty', .5, 1, -13, -21, 16).at('tabbyparty', .5, 1, 13, -21, 16).at('cake', .5, 1, 0, -21, 11));
fr('b_thai', 'สุขสันต์วันเกิด', 'bday', ['#fff3dc', '#c9674a'], [6, 6, 20, 6], F => F.band(F.c[0], 3).box(2, F.c[1], .7, 4, [.1, 2]).foot('สุขสันต์วันเกิด', 10, 'Mali', F.c[1]).at('balloon', 0, 1, 10, -14, 17, -.1).at('gift', 1, 1, -11, -11, 14, 0, ['#8aa88b', '#d9674c']));
fr('b_balloon', 'ลูกโป่ง', 'bday', ['#d9775c', '#eebc62', '#8aa88b', '#c9a0a8'], 0, F => { const r = rng(15); for (let k = 0; k < 14; k++) F.st('balloon', (k % 2 ? r() * 14 : 100 - r() * 14) / 100 * F.W, F.H * (.1 + k / 14 * .9), 11 + r() * 7, (r() - .5) * .4, [F.c[k % 4]]); });

// Special days
fr('d_mom', 'วันแม่ ดอกมะลิ', 'day', ['#a9c6d9', '#ffffff'], [7, 7, 19, 7], F => F.band(F.c[0], 3, 'rect', F.c[1], .9).around(['jasmine'], 3.6, 16, 11, 2).foot('รักแม่ที่สุดในโลก', 8, 'Mali', '#fff', { st: '#5d86a0', sw: 1.4, max: F.W * .6 }));
fr('d_dad', 'วันพ่อ', 'day', ['#f0cd72', '#6b4a24'], [6, 6, 20, 6], F => F.band(F.c[0], 3, 'rect', '#fff8e2', .9).foot('รักพ่อนะครับ/ค่ะ', 8, 'Mali', F.c[1], { max: F.W * .5 }).at('beargift', 0, 1, 11, -13, 16).at('tabbyflower', 1, 1, -11, -13, 16));
fr('d_kid', 'วันเด็ก', 'day', ['#e9a45c', '#8bb3a0', '#f3d27a', '#d9775c'], 8, F => { F.band('#fff6e4', 4); F.ring(4, 8, (X, Y, a, n) => F.g.r(X - 3.4 * F.u, Y - 3.4 * F.u, 6.8 * F.u, 6.8 * F.u, 1.6 * F.u, F.c[n % 4])); F.at('plane', 1, 0, -14, 11, 18, -.1, null, true).at('bearpeek', 0, 1, 14, -9, 20); });
fr('d_grad', 'รับปริญญา', 'day', ['#5a4436', '#e6c078'], [6, 6, 31, 6], F => F.band(F.c[0], 1, 'rect', F.c[1], .7).box(2.4, F.c[1], .35).foot('Congratulations!', 8.5, 'Pacifico', F.c[1], { dy: 9.7 }).at('beargrad', .5, 1, -10, -21, 15).at('tabbygrad', .5, 1, 10, -21, 15));
fr('d_rainbow', 'ไพรด์ สายรุ้ง', 'day', ['#d9685c', '#eb9f5a', '#f0ce6c', '#86ac84', '#7ba3bd', '#a58ab0'], 8, F => { F.band('#fff', 3); F.c.forEach((c, k) => F.box(.65 + k * 1.3, c, 1.35, Math.max(0, 6 - k))); });
fr('d_travel', 'เที่ยววันหยุดยาว', 'day', ['#ecd9b8', '#6f8a78'], [6, 6, 19, 6], F => F.band(F.c[0], 2, 'rect', F.c[1], .7).foot('ลาพักร้อน!', 9, 'Mitr', F.c[1]).at('tuktuk', 0, 1, 13, -10, 19).at('palm', 1, 1, -10, -12, 17));

// Bear & tabby
fr('p_peek', 'หมีสลิดเกาะขอบ', 'pet', ['#e9cfa6', '#a0714a'], [19, 6, 6, 6], F => F.band(F.c[0], 6, 'rect', F.c[1], 1.1).at('bearpeek', .3, 0, 0, 12.4, 24).at('tabbypeek', .7, 0, 0, 12.4, 24));
fr('p_paw', 'รอยเท้า', 'pet', ['#a0714a', '#f0d9b8'], 7, F => F.band(F.c[0], 5).ring(3.5, 9, (X, Y, a, n) => F.st('paw', X, Y, 5.4, a + Math.PI / 2 + (n % 2 ? .3 : -.3), [F.c[1]])));
fr('p_bear', 'กรอบหูหมี', 'pet', ['#a0714a', '#dcb48c'], [17, 7, 7, 7], F => ears(F, 'bear'));
fr('p_tabby', 'กรอบหูแมวสลิด', 'pet', ['#b0977a', '#66503d'], [17, 7, 7, 7], F => ears(F, 'cat'));
fr('p_tabbyfur', 'ลายสลิด', 'pet', ['#b9a185', '#7b634d'], 10, F => F.band(['tabby', F.c], 5, 'rect', '#fbeeda', 1.2).at('tabbyhi', 1, 1, -13, -13, 20));
fr('p_cafe', 'คาเฟ่หมีสลิด', 'pet', ['#6d4a34', '#f6e6c9'], [6, 6, 31, 6], F => F.band(F.c[0], 3, 'rect', F.c[1], .8).foot('BEAR & TABBY CAFÉ', 7, 'Bebas Neue', F.c[1], { dy: 9.7 }).at('bearcafe', .5, 1, -10, -21, 15).at('tabbycafe', .5, 1, 10, -21, 15).at('donut', 0, 1, 11, -12, 10).at('cupcake', 1, 1, -11, -12, 10));
fr('p_duo', 'เพื่อนซี้', 'pet', ['#fbeeda', '#a0714a'], 5, F => F.band(F.c[0], 4, 'rect', F.c[1], .7).at('duo', 1, 1, -17, -13, 30).at('paw', 0, 0, 10, 10, 9, -.4, [F.c[1]]).at('paw', 0, 0, 20, 7, 6, .2, [F.c[1]]));
fr('p_gang', 'แก๊งเรียงแถว', 'pet', ['#d9b98f', '#fff6e4'], [5, 5, 17, 5], F => { F.band(['gingham', ['#f0dcbc', '#cfa878']], 3, 'rect', F.c[1], 1); const n = Math.max(3, Math.round(F.W / (21 * F.u))), id = ['bearhi', 'tabbyhi', 'bearscarf', 'tabbyscarf']; for (let k = 0; k < n; k++) F.at(id[k % 4], (k + .5) / n, 1, 0, -9.6, 15.5); });
function ears(F, who) { const { W, u, i } = F, b = who === 'bear'; F.band('#fbeeda', 10); for (const s of [-1, 1]) { const X = W / 2 + s * W * .28; F.g.at(X, i.y, 0, u, g => b ? g.c(0, -5, 10, F.c[0]).c(0, -5, 5.4, F.c[1]) : g.p(s < 0 ? 'M-11 2L-10 -13Q-9 -16 -6 -14L12 1Z' : 'M11 2L10 -13Q9 -16 6 -14L-12 1Z', F.c[0]).p(s < 0 ? 'M-7 0L-6.6 -9L4 0Z' : 'M7 0L6.6 -9L-4 0Z', '#efc3ac')); } const p = [i.x, i.y, i.w, i.h]; F.g.r(p[0], p[1], p[2], p[3], 10 * u, null, F.c[0], 5 * u); if (!b) { F.g.at(W / 2, i.y, 0, u, g => g.l('M0 -2V6M-6 -2V4M6 -2V4', F.c[1], 1.6)); for (const s of [-1, 1]) F.g.at(W / 2 + s * i.w / 2, F.H * .55, 0, u, g => g.l(`M${2 * s} 0H${-4 * s}M${2 * s} -6H${-3 * s}M${2 * s} 6H${-3 * s}`, F.c[1], 1.6)); } F.at(b ? 'paw' : 'paw', 1, 1, -8, -7, 9, .3, [b ? F.c[0] : F.c[1]]); }

// Cute
fr('k_daisy', 'เดซี่', 'cute', ['#c9b48e', '#ffffff', '#e8a93c'], 7, F => F.band(F.c[0], 4).around(['daisy'], 3.5, 8.5, 9, 2, [F.c[1], F.c[2]]));
fr('k_scallop', 'ขอบหยัก', 'cute', ['#e8bfa0', '#fff8ec'], 7, F => F.band(F.c[0], 2).bumps(F.c[0], 2.6, 7).box(3, F.c[1], .7, 2, [.1, 1.8]));
fr('k_cloud', 'ก้อนเมฆ', 'cute', ['#ffffff', '#d5e2e6'], 4, F => { const r = rng(3); const { x, u } = F; for (const [c, d] of [[F.c[1], 5.6], [F.c[0], 4.4]]) { x.fillStyle = c; F.ring(1, 5, (X, Y) => { x.beginPath(); x.arc(X, Y, (d + r() * 2.4) * u, 0, TAU); x.fill(); }); } });
fr('k_bow', 'โบว์มุม', 'cute', ['#fff6ea', '#b5655a', '#8f4a41'], 5, F => F.band(F.c[0], 3).box(2.5, F.c[1], .45, 3).at('bow', 0, 0, 9, 9, 19, -.7, F.c.slice(1)).at('bow', 1, 1, -9, -9, 19, -.7, F.c.slice(1)));
fr('k_gingham', 'ผ้าปิกนิก', 'cute', ['#fffaf0', '#d08a62'], 8, F => F.band(['gingham', F.c], 5, 'rect', '#fff', 1.2).box(1.6, F.c[1], .5, 2, [1.6, 1.4]));
fr('k_star', 'วิ้ง ๆ', 'cute', ['#f0c65a', '#fff6de'], 0, F => F.sprinkle(F.c, 46, 17, 'sparkle', 1.7));
fr('k_berry', 'สตรอว์เบอร์รี', 'cute', ['#fbe6d8', '#d9675c'], 8, F => F.band(F.c[0], 4, 'rect', F.c[1], .7).around(['strawberry', 'daisy'], 4, 11, 8, .7));
fr('k_vine', 'เถาใบไม้', 'cute', ['#fbf4e6', '#8a9a6b'], 7, F => F.band(F.c[0], 1).ring(4, 5, (X, Y, a, n) => F.g.at(X, Y, a, F.u * .14, g => { leaf(g, 0, 0, n % 2 ? .6 : -.6, 1, F.c[1]); g.l('M-22 0H22', F.c[1], 4); })));
fr('k_heartwin', 'ช่องหัวใจ', 'cute', ['#e9cfa6', '#fff8ec'], 7, F => F.band(['dots', [F.c[0], '#f3e2c4']], 0, 'heart', F.c[1], 1.6));
fr('k_cloudwin', 'ช่องก้อนเมฆ', 'cute', ['#bcd0d4', '#ffffff'], [12, 5, 12, 5], F => F.band(F.c[0], 0, 'cloud', F.c[1], 1.6).sprinkle([F.c[1]], 16, 12, 'sparkle', .9));
fr('k_flowerwin', 'ช่องดอกไม้', 'cute', ['#d9a08a', '#fff3e4'], 5, F => F.band(F.c[0], 0, 'flower', F.c[1], 1.6));

// Plain
fr('m_white', 'ขอบขาว', 'plain', ['#ffffff'], 5, F => F.band(F.c[0]));
fr('m_round', 'ขอบมน', 'plain', ['#f4e4cb'], 5, F => F.band(F.c[0], 7));
fr('m_line', 'เส้นบาง', 'plain', ['#ffffff'], 0, F => F.box(4, F.c[0], .5));
fr('m_double', 'เส้นคู่', 'plain', ['#fbeeda', '#8a5f41'], 7, F => F.band(F.c[0]).box(5.4, F.c[1], .3).box(4, F.c[1], .8));
fr('m_stitch', 'รอยเย็บ', 'plain', ['#b98a62', '#fff6e4'], 7, F => F.band(F.c[0], 4).box(3.4, F.c[1], .8, 5, [2.4, 2]));
fr('m_arch', 'ซุ้มโค้ง', 'plain', ['#e6d3b6'], [7, 8, 8, 8], F => F.band(F.c[0], 0, 'arch'));
fr('m_oval', 'วงรี', 'plain', ['#efe3d0', '#b99a78'], 6, F => F.band(F.c[0], 0, 'circle', F.c[1], .5));
fr('m_gold', 'กรอบทอง', 'plain', ['#c99a4a', '#f3dca4'], 6, F => { const { x, W, H } = F, g = x.createLinearGradient(0, 0, W, H);[F.c[0], F.c[1], F.c[0], F.c[1], F.c[0]].forEach((c, i) => g.addColorStop(i / 4, c)); F.band(g).box(1.4, '#0002', .3).box(5, '#0003', .4); });
fr('m_corner', 'มุมฉาก', 'plain', ['#ffffff'], 0, F => F.corners(g => g.l('M4 20V4H20', F.c[0], 1.1)));
fr('m_deco', 'อาร์ตเดโค', 'plain', ['#43352b', '#d9b36a'], 7, F => F.band(F.c[0], 0, 'rect', F.c[1], .5).box(3, F.c[1], .35).corners(g => { for (let k = 0; k < 4; k++) g.l(`M${3 + k * 3} 3V${15 - k * 3}M3 ${3 + k * 3}H${15 - k * 3}`, F.c[1], .4); }));
fr('m_wood', 'กรอบไม้', 'plain', ['#a57850', '#825a38'], 7, F => { F.band(F.c[0]); const { x, W, H, u } = F, r = rng(2); x.save(); const p = new Path2D(); p.rect(0, 0, W, H); p.rect(F.i.x, F.i.y, F.i.w, F.i.h); x.clip(p, 'evenodd'); x.strokeStyle = F.c[1]; x.globalAlpha = .4; x.lineWidth = .3 * u; for (let k = 0; k < 60; k++) { const y = r() * H; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W * .3, y + 2 * u, W * .6, y - 2 * u, W, y + u); x.stroke(); } x.restore(); F.corners(g => g.l('M0 0L7 7', F.c[1], .4)).box(6.9, '#0003', .5); });
fr('m_vignette', 'ขอบเงานุ่ม', 'plain', ['#2f2018'], 0, F => { const { x, W, H } = F, g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, F.c[0] + '00'); g.addColorStop(1, F.c[0] + 'c0'); x.fillStyle = g; x.fillRect(0, 0, W, H); });

// Retro
fr('r_polaroid', 'ฟิล์มอินสแตนต์', 'retro', ['#fffdf8'], [6, 6, 21, 6], F => F.band(F.c[0], .6));
fr('r_film', 'ฟิล์มแนวนอน', 'retro', ['#2f2620', '#fbeeda'], [11, 2, 11, 2], F => { F.band(F.c[0], 1); const { W, H, u } = F, n = Math.round(W / (7 * u)); for (let k = 0; k < n; k++) for (const y of [3.6, H / u - 7.6]) F.g.r((k + .22) * W / n, y * u, W / n * .56, 4 * u, .8 * u, F.c[1]); });
fr('r_filmv', 'ฟิล์มแนวตั้ง', 'retro', ['#2f2620', '#fbeeda'], [2, 11, 2, 11], F => { F.band(F.c[0], 1); const { W, H, u } = F, n = Math.round(H / (7 * u)); for (let k = 0; k < n; k++) for (const x of [3.6, W / u - 7.6]) F.g.r(x * u, (k + .22) * H / n, 4 * u, H / n * .56, .8 * u, F.c[1]); });
fr('r_stamp', 'แสตมป์', 'retro', ['#fffaf0', '#b98a62'], 8, F => F.band(F.c[0]).perforate(F.c[1], 1.7).txt('THAILAND', F.W - 18 * F.u, F.H - 11.5 * F.u, 6, 'Bebas Neue', '#ffffff', { st: '#5a3f2e99', sw: .5 }));
fr('r_window', 'หน้าต่างคอมยุคเก่า', 'retro', ['#b98a62', '#f4e4cb'], [13, 4, 4, 4], F => { F.band(F.c[1]); const { W, H, u, g } = F; g.r(1.6 * u, 1.6 * u, W - 3.2 * u, 9 * u, 1 * u, F.c[0]); F.x.textAlign = 'left'; F.txt('photo.exe', 25 * u, 6.3 * u, 4.2, 'Press Start 2P', '#fff', { max: W * .5 }); ['–', '□', '×'].forEach((s, k) => { g.r(W - (9 + (2 - k) * 7) * u, 3.2 * u, 5.8 * u, 5.8 * u, .6 * u, F.c[1]); F.txt(s, W - (6.1 + (2 - k) * 7) * u, 6.2 * u, 5, 'Mitr', '#5a3f2e'); }); F.box(.4, '#6b4a34', .8); });
fr('r_rec', 'ช่องมองกล้อง', 'retro', ['#ffffff'], 0, F => { const { W, H, u } = F; F.corners(g => g.l('M6 18V6H18', F.c[0], .9)); F.g.c(11 * u, 12 * u, 1.7 * u, '#e5483e'); F.txt('REC', 19 * u, 12.3 * u, 5, 'Bebas Neue', F.c[0]).txt('00:12:25', W - 18 * u, H - 11 * u, 5, 'Bebas Neue', F.c[0]); F.g.at(W / 2, H / 2, 0, u, g => g.l('M-4 0H4M0 -4V4', F.c[0], .5)); });
fr('r_note', 'กระดาษโน้ต', 'retro', ['#fffdf4', '#b9d3df'], [6, 6, 8, 14], F => { F.band(['lined', F.c]); const n = Math.round(F.H / (12 * F.u)); for (let k = 0; k < n; k++) F.g.c(5 * F.u, (k + .5) * F.H / n, 1.9 * F.u, '#b99a78'); });
fr('r_mag', 'ปกนิตยสาร', 'retro', ['#ffffff', '#ffffff'], 0, F => { const { W, H, u } = F; F.txt('WEEKEND', W / 2, 14 * u, 27, 'Abril Fatface', F.c[0], { max: W * .92 }).txt('ฉบับพิเศษ · ธันวาคม 2026', W / 2, 28 * u, 4.4, 'Mitr', F.c[1], { st: '#3b2a2a80', sw: .5, max: W * .8 }).box(2, F.c[0], .4); F.g.r(W - 24 * u, H - 13 * u, 18 * u, 7 * u, 0, '#fff'); for (let k = 0; k < 18; k++) F.g.r(W - (22.6 - k * .86) * u, H - 12 * u, (k * 7 % 3 + 1) * .2 * u, 5 * u, 0, '#222'); });
fr('r_check', 'ตารางหมากรุก', 'retro', ['#fff7ea', '#8a5f41'], 10, F => F.band(['check', F.c], 0, 'rect', F.c[1], .7));
fr('r_neon', 'ป้ายไฟนีออน', 'retro', ['#ffb36b', '#ff7f6b'], 0, F => { const { x, u } = F; x.save(); x.shadowColor = F.c[1]; x.shadowBlur = 5 * u * RS; F.box(5, F.c[1], 1.5, 5).box(5, '#fff3e4', .5, 5); x.shadowColor = F.c[0]; F.box(8, F.c[0], .8, 4); x.restore(); });
fr('r_booth', 'ตู้ถ่ายรูปคลาสสิก', 'retro', ['#3f3029', '#fbeeda'], [5, 5, 17, 5], F => F.band(F.c[0]).foot('PHOTO BOOTH', 9, 'Bebas Neue', F.c[1]));
fr('r_boothc', 'ตู้ถ่ายรูปครีม', 'retro', ['#f4e4cb', '#8a5f41'], [5, 5, 17, 5], F => F.band(F.c[0]).foot('our little moments', 8, 'Caveat', F.c[1]));
fr('r_airmail', 'ไปรษณีย์อากาศ', 'retro', ['#fffaf0', '#c9574a', '#5f7f94'], 5, F => { F.band(F.c[0]); F.ring(1.7, 8, (X, Y, a, n, f) => { if (f) return; const { x, u } = F; x.save(); x.translate(X, Y); x.rotate(a); x.transform(1, 0, -.7, 1, 0, 0); x.fillStyle = F.c[1 + n % 2]; x.fillRect(-2 * u, -1.7 * u, 4 * u, 3.4 * u); x.restore(); }); });

function framePad(id, W, H) { const u = Math.min(W, H) / 100; return id && FRAMES[id] ? FRAMES[id].pad.map(p => p * u) : [0, 0, 0, 0]; }
function drawFrame(x, W, H, f) {
  const d = f && FRAMES[f.id]; if (!d) return;
  x.save(); d.draw(new FrameKit(x, W, H, d.c.map((c, i) => (f.c && f.c[i]) || c), d.pad)); x.restore();
}
