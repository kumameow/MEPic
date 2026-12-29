'use strict';
/* MEPic – editor UI */

const $ = s => document.querySelector(s);
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v == null) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v); }
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
}
const IC = {
  wipe: 'M8 20h12M4 15L14 5l6 6-9 9H8zM9 10l6 6',
  face: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 10h.01M15 10h.01M8.5 14.5q3.500 3 7 0', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', phone: 'M7 3h10v18H7zM12 8v6M9.500 11.500l2.500 2.500 2.500-2.500M11 18h2',
  crop: 'M7 2v15h15M2 7h15v15', cut: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.2 8L20 19M8.2 16L20 5', lift: 'M4 13v7h16v-7M12 16V3M8 7l4-4 4 4',
  tpl: 'M4 5h16v14H4zM4 10h16M10 10v9', lay: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z', photo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.2h.01', frame: 'M3 3h18v18H3zM7 7h10v10H7z', bg: 'M12 3l8 8-8 8-8-8zM12 3v16M20 17q2 3 0 4-2-1 0-4', stk: 'M12 21a9 9 0 1 1 9-9c-5 0-9 4-9 9zM8.5 10h.01M14 9h.01M8 13.5q2 2 4 1', text: 'M5 6V4h14v2M12 4v16M9 20h6', pen: 'M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4',
  undo: 'M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3', redo: 'M16 5l4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h3', x: 'M6 6l12 12M18 6L6 18', dup: 'M9 9h11v11H9zM5 15H4V4h11v1', rot: 'M8 4H4v4M16 20h4v-4M4 4l16 16', plus: 'M12 5v14M5 12h14', turn: 'M20 11a8 8 0 1 0-2 6M20 5v6h-6', flip: 'M12 3v18M9 7l-6 10h6zM15 7l6 10h-6z', swap: 'M7 4L3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', up: 'M12 20V5M6 11l6-6 6 6', down: 'M12 4v15M6 13l6 6 6-6', magic: 'M4 20L15 9M17 3v4M15 5h4M20 11v3M18.5 12.5h3M8 4v3M6.5 5.5h3', free: 'M4 7l9-3 3 9-9 3zM12 20h8v-7', upl: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4'
};
const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${IC[n]}"/>`; return s; };
let toastT; const toast = m => { const t = $('#toast'); t.textContent = m; try { t.hidePopover(); t.showPopover(); } catch { } t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); };

/* ---------- state ---------- */
const ratioH = rt => { const r = RATIOS.find(r => r[0] === rt); return Math.round(DW * r[2] / r[1]); };
const clone = o => JSON.parse(JSON.stringify(o));
function docFromTpl(t, photos = []) {
  const H = ratioH(t.rt);
  return { H, rt: t.rt, lay: t.lay, gap: t.gap, mar: t.mar, rad: t.rad, bg: clone(t.bg), frs: t.fr ? [{ id: t.fr.id, c: t.fr.c || [] }] : [], cells: photos.map(p => p && { ...p, z: 1, ox: 0, oy: 0 }), layers: t.layers.map(l => ({ ...clone(l), x: l.x * DW, y: l.y * H })), tpl: t.n };
}
let doc = docFromTpl(TEMPLATES[0]), sel = null, tab = 'tpl', swapFrom = null, dirty = false;
let hist = [JSON.stringify(doc)], hi = 0;
const cv = $('#cv'), cx = cv.getContext('2d'); let cs = 1; // css px per document unit
const pen = { pen: 'pen', c: '#b5472f', sw: 12 };
const pick = { tpl: 'xmas', frame: 'xmas', stk: 'mascot', lay: 'all' };

let queued = false;
function paint() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; render(cx, doc, { scale: cv.width / DW, mode: 'edit' }); placeSel(); }); }
function commit() {
  const s = JSON.stringify(doc); if (s === hist[hi]) return;
  hist = hist.slice(Math.max(0, hi - 60), hi + 1); hist.push(s); hi = hist.length - 1; dirty = true; syncTop();
}
function step(d) { if (!hist[hi + d]) return; hi += d; doc = JSON.parse(hist[hi]); sel = null; swapFrom = null; layoutStage(); refresh(); syncTop(); }
function syncTop() { $('#undo').disabled = hi === 0; $('#redo').disabled = hi >= hist.length - 1; }
function change(fn, re = true) { fn(); commit(); paint(); if (re) refresh(); }

function layoutStage() {
  const f = $('#fit').getBoundingClientRect(), small = innerWidth <= 900, padX = small ? 26 : 60, top = small ? 36 : 80, bot = small ? 18 : 34;
  const s = Math.max(.05, Math.min((f.width - padX * 2) / DW, (f.height - top - bot) / doc.H)); cs = s;
  const w = Math.round(DW * s), hh = Math.round(doc.H * s), dpr = Math.min(2, devicePixelRatio || 1);
  const W = $('#wrap'); W.style.width = w + 'px'; W.style.height = hh + 'px'; W.style.marginTop = (top - bot) + 'px';
  cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr);
  const p = $('#peekers'), z = Math.min(small ? 46 : 92, w * .3); p.width = z * 2.1 * dpr; p.height = z * .74 * dpr; p.style.width = z * 2.1 + 'px'; p.style.height = z * .74 + 'px';
  const c = p.getContext('2d'); c.scale(dpr, dpr); drawSticker(c, 'bearpeekx', z * .5, z * .46, z); drawSticker(c, 'tabbypeekx', z * 1.56, z * .47, z * .8);
  paint();
}

/* ---------- selection ---------- */
const curLayer = () => sel && sel.k === 'layer' ? doc.layers[sel.i] : null;
const curPhoto = () => sel && sel.k === 'cell' ? doc.cells[sel.i] || null : curLayer() && curLayer().t === 'p' ? curLayer().ph : null;
function select(s) {
  const was = JSON.stringify(sel); sel = s; if (JSON.stringify(s) !== was) { renderCtx(); if (['photo', 'text', 'stk'].includes(tab)) renderPanel(true); } placeSel();
}
function placeSel() {
  const b = $('#sel'); let g = null; const L = curLayer();
  if (L) { const q = layerBox(L); g = { cx: L.x, cy: L.y, w: q.w, h: q.h, r: L.r || 0 }; }
  else if (sel && sel.k === 'cell') g = cellGeom(doc)[sel.i];
  if (!g) { b.hidden = true; return; }
  syncDeg(); b.hidden = false; b.classList.toggle('cell-sel', !L); b.classList.toggle('photo-sel', !!L && L.t === 'p');
  const w = Math.max(24, g.w * cs), hh = Math.max(24, g.h * cs); b.style.width = w + 'px'; b.style.height = hh + 'px';
  b.style.transform = `translate(${g.cx * cs - w / 2}px,${g.cy * cs - hh / 2}px) rotate(${g.r}rad)`;
}
const CB = (ic, label, fn, cls) => h('button', { type: 'button', onclick: fn, class: cls }, icon(ic), label);
function renderCtx() {
  const c = $('#ctx'), L = curLayer(), ph = curPhoto(); let a = [];
  if (swapFrom != null) a = [h('p', {}, 'แตะช่องที่อยากสลับด้วย'), CB('x', 'ยกเลิก', () => { swapFrom = null; renderCtx(); })];
  else if (!sel) a = [h('p', {}, tab === 'draw' ? 'ลากบนรูปเพื่อวาด' : 'แตะช่องเพื่อใส่รูป หรือแตะสติกเกอร์เพื่อแก้')];
  else {
    if (sel.k === 'cell' && !ph) a.push(CB('plus', 'ใส่รูป', () => pickFiles(sel.i)));
    if (ph) a.push(CB('magic', 'แต่งรูป', () => openStudio(), 'hot'), CB('crop', 'ครอป', () => openCrop('crop')), CB('wipe', 'ลบพื้นหลัง', () => openStudio('cut')), CB('cut', 'ตัดอิสระ', () => openCrop('cut')), degBox(), CB('upl', 'เปลี่ยนรูป', () => pickFiles(sel.k === 'cell' ? sel.i : 'layer')), CB('turn', 'หมุน 90°', () => { setDeg(getDeg() + 90); commit(); }), CB('flip', 'พลิก', () => change(() => { ph.fx = !ph.fx; }, false)));
    if (sel.k === 'cell' && ph) a.push(CB('lift', 'ยกมาวางอิสระ', liftCell), CB('swap', 'สลับที่', () => { swapFrom = sel.i; renderCtx(); }), CB('trash', 'นำออก', () => change(() => { doc.cells[sel.i] = null; }), 'warn'));
    if (L) {
      if (L.t !== 'p') a.push(degBox());
      if (L.t === 't') a.push(CB('text', 'แก้ข้อความ', () => { setTab('text'); $('#panel textarea')?.focus(); }));
      if (L.t === 's') a.push(!STICKERS[L.id][4] && CB('bg', 'สี', () => setTab('stk')), CB('flip', 'พลิก', () => change(() => { L.fx = !L.fx; }, false)));
      a.push(CB('up', 'ขึ้นหน้า', () => zorder(1)), CB('down', 'ลงหลัง', () => zorder(-1)), CB('dup', 'ทำซ้ำ', dupLayer), CB('trash', 'ลบ', delLayer, 'warn'));
    }
  }
  c.replaceChildren(...a.filter(Boolean));
}
/* rotation in degrees for whatever is selected: a free item turns itself, a photo in a slot turns inside its slot */
const spin = () => curLayer() || curPhoto();
const getDeg = () => { const o = spin(); if (!o) return 0; let d = (o.r || 0) * 180 / Math.PI % 360; if (d > 180) d -= 360; if (d <= -180) d += 360; return Math.round(d * 10) / 10; };
function setDeg(d) { const o = spin(); if (!o || !isFinite(d)) return; o.r = d * Math.PI / 180; paint(); }
function syncDeg() { const d = getDeg(); for (const e of document.querySelectorAll('[data-deg]')) { if (e !== document.activeElement || e.type === 'range') e.value = d; if (e.type === 'range') e.previousSibling.textContent = d + '°'; } }
function degBox() {
  const go = d => { setDeg(getDeg() + d); syncDeg(); commit(); };
  return h('div', { class: 'deg' }, h('button', { type: 'button', 'aria-label': 'หมุนซ้าย 1 องศา', onclick: () => go(-1) }, '−'), h('label', {}, h('input', { type: 'number', 'data-deg': '1', min: '-360', max: '360', step: '1', inputmode: 'text', 'aria-label': 'องศาการหมุน', oninput: e => setDeg(parseFloat(e.target.value)), onchange: () => { commit(); syncDeg(); }, onkeydown: e => { if (e.key === 'Enter') e.target.blur(); } }), '°'), h('button', { type: 'button', 'aria-label': 'หมุนขวา 1 องศา', onclick: () => go(1) }, '+'));
}
function degSlider() { const e = slider('หมุน (องศา)', -180, 180, getDeg(), v => setDeg(v), '°'), i = e.querySelector('input'); i.dataset.deg = '1'; i.addEventListener('dblclick', () => { setDeg(0); commit(); }); return e; }
function liftCell() { const i = sel.i, g = cellGeom(doc)[i], ph = doc.cells[i]; change(() => { doc.cells[i] = null; doc.layers.push({ t: 'p', ph: { ...ph, r: 0, z: 1, ox: 0, oy: 0 }, w: g.w * .8, h: g.h * .8, st: g.st || 'border', x: g.cx, y: g.cy, r: (g.r || 0) + (ph.r || 0) }); sel = { k: 'layer', i: doc.layers.length - 1 }; }); toast('ลากไปวางซ้อนตรงไหนก็ได้'); }
function swapCells(a, b) { change(() => { const t = doc.cells[a] || null; doc.cells[a] = doc.cells[b] || null; doc.cells[b] = t; for (const i of [a, b]) if (doc.cells[i]) Object.assign(doc.cells[i], { z: 1, ox: 0, oy: 0 }); sel = { k: 'cell', i: b }; }); }
function zorder(d) { const i = sel.i, j = i + d; if (j < 0 || j >= doc.layers.length) return; change(() => { const [l] = doc.layers.splice(i, 1); doc.layers.splice(j, 0, l); sel = { k: 'layer', i: j }; }, false); }
function dupLayer() { const L = clone(curLayer()); L.x += 40; L.y += 40; addLayer(L); }
function delLayer() { const i = sel.i; change(() => { doc.layers.splice(i, 1); sel = null; }); }
function addLayer(L) { change(() => { doc.layers.push(L); sel = { k: 'layer', i: doc.layers.length - 1 }; }); }

/* ---------- photos ---------- */
let fileTarget = null;
function pickFiles(target = null) { fileTarget = target; const f = $('#file'); f.multiple = target !== 'layer'; f.value = ''; f.click(); }
$('#file').onchange = e => addFiles([...e.target.files], fileTarget);
function loadImage(src) { return new Promise((ok, no) => { const el = new Image(); el.onload = () => ok(el); el.onerror = no; el.src = src; }); }
let imgN = 0;
function register(el, w, hh) {
  const id = 'p' + (++imgN), k = Math.min(1, 1200 / Math.max(w, hh)), prev = mkCanvas(w * k, hh * k), x = prev.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(el, 0, 0, prev.width, prev.height);
  images.set(id, { el, w, h: hh, prev }); return id;
}
async function addFiles(files, target = null) {
  const ids = []; let bad = 0;
  for (const f of files) { try { const el = await loadImage(URL.createObjectURL(f)); if (!el.naturalWidth) throw 0; ids.push(register(el, el.naturalWidth, el.naturalHeight)); } catch { bad++; } }
  if (ids.length) { placePhotos(ids, target); if (wantStudio) { const t = wantStudio, c = doc.cells.findIndex(p => p && p.img === ids[0]); wantStudio = null; if (c >= 0) select({ k: 'cell', i: c }); openStudio(t); } }
  if (bad) toast(`เปิดไม่ได้ ${bad} ไฟล์ ลองแปลงเป็น JPG หรือ PNG ก่อน`);
}
function photoLayer(img, i = 0) { const im = images.get(img), k = Math.sqrt(170000 / (im.w * im.h)), w = im.w * k, hh = im.h * k; return { t: 'p', ph: newPhoto(img), w, h: hh, st: 'border', x: DW * (.35 + (i * .17) % .4), y: doc.H * (.35 + (i * .23) % .35), r: ((i * 37) % 17 - 8) * Math.PI / 180 }; }
function placePhotos(ids, target) {
  change(() => {
    if (target === 'layer' && curLayer() && curLayer().t === 'p') { const L = curLayer(), im = images.get(ids[0]), a = L.w * L.h; L.ph = newPhoto(ids[0]); L.w = Math.sqrt(a * im.w / im.h); L.h = a / L.w; return; }
    if (!doc.lay) { ids.forEach((id, i) => doc.layers.push(photoLayer(id, doc.layers.length + i))); sel = { k: 'layer', i: doc.layers.length - 1 }; return; }
    const q = [...ids]; if (typeof target === 'number') doc.cells[target] = newPhoto(q.shift());
    let n = LAYOUTS[doc.lay].n; const empty = () => { for (let i = 0; i < n; i++) if (!doc.cells[i]) return i; return -1; };
    const have = doc.cells.filter(Boolean).length + q.length;
    if (!doc.tpl && have > n) { const id = Object.keys(LAYOUTS).find(k => LAYOUTS[k].kind === 'grid' && LAYOUTS[k].n === Math.min(have, 12)); if (id) { doc.lay = id; n = LAYOUTS[id].n; } }
    while (q.length) { const i = empty(); if (i < 0) break; doc.cells[i] = newPhoto(q.shift()); }
    if (q.length) toast(`ช่องเต็มแล้ว อีก ${q.length} รูปรออยู่ในแท็บรูปภาพ`);
  });
}
function useImage(id) {
  if (sel && sel.k === 'cell') return change(() => { doc.cells[sel.i] = newPhoto(id); });
  if (curLayer() && curLayer().t === 'p') return placePhotos([id], 'layer');
  if (doc.lay) { const n = LAYOUTS[doc.lay].n; for (let i = 0; i < n; i++) if (!doc.cells[i]) return change(() => { doc.cells[i] = newPhoto(id); }); return toast('ช่องเต็มแล้ว เลือกช่องที่จะเปลี่ยนก่อน'); }
  placePhotos([id]);
}
function addSamples() { const n = Math.max(3, Math.min(6, doc.lay ? LAYOUTS[doc.lay].n : 3)); placePhotos(Array.from({ length: n }, (_, i) => { const c = demoScene(i); return register(c, c.width, c.height); })); }
const allPhotos = () => [...doc.cells.filter(Boolean), ...doc.layers.filter(l => l.t === 'p').map(l => l.ph)];
// empty slots pick up photos the user already added but that are not on the page yet
function fillFromLibrary() { const n = LAYOUTS[doc.lay].n, used = new Set(allPhotos().map(p => rootOf(p.img))), rest = [...images.keys()].filter(id => !images.get(id).from && !images.get(id).rtOf && !used.has(id)); for (let i = 0; i < n && rest.length; i++) if (!doc.cells[i]) doc.cells[i] = newPhoto(rest.shift()); }
function applyTpl(t) { const p = allPhotos(); doc = docFromTpl(t, p); fillFromLibrary(); sel = null; commit(); layoutStage(); refresh(); }
function setLayout(id) {
  change(() => {
    if (!doc.lay) { doc.cells = allPhotos(); doc.layers = doc.layers.filter(l => l.t !== 'p'); }
    doc.lay = id; doc.cells = doc.cells.map(p => p && { ...p, z: 1, ox: 0, oy: 0 }); sel = null; if (!doc.gap && LAYOUTS[id].n > 1 && !doc.tpl) doc.gap = 14;
  });
}
function toFree() {
  change(() => {
    const g = cellGeom(doc), add = []; g.forEach((c, i) => { const p = doc.cells[i]; if (p) add.push({ t: 'p', ph: p, w: c.w, h: c.h, st: c.st || 'none', x: c.cx, y: c.cy, r: c.r }); });
    doc.cells.slice(g.length).filter(Boolean).forEach((p, i) => add.push({ ...photoLayer(p.img, i), ph: p })); doc.layers = [...add, ...doc.layers]; doc.cells = []; doc.lay = ''; sel = null;
  });
  toast('ตอนนี้ลาก ย่อ ขยาย และหมุนรูปได้อิสระ');
}
function setRatio(rt) { const H = ratioH(rt), k = H / doc.H; doc.layers.forEach(l => { l.y *= k; }); doc.H = H; doc.rt = rt; sel = null; commit(); layoutStage(); refresh(); }

/* ---------- pointer input ---------- */
const pts = new Map(); let ges = null;
const toDoc = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / cs, (e.clientY - r.top) / cs]; };
const local = (p, g) => { const dx = p[0] - g.cx, dy = p[1] - g.cy, c = Math.cos(-(g.r || 0)), s = Math.sin(-(g.r || 0)); return [dx * c - dy * s, dx * s + dy * c]; };
function hitCell(p) { const g = cellGeom(doc); for (let i = g.length - 1; i >= 0; i--) { const [x, y] = local(p, g[i]); if (g[i].path ? measure.isPointInPath(g[i].path, x, y) : Math.abs(x) < g[i].w / 2 && Math.abs(y) < g[i].h / 2) return i; } return -1; }
function hitLayer(p) { const pad = 8 / cs; for (let i = doc.layers.length - 1; i >= 0; i--) { const L = doc.layers[i], b = layerBox(L), [x, y] = local(p, { cx: L.x, cy: L.y, r: L.r }); if (Math.abs(x) < b.w / 2 + pad && Math.abs(y) < b.h / 2 + pad) return i; } return -1; }
const scaleLayer = (L, o, k) => { k = Math.max(k, .04); if (L.t === 's') L.s = Math.max(20, o.s * k); else if (L.t === 't') { L.size = Math.max(12, o.size * k); if (o.sw) L.sw = o.sw * L.size / o.size; } else if (L.t === 'd') L.k = o.k * k; else { L.w = Math.max(40, o.w * k); L.h = o.h * L.w / o.w; } };
const snapR = r => { const q = Math.PI / 4, n = Math.round(r / q) * q; return Math.abs(r - n) < .05 ? n : r; };

$('#fit').addEventListener('pointerdown', e => {
  if (e.target.closest('.h')) return;
  const p = toDoc(e); pts.set(e.pointerId, p); try { $('#fit').setPointerCapture(e.pointerId); } catch { }
  if (tab === 'draw') { if (pts.size === 1) { ges = { k: 'draw', L: { t: 'd', pts: [p], x: 0, y: 0, k: 1, w: 0, h: 0, r: 0, ...pen } }; } return; }
  if (pts.size === 2 && sel) return startPinch();
  if (pts.size > 1) return;
  const li = hitLayer(p);
  if (li >= 0) { const again = sel && sel.k === 'layer' && sel.i === li; select({ k: 'layer', i: li }); const L = doc.layers[li]; ges = { k: 'move', p, x: L.x, y: L.y, again, moved: false }; return; }
  const ci = hitCell(p);
  if (ci >= 0) {
    if (swapFrom != null) { const a = swapFrom; swapFrom = null; swapCells(a, ci); return; }
    select({ k: 'cell', i: ci }); const ph = doc.cells[ci]; ges = { k: 'pan', p, i: ci, ox: ph ? ph.ox : 0, oy: ph ? ph.oy : 0, moved: false }; return;
  }
  select(null); ges = null;
});
function startPinch() {
  const [a, b] = [...pts.values()], L = curLayer(), ph = curPhoto(); if (!L && !ph) return;
  ges = { k: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), o: clone(L || ph), layer: !!L, moved: true };
}
addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; const p = toDoc(e); pts.set(e.pointerId, p); if (!ges) return;
  if (ges.k === 'draw') { const a = ges.L.pts, q = a[a.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 4) { a.push(p); drawLive(); } return; }
  if (ges.k === 'pinch' && pts.size >= 2) {
    const [a, b] = [...pts.values()], k = Math.hypot(a[0] - b[0], a[1] - b[1]) / ges.d, da = Math.atan2(b[1] - a[1], b[0] - a[0]) - ges.a;
    if (ges.layer) { const L = curLayer(); scaleLayer(L, ges.o, k); L.r = snapR(ges.o.r + da); } else { const q = curPhoto(); q.z = Math.max(1, Math.min(6, ges.o.z * k)); if (Math.abs(da) > .14) q.r = snapR((ges.o.r || 0) + da); } return paint();
  }
  if (ges.k === 'edge') { const L = curLayer(), o = ges.o, c = Math.cos(o.r || 0), s = Math.sin(o.r || 0), dx = p[0] - ges.p[0], dy = p[1] - ges.p[1], u = dx * c + dy * s, v = -dx * s + dy * c, w = ges.s === 'r' ? u : ges.s === 'l' ? -u : 0, hh = ges.s === 'b' ? v : ges.s === 't' ? -v : 0; L.w = Math.max(40, o.w + w); L.h = Math.max(40, o.h + hh); const mx = (L.w - o.w) / 2 * (ges.s === 'l' ? -1 : 1), my = (L.h - o.h) / 2 * (ges.s === 't' ? -1 : 1); L.x = o.x + mx * c - my * s; L.y = o.y + mx * s + my * c; ges.moved = true; return paint(); }
  if (ges.k === 'rot') { const L = curLayer(), d = Math.hypot(p[0] - L.x, p[1] - L.y), a = Math.atan2(p[1] - L.y, p[0] - L.x); scaleLayer(L, ges.o, d / ges.d); L.r = snapR(ges.o.r + a - ges.a); ges.moved = true; return paint(); }
  const dx = p[0] - ges.p[0], dy = p[1] - ges.p[1]; if (!ges.moved && Math.hypot(dx, dy) * cs < 5) return; ges.moved = true;
  if (ges.k === 'move') { const L = curLayer(); let x = ges.x + dx, y = ges.y + dy; const t = 7 / cs, sx = Math.abs(x - DW / 2) < t, sy = Math.abs(y - doc.H / 2) < t; if (sx) x = DW / 2; if (sy) y = doc.H / 2; $('#gv').classList.toggle('on', sx); $('#gh').classList.toggle('on', sy); L.x = Math.max(0, Math.min(DW, x)); L.y = Math.max(0, Math.min(doc.H, y)); paint(); }
  if (ges.k === 'pan') { const ph = doc.cells[ges.i], g = cellGeom(doc)[ges.i]; if (!ph) return; const ov = hitCell(p); ges.to = ov >= 0 && ov !== ges.i ? ov : -1; markCell(ges.to); const c = Math.cos(-g.r), s = Math.sin(-g.r), w = g.st ? cardInner(g.w, g.h, g.st).w : g.w; ph.ox = ges.ox + (dx * c - dy * s) / w; ph.oy = ges.oy + (dx * s + dy * c) / w; paint(); }
});
function endPointer(e) {
  if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); markCell(-1); $('#gv').classList.remove('on'); $('#gh').classList.remove('on'); const g = ges;
  if (g && g.k === 'pinch' && pts.size) { ges = null; commit(); return; } ges = null; if (!g || e.type === 'pointercancel') { if (g) { commit(); paint(); } return; }
  if (g.k === 'draw') {
    const L = g.L, xs = L.pts.map(p => p[0]), ys = L.pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    L.x = (x0 + x1) / 2; L.y = (y0 + y1) / 2; L.w = x1 - x0 + L.sw * 2; L.h = y1 - y0 + L.sw * 2; L.pts = L.pts.map(p => [+(p[0] - L.x).toFixed(1), +(p[1] - L.y).toFixed(1)]); doc.layers.push(L); commit(); paint(); return;
  }
  if (g.k === 'pan' && g.moved && g.to >= 0) return swapCells(g.i, g.to);
  if (!g.moved) { if (g.k === 'pan' && !doc.cells[g.i]) pickFiles(g.i); if (g.k === 'move' && g.again && curLayer() && curLayer().t === 't') { setTab('text'); $('#panel textarea')?.focus(); } }
  commit();
}
addEventListener('pointerup', endPointer); addEventListener('pointercancel', endPointer);
function drawLive() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; if (!ges || ges.k !== 'draw') return paint(); const S = cv.width / DW; render(cx, { ...doc, layers: [...doc.layers, ges.L] }, { scale: S, mode: 'edit' }); }); }
$('#sel').addEventListener('pointerdown', e => {
  const b = e.target.closest('.h'); if (!b || !/rot|^e/.test(b.dataset.h)) return; e.preventDefault(); const L = curLayer(), p = toDoc(e); pts.clear(); pts.set(e.pointerId, p);
  if (b.dataset.h[0] === 'e') { ges = { k: 'edge', s: b.dataset.h[1], o: clone(L), p }; return; }
  ges = { k: 'rot', o: clone(L), d: Math.max(8, Math.hypot(p[0] - L.x, p[1] - L.y)), a: Math.atan2(p[1] - L.y, p[0] - L.x) };
});
$('#sel').addEventListener('click', e => { const b = e.target.closest('.h'); if (!b) return; if (b.dataset.h === 'del') delLayer(); if (b.dataset.h === 'dup') dupLayer(); });
let wheelT; $('#fit').addEventListener('wheel', e => {
  const L = curLayer(), ph = curPhoto(); if (!sel || (!L && !ph)) return; e.preventDefault(); const k = Math.exp(-e.deltaY * .0012);
  if (L) scaleLayer(L, clone(L), k); else ph.z = Math.max(1, Math.min(6, ph.z * k)); paint(); clearTimeout(wheelT); wheelT = setTimeout(commit, 250);
}, { passive: false });
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return; const typing = /TEXTAREA|SELECT/.test(e.target.tagName) || (e.target.tagName === 'INPUT' && e.target.type !== 'range'), m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (typing) return;
  if (m && k === 'z') { e.preventDefault(); return step(e.shiftKey ? 1 : -1); } if (m && k === 'y') { e.preventDefault(); return step(1); }
  if (m && k === 's') { e.preventDefault(); return openSave(); }
  if (m && k === 'd' && curLayer()) { e.preventDefault(); return dupLayer(); }
  if (k === 'escape') { swapFrom = null; select(null); renderCtx(); }
  if ((k === 'delete' || k === 'backspace') && sel) { e.preventDefault(); if (curLayer()) delLayer(); else change(() => { doc.cells[sel.i] = null; }); }
  const a = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (a && curLayer() && e.target.type !== 'range') { e.preventDefault(); const L = curLayer(), n = e.shiftKey ? 20 : 4; L.x += a[0] * n; L.y += a[1] * n; paint(); commit(); }
});
$('#fit').addEventListener('dblclick', e => { if (tab !== 'draw' && curPhoto() && !e.target.closest('.h')) openStudio(); });
addEventListener('paste', e => { if (document.querySelector('dialog[open]')) return; const f = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/')); if (f.length) { e.preventDefault(); addFiles(f); } });
let dragN = 0; const hasFiles = e => [...e.dataTransfer.types].includes('Files');
addEventListener('dragenter', e => { if (hasFiles(e)) { dragN++; $('#stage').classList.add('dragging'); } });
addEventListener('dragleave', e => { if (hasFiles(e) && --dragN <= 0) $('#stage').classList.remove('dragging'); });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => {
  e.preventDefault(); dragN = 0; $('#stage').classList.remove('dragging'); const c = $('#fit').contains(e.target) ? hitCell(toDoc(e)) : -1;
  const f = [...e.dataTransfer.files].filter(f => f.type.startsWith('image/')); if (f.length) addFiles(f, c >= 0 ? c : null);
});
function markCell(i) { const t = $('#target'), g = i >= 0 && cellGeom(doc)[i]; t.hidden = !g; if (!g) return; t.style.width = g.w * cs + 'px'; t.style.height = g.h * cs + 'px'; t.style.transform = `translate(${(g.cx - g.w / 2) * cs}px,${(g.cy - g.h / 2) * cs}px) rotate(${g.r || 0}rad)`; }

/* drag stickers, photos and frames out of the panel (mouse: just drag, touch: press and hold first) */
let pd = null, eatClick = false;
$('#panel').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-drag]'); if (!b || e.button || pd) return; eatClick = false; const [k, id] = b.dataset.drag.split('|');
  pd = { k, id, b, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false }; if (e.pointerType === 'touch') { const me = pd; pd.wait = setTimeout(() => { if (pd === me) startPd(); }, 260); }
});
function startPd() { const c = pd.b.querySelector('canvas,img'), g = mkCanvas(c.naturalWidth || c.width, c.naturalHeight || c.height); g.getContext('2d').drawImage(c, 0, 0); g.className = 'ghost-drag'; document.body.append(g); pd.g = g; pd.on = true; if (prefs.buzz) navigator.vibrate?.(12); movePd(pd.x, pd.y); }
function overCanvas(x, y) { const r = cv.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }
function movePd(x, y) { pd.x = x; pd.y = y; pd.g.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; markCell(pd.k === 'img' && overCanvas(x, y) ? hitCell(toDoc({ clientX: x, clientY: y })) : -1); }
addEventListener('pointermove', e => {
  if (!pd || e.pointerId !== pd.pid) return; const d = Math.hypot(e.clientX - pd.x, e.clientY - pd.y);
  if (!pd.on) { if (pd.wait) { if (d > 9) { clearTimeout(pd.wait); pd = null; } return; } if (d < 6) return; startPd(); }
  movePd(e.clientX, e.clientY);
});
addEventListener('touchmove', e => { if (pd && pd.on) e.preventDefault(); }, { passive: false });
$('#panel').addEventListener('contextmenu', e => { if (e.target.closest('[data-drag]')) e.preventDefault(); });
$('#panel').addEventListener('click', e => { if (eatClick) { eatClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
function endPd(e) {
  if (!pd || e.pointerId !== pd.pid) return; clearTimeout(pd.wait); const d = pd; pd = null; if (!d.on) return; d.g.remove(); markCell(-1); eatClick = true; setTimeout(() => { eatClick = false; }, 60);
  if (e.type === 'pointercancel' || !overCanvas(e.clientX, e.clientY)) return; const p = toDoc(e);
  if (d.k === 'stk') addLayer({ ...newSticker(d.id), x: p[0], y: p[1] });
  if (d.k === 'fr') useFrame(d.id);
  if (d.k === 'img') { const c = hitCell(p); if (c >= 0) change(() => { doc.cells[c] = newPhoto(d.id); sel = { k: 'cell', i: c }; }); else addLayer({ ...photoLayer(d.id), x: p[0], y: p[1], r: 0 }); }
}
addEventListener('pointerup', endPd); addEventListener('pointercancel', endPd);
const newSticker = id => ({ t: 's', id, x: DW / 2, y: doc.H / 2, s: STICKERS[id][0] === 'mascot' || STICKERS[id][4] ? 290 : 220, r: 0 });

/* ---------- frame stack ---------- */
let stacking = false, frSel = 0;
function useFrame(id) {
  if (stacking && doc.frs.length >= 5) return toast('ซ้อนได้สูงสุด 5 เฟรม เอาบางชั้นออกก่อน');
  change(() => { if (stacking) { doc.frs.push({ id, c: [] }); frSel = doc.frs.length - 1; } else { doc.frs = [{ id, c: [] }]; frSel = 0; } if (FRAMES[id].pad.some(Boolean) && LAYOUTS[doc.lay]?.kind === 'grid') doc.mar = Math.min(doc.mar, 14); });
}
function frameBox() {
  const n = doc.frs.length; if (!n) return null; frSel = Math.min(frSel, n - 1); const f = doc.frs[frSel], d = FRAMES[f.id];
  const mv = (i, j) => change(() => { const [q] = doc.frs.splice(i, 1); doc.frs.splice(j, 0, q); frSel = j; });
  return h('div', { class: 'box' }, H3(n > 1 ? `เฟรมที่ซ้อนอยู่ ${n} ชั้น (บนสุดในรายการคือชั้นนอก)` : 'เฟรมที่ใช้อยู่'),
    h('div', { class: 'stack' }, doc.frs.map((q, i) => h('div', { class: 'lay' + (i === frSel ? ' on' : '') }, h('button', { type: 'button', class: 'nm', 'aria-pressed': String(i === frSel), onclick: () => { frSel = i; renderPanel(true); } }, FRAMES[q.id].name),
      n > 1 && h('button', { type: 'button', 'aria-label': 'เลื่อนออกด้านนอก', disabled: i === 0, onclick: () => mv(i, i - 1) }, icon('up')), n > 1 && h('button', { type: 'button', 'aria-label': 'เลื่อนเข้าด้านใน', disabled: i === n - 1, onclick: () => mv(i, i + 1) }, icon('down')), h('button', { type: 'button', 'aria-label': 'เอาเฟรมนี้ออก', onclick: () => change(() => { doc.frs.splice(i, 1); }) }, icon('trash'))))),
    n > 1 && chips([[false, 'ซ้อนเข้าด้านใน'], [true, 'ทับเต็มภาพ']], !!f.over, v => change(() => { f.over = v; })), slider('ย่อเฟรมเข้ามา', 0, 25, f.in || 0, v => { f.in = v; }, '%'),
    H3('สีของเฟรม'), d.c.slice(0, 3).map((c, i) => swatch((f.c && f.c[i]) || c, v => { f.c = d.c.map((e, k) => (k === i ? v : (f.c || [])[k]) || e); })), h('button', { type: 'button', class: 'linkish', onclick: () => change(() => { f.c = []; f.in = 0; }) }, 'คืนค่าเดิม'));
}

/* ---------- panels ---------- */
const TABS = [['tpl', 'เทมเพลต', 'tpl'], ['frame', 'เฟรม', 'frame'], ['photo', 'รูปภาพ', 'photo'], ['pro', 'แต่งหน้า–สี', 'face'], ['lay', 'เลย์เอาต์', 'lay'], ['stk', 'สติกเกอร์', 'stk'], ['text', 'ข้อความ', 'text'], ['bg', 'พื้นหลัง', 'bg'], ['draw', 'วาด', 'pen']];
$('#tabs').append(...TABS.map(t => h('button', { type: 'button', 'data-t': t[0], onclick: () => setTab(t[0]) }, icon(t[2]), t[1])));
function setTab(t) { if (t === 'pro') return openStudio(); tab = t; if (t === 'draw') sel = null; renderPanel(); renderCtx(); placeSel(); cv.style.cursor = t === 'draw' ? 'crosshair' : ''; }
function refresh() { renderPanel(true); renderCtx(); paint(); }

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target._draw) { const c = e.target; c._draw(c); c._draw = null; io.unobserve(c); } }), { root: null, rootMargin: '250px' });
function art(w, hh, draw) { const c = mkCanvas(w, hh); c._draw = c => draw(c.getContext('2d'), c.width, c.height); io.observe(c); return c; }
const chips = (list, cur, fn, wrap) => h('div', { class: 'chips' + (wrap ? ' wrapc' : '') }, list.map(([id, n]) => h('button', { type: 'button', 'aria-pressed': String(id === cur), onclick: () => fn(id) }, n)));
const item = (canvas, label, on, fn, cls = '', extra = {}) => h('button', { type: 'button', class: 'cell ' + cls, 'aria-pressed': String(!!on), onclick: fn, ...extra, ...(typeof label === 'string' && !extra['aria-label'] ? {} : {}) }, h('div', { class: 'art' }, canvas), label && !extra['aria-label'] ? h('span', {}, label) : null);
function slider(label, min, max, val, fn, unit = '') { const o = h('output', {}, Math.round(val) + unit); const i = h('input', { type: 'range', min: String(min), max: String(max), 'aria-label': label, oninput: e => { o.textContent = Math.round(e.target.value) + unit; fn(+e.target.value); paint(); }, onchange: () => commit(), ondblclick: e => { if (min < 0) { e.target.value = 0; o.textContent = '0' + unit; fn(0); paint(); commit(); } } }); i.value = val; return h('div', { class: 'sl' }, h('span', {}, label), o, i); }
const EARTH = ['#ffffff', '#fbeeda', '#e9cfa6', '#d9a441', '#c98f5e', '#a0714a', '#6d4a34', '#3b2a2a', '#c9483f', '#d9776c', '#f0b7a8', '#4a6b52', '#8a9a6b', '#7fa9b5', '#8d7f98'];
function swatch(cur, fn, nil) {
  const b = c => h('button', { type: 'button', style: `background:${c}`, 'aria-label': 'สี ' + c, 'aria-pressed': String(c === cur), onclick: e => { mark(e.currentTarget); fn(c); paint(); commit(); } });
  const mark = t => box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === t)));
  const inp = h('input', { type: 'color', 'aria-label': 'เลือกสีเอง', oninput: e => { mark(null); fn(e.target.value); paint(); }, onchange: () => commit() }); inp.value = /^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#a0714a';
  const box = h('div', { class: 'sw' }, nil && h('button', { type: 'button', class: 'nil', 'aria-label': 'ไม่ใส่สี', 'aria-pressed': String(!cur), onclick: e => { mark(e.currentTarget); fn(null); paint(); commit(); } }), EARTH.map(b), h('label', { title: 'เลือกสีเอง' }, inp)); return box;
}
const H2 = t => h('h2', {}, t), H3 = t => h('h3', {}, t);

/* sticker browser: group > category, or a search over everything */
const find = {
  fill() {
    const q = (pick.q || '').trim().toLowerCase(), G = STICKER_GROUPS.find(g => pick.stk === 'g:' + g[0] || g[2].includes(pick.stk)), go = id => { pick.stk = id; find.fill(); find.box.querySelectorAll('[aria-pressed=true]').forEach(b => b.scrollIntoView({ block: 'nearest', inline: 'center' })); };
    const list = Object.entries(STICKERS).filter(([id, v]) => q ? [v[5], STICKER_CATS[v[0]], id.replace(/^c_/, '').replace(/_/g, ' ')].some(t => t && t.toLowerCase().includes(q)) : pick.stk === 'all' || v[0] === pick.stk || (G && pick.stk === 'g:' + G[0] && G[2].includes(v[0])));
    if (q) list.sort((a, b) => !(a[1][5] || '').includes(q) - !(b[1][5] || '').includes(q)); // names first, then categories
    find.box.replaceChildren(...[!q && chips([['all', 'ทั้งหมด'], ['mascot', STICKER_CATS.mascot], ...STICKER_GROUPS.map(g => ['g:' + g[0], g[1]])], G ? 'g:' + G[0] : pick.stk, go), !q && G && chips([['g:' + G[0], 'ทุกหมวด'], ...G[2].map(k => [k, STICKER_CATS[k]])], pick.stk, go),
      h('p', { class: 'note', role: 'status' }, list.length ? `${list.length} ชิ้น แตะเพื่อวาง หรือลากไปบนรูป` : 'ไม่เจอสติกเกอร์นี้ ลองคำอื่น เช่น หมี ดอกไม้ ขนม'), h('div', { class: 'grid c4' }, list.map(([id, v]) => find.cell(id, v)))].filter(Boolean));
  },
  cell(id, v) {
    const m = v[0] === 'mascot', pic = v[4] ? h('img', { src: picUrl(id), loading: 'lazy', decoding: 'async', alt: '', draggable: 'false' }) : art(150, 150, (x, w) => drawSticker(x, id, w / 2, w * (m ? .57 : .5), Math.min(w * .94, w * (m ? .8 : .94) / v[1])));
    return item(pic, 'x', false, () => { const n = doc.layers.length; addLayer({ ...newSticker(id), x: DW * (.5 + ((n * 7) % 5 - 2) * .05), y: doc.H * (.5 + ((n * 3) % 5 - 2) * .04) }); }, '', { 'aria-label': 'สติกเกอร์ ' + (v[5] || id), title: v[5] || '', 'data-drag': 'stk|' + id });
  }
};
const PANELS = {
  tpl() {
    const list = TEMPLATES.map((t, i) => [t, i]).filter(([t]) => pick.tpl === 'all' || t.cat.includes(pick.tpl));
    return [H2('เทมเพลต'), chips(Object.entries(TPL_CATS), pick.tpl, id => { pick.tpl = id; renderPanel(); }),
    h('div', { class: 'grid' }, list.map(([t, i]) => { const H = ratioH(t.rt), s = Math.min(280 / DW, 350 / H); const c = item(art(DW * s, H * s, (x, w) => render(x, docFromTpl(t), { scale: w / DW, mode: 'thumb', seed: i })), t.n, doc.tpl === t.n, () => applyTpl(t)); c.style.setProperty('--ar', '4/5'); return c; }))];
  },
  frame() {
    const list = Object.entries(FRAMES).filter(([, d]) => pick.frame === 'all' || d.cat === pick.frame);
    return [H2('เฟรม'), frameBox(), h('label', { class: 'switch' }, (() => { const i = h('input', { type: 'checkbox', onchange: e => { stacking = e.target.checked; renderPanel(true); } }); i.checked = stacking; return i; })(), h('span', {}, 'โหมดซ้อนเฟรม', h('small', {}, stacking ? 'แตะเฟรมเพื่อซ้อนเพิ่มอีกชั้น' : 'เปิดเพื่อใช้หลายเฟรมพร้อมกัน'))),
    chips(Object.entries(FRAME_CATS), pick.frame, id => { pick.frame = id; renderPanel(); }),
    h('div', { class: 'grid c3' }, list.map(([id, d], i) => item(art(220, 220, (x, w) => render(x, { H: DW, lay: '1', gap: 0, mar: 0, rad: 0, bg: sol('#fbf2e2'), fr: { id }, cells: [], layers: [] }, { scale: w / DW, mode: 'thumb', seed: i })), d.name, doc.frs.some(f => f.id === id), () => useFrame(id), 'flat', { 'data-drag': 'fr|' + id })))];
  },
  photo() {
    const ph = curPhoto(), L = curLayer(), out = [H2('รูปภาพ'), h('button', { type: 'button', class: 'big', onclick: () => pickFiles(null) }, icon('plus'), 'เลือกรูปจากเครื่อง')];
    if (!images.size) return [...out, h('div', { class: 'row' }, h('button', { type: 'button', class: 'linkish', onclick: addSamples }, 'ลองด้วยรูปตัวอย่าง')), h('p', {}, 'ลากรูปจากเครื่องมาวาง หรือกด Ctrl+V ก็ได้ รูปทั้งหมดอยู่ในเครื่องของคุณ ไม่มีการอัปโหลด')];
    out.push(H3('คลังรูปของฉัน'), h('div', { class: 'grid c5' }, [...images].filter(([, im]) => !im.from && !im.rtOf).map(([id, im]) => item(art(110, 110, (x, w) => { const k = Math.max(w / im.prev.width, w / im.prev.height); x.drawImage(im.prev, (w - im.prev.width * k) / 2, (w - im.prev.height * k) / 2, im.prev.width * k, im.prev.height * k); }), 'x', ph && rootOf(ph.img) === id, () => useImage(id), 'flat', { 'aria-label': 'ใช้รูปนี้', 'data-drag': 'img|' + id }))), h('p', { class: 'hint' }, 'ลากรูปไปใส่ช่อง หรือปล่อยนอกช่องเพื่อวางซ้อน บนมือถือกดค้างก่อนลาก'));
    if (!ph) return [...out, h('p', { style: 'margin-top:14px' }, 'แตะรูปบนผืนงานเพื่อใส่ฟิลเตอร์และปรับแสงสี')];
    out.push(h('button', { type: 'button', class: 'big pro', onclick: () => openStudio() }, icon('magic'), 'แต่งรูปแบบโปร'), h('div', { class: 'chips wrapc quick' }, [['cut', 'ลบพื้นหลัง'], ['skin', 'ผิว'], ['face', 'ปรับหน้า'], ['makeup', 'แต่งหน้า'], ['body', 'หุ่น'], ['back', 'พื้นหลัง'], ['free', 'พู่กัน'], ['hsl', 'แยกสี'], ['curve', 'เส้นโค้ง']].map(([k, n]) => h('button', { type: 'button', onclick: () => openStudio(k) }, n))), H3('ครอปและหมุน'), h('div', { class: 'row two' }, h('button', { type: 'button', class: 'soft', onclick: () => openCrop('crop') }, icon('crop'), 'ครอป'), h('button', { type: 'button', class: 'soft', onclick: () => openCrop('cut') }, icon('cut'), 'ตัดอิสระ')), degSlider(), slider('ซูมในช่อง', 100, 600, ph.z * 100, v => { ph.z = v / 100; }, '%'));
    if (L) out.push(H3('ขอบรูป'), chips(Object.entries(CARDS).filter(([k]) => k !== 'cut' || images.get(ph.img).poly), L.st || 'none', id => change(() => { L.st = id; }), true), H3('ทรงรูป'), chips(Object.entries(SHAPES), L.mask || 'rect', id => change(() => { L.mask = id; if (!'rect,round,ticket'.includes(id)) { if (L.st !== 'none' && L.st !== 'border') L.st = 'none'; if (id !== 'arch') L.w = L.h = Math.min(L.w, L.h); } }), true));
    out.push(H3('ฟิลเตอร์'), h('div', { class: 'grid c4' }, Object.entries(FILTERS).map(([id, f]) => item(art(130, 130, (x, w) => { const s = images.get(ph.img).prev, c = mkCanvas(w, w), k = Math.max(w / s.width, w / s.height), y = c.getContext('2d'); y.drawImage(s, (w - s.width * k) / 2, (w - s.height * k) / 2, s.width * k, s.height * k); processInto(c, mixAdj({ f: id, fa: 1, adj: {} })); x.drawImage(c, 0, 0); }), f[0], (ph.f || 'none') === id, () => change(() => { ph.f = id; ph.fa = 1; }), 'flat'))));
    if (ph.f && ph.f !== 'none') out.push(slider('ความเข้มฟิลเตอร์', 0, 100, (ph.fa ?? 1) * 100, v => { ph.fa = v / 100; }, '%'));
    out.push(H3('ปรับแต่ง'), 
      ...ADJ_BASIC.map(([k, n, lo]) => slider(n, lo === 0 ? 0 : -100, 100, ph.adj[k] || 0, v => { ph.adj[k] = v; })),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'linkish', onclick: () => { change(() => { for (const p of allPhotos()) { p.f = ph.f; p.fa = ph.fa; p.adj = clone(ph.adj); } }); toast('ใช้กับทุกรูปแล้ว'); } }, 'ใช้สีนี้กับทุกรูป'), h('button', { type: 'button', class: 'linkish', onclick: () => change(() => { Object.assign(ph, { ...newPhoto(images.get(ph.img).poly ? ph.img : rootOf(ph.img)) }); }) }, 'คืนค่าเดิม')));
    return out;
  },
  lay() {
    const g = LAY_GROUPS.find(g => g[0] === pick.lay), k = doc.H / DW;
    return [H2('เลย์เอาต์'), H3('สัดส่วนภาพ'), chips(RATIOS.map(r => [r[0], r[3] ? `${r[0]} ${r[3]}` : r[0]]), doc.rt, setRatio, true),
    h('div', { class: 'box' }, doc.lay ? [slider('ระยะห่างช่อง', 0, 80, doc.gap, v => { doc.gap = v; }), slider('ขอบนอก', 0, 140, doc.mar, v => { doc.mar = v; }), slider('ความมนของมุม', 0, 160, doc.rad, v => { doc.rad = v; })] : h('p', {}, 'กำลังวางรูปแบบอิสระ เลือกเลย์เอาต์ด้านล่างเพื่อกลับเข้าช่อง')),
    doc.lay && h('button', { type: 'button', class: 'big', onclick: toFree }, icon('free'), 'วางรูปแบบอิสระ'), H3('จำนวนรูป'), chips(LAY_GROUPS.map(g => [g[0], g[1]]), pick.lay, id => { pick.lay = id; renderPanel(true); }, true),
    h('div', { class: 'grid c4' }, Object.entries(LAYOUTS).filter(([, l]) => g[2](l)).map(([id, l]) => item(art(100, Math.min(170, 100 * k), (x, w, hh) => {
      const d = { H: DW * hh / w, lay: id, gap: 40, mar: 10, rad: 20, fr: null }; x.scale(w / DW, w / DW); const cs = cellGeom(d), F = ['#a0714a', '#c79c70', '#8a5f41', '#b58660'];
      cs.forEach((c, i) => { x.save(); x.translate(c.cx, c.cy); x.rotate(c.r); if (c.hole) { x.save(); x.scale(1.2, 1.2); x.fillStyle = '#f4e6cd'; x.fill(c.path); x.restore(); } if (!c.path) { x.fillStyle = '#fffaf0'; x.fill(shapePath(c.st === 'ccircle' ? 'circle' : 'rect', c.w, c.h)); const n = cardInner(c.w, c.h, c.st); x.translate(0, n.y); c.path = shapePath(c.st === 'ccircle' ? 'circle' : 'rect', n.w - 20, n.h - 20); } x.fillStyle = F[i % 4]; x.fill(c.path); x.restore(); });
    }), 'x', doc.lay === id, () => setLayout(id), '', { 'aria-label': `เลย์เอาต์ ${l.n} รูป แบบ ${id}` })))];
  },
  stk() {
    const L = curLayer(), s = L && L.t === 's' ? L : null, d = s && STICKERS[s.id], pic = d && d[4], own = d && (d[0] === 'mascot' || pic);
    return [H2('สติกเกอร์'), s && h('div', { class: 'box' }, !own && [H3('สีหลัก'), swatch((s.c && s.c[0]) || d[2][0], v => { s.c = [v, s.c && s.c[1]]; }), d[2][1] && [H3('สีรอง'), swatch((s.c && s.c[1]) || d[2][1], v => { s.c = [s.c && s.c[0], v]; })]], degSlider(), slider('ความทึบ', 10, 100, (s.o ?? 1) * 100, v => { s.o = v / 100; }, '%'), !pic && chips([[false, 'ไม่มีขอบ'], [true, 'ขอบขาวแบบไดคัท']], !!s.out, v => change(() => { s.out = v; }))),
    h('input', { type: 'search', class: 'find', placeholder: 'ค้นหา เช่น แมว หัวใจ เค้ก', 'aria-label': 'ค้นหาสติกเกอร์', value: pick.q || '', oninput: e => { pick.q = e.target.value; clearTimeout(find.t); find.t = setTimeout(() => find.fill(), 160); } }), find.box = h('div', {}), find.fill()];
  },
  text() {
    const L = curLayer(), t = L && L.t === 't' ? L : null; let out = [H2('ข้อความ')];
    if (t) {
      const ta = h('textarea', { 'aria-label': 'ข้อความ', oninput: e => { t.txt = e.target.value; loadFont(t.font, t.txt); paint(); }, onchange: () => commit() }); ta.value = t.txt;
      out.push(ta, H3('ฟอนต์'), h('div', { class: 'chips wrapc' }, FONTS.map(([f, n]) => h('button', { type: 'button', style: `font-family:"${f}",Anuphan`, 'aria-pressed': String(f === t.font), onclick: () => { loadFont(f, t.txt); change(() => { t.font = f; }); } }, n))),
        chips([['left', 'ชิดซ้าย'], ['center', 'กึ่งกลาง'], ['right', 'ชิดขวา']], t.al || 'center', v => change(() => { t.al = v; })), slider('ขนาด', 16, 400, t.size, v => { t.size = v; }), degSlider(), H3('สีตัวอักษร'), swatch(t.c, v => { t.c = v; }), H3('ขอบตัวอักษร'), swatch(t.sc, v => { t.sc = v; t.sw = t.sw || t.size * .14; }, true), slider('ความหนาขอบ', 0, 60, t.sw || 0, v => { t.sw = v; }), H3('พื้นหลังข้อความ'), swatch(t.bg, v => { t.bg = v; }, true), H3('เงาบล็อก'), swatch(t.sh, v => { t.sh = v; }, true), slider('ความทึบ', 10, 100, (t.o ?? 1) * 100, v => { t.o = v / 100; }, '%'), H3('เปลี่ยนสไตล์'));
    } else out.push(h('p', {}, 'เลือกสไตล์เพื่อเพิ่มข้อความ แล้วแตะข้อความบนรูปเพื่อแก้'));
    out.push(h('div', { class: 'grid' }, TEXT_STYLES.map(s => h('button', { type: 'button', class: 'style-btn', 'aria-label': 'สไตล์ ' + s.txt, onclick: () => { const { txt, ...rest } = s; loadFont(s.font, txt); if (t) { const k = t.size / s.size; change(() => { Object.assign(t, { sc: null, sw: 0, bg: null, sh: null, gl: null }, rest, { size: t.size, sw: (s.sw || 0) * k }); }); } else addLayer({ t: 't', txt, x: DW / 2, y: doc.H * .5, r: 0, ...clone(rest) }); } }, art(300, 144, (x, w, hh) => { const b = textBox(s), k = Math.min(1.1, (w - 24) / b.w); x.translate(w / 2, hh / 2); x.scale(k, k); paintText(x, s); }))))); return out;
  },
  bg() {
    const b = doc.bg, set = v => change(() => { doc.bg = v; }), P = b.k === 'pat' && PATTERNS[b.id];
    const G = [grad(160, '#fbeeda', '#e9cfa6'), grad(135, '#f3c9a5', '#c9776a'), grad(180, '#e8dcc3', '#a3b08a'), grad(135, '#d9b98f', '#8a5f41'), grad(180, '#4a3a4a', '#d99a6c'), grad(160, '#c9483f', '#7a2b28'), grad(180, '#34473f', '#8a9a6b'), grad(135, '#cfdfdc', '#f7f3e8'), grad(120, '#f6e2d8', '#e3c4b7', '#cbb0a8'), grad(180, '#a9ccd2', '#fbeeda')];
    const sw = (v, on, n) => item(art(130, 130, (x, w) => { x.scale(w / 500, w / 500); drawBg(x, 500, 500, v); }), n || 'x', on, () => set(clone(v)), 'flat', n ? {} : { 'aria-label': 'พื้นหลังไล่สี' });
    const pt = id => item(art(130, 130, (x, w) => { x.scale(w / 420, w / 420); x.save(); x.beginPath(); x.rect(0, 0, 420, 420); x.clip(); const p = PATTERNS[id]; x.fillStyle = p[1][0]; x.fillRect(0, 0, 420, 420); p[2](x, 420, 420, p[1], 1); x.restore(); }), PATTERNS[id][0], P && b.id === id, () => set({ k: 'pat', id }), 'flat');
    return [H2('พื้นหลัง'), H3('สีพื้น'), swatch(b.k === 'solid' ? b.c[0] : '', v => { doc.bg = sol(v); }), h('button', { type: 'button', class: 'big', onclick: () => { if (!allPhotos().length) toast('ใส่รูปก่อน แล้วพื้นหลังจะเบลอจากรูปแรก'); set({ k: 'blur' }); } }, icon('photo'), 'เบลอจากรูปของฉัน'),
    P && [H3('สีของลาย'), P[1].slice(0, 3).map((c, i) => swatch((b.c && b.c[i]) || c, v => { doc.bg.c = P[1].map((d, k) => (k === i ? v : (doc.bg.c || [])[k]) || d); }))], H3('ลวดลาย'), h('div', { class: 'grid c4' }, Object.keys(PATTERNS).map(pt)), H3('ไล่สี'), h('div', { class: 'grid c5' }, G.map(g => sw(g, JSON.stringify(g) === JSON.stringify(b))))];
  },
  draw() {
    return [H2('วาด'), h('p', {}, 'ลากบนรูปได้เลย วาดพลาดกดย้อนกลับได้'), chips([['pen', 'ปากกา'], ['edge', 'ปากกาขอบขาว'], ['marker', 'ไฮไลต์'], ['neon', 'นีออน'], ['dash', 'จุดไข่ปลา']], pen.pen, v => { pen.pen = v; renderPanel(true); }, true), H3('สี'), swatch(pen.c, v => { pen.c = v; }), slider('ขนาดเส้น', 3, 60, pen.sw, v => { pen.sw = v; })];
  }
};
const TEXT_STYLES = [
  { txt: 'น้องหมีสลิด', size: 90, font: 'Mitr', c: '#6d4a34' }, { txt: 'วันดี ๆ', size: 100, font: 'Itim', c: '#ffffff', sc: '#a0714a', sw: 18 }, { txt: 'Merry Christmas', size: 92, font: 'Pacifico', c: '#c9483f', sc: '#ffffff', sw: 14 }, { txt: 'สวัสดีปีใหม่', size: 92, font: 'Charm', c: '#d9a441', sc: '#5a3a28', sw: 12 },
  { txt: 'น่ารักจัง', size: 84, font: 'Mali', c: '#fffaf0', bg: '#a0714a' }, { txt: 'HAPPY DAY', size: 110, font: 'Bebas Neue', c: '#fbeeda', sh: '#6d4a34' }, { txt: 'คิดถึงเธอ', size: 92, font: 'Sriracha', c: '#b5472f' }, { txt: 'little moments', size: 100, font: 'Caveat', c: '#3b2a2a' },
  { txt: 'WEEKEND', size: 90, font: 'Abril Fatface', c: '#3b2a2a' }, { txt: 'อร่อยมาก!', size: 92, font: 'Pattaya', c: '#f0cd72', sc: '#6d4a34', sw: 16, sh: '#6d4a34' }, { txt: 'PIXEL', size: 70, font: 'Press Start 2P', c: '#fbeeda', sh: '#c9483f' }, { txt: 'คืนนี้มีดาว', size: 90, font: 'Mitr', c: '#fff6e4', gl: '#e8924a' },
  { txt: '25.12.26', size: 70, font: 'Bebas Neue', c: '#e8924a' }, { txt: 'กรุงเทพฯ', size: 90, font: 'Chonburi', c: '#4a6b52' }
];
function renderPanel(keep) { const p = $('#panel'), y = p.scrollTop; p.querySelectorAll('.chips').forEach((c, i) => { p['_c' + i] = c.scrollLeft; }); io.disconnect(); p.replaceChildren(...PANELS[tab]().flat(3).filter(Boolean)); p.scrollTop = keep ? y : 0; p.querySelectorAll('.chips').forEach((c, i) => { c.scrollLeft = p['_t'] === tab ? p['_c' + i] || 0 : 0; }); p._t = tab; $('#tabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', String(b.dataset.t === tab))); }

/* ---------- fonts ---------- */
const loadFont = (f, t) => document.fonts.load(`40px "${f}"`, t || 'กA').then(() => { fontTick++; paint(); }).catch(() => { });
const SAMPLE = 'กขคงจฉชซญณดตถทธนบปผฝพฟภมยรลวศษสหอฮะัาำิีึืุูเแโใไ็่้๊๋์ๆ๑๒๓๔๕๖๗๘๙๐AaBbYyZz0123456789!&?.';
Promise.all(FONTS.map(([f]) => document.fonts.load(`40px "${f}"`, SAMPLE).catch(() => { }))).then(() => { fontTick++; if (!document.activeElement || document.activeElement.tagName !== 'TEXTAREA') renderPanel(true); paint(); });

/* ---------- save ---------- */
const out = { size: 1, fmt: 'jpg', q: .94 }, SIZES = [['พอดีโซเชียล', 1600], ['คมชัด', 2400], ['พิมพ์', 3600]];
const outScale = () => SIZES[out.size][1] / Math.max(DW, doc.H);
function openSave() {
  sel = null; renderCtx(); placeSel(); const p = $('#dlgPrev'), s = Math.min(560 / DW, 460 / doc.H); p.width = DW * s; p.height = doc.H * s; p.style.width = p.width / 2 + 'px'; render(p.getContext('2d'), doc, { scale: s, mode: 'export' }); syncDlg(); $('#doShare').hidden = !navigator.canShare; $('#doCopy').hidden = !window.ClipboardItem; $('#dlg').showModal();
}
function syncDlg() {
  const s = outScale(), n = doc.lay ? LAYOUTS[doc.lay].n - doc.cells.slice(0, LAYOUTS[doc.lay].n).filter(Boolean).length : 0;
  $('#sizeSeg').replaceChildren(...SIZES.map((z, i) => h('button', { type: 'button', 'aria-pressed': String(i === out.size), onclick: () => { out.size = i; syncDlg(); } }, z[0])));
  $('#fmtSeg').replaceChildren(...[['jpg', 'JPG ไฟล์เล็ก'], ['png', 'PNG ชัดสุด'], ['webp', 'WebP เล็กและชัด']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(k === out.fmt), onclick: () => { out.fmt = k; syncDlg(); } }, t)));
  $('#dlgNote').textContent = `${Math.round(DW * s)} × ${Math.round(doc.H * s)} พิกเซล ไม่มีลายน้ำ` + (n > 0 ? ` · ยังมี ${n} ช่องที่ไม่ได้ใส่รูป` : '');
}
async function makeBlob(fmt) {
  await Promise.all(doc.layers.filter(l => l.t === 't').map(l => document.fonts.load(`40px "${l.font}"`, l.txt).catch(() => { })));
  await Promise.all(doc.layers.filter(l => l.t === 's' && STICKERS[l.id][4]).map(l => stickerPic(l.id).ready));
  await new Promise(r => setTimeout(r, 30)); const s = outScale(), c = mkCanvas(DW * s, doc.H * s); render(c.getContext('2d'), doc, { scale: s, mode: 'export' });
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), { png: 'image/png', webp: 'image/webp' }[fmt] || 'image/jpeg', out.q));
}
async function busy(btn, fn) { const t = btn.textContent; btn.disabled = true; btn.textContent = 'กำลังทำรูป…'; try { await fn(); } catch (e) { if (e && e.name !== 'AbortError') { console.error(e); toast('ทำรูปไม่สำเร็จ ลองเลือกขนาดเล็กลง'); } } btn.disabled = false; btn.textContent = t; }
const fname = b => `MEPic-${new Date().toISOString().slice(0, 10)}.${{ 'image/png': 'png', 'image/webp': 'webp' }[b.type] || 'jpg'}`;
async function saveFile(b) { if (inApp) return inAppSave(b); const u = URL.createObjectURL(b), a = h('a', { href: u, download: fname(b) }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); toast('บันทึกรูปแล้ว'); }
$('#doSave').onclick = e => busy(e.target, async () => { const b = await makeBlob(out.fmt); $('#dlg').close(); await saveFile(b); if (!inApp) dirty = false; });
$('#doShare').onclick = e => busy(e.target, async () => { const b = await makeBlob(out.fmt), f = new File([b], fname(b), { type: b.type }); if (!navigator.canShare({ files: [f] })) return toast('เบราว์เซอร์นี้แชร์รูปไม่ได้ ใช้ดาวน์โหลดแทน'); await navigator.share({ files: [f] }); });
$('#doCopy').onclick = e => busy(e.target, async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': makeBlob('png') })]); toast('คัดลอกรูปแล้ว'); });

/* ---------- boot ---------- */
$('#undo').append(icon('undo')); $('#redo').append(icon('redo')); $('.sel .del').append(icon('x')); $('.sel .dup').append(icon('dup')); $('.sel .rot').append(icon('rot'));
$('#undo').onclick = () => step(-1); $('#redo').onclick = () => step(1); $('#save').onclick = openSave;
$('#reset').onclick = () => { doc = { ...docFromTpl(TEMPLATES[0]), rt: '1:1', H: DW, lay: '4g', gap: 16, mar: 24, rad: 12, bg: sol('#fbeeda'), frs: [], tpl: null }; sel = null; commit(); layoutStage(); setTab('lay'); toast('เริ่มผืนใหม่แล้ว กดย้อนกลับเพื่อเอาของเดิมคืน'); };
const drawLogo = () => { const c = $('#logoArt').getContext('2d'); drawSticker(c, 'bearpeek', 35, 45, 72); drawSticker(c, 'tabbypeek', 100, 42, 62); };
new ResizeObserver(layoutStage).observe($('#fit'));
addEventListener('beforeunload', e => { if (dirty && images.size) e.preventDefault(); });

