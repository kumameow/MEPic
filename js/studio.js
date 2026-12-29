'use strict';
/* MEPic – photo studio: colour, skin, face, make-up, body and free-hand tools for one photo.
   Drag sideways anywhere on the photo to change the active tool, pinch or scroll to zoom, hold to see the original. */

let Z = null; // open session
let wantStudio = null;
const LIGHT = ['ex', 'b', 'c', 'hi', 'sh', 'wh', 'bl', 'fd', 'dh'], COLOR = ['w', 't', 'vi', 's', 'sth', 'sta', 'hth', 'hta'], EFFECT = ['cl', 'sp', 'sf', 'gl', 'g', 'v'];
const ST_TABS = [['filter', 'ฟิลเตอร์'], ['light', 'แสง'], ['color', 'สี'], ['skin', 'ผิว'], ['face', 'ปรับหน้า'], ['makeup', 'แต่งหน้า'], ['body', 'หุ่น'], ['free', 'พู่กัน'], ['cut', 'ลบพื้นหลัง'], ['back', 'พื้นหลัง'], ['hsl', 'แยกสี'], ['curve', 'เส้นโค้ง'], ['fx', 'เอฟเฟกต์'], ['preset', 'สูตรของฉัน']];
const NEEDS = { skin: 'face', face: 'face', makeup: 'face', body: 'pose', back: 'seg' };
const BRUSH = [['push', 'ดันรูปทรง'], ['big', 'ขยาย'], ['small', 'บีบเล็ก'], ['undo', 'คืนทรง'], ['heal', 'ลบสิว/จุด'], ['sm', 'เกลี่ยเนียน'], ['li', 'ปัดสว่าง'], ['dk', 'ปัดเงา'], ['vi', 'ปัดสีสด'], ['erase', 'ลบที่ปัด']];
const BRUSH_TIP = { push: 'ลากเพื่อดันเอว แขน แก้ม หรือผมให้ได้ทรง', big: 'แตะหรือลากตรงที่อยากให้ใหญ่ขึ้น', small: 'แตะหรือลากตรงที่อยากให้เล็กลง', undo: 'ถูเพื่อคืนทรงเดิมเฉพาะจุด', heal: 'แตะที่สิว จุด หรือสิ่งเล็ก ๆ ที่อยากลบ', sm: 'ถูผิวที่อยากให้เนียน', li: 'ถูตรงที่อยากให้สว่าง', dk: 'ถูเพื่อเพิ่มเงาให้มีมิติ', vi: 'ถูตรงที่อยากให้สีสด', erase: 'ถูเพื่อเอาที่ปัดไว้ออก' };
/* dots on the face that can be pulled directly: tool, landmark, axis, direction, reach */
const PULL = [['slim', 172, 'x', 1, .085], ['slim', 397, 'x', -1, .085], ['chin', 152, 'y', 1, .09], ['fore', 10, 'y', -1, .09], ['eye', 159, 'y', -1, .09], ['eye', 386, 'y', -1, .09], ['noseW', 129, 'x', -1, .05], ['noseW', 358, 'x', 1, .05], ['smile', 61, 'y', -1, .06], ['smile', 291, 'y', -1, .06], ['lip', 17, 'y', 1, .06], ['brow', 105, 'y', -1, .05], ['brow', 334, 'y', -1, .05], ['cheek', 93, 'x', -1, .06], ['cheek', 323, 'x', 1, .06]];

const cloneRt = r => ({ ...clone({ f: r.f, b: r.b, bg: r.bg, heal: r.heal }), mk: r.mk && { ...r.mk, d: r.mk.d.slice() }, push: r.push && { ...r.push, d: r.push.d.slice() }, paint: r.paint && { ...r.paint, ...Object.fromEntries(['sm', 'li', 'dk', 'vi'].map(k => [k, r.paint[k] && r.paint[k].slice()])) } });
const snap = () => ({ rt: cloneRt(Z.rt), adj: clone(Z.adj), f: Z.f, fa: Z.fa });

function firstPhoto() { for (let i = 0; i < doc.cells.length; i++) if (doc.cells[i]) return { k: 'cell', i }; const i = doc.layers.findIndex(l => l.t === 'p'); return i < 0 ? null : { k: 'layer', i }; }
function openStudio(tab) {
  if (!curPhoto()) { const s = firstPhoto(); if (!s) { wantStudio = tab || 'filter'; toast('เลือกรูปที่จะแต่งก่อน'); return pickFiles(null); } select(s); }
  const ph = curPhoto(), cur = images.get(ph.img), id = cur.rtOf || ph.img, im = images.get(id);
  Z = { ph, id, im, q: im.h / im.w, rt: cur.rt ? cloneRt(cur.rt) : newRt(), adj: clone(ph.adj || {}), f: ph.f || 'none', fa: ph.fa ?? 1, tab: tab || 'filter', tool: {}, who: -1, view: { k: 1, x: 0, y: 0 }, size: 38, amt: 55, tol: 25, ct: 'edge', auto: tab === 'cut', hue: 'o', ch: 'm', lv: {}, geo: 0, hist: [], hi: 0, pts: new Map(), g: null, cost: 0 };
  Z.hist = [snap()]; Z.first = JSON.stringify([Z.adj, Z.f, Z.fa]); openDlg($('#studio')); stTab(Z.tab); stSize();
}
/* ---------- preview ---------- */
function level(name) {
  const max = name === 'lo' ? 460 : innerWidth <= 900 ? 860 : 1120, k = Math.min(1, max / Math.max(Z.im.w, Z.im.h)); return Z.lv[name] ||= { base: copyOf(Z.im.el, Math.max(1, Z.im.w * k), Math.max(1, Z.im.h * k)) };
}
function compose(name) {
  const L = level(name), W = L.base.width, H = L.base.height, ai = Z.im.ai || {}, k0 = rtKeyPix(Z.rt) + !!ai.face, kp = k0 + rtKeyBack(Z.rt) + !!ai.seg, kg = kp + Z.geo + JSON.stringify([Z.rt.f, Z.rt.b]), kc = kg + JSON.stringify([Z.adj, Z.f, Z.fa]);
  if (L.kp !== kp) { if (L.k0 !== k0) { L.raw = retouchPixels(L.base, W, H, Z.rt, ai); L.k0 = k0; } L.pix = backdrop(L.raw, ai, Z.rt, Z.q); L.kp = kp; } if (L.kg !== kg) { L.shape = warp(L.pix, Z.rt, ai); L.kg = kg; }
  if (L.kc !== kc) { const A = mixAdj(Z); if (isPlain(A)) L.out = L.shape; else { L.out = copyOf(L.shape, W, H); processInto(L.out, A); } L.kc = kc; } return L.out;
}
let stQ = false; function stPaint() { if (stQ) return; stQ = true; requestAnimationFrame(() => { stQ = false; if (Z) stDraw(); }); }
function stSize() { const cv = $('#stCv'), r = cv.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!Z || !r.width) return; cv.width = r.width * d; cv.height = r.height * d; Z.vw = r.width; Z.vh = r.height; stPaint(); }
function stRect() { const m = 14, k = Math.min((Z.vw - m * 2) / Z.im.w, (Z.vh - m * 2) / Z.im.h) * Z.view.k, w = Z.im.w * k, h = Z.im.h * k, lim = (a, b) => Math.max(-(a / 2 + b * .1), Math.min(a / 2 + b * .1, 0)); const mx = Math.max(0, (w - Z.vw) / 2 + 40), my = Math.max(0, (h - Z.vh) / 2 + 40); Z.view.x = Math.max(-mx, Math.min(mx, Z.view.x)); Z.view.y = Math.max(-my, Math.min(my, Z.view.y)); return { x: Z.vw / 2 + Z.view.x - w / 2, y: Z.vh / 2 + Z.view.y - h / 2, w, h }; }
const toImg = (x, y) => { const r = stRect(); return [(x - r.x) / r.w, (y - r.y) / r.w]; }; // photo width = 1
function stDraw() {
  const cv = $('#stCv'), x = cv.getContext('2d'), d = cv.width / Z.vw, r = stRect(), t0 = performance.now(), src = Z.peek ? level('hi').base : compose(Z.fast && Z.cost > 55 ? 'lo' : 'hi'); if (!Z.peek && Z.fast && Z.cost <= 55) Z.cost = Math.max(Z.cost * .8, performance.now() - t0); else if (!Z.fast) Z.cost = Math.min(Z.cost, 56);
  x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, Z.vw, Z.vh); x.imageSmoothingQuality = 'high';
  if (Z.rt.bg.cut && !Z.peek) { x.save(); x.beginPath(); x.rect(r.x, r.y, r.w, r.h); x.clip(); for (let j = 0; j < r.h; j += 14) for (let i = 0; i < r.w; i += 14) { x.fillStyle = (i / 14 + j / 14) % 2 ? '#fff' : '#e8dcc8'; x.fillRect(r.x + i, r.y + j, 14, 14); } x.restore(); }
  if (isCut() && Z.ct === 'keep' && !Z.peek) { x.globalAlpha = .32; x.drawImage(level('hi').base, r.x, r.y, r.w, r.h); x.globalAlpha = 1; }
  x.drawImage(src, r.x, r.y, r.w, r.h);
  const v = Z.peek ? 0 : mixAdj(Z).v; if (v > 0) { const cx = r.x + r.w / 2, cy = r.y + r.h / 2, g = x.createRadialGradient(cx, cy, Math.min(r.w, r.h) * .3, cx, cy, Math.hypot(r.w, r.h) / 2); g.addColorStop(0, '#1a0f0800'); g.addColorStop(1, `rgba(26,15,8,${v / 100 * .85})`); x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h); }
  if (Z.peek) return; for (const h of stHandles()) { x.beginPath(); x.arc(h.X, h.Y, h.on ? 9 : 6.5, 0, TAU); x.fillStyle = h.on ? '#b5472f' : '#fffaf0'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = h.on ? '#fffaf0' : '#6d4a34'; x.stroke(); }
  if (painting() && Z.cur) { x.beginPath(); x.arc(Z.cur[0], Z.cur[1], brushR() * r.w, 0, TAU); x.lineWidth = 3; x.strokeStyle = '#3d2a1e88'; x.stroke(); x.lineWidth = 1.5; x.strokeStyle = '#fffaf0'; x.stroke(); }
}
/* pull points drawn over the photo */
function stHandles() {
  if (!Z || Z.g && Z.g.k === 'view') return []; const r = stRect(), ai = Z.im.ai || {}, out = [], put = (tool, p, ax, reach, val) => out.push({ tool, X: r.x + (p[0] + ax[0] * reach * val) * r.w, Y: r.y + (p[1] + ax[1] * reach * val) * r.w, ax, reach, on: Z.tool[Z.tab] === tool });
  if (Z.tab === 'face') (ai.face || []).forEach((lm, i) => { if (Z.who >= 0 && Z.who !== i) return; const G = faceGeo(lm, Z.q); if (G.fw * r.w < 90) return; const seen = new Set(); for (const [t, id, a, s, k] of PULL) { const e = a === 'x' ? G.ex : G.ey; put(t, G.P[id], [e[0] * s, e[1] * s], k * G.fw * 1.6, ((Z.rt.f[i] || {})[t] || 0) / 100); out[out.length - 1].face = i; } });
  if (Z.tab === 'body') (ai.pose || []).slice(0, 1).forEach(lm => { const K = tallMap(ai.pose, Z.rt.b, Z.q), inv = K && K.map(a => [a[1], a[0]]); const P = lm.map(p => [p[0], p[1] * Z.q]), S = mid(P[11], P[12]), E = mid(P[23], P[24]), sw = Math.max(dist(P[11], P[12]), dist(S, E) * .5), hw = Math.max(dist(P[23], P[24]), sw * .55), b = Z.rt.b, v = k => (b[k] || 0) / 100, at = t => [S[0] + (E[0] - S[0]) * t, S[1] + (E[1] - S[1]) * t], two = (k, c, w, s) => { for (const d of [-1, 1]) put(k, [c[0] + d * w, c[1]], [-d * s, 0], w * .4, v(k)); };
    two('waist', at(.62), sw * .5, 1); two('hip', at(1.05), hw * .85, 1); two('sh', at(0), sw * .62, -1); put('head', [P[0][0], Math.max(0, P[0][1] - dist(P[7], P[8]) * 1.1)], [0, 1], sw * .4, v('head')); const f = P[27][1] > P[28][1] ? P[27] : P[28]; if (inv) for (const o of out) o.Y = r.y + knot(inv, (o.Y - r.y) / r.w) * r.w; if (f[1] < Z.q * 1.02) put('long', [f[0], inv ? knot(inv, f[1]) : f[1]], [0, 1], .12, 0); });
  return out;
}
const brushR = () => (.008 + (Z.size / 100) ** 1.6 * .2) / Math.sqrt(Z.view.k);
/* ---------- values ---------- */
const adjName = k => ADJ.find(a => a[0] === k), stTools = () => {
  const T = Z.tab, a = k => { const d = adjName(k); return [k, d[1], d[2] === 0 ? 0 : -100]; };
  return T === 'light' ? LIGHT.map(a) : T === 'color' ? COLOR.map(a) : T === 'fx' ? EFFECT.map(a) : T === 'skin' ? SKIN : T === 'face' ? SHAPE_F.map(t => [t[0], t[1], t[2] === 0 ? 0 : -100]) : T === 'makeup' ? MAKEUP : T === 'body' ? BODY.map(t => [t[0], t[1], t[2] === 0 ? 0 : -100]) : T === 'back' ? BACK : T === 'cut' ? cutTools() : T === 'hsl' ? [['0', 'เฉดสี', -100], ['1', 'ความสด', -100], ['2', 'ความสว่าง', -100]] : T === 'filter' ? [['fa', 'ความเข้มฟิลเตอร์', 0]] : T === 'free' ? [['size', 'ขนาดพู่กัน', 1], ['amt', 'น้ำหนัก', 5]] : [];
};
const faces = () => { const n = (Z.im.ai?.face || []).length; return Z.who >= 0 && Z.who < n ? [Z.who] : [...Array(n).keys()]; };
function stGet(k) { const T = Z.tab; if ('light,color,fx'.includes(T)) return Z.adj[k] || 0; if (T === 'filter') return Math.round(Z.fa * 100); if (T === 'hsl') return (Z.adj.hsl?.[Z.hue] || [0, 0, 0])[+k]; if (T === 'body') return Z.rt.b[k] || 0; if (T === 'back') return Z.rt.bg[k] || 0; if (T === 'free' || T === 'cut' && ['size', 'amt', 'tol'].includes(k)) return Z[k]; if (T === 'cut') return Z.rt.bg[k] || 0; const i = faces()[0]; return (Z.rt.f[i] || {})[k] || 0; }
function stSet(k, v) {
  const T = Z.tab; if ('light,color,fx'.includes(T)) { Z.adj[k] = v; if (k === 'sth' && !Z.adj.sta) Z.adj.sta = 30; if (k === 'hth' && !Z.adj.hta) Z.adj.hta = 30; } else if (T === 'filter') Z.fa = v / 100; else if (T === 'hsl') { const h = Z.adj.hsl ||= {}; (h[Z.hue] ||= [0, 0, 0])[+k] = v; } else if (T === 'body') Z.rt.b[k] = v; else if (T === 'back') { Z.rt.bg[k] = v; if (v) { delete Z.rt.bg.cut; delete Z.rt.bg.color; } } else if (T === 'free' || T === 'cut' && ['size', 'amt', 'tol'].includes(k)) Z[k] = v; else if (T === 'cut') Z.rt.bg[k] = v; else for (const i of faces()) (Z.rt.f[i] ||= {})[k] = v;
}
function stCommit() { Z.fast = false; const s = snap(); if (stKey(s) !== stKey(Z.hist[Z.hi])) { Z.hist = Z.hist.slice(Math.max(0, Z.hi - 24), Z.hi + 1); Z.hist.push(s); Z.hi = Z.hist.length - 1; } stSync(); stPaint(); }
const stKey = s => JSON.stringify([s.rt.f, s.rt.b, s.rt.bg, s.rt.heal, s.adj, s.f, s.fa, s.rt.push ? s.rt.push.n || 0 : 0, s.rt.paint ? s.rt.paint.n : 0, s.rt.mk ? s.rt.mk.n : 0]);
function stStep(d) { const s = Z.hist[Z.hi + d]; if (!s) return; Z.hi += d; const c = { rt: cloneRt(s.rt), adj: clone(s.adj), f: s.f, fa: s.fa }; Object.assign(Z, c); Z.geo++; for (const L of Object.values(Z.lv)) L.kp = L.k0 = null; stPanel(); stPaint(); }
/* ---------- panel ---------- */
async function stTab(t) {
  Z.tab = t; Z.cur = null; Z.err = null; const need = NEEDS[t], me = Z; if (need && !Z.im.ai?.[need]) {
    Z.busy = need; stPanel(); try { await new Promise(r => setTimeout(r, 40)); await aiFind(me.im, need); if (Z === me) { me.err = null; me.lv = {}; } } catch (e) { console.error(e); if (Z === me) me.err = 'เปิด AI ไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่'; }
    if (Z !== me) return; if (Z.busy === need) Z.busy = null; if (Z.tab !== t) return;
  }
  stPanel(); stPaint(); if (t === 'cut' && Z.auto && !bgOn()) { Z.auto = false; cutStart('ai', true); }
}
function stHud(k, v) { const e = $('#stHud'); e.textContent = v == null ? k : `${k} ${v > 0 && (stTools().find(t => t[1] === k) || [])[2] < 0 ? '+' : ''}${Math.round(v)}`; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 900); }
function stActive() { const l = stTools(); if (Z.tab === 'free') return l[0]; return l.find(t => t[0] === Z.tool[Z.tab]) || l[0]; }
function stRange(t) {
  const [k, label, min] = t, o = h('output', {}, String(Math.round(stGet(k)))), i = h('input', { type: 'range', min: String(min), max: '100', 'aria-label': label, oninput: e => { let v = +e.target.value; if (min < 0 && Math.abs(v) < 3) v = 0; o.textContent = v; Z.fast = true; stSet(k, v); if (painting()) { Z.cur = [Z.vw / 2, Z.vh / 2]; } stDial(); stPaint(); }, onchange: () => { if (painting() || tapping()) { Z.cur = null; return stPaint(); } stCommit(); }, ondblclick: () => { if (painting() || tapping()) return; stSet(k, Z.tab === 'filter' ? 100 : 0); stCommit(); stPanel(); } });
  i.value = stGet(k); i.dataset.k = k; if (k === 'sth' || k === 'hth') i.classList.add('hue'); return h('div', { class: 'sl' }, h('span', {}, label), o, i);
}
function stDial() { for (const b of $('#stBody').querySelectorAll('[data-dial]')) { const v = Math.round(stGet(b.dataset.dial)), e = b.firstChild; e.textContent = v; e.style.setProperty('--v', Math.abs(v) + '%'); b.classList.toggle('used', !!v); } const i = $('#stBody input[type=range]'), t = stActive(); if (i && t && i.dataset.k === t[0] && document.activeElement !== i) { i.value = stGet(t[0]); i.previousSibling.textContent = Math.round(stGet(t[0])); } }
const stBtn = (label, on, fn, extra = {}) => h('button', { type: 'button', 'aria-pressed': String(!!on), onclick: fn, ...extra }, label);
const dials = () => h('div', { class: 'dials' }, stTools().map(([k, n]) => h('button', { type: 'button', 'data-dial': k, 'aria-pressed': String(stActive()[0] === k), onclick: () => { Z.tool[Z.tab] = k; stPanel(true); stPaint(); } }, h('b', {}), n)));
const stColors = (list, cur, fn) => { const p = h('input', { type: 'color', 'aria-label': 'เลือกสีเอง', oninput: e => { fn(e.target.value); stPaint(); }, onchange: () => { stCommit(); stPanel(true); } }); p.value = cur || list[0]; return h('div', { class: 'sw' }, list.map(c => h('button', { type: 'button', style: 'background:' + c, 'aria-label': 'สี ' + c, 'aria-pressed': String(c === cur), onclick: () => { fn(c); stCommit(); stPanel(true); } })), h('label', { title: 'เลือกสีเอง' }, p)); };
function stPanel(keep) {
  const B = $('#stBody'), row = B.querySelector('.dials,.films'), sx = keep && row ? row.scrollLeft : 0, T = Z.tab, ai = Z.im.ai || {}, need = NEEDS[T]; let out = [];
  $('#stTabs').replaceChildren(...ST_TABS.map(([k, n]) => h('button', { type: 'button', 'aria-current': String(k === T), onclick: () => stTab(k) }, n)));
  const none = (t, b) => [h('div', { class: 'st-none' }, h('p', {}, t), h('div', { class: 'row' }, b))];
  if (need && Z.busy === need) out = [h('div', { class: 'st-none' }, h('i', { class: 'spin' }), h('p', {}, aiPart[need] ? 'กำลังวิเคราะห์รูปในเครื่องของคุณ…' : 'กำลังเตรียม AI ครั้งแรกอาจใช้เวลาสักครู่ รูปไม่ถูกส่งออกจากเครื่อง'))];
  else if (need && Z.err) out = none(Z.err, stBtn('ลองใหม่', false, () => stTab(T), { class: 'soft' }));
  else if (need === 'face' && !(ai.face || []).length) out = none('หาใบหน้าในรูปนี้ไม่เจอ ลองรูปที่เห็นหน้าชัดขึ้น หรือใช้พู่กันแต่งเอง', stBtn('ใช้พู่กัน', false, () => stTab('free'), { class: 'soft' }));
  else if (need === 'pose' && !(ai.pose || []).length) out = none('หาคนในรูปนี้ไม่เจอ ใช้พู่กัน "ดันรูปทรง" ปรับหุ่นเองได้', stBtn('ใช้พู่กัน', false, () => stTab('free'), { class: 'soft' }));
  else if (T === 'filter') {
    const s = level('lo').base, w = 72, k = Math.max(w / s.width, w / s.height), sm = mkCanvas(w, w); sm.getContext('2d').drawImage(s, (w - s.width * k) / 2, (w - s.height * k) / 2, s.width * k, s.height * k);
    if (Z.f !== 'none') out.push(stRange(stTools()[0])); else out.push(h('p', { class: 'st-tip' }, 'เลือกฟิลเตอร์ แล้วปัดซ้ายขวาบนรูปเพื่อปรับความเข้ม'));
    out.push(h('div', { class: 'films' }, Object.entries(FILTERS).map(([id, f]) => { const c = copyOf(sm, w, w); if (id !== 'none') processInto(c, mixAdj({ f: id, fa: 1, adj: {} })); return h('button', { type: 'button', 'aria-pressed': String(Z.f === id), onclick: () => { Z.f = id; Z.fa = 1; stCommit(); stPanel(true); } }, c, h('span', {}, f[0])); })));
  } else if (T === 'curve') out = curvePanel();
  else if (T === 'preset') out = presetPanel();
  else if (T === 'cut') out = cutPanel();
  else if (T === 'free') {
    const b = Z.brush ||= 'push'; out = [h('p', { class: 'st-tip' }, BRUSH_TIP[b] + ' · ถ่างสองนิ้วหรือหมุนล้อเมาส์เพื่อซูม'), h('div', { class: 'st-two' }, stRange(stTools()[0]), b !== 'heal' && stRange(stTools()[1])), h('div', { class: 'chips' }, BRUSH.map(([k, n]) => stBtn(n, k === b, () => { Z.brush = k; stPanel(true); stPaint(); })))];
  } else {
    const a = stActive(); Z.tool[T] = a[0];
    if (T === 'light') out.push(h('div', { class: 'chips' }, stBtn('ปรับอัตโนมัติ', false, stAuto)));
    if (T === 'hsl') out.push(h('div', { class: 'sw hues' }, HUES.map(([k, n, , c]) => h('button', { type: 'button', style: 'background:' + c, 'aria-label': n, title: n, 'aria-pressed': String(k === Z.hue), onclick: () => { Z.hue = k; stPanel(true); } }))));
    if (need === 'face' && ai.face.length > 1) out.push(h('div', { class: 'chips' }, stBtn('ทุกคน', Z.who < 0, () => { Z.who = -1; stPanel(true); stPaint(); }), ai.face.map((_, i) => stBtn('คนที่ ' + (i + 1), Z.who === i, () => { Z.who = i; stPanel(true); stPaint(); }))));
    if (T === 'makeup') out.push(h('div', { class: 'chips' }, LOOKS_MK.map(([n, o]) => stBtn(n, false, () => { for (const i of faces()) { const f = Z.rt.f[i] ||= {}; for (const [k] of MAKEUP) { delete f[k]; delete f[k + '#']; } Object.assign(f, o); } stCommit(); stPanel(true); }))));
    if (T === 'skin') out.push(h('div', { class: 'chips' }, [['ธรรมชาติ', { sm: 34, br: 14, ev: 22, rd: 20, ub: 30, ey: 18 }], ['เนียนใส', { sm: 58, br: 30, ev: 40, rd: 34, sn: 24, ub: 48, ey: 30, tw: 30 }], ['จัดเต็ม', { sm: 82, br: 44, ev: 60, rd: 50, sn: 44, ub: 70, ey: 46, tw: 50, dt: 30 }]].map(([n, o]) => stBtn(n, false, () => { for (const i of faces()) Object.assign(Z.rt.f[i] ||= {}, o); stCommit(); stPanel(true); }))));
    if (T === 'back') { const bg = Z.rt.bg; out.push(h('div', { class: 'chips' }, stBtn('ลบพื้นหลัง', bg.cut, () => { Z.auto = true; stTab('cut'); }), stBtn('พื้นหลังเดิม', !has(bg), () => { stReset('back'); })), stColors(['#ffffff', '#fbeeda', '#e9cfa6', '#a0714a', '#c9483f', '#f0b7a8', '#cfdfdc', '#7fa9b5', '#3b2a2a'], bg.color, c => { for (const k of ['cut', ...BACK.map(b => b[0])]) delete Z.rt.bg[k]; Z.rt.bg.color = c; })); }
    out.push(stRange(a)); if (T === 'makeup' && a[3]) { const k = a[0] + '#', i = faces()[0]; out.push(stColors(MK_COLORS[a[0]], (Z.rt.f[i] || {})[k] || a[3], c => { for (const j of faces()) { const f = Z.rt.f[j] ||= {}; f[k] = c; if (!f[a[0]]) f[a[0]] = 50; } })); }
    out.push(dials()); if (T === 'face' || T === 'body') out.push(h('p', { class: 'st-tip' }, 'จับจุดบนรูปแล้วลากได้เลย หรือปัดซ้ายขวาบนรูปเพื่อปรับเครื่องมือที่เลือก'));
  }
  if (!Z.busy && T !== 'preset') out.push(h('button', { type: 'button', class: 'linkish', onclick: () => stReset(T) }, 'ล้างค่าในหมวดนี้'));
  B.replaceChildren(...out.flat(3).filter(Boolean)); const r2 = B.querySelector('.dials,.films'); if (r2 && keep) r2.scrollLeft = sx; stDial(); stSync(); $('#stTabs [aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function stSync() { $('#stUndo').disabled = Z.hi === 0; $('#stRedo').disabled = Z.hi >= Z.hist.length - 1; stDial(); }
function stReset(T) {
  if (T === 'filter') { Z.f = 'none'; Z.fa = 1; } else if (T === 'hsl') delete Z.adj.hsl; else if (T === 'curve') delete Z.adj.cur; else if (T === 'body') Z.rt.b = {}; else if (T === 'back' || T === 'cut') { Z.rt.bg = {}; Z.rt.mk = null; Z.note = ''; Z.ct = 'edge'; } else if (T === 'free') { Z.rt.push = null; Z.rt.paint = null; Z.rt.heal = []; Z.geo++; }
  else if ('light,color,fx'.includes(T)) for (const [k] of stTools()) delete Z.adj[k]; else for (const i of faces()) for (const [k] of stTools()) { const f = Z.rt.f[i]; if (f) { delete f[k]; delete f[k + '#']; } } stCommit(); stPanel(true);
}
/* balances exposure, contrast and white from the photo's histogram */
function stAuto() {
  const c = level('lo').base, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, H = new Uint32Array(256); let n = 0, r = 0, g = 0, b = 0, m = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const l = Math.round(d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114); H[l]++; n++; m += l; r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  if (!n) return; const pc = p => { let s = 0; for (let i = 0; i < 256; i++) if ((s += H[i]) >= n * p) return i; return 255; }, lo = pc(.01), hi_ = pc(.99), cl = (v, a) => Math.round(Math.max(-a, Math.min(a, v))); m /= n;
  Object.assign(Z.adj, { b: cl((122 - m) * .45, 38), c: cl((215 - (hi_ - lo)) * .22, 26), hi: cl(-Math.max(0, hi_ - 246) * 2.4, 30), sh: cl(Math.max(0, 40 - pc(.2)) * .7, 28), wh: cl((244 - hi_) * .5, 26), bl: cl((8 - lo) * .7, 24), w: cl((b - r) / n * .3, 16), t: cl((g - (r + b) / 2) / n * .35, 12), vi: 14 }); stCommit(); stPanel(true); stHud('ปรับอัตโนมัติแล้ว');
}
/* ---------- curve ---------- */
function curvePanel() {
  const c = h('canvas', { class: 'curve', width: '400', height: '400', 'aria-label': 'เส้นโค้งปรับแสง ลากจุดเพื่อปรับ แตะสองครั้งเพื่อลบจุด' }), pts = () => (Z.adj.cur ||= {})[Z.ch] ||= clone(CURVE0), col = { m: '#6d4a34', r: '#c9483f', g: '#4c8a5a', b: '#4478c9' }; let g = -1;
  const draw = () => { const x = c.getContext('2d'), p = Z.adj.cur?.[Z.ch] || CURVE0, L = curveLut(p), P = v => 20 + v * 360; x.clearRect(0, 0, 400, 400); x.fillStyle = '#fffaf0'; x.fillRect(20, 20, 360, 360); x.strokeStyle = '#e3cfae'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(P(i / 4), 20); x.lineTo(P(i / 4), 380); x.moveTo(20, P(i / 4)); x.lineTo(380, P(i / 4)); x.stroke(); } x.strokeStyle = col[Z.ch]; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 100; i++) x.lineTo(P(i / 100), P(1 - L[Math.round(i * 10.24)])); x.stroke(); for (const q of p) { x.beginPath(); x.arc(P(q[0]), P(1 - q[1]), 11, 0, TAU); x.fillStyle = '#fffaf0'; x.fill(); x.stroke(); } };
  const at = e => { const r = c.getBoundingClientRect(), f = v => Math.max(0, Math.min(1, v)); return [f(((e.clientX - r.left) / r.width * 400 - 20) / 360), f(1 - ((e.clientY - r.top) / r.height * 400 - 20) / 360)]; };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); const p = pts(), q = at(e); g = p.findIndex(a => Math.hypot(a[0] - q[0], a[1] - q[1]) < .09); if (g < 0 && p.length < 8) { p.push([...q]); p.sort((a, b) => a[0] - b[0]); g = p.findIndex(a => a[0] === q[0]); } draw(); };
  c.onpointermove = e => { if (g < 0) return; const p = pts(), q = at(e), end = g === 0 || g === p.length - 1; if (!end) q[0] = Math.max(p[g - 1][0] + .02, Math.min(p[g + 1][0] - .02, q[0])); else q[0] = g ? Math.max(p[g - 1][0] + .02, q[0]) : Math.min(p[1][0] - .02, q[0]); p[g] = q; Z.fast = true; draw(); stPaint(); };
  c.onpointerup = c.onpointercancel = () => { if (g >= 0) { g = -1; stCommit(); } }; c.ondblclick = e => { const p = pts(), q = at(e), i = p.findIndex(a => Math.hypot(a[0] - q[0], a[1] - q[1]) < .09); if (i > 0 && i < p.length - 1) { p.splice(i, 1); draw(); stCommit(); } }; draw();
  return [h('div', { class: 'curve-box' }, c, h('div', { class: 'chips wrapc' }, [['m', 'รวม'], ['r', 'แดง'], ['g', 'เขียว'], ['b', 'น้ำเงิน']].map(([k, n]) => stBtn(n, Z.ch === k, () => { Z.ch = k; stPanel(true); })), [['คอนทราสต์นุ่ม', [[0, 0], [.25, .19], [.75, .82], [1, 1]]], ['แมตต์', [[0, .1], [.3, .3], [.75, .8], [1, .95]]], ['สว่างกลาง', [[0, 0], [.5, .6], [1, 1]]]].map(([n, p]) => stBtn(n, false, () => { Z.adj.cur = { ...Z.adj.cur, [Z.ch]: clone(p) }; stCommit(); stPanel(true); }))))];
}
/* ---------- own recipes ---------- */
const recipes = () => store.get('recipes', []);
function presetPanel() {
  const list = recipes(), inp = h('input', { type: 'text', maxlength: '24', placeholder: 'ตั้งชื่อสูตร', 'aria-label': 'ชื่อสูตร' });
  return [h('p', { class: 'st-tip' }, 'เก็บฟิลเตอร์ สี ผิว หน้า และเมกอัปที่ปรับไว้ ใช้ซ้ำกับรูปอื่นในแตะเดียว'), h('div', { class: 'row two' }, inp, stBtn('บันทึกสูตร', false, () => { const r = { n: inp.value.trim() || 'สูตร ' + (list.length + 1), f: Z.f, fa: Z.fa, adj: Z.adj, face: Z.rt.f.find(has) || {}, body: Z.rt.b }; store.set('recipes', [r, ...list].slice(0, 30)); toast(store.ok() ? 'บันทึกสูตรแล้ว' : 'ใช้ได้จนปิดหน้านี้ เปิด "จำการตั้งค่า" ในตั้งค่าเพื่อเก็บถาวร'); stPanel(); }, { class: 'soft' })),
  list.map((r, i) => h('div', { class: 'recipe' }, stBtn(r.n, false, async () => { const me = Z; Z.f = r.f; Z.fa = r.fa; Z.adj = clone(r.adj || {}); if (has(r.face)) { toast('กำลังหาใบหน้า…'); await aiFind(me.im, 'face').catch(() => []); if (Z !== me) return; Z.rt.f = (Z.im.ai?.face || []).map(() => clone(r.face)); } if (has(r.body)) { await aiFind(me.im, 'pose').catch(() => []); if (Z !== me) return; Z.rt.b = clone(r.body); } Z.lv = {}; stCommit(); toast('ใช้สูตร ' + r.n + ' แล้ว'); }), h('button', { type: 'button', 'aria-label': 'ลบสูตร ' + r.n, onclick: () => { store.set('recipes', list.filter((_, j) => j !== i)); stPanel(); } }, icon('trash'))))];
}
/* ---------- pointer: swipe, pull, brush, pinch ---------- */
{
  const cv = $('#stCv'), at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const endPeek = () => { if (Z && Z.peek) { Z.peek = false; stPaint(); } };
  cv.addEventListener('pointerdown', e => {
    if (!Z || Z.saving) return; const p = at(e); try { cv.setPointerCapture(e.pointerId); } catch { } Z.pts.set(e.pointerId, p); clearTimeout(Z.hold);
    if (Z.pts.size === 2) { if (Z.g && Z.g.k === 'brush' && Z.g.n < 4) { const s = Z.hist[Z.hi]; Z.rt = cloneRt(s.rt); Z.geo++; for (const L of Object.values(Z.lv)) L.kp = L.k0 = null; } else if (Z.g && Z.g.moved) stCommit(); endPeek(); const [a, b] = [...Z.pts.values()]; Z.g = { k: 'view', d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: mid(a, b), v: { ...Z.view } }; return; }
    if (Z.pts.size > 2) return;
    if (e.button === 1) { Z.g = { k: 'pan', p, v: { ...Z.view } }; return; }
    if (tapping()) { Z.g = { k: 'tap', p }; return; }
    if (painting()) { Z.cur = p; const q = toImg(...p); if (Z.tab === 'free' && Z.brush === 'heal') { Z.g = { k: 'heal', p }; return stPaint(); } Z.g = { k: 'brush', q, n: 0 }; stBrush(q, q); return; }
    const touch = e.pointerType !== 'mouse' ? 26 : 16, near = stHandles().map(t => [t, Math.hypot(t.X - p[0], t.Y - p[1])]).sort((a, b) => a[1] - b[1])[0];
    if (near && near[1] < touch) { const t = near[0]; Z.tool[Z.tab] = t.tool; if (t.face != null && Z.im.ai.face.length > 1) Z.who = t.face; Z.g = { k: 'pull', p, t, v: stGet(t.tool), min: stTools().find(x => x[0] === t.tool)[2] }; stPanel(true); stPaint(); return; }
    const a = Z.tab === 'curve' || Z.tab === 'preset' || Z.busy || (Z.tab === 'cut' && !isCut()) || (Z.tab === 'filter' && Z.f === 'none') || (NEEDS[Z.tab] && NEEDS[Z.tab] !== 'seg' && !(Z.im.ai?.[NEEDS[Z.tab]] || []).length) ? null : stActive(); Z.g = { k: 'swipe', p, a, v: a ? stGet(a[0]) : 0, view: { ...Z.view } };
    Z.hold = setTimeout(() => { if (Z && Z.g && Z.g.k === 'swipe' && !Z.g.dir) { Z.peek = true; Z.g.dir = 'peek'; stHud('รูปต้นฉบับ'); stPaint(); } }, 330);
  });
  cv.addEventListener('pointermove', e => {
    if (!Z) return; const p = at(e); if (!Z.pts.has(e.pointerId)) { if (painting() && e.pointerType === 'mouse') { Z.cur = p; stPaint(); } else cv.style.cursor = tapping() ? 'crosshair' : stHandles().some(t => Math.hypot(t.X - p[0], t.Y - p[1]) < 16) ? 'grab' : 'ew-resize'; return; }
    Z.pts.set(e.pointerId, p); const g = Z.g; if (!g) return;
    if (g.k === 'view') { if (Z.pts.size < 2) return; const [a, b] = [...Z.pts.values()], m = mid(a, b), k = Math.max(1, Math.min(8, g.v.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(20, g.d))), f = k / g.v.k; Z.view = { k, x: m[0] - Z.vw / 2 - (g.m[0] - Z.vw / 2 - g.v.x) * f, y: m[1] - Z.vh / 2 - (g.m[1] - Z.vh / 2 - g.v.y) * f }; return stPaint(); }
    if (g.k === 'pan') { Z.view.x = g.v.x + p[0] - g.p[0]; Z.view.y = g.v.y + p[1] - g.p[1]; return stPaint(); }
    if (g.k === 'heal') { Z.cur = p; return stPaint(); }
    if (g.k === 'brush') { Z.cur = p; for (const ev of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) { const q = toImg(...at(ev)); stBrush(g.q, q); g.q = q; } return; }
    const dx = p[0] - g.p[0], dy = p[1] - g.p[1];
    if (g.k === 'pull') { const r = stRect(), d = (dx * g.t.ax[0] + dy * g.t.ax[1]) / r.w / g.t.reach * 100, v = Math.round(Math.max(g.min, Math.min(100, g.v + d))); Z.fast = g.moved = true; stSet(g.t.tool, v); stHud(stActive()[1], v); stDial(); return stPaint(); }
    if (g.k === 'swipe') {
      if (!g.dir) { if (Math.hypot(dx, dy) < 7) return; clearTimeout(Z.hold); g.dir = g.a && Math.abs(dx) > Math.abs(dy) ? 'x' : 'pan'; }
      if (g.dir === 'pan') { Z.view.x = g.view.x + dx; Z.view.y = g.view.y + dy; return stPaint(); }
      if (g.dir === 'x') { const min = g.a[2], v = Math.round(Math.max(min, Math.min(100, g.v + dx / Math.min(620, Z.vw * .8) * (100 - min)))); Z.fast = g.moved = true; stSet(g.a[0], v); stHud(g.a[1], v); stDial(); stPaint(); }
    }
  });
  const end = e => {
    if (!Z || !Z.pts.has(e.pointerId)) return; Z.pts.delete(e.pointerId); clearTimeout(Z.hold); const g = Z.g, p = at(e); endPeek(); if (g && g.k === 'view' && Z.pts.size) { return; } Z.g = null; if (!g) return;
    if (g.k === 'heal' && e.type === 'pointerup') { const [x, y] = toImg(...p), r = brushR(); if (x > 0 && y > 0 && x < 1 && y < Z.q) { const s = { x, y, r }, L = level('hi'); [s.x, s.y] = stUnwarp(x, y); [s.ox, s.oy] = healPick(L.base, s); Z.rt.heal.push(s); stCommit(); } }
    if (g.k === 'tap' && e.type === 'pointerup' && Math.hypot(p[0] - g.p[0], p[1] - g.p[1]) < 14) cutTap(...toImg(...p));
    if (g.k === 'brush' || g.moved) stCommit(); if (e.pointerType !== 'mouse') Z.cur = null;
    if (g.k === 'swipe' && !g.dir && e.type === 'pointerup') { // a tap picks a person, a double tap zooms
      const now = performance.now(); if (now - (Z.tap || 0) < 300) { const k = Z.view.k > 1.2 ? 1 : 2.5; Z.view = k === 1 ? { k: 1, x: 0, y: 0 } : { k, x: (Z.vw / 2 - p[0]) * k, y: (Z.vh / 2 - p[1]) * k }; Z.tap = 0; } else { Z.tap = now; const f = Z.im.ai?.face; if (NEEDS[Z.tab] === 'face' && f && f.length > 1) { const [x, y] = toImg(...p), i = f.findIndex(l => { const G = faceGeo(l, Z.q); return Math.hypot(x - G.c[0], y - G.c[1]) < G.fh * .7; }); Z.who = i; stPanel(true); } }
    }
    stPaint();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', () => { if (Z && !Z.pts.size && Z.cur) { Z.cur = null; stPaint(); } });
  cv.addEventListener('wheel', e => { if (!Z) return; e.preventDefault(); const p = at(e), k = Math.max(1, Math.min(8, Z.view.k * Math.exp(-e.deltaY * .0016))), f = k / Z.view.k; Z.view = { k, x: p[0] - Z.vw / 2 - (p[0] - Z.vw / 2 - Z.view.x) * f, y: p[1] - Z.vh / 2 - (p[1] - Z.vh / 2 - Z.view.y) * f }; stPaint(); }, { passive: false });
}
/* where a point of the reshaped picture came from, so spots and strokes land on the right place */
function stUnwarp(x, y) { const k = Z.geo + JSON.stringify([Z.rt.f, Z.rt.b]); if (Z.mk !== k) { Z.mk = k; Z.map = warpMap(Z.rt, Z.im.ai || {}, Z.q); } return Z.map ? Z.map(x, y) : [x, y]; }
function stBrush(a, b) {
  const g = Z.g, m = Z.tab === 'cut' ? Z.ct : Z.brush, r = brushR(), amt = Z.amt / 100; Z.fast = true; const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / (r * .25)));
  if (Z.tab === 'cut') { const M = Z.rt.mk ||= newMk(Z.q); for (let i = d ? 1 : 0; i <= n; i++) mkDab(M, ...stUnwarp(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), r, m === 'keep' ? 1 : -1, amt); }
  else if ('push,big,small,undo'.includes(m)) { if (m === 'undo' && !Z.rt.push) return; const G = Z.rt.push ||= pushGrid(Z.q); if (!d && m === 'push') return; for (let i = 1; i <= n; i++) pushStroke(G, Z.q, m, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, (b[0] - a[0]) / n, (b[1] - a[1]) / n, r, m === 'push' ? .35 + amt * .65 : amt * 1.4); G.n = (G.n || 0) + 1; Z.geo++; }
  else { const P = Z.rt.paint ||= newPaint(Z.q); for (let i = 1; i <= n; i++) paintDab(P, m, ...stUnwarp(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), r, amt * .32, m === 'erase'); }
  g.n++; stPaint();
}
/* ---------- finish ---------- */
function gcImages() { const keep = new Set([...hist.join('').matchAll(/"img":"(p\d+)"/g)].map(m => m[1])); for (const p of allPhotos()) keep.add(p.img); for (const id of [...keep]) { let im = images.get(id); while (im && (im.from || im.rtOf)) { const n = im.rtOf || im.from.img; keep.add(n); im = images.get(n); } } for (const [id, im] of images) if ((im.from || im.rtOf) && !keep.has(id)) images.delete(id); }
async function stDone() {
  if (!Z || Z.saving) return; const S = Z, b = $('#stOk'); S.saving = true; b.disabled = true; b.textContent = 'กำลังทำ…'; await new Promise(r => setTimeout(r, 40));
  try {
    let id = S.id; if (!rtEmpty(S.rt)) { const c = bakeRt(S); id = register(c, c.width, c.height); const im = images.get(id); im.rtOf = S.id; im.rt = cloneRt(S.rt); im.poly = S.im.poly; }
    const L = curLayer(); change(() => { Object.assign(S.ph, { img: id, f: S.f, fa: S.fa, adj: S.adj }); if (S.rt.bg.cut && L && L.t === 'p') L.st = 'none'; }); gcImages(); stClose();
  } catch (e) { console.error(e); toast('ทำรูปไม่สำเร็จ ลองใหม่อีกครั้ง'); S.saving = false; }
  b.disabled = false; b.textContent = 'เสร็จ';
}
function stClose() { Z = null; $('#studio').close(); }
function stCancel() { if (Z && Z.hi > 0 && !confirm('ทิ้งการแต่งรูปรอบนี้ใช่ไหม')) return; stClose(); }
$('#stUndo').append(icon('undo')); $('#stRedo').append(icon('redo')); $('#stNo').append(icon('x'));
$('#stUndo').onclick = () => stStep(-1); $('#stRedo').onclick = () => stStep(1); $('#stOk').onclick = stDone; $('#stNo').onclick = stCancel; $('#studio').addEventListener('cancel', e => { e.preventDefault(); stCancel(); });
{ const c = $('#stCmp'), on = v => { if (Z) { Z.peek = v; stPaint(); } }; c.onpointerdown = e => { c.setPointerCapture(e.pointerId); on(true); }; c.onpointerup = c.onpointercancel = () => on(false); c.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') on(true); }; c.onkeyup = () => on(false); c.oncontextmenu = e => e.preventDefault(); }
$('#studio').addEventListener('keydown', e => { if (!Z || e.target.type === 'text') return; const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (m && k === 'z') { e.preventDefault(); stStep(e.shiftKey ? 1 : -1); } if (m && k === 'y') { e.preventDefault(); stStep(1); } if (painting() && (k === '[' || k === ']')) { Z.size = Math.max(1, Math.min(100, Z.size + (k === ']' ? 5 : -5))); stPanel(true); } });
new ResizeObserver(stSize).observe($('#stCv').parentElement);
