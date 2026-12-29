'use strict';
/* MEPic – background remover: automatic start, + / − brushes, tap-a-colour, edge in/out and a coloured outline.
   bg.cut (see-through) or bg.color, bg.base ('plain' | 'all', otherwise AI), bg.ed edge, bg.sf softness, bg.ol + bg['ol#'] outline, bg.os glow.
   rt.mk holds the hand edits: −127 taken out … 0 untouched … 127 kept. */

const maskSize = q => q > 1 ? [Math.max(2, Math.round(1024 / q)), 1024] : [1024, Math.max(2, Math.round(1024 * q))];
const newMk = q => { const [w, h] = maskSize(q); return { w, h, n: 0, d: new Int8Array(w * h) }; };
const EDGE = [['ed', 'ขอบเข้า–ออก', -100], ['sf', 'ขอบนุ่ม', 0]], LINE = [['ol', 'ความหนาสีขอบ', 0], ['os', 'ฟุ้งเรืองแสง', 0]];
const OL_COLORS = ['#ffffff', '#fbeeda', '#e9b872', '#a0714a', '#3b2a2a', '#c9483f', '#f0a7b5', '#f2cf5b', '#7fae7a', '#7fb4d6', '#a58ab0'];

/* hard in the middle, soft at the rim; x, y, r in photo widths */
function mkDab(M, x, y, r, sign, amt) {
  const R = Math.max(1, r * M.w), X = x * M.w, Y = y * M.w; for (let j = Math.max(0, Math.floor(Y - R)); j <= Math.min(M.h - 1, Y + R); j++) for (let i = Math.max(0, Math.floor(X - R)); i <= Math.min(M.w - 1, X + R); i++) {
    const f = Math.min(1, (R - Math.hypot(i - X, j - Y)) / Math.max(1.5, R * (.9 - amt * .8))); if (f <= 0) continue; const t = j * M.w + i, v = M.d[t] * sign; M.d[t] = sign * Math.max(v, Math.round(v < 0 ? -127 + 254 * f : 127 * f));
  } M.n++;
}
/* spreads from the seeds over similar colours; returns 1 where it reached */
function floodMask(px, w, h, seeds, tol) {
  const out = new Uint8Array(w * h), from = new Int32Array(w * h), q = new Int32Array(w * h), T = (8 + tol * 1.1) ** 2 * 3, near = 7 * 7 * 3, far = T * 3.2; let n = 0, i = 0;
  const df = (a, b) => { a *= 4; b *= 4; const x = px[a] - px[b], y = px[a + 1] - px[b + 1], z = px[a + 2] - px[b + 2]; return x * x + y * y + z * z; };
  for (const s of seeds) if (!out[s]) { out[s] = 1; from[s] = s; q[n++] = s; }
  while (i < n) { const c = q[i++], s = from[c], x = c % w, go = t => { if (out[t]) return; const d = df(t, s); if (d < T || (d < far && df(t, c) < near)) { out[t] = 1; from[t] = s; q[n++] = t; } }; if (x) go(c - 1); if (x < w - 1) go(c + 1); if (c >= w) go(c - w); if (c < w * (h - 1)) go(c + w); }
  return { out, n };
}
const mkPixels = im => { const [w, h] = maskSize(im.h / im.w); return im.mkpx ||= copyOf(im.el, w, h, '#fff').getContext('2d').getImageData(0, 0, w, h).data; };
/* a plain backdrop: everything reachable from the photo's rim by colour */
function plainFind(im) {
  const ai = im.ai ||= {}; if (ai.plain) return ai.plain; const [w, h] = maskSize(im.h / im.w), px = mkPixels(im), rim = [], all = []; for (let x = 0; x < w; x++) all.push(x, (h - 1) * w + x); for (let y = 1; y < h - 1; y++) all.push(y * w, y * w + w - 1);
  // rim colours that are common enough to be backdrop, so a subject touching the rim is not eaten
  const bin = t => (px[t * 4] >> 5) << 6 | (px[t * 4 + 1] >> 5) << 3 | px[t * 4 + 2] >> 5, cnt = new Uint32Array(512); for (const t of all) cnt[bin(t)]++; const top = Math.max(...cnt); for (const t of all) if (cnt[bin(t)] > top * .25) rim.push(t);
  const { out, n } = floodMask(px, w, h, rim, 22), d = boxBlur(Float32Array.from(out, v => 1 - v), w, h, 1); for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.min(1, (d[i] - .5) * 2)); return ai.plain = { w, h, d, part: n / out.length };
}
/* distance in pixels to the nearest pixel of the set, two sweeps */
function distTo(set, w, h) {
  const d = new Float32Array(w * h), B = 1.4, K = 2.2; for (let i = 0; i < d.length; i++) d[i] = set[i] ? 0 : 1e4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = d[i]; if (!v) continue; if (x) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - w] + 1); if (x) v = Math.min(v, d[i - w - 1] + B); if (x < w - 1) v = Math.min(v, d[i - w + 1] + B); if (x > 1) v = Math.min(v, d[i - w - 2] + K); if (x < w - 2) v = Math.min(v, d[i - w + 2] + K); if (y > 1) { if (x) v = Math.min(v, d[i - 2 * w - 1] + K); if (x < w - 1) v = Math.min(v, d[i - 2 * w + 1] + K); } } d[i] = v; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let v = d[i]; if (!v) continue; if (x < w - 1) v = Math.min(v, d[i + 1] + 1); if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x) v = Math.min(v, d[i + w - 1] + B); if (x < w - 1) v = Math.min(v, d[i + w + 1] + B); if (x > 1) v = Math.min(v, d[i + w - 2] + K); if (x < w - 2) v = Math.min(v, d[i + w + 2] + K); if (y < h - 2) { if (x) v = Math.min(v, d[i + 2 * w - 1] + K); if (x < w - 1) v = Math.min(v, d[i + 2 * w + 1] + K); } } d[i] = v; }
  return d;
}
let MK = null; // the last finished mask, shared by the quick and the sharp preview
function cutMask(ai, rt, q) {
  const bg = rt.bg, src = bg.base === 'all' ? null : bg.base === 'plain' ? ai.plain : ai.seg; if (bg.base !== 'all' && !src) return null;
  const e = rt.mk, key = [q, bg.ed, bg.sf, bg.ol, bg.os, bg['ol#'], e && e.n].join(); if (MK && MK.src === src && MK.e === e && MK.key === key) return MK;
  const [w, h] = maskSize(q), n = w * h, m = new Float32Array(n), clip = v => v < 0 ? 0 : v > 1 ? 1 : v;
  if (!src) m.fill(1); else { const s = src.d, a = s.w || src.w, b = s.h || src.h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = sampleF(s, a, b, (x + .5) / w * a - .5, (y + .5) / h * b - .5); }
  if (e) for (let i = 0; i < n; i++) { const v = e.d[i] / 127; if (v > 0) m[i] += (1 - m[i]) * v; else if (v < 0) m[i] *= 1 + v; }
  let line = null; if (bg.ed || bg.ol) {
    const inn = new Uint8Array(n), out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = 1 - (inn[i] = m[i] >= .5 ? 1 : 0);
    const D = distTo(inn, w, h), I = distTo(out, w, h); for (let i = 0; i < n; i++) D[i] = inn[i] ? .5 - I[i] : D[i] - .5; const d = boxBlur(D, w, h, 2), s = (bg.ed || 0) * .22;
    if (s < 0) for (let i = 0; i < n; i++) m[i] *= clip((s - d[i]) / 1.6 + .5); else if (s > 0) for (let i = 0; i < n; i++) m[i] = Math.max(m[i], clip((s - d[i]) / 1.6 + .5));
    if (bg.ol) { const r = s + 1.5 + bg.ol * .6, g = 1.4 + (bg.os || 0) / 100 * bg.ol * .6; line = new Float32Array(n); for (let i = 0; i < n; i++) { const v = clip((r - d[i]) / g + (bg.os ? 0 : .5)); line[i] = bg.os ? v * v * (3 - 2 * v) : v; } }
  }
  if (bg.sf) boxBlur(m, w, h, 1 + bg.sf * .13, 2);
  const paint = (a, c) => { const cv = mkCanvas(w, h), x = cv.getContext('2d'), im = x.createImageData(w, h), D = im.data; for (let i = 0, o = 0; i < n; i++, o += 4) { if (c) { D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; } D[o + 3] = a[i] * 255 + .5; } x.putImageData(im, 0, 0); return cv; };
  const c = bg['ol#'] || '#ffffff'; return MK = { src, e, key, m: paint(m), line: line && paint(line, [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))) };
}

/* ---------- the studio tab ---------- */
const bgOn = () => !!(Z.rt.bg.cut || Z.rt.bg.color), isCut = () => Z.tab === 'cut' && !Z.busy && !Z.err && bgOn(), painting = () => Z.tab === 'free' || (isCut() && (Z.ct === 'keep' || Z.ct === 'drop')), tapping = () => isCut() && Z.ct === 'tap';
const cutTools = () => Z.ct === 'line' ? LINE : Z.ct === 'tap' ? [['tol', 'ช่วงสีที่ลบ', 1]] : Z.ct === 'keep' || Z.ct === 'drop' ? [['size', 'ขนาดพู่กัน', 1], ['amt', 'ความคมขอบพู่กัน', 0]] : EDGE;
const setBase = b => { const g = Z.rt.bg; if (b === 'ai') delete g.base; else g.base = b; if (!g.color) g.cut = true; for (const [k] of BACK) delete g[k]; };
async function cutStart(b, quiet) {
  const me = Z; Z.ct ||= 'edge'; Z.note = '';
  if (b === 'ai' && !Z.im.ai?.seg) { Z.busy = 'seg'; stPanel(); let bad; try { await new Promise(r => setTimeout(r, 40)); await aiFind(me.im, 'seg'); } catch (e) { console.error(e); bad = true; } if (Z !== me) return; Z.busy = null; if (bad) { if (!quiet) { Z.note = 'เปิด AI ไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่ หรือใช้ "พื้นสีเรียบ" กับ "ลบเอง"'; if (Z.tab === 'cut') stPanel(); return; } b = 'none'; } }
  if (b === 'ai') { const d = Z.im.ai.seg.d; let n = 0; for (const v of d) if (v > .5) n++; if (n < d.length * .01) { if (!quiet) { Z.note = 'AI หาคนในรูปนี้ไม่เจอ ลอง "พื้นสีเรียบ" หรือ "ลบเอง"'; return stPanel(); } b = 'none'; } }
  if (b === 'plain' || b === 'none') { const p = plainFind(Z.im).part; if (p < .04 || p > .97) { Z.note = 'พื้นหลังรูปนี้ไม่ใช่สีเรียบ ใช้แตะลบสีหรือพู่กัน − ลบเองได้เลย'; b = 'all'; } else if (b === 'none') { Z.note = 'ไม่เจอคนในรูป เลยลบตามสีพื้นให้แทน'; b = 'plain'; } }
  if (b === 'all') Z.ct = 'tap'; setBase(b); stCommit(); if (Z.tab === 'cut') stPanel();
}
function cutPanel() {
  const bg = Z.rt.bg, on = bgOn(), cur = bg.base || 'ai', out = [];
  if (Z.busy) return [h('div', { class: 'st-none' }, h('i', { class: 'spin' }), h('p', {}, 'กำลังหาคนในรูป ทำในเครื่องของคุณ รูปไม่ถูกส่งออก'))];
  out.push(h('div', { class: 'chips' }, [['ai', 'คน (อัตโนมัติ)'], ['plain', 'พื้นสีเรียบ'], ['all', 'ลบเอง']].map(([k, n]) => stBtn(n, on && cur === k, () => cutStart(k))), stBtn('พื้นหลังเดิม', !on, () => { stReset('cut'); })));
  if (Z.note) out.push(h('p', { class: 'st-tip', role: 'status' }, Z.note));
  if (!on) return [...out, !Z.note && h('p', { class: 'st-tip' }, 'เลือกวิธีลบพื้นหลัง แล้วเก็บรายละเอียดด้วยพู่กัน ＋ − และใส่สีขอบได้')];
  out.push(h('div', { class: 'chips cut-tools' }, [['edge', 'ขอบ ±'], ['keep', '＋ เก็บ'], ['drop', '− ลบ'], ['tap', 'แตะลบ'], ['line', 'สีขอบ']].map(([k, n]) => stBtn(n, Z.ct === k, () => { Z.ct = k; Z.cur = null; if (k === 'line' && !bg.ol) { bg.ol = 30; bg['ol#'] ||= '#ffffff'; stCommit(); } stPanel(true); stPaint(); }))));
  const tip = { edge: 'เลื่อนไปทาง − ให้ขอบหดเข้า ทาง + ให้ขอบขยายออก', keep: 'ถูส่วนที่อยากได้กลับมา ภาพจาง ๆ คือส่วนที่ถูกลบ', drop: 'ถูส่วนที่อยากลบ ถ่างสองนิ้วหรือหมุนล้อเมาส์เพื่อซูม', tap: 'แตะพื้นที่อยากลบ สีใกล้กันที่ติดกันจะหายไปด้วย' }[Z.ct]; if (tip) out.push(h('p', { class: 'st-tip' }, tip));
  if (Z.ct === 'line') out.push(stColors(OL_COLORS, bg['ol#'] || '#ffffff', c => { bg['ol#'] = c; if (!bg.ol) bg.ol = 30; }));
  if (Z.ct === 'keep' || Z.ct === 'drop') out.push(h('div', { class: 'st-two' }, cutTools().map(stRange))); else { const a = stActive(); Z.tool.cut = a[0]; out.push(stRange(a)); if (Z.ct !== 'tap') out.push(dials()); }
  out.push(h('div', { class: 'chips' }, stBtn('บันทึก PNG พื้นใส', false, e => busy(e.target, cutSave))));
  out.push(h('p', { class: 'st-tip' }, 'สีหลังตัวแบบ'), h('div', { class: 'chips' }, stBtn('โปร่งใส', !!bg.cut, () => { delete bg.color; bg.cut = true; stCommit(); stPanel(true); })), stColors(['#ffffff', '#fbeeda', '#e9cfa6', '#a0714a', '#c9483f', '#f0b7a8', '#cfdfdc', '#7fa9b5', '#3b2a2a'], bg.color, c => { delete bg.cut; bg.color = c; }));
  return out;
}
function cutTap(x, y) {
  if (x <= 0 || y <= 0 || x >= 1 || y >= Z.q) return; const M = Z.rt.mk ||= newMk(Z.q), [u, v] = stUnwarp(x, y), i = Math.max(0, Math.min(M.w - 1, u * M.w | 0)), j = Math.max(0, Math.min(M.h - 1, v * M.w | 0)), { out } = floodMask(mkPixels(Z.im), M.w, M.h, [j * M.w + i], Z.tol), s = boxBlur(Float32Array.from(out), M.w, M.h, 1);
  for (let t = 0; t < s.length; t++) if (s[t] > .1) M.d[t] = Math.min(M.d[t], -Math.round(Math.min(1, s[t] * 2) * 127)); M.n++; stCommit();
}
async function cutSave() {
  await new Promise(r => setTimeout(r, 40)); const S = Z; if (!S) return; let c = bakeRt(S); const A = mixAdj(S); if (!isPlain(A)) { c = copyOf(c, c.width, c.height); processInto(c, A); }
  const b = await new Promise((ok, no) => c.toBlob(v => v ? ok(v) : no(new Error('blob')), 'image/png')); await saveFile(b);
}
