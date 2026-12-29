'use strict';
/* MEPic – portrait engine: finds faces and bodies on the device, then retouches, applies make-up and reshapes.
   Everything is described by a small settings object, so the original photo is never overwritten. */

/* ---------- on-device detection (MediaPipe, served from this site) ---------- */
const AI = { base: new URL('vendor/mediapipe/', document.baseURI).href, vision: null, face: null, pose: null, seg: null };
const aiPart = {};
function aiLoad(kind) {
  return aiPart[kind] ||= (async () => {
    const m = AI.lib ||= await import(AI.base + 'vision_bundle.mjs'), f = AI.files ||= await m.FilesetResolver.forVisionTasks(AI.base + 'wasm');
    const o = file => ({ baseOptions: { modelAssetPath: AI.base + 'models/' + file, delegate: 'CPU' }, runningMode: 'IMAGE' });
    if (kind === 'face') return m.FaceLandmarker.createFromOptions(f, { ...o('face_landmarker.task'), numFaces: 6, minFaceDetectionConfidence: .4, minFacePresenceConfidence: .4 });
    if (kind === 'pose') return m.PoseLandmarker.createFromOptions(f, { ...o('pose_landmarker_lite.task'), numPoses: 2 });
    return m.ImageSegmenter.createFromOptions(f, { ...o('selfie_segmenter.tflite'), outputCategoryMask: false, outputConfidenceMasks: true });
  })().catch(e => { delete aiPart[kind]; throw e; });
}
const copyOf = (src, w, h, bg) => { const c = mkCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); } x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; };
/* results are kept on the image, as fractions of its width (x) and height (y) */
async function aiFind(im, kind) {
  const ai = im.ai ||= {}; if (ai[kind]) return ai[kind];
  const tool = await aiLoad(kind), k = Math.min(1, 1280 / Math.max(im.w, im.h)), c = copyOf(im.el, im.w * k, im.h * k, '#fff');
  if (kind === 'face') {
    let r = tool.detect(c).faceLandmarks || [];
    const fw = f => Math.hypot(f[234].x - f[454].x, (f[234].y - f[454].y) * im.h / im.w);
    if (!r.length || r.some(f => fw(f) < .2)) { // small faces or a group: look again in overlapping tiles
      const big = Math.min(1, 2800 / Math.max(im.w, im.h)), W = im.w * big, H = im.h * big, wide = W > H, scan = (nx, ny, w, h) => {
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const x = nx > 1 ? (1 - w) * i / (nx - 1) : 0, y = ny > 1 ? (1 - h) * j / (ny - 1) : 0, t = mkCanvas(W * w, H * h), g = t.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, t.width, t.height); g.drawImage(im.el, -W * x, -H * y, W, H);
          for (const f of tool.detect(t).faceLandmarks || []) { if (f.some(p => (p.x < 0 && x > 0) || (p.y < 0 && y > 0) || (p.x > 1 && x + w < .999) || (p.y > 1 && y + h < .999))) continue; const g2 = f.map(p => ({ x: x + p.x * w, y: y + p.y * h })), s = fw(g2); if (!r.some(o => Math.hypot(o[1].x - g2[1].x, (o[1].y - g2[1].y) * im.h / im.w) < Math.max(s, fw(o)) * .6)) r.push(g2); }
        }
      };
      wide ? scan(3, 1, .5, 1) : scan(1, 3, 1, .5); if (!r.length || r.some(f => fw(f) < .11)) wide ? scan(4, 2, .34, .62) : scan(2, 4, .62, .34);
    }
    return ai.face = r.map(f => f.map(p => [p.x, p.y])).sort((a, b) => a[1][0] - b[1][0]);
  }
  if (kind === 'pose') return ai.pose = (tool.detect(c).landmarks || []).map(f => f.map(p => [p.x, p.y, p.visibility ?? 1]));
  const r = tool.segment(c), m = r.confidenceMasks[0], d = m.getAsFloat32Array(), w = m.width, h = m.height; const a = new Float32Array(d); r.close?.(); return ai.seg = { w, h, d: refineMask(a, w, h, im) };
}
/* follow real edges in the photo: guided filter on luminance */
function refineMask(m, w0, h0, im) {
  const k = Math.min(1, 512 / Math.max(im.w, im.h)), w = Math.max(1, Math.round(im.w * k)), h = Math.max(1, Math.round(im.h * k)), px = copyOf(im.el, w, h, '#fff').getContext('2d').getImageData(0, 0, w, h).data, n = w * h, I = new Float32Array(n), p = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; I[i] = (px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114) / 255; p[i] = sampleF(m, w0, h0, x / w * w0, y / h * h0); }
  const r = Math.max(3, Math.round(Math.max(w, h) / 70)), B = a => boxBlur(Float32Array.from(a), w, h, r), mI = B(I), mp = B(p), II = B(I.map(v => v * v)), Ip = B(I.map((v, i) => v * p[i])), a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i] = (Ip[i] - mI[i] * mp[i]) / (II[i] - mI[i] * mI[i] + 6e-4); b[i] = mp[i] - a[i] * mI[i]; }
  const A = B(a), C = B(b), o = new Float32Array(n); for (let i = 0; i < n; i++) { const v = Math.max(0, Math.min(1, A[i] * I[i] + C[i])), s = (v - .22) / .56; o[i] = s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s); }
  im.ai.segSize = [w, h]; return Object.assign(o, { w, h });
}
function sampleF(a, w, h, x, y) { x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y)); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * w + i; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + w] * (1 - u) + a[k + w + 1] * u) * v; }
function boxBlur(a, w, h, r, passes = 1) {
  r = Math.max(1, Math.round(r)); let b = new Float32Array(a.length);
  for (let q = 0; q < passes; q++) {
    for (let y = 0; y < h; y++) { let s = 0, o = y * w; for (let k = -r; k <= r; k++) s += a[o + Math.max(0, Math.min(w - 1, k))]; for (let x = 0; x < w; x++) { b[o + x] = s / (2 * r + 1); s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += b[Math.max(0, Math.min(h - 1, k)) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = s / (2 * r + 1); s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } }
  }
  return a;
}

/* ---------- the tools: key, label, lowest value ---------- */
const SKIN = [['sm', 'ผิวเนียน', 0], ['br', 'ผิวสว่าง', 0], ['ev', 'สีผิวเสมอ', 0], ['rd', 'ลดรอยแดง', 0], ['sn', 'ลดหน้ามัน', 0], ['ub', 'ลดใต้ตาคล้ำ', 0], ['ey', 'ตาเป็นประกาย', 0], ['tw', 'ฟันขาว', 0], ['dt', 'คมชัดดวงตา', 0]];
const SHAPE_F = [['slim', 'หน้าเรียว'], ['small', 'หน้าเล็ก', 0], ['jaw', 'กราม'], ['cheek', 'โหนกแก้ม'], ['chin', 'คาง'], ['fore', 'หน้าผาก'], ['eye', 'ตาโต'], ['eyeD', 'ระยะตา'], ['eyeT', 'หางตา'], ['brow', 'ความสูงคิ้ว'], ['nose', 'ขนาดจมูก'], ['noseW', 'ปีกจมูก'], ['noseL', 'ความยาวจมูก'], ['mouth', 'ขนาดปาก'], ['lip', 'ปากอวบ'], ['smile', 'รอยยิ้ม'], ['mouthY', 'ตำแหน่งปาก']];
const MAKEUP = [['lp', 'ลิป', 0, '#c4474f'], ['bs', 'บลัช', 0, '#ec8a86'], ['sd', 'อายแชโดว์', 0, '#a8694f'], ['ln', 'อายไลเนอร์', 0, '#2a1a18'], ['bw', 'คิ้ว', 0, '#4a3226'], ['ls', 'คอนแทคเลนส์', 0, '#7a5638'], ['ct', 'คอนทัวร์', 0], ['hl', 'ไฮไลต์', 0]];
const MK_COLORS = { lp: ['#c4474f', '#e0666a', '#b5304a', '#d9776c', '#a34a3c', '#8c2f3a', '#e58a7d', '#c65f86', '#9a5548'], bs: ['#ec8a86', '#f0a07a', '#e77b98', '#d98a6a', '#c96f72'], sd: ['#a8694f', '#c98a5a', '#8a5a70', '#b86a78', '#6d5a4a', '#5a6a80', '#c9a24a'], ln: ['#2a1a18', '#4a3024', '#2a3350', '#5a2a3a'], bw: ['#4a3226', '#2e2420', '#6b4a34', '#8a6244'], ls: ['#7a5638', '#8a7a5a', '#5f7f9a', '#6a8a6a', '#8a8a92', '#7a5f8f'] };
const LOOKS_MK = [['ไม่แต่ง', {}], ['ใสธรรมชาติ', { lp: 32, 'lp#': '#e0666a', bs: 26, 'bs#': '#ec8a86', bw: 18, hl: 18 }], ['เกาหลีฉ่ำ', { lp: 46, 'lp#': '#d9776c', bs: 36, 'bs#': '#f0a07a', sd: 18, 'sd#': '#c98a5a', ln: 22, bw: 22, hl: 34 }], ['ส้มอิฐ', { lp: 62, 'lp#': '#a34a3c', bs: 30, 'bs#': '#d98a6a', sd: 40, 'sd#': '#a8694f', ln: 34, bw: 34, ct: 22 }], ['แดงคลาสสิก', { lp: 78, 'lp#': '#b5304a', bs: 18, sd: 20, ln: 56, bw: 36, ct: 26, hl: 22 }], ['ชมพูหวาน', { lp: 48, 'lp#': '#c65f86', bs: 46, 'bs#': '#e77b98', sd: 28, 'sd#': '#b86a78', ln: 20, hl: 26 }], ['ปาร์ตี้', { lp: 66, 'lp#': '#8c2f3a', bs: 26, sd: 58, 'sd#': '#8a5a70', ln: 66, bw: 40, ct: 34, hl: 44 }]];
const BODY = [['all', 'หุ่นเพรียว'], ['waist', 'เอว'], ['hip', 'สะโพก'], ['sh', 'ไหล่'], ['arm', 'แขน'], ['leg', 'ต้นขา'], ['calf', 'น่อง'], ['long', 'ขายาว', 0], ['tall', 'เพิ่มส่วนสูง', 0], ['head', 'หัวเล็ก', 0]];
const newRt = () => ({ f: [], b: {}, bg: {}, heal: [], push: null, paint: null, mk: null });
const has = o => o && Object.entries(o).some(([k, v]) => !k.endsWith('#') && v);
const rtEmpty = r => !r.f.some(has) && !has(r.b) && !has(r.bg) && !r.heal.length && !r.push && !r.paint;
const rtKeyPix = r => JSON.stringify([r.f.map(f => f && [...SKIN, ...MAKEUP].map(t => [f[t[0]] || 0, f[t[0] + '#'] || 0])), r.heal, r.paint ? r.paint.n : 0]), rtKeyBack = r => JSON.stringify([r.bg, r.mk ? r.mk.n : 0]);

/* ---------- face parts ---------- */
const FI = {
  oval: [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109],
  eyeA: [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7], eyeB: [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249],
  lipO: [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], lipI: [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95],
  browA: [70, 63, 105, 66, 107, 55, 65, 52, 53, 46], browB: [300, 293, 334, 296, 336, 285, 295, 282, 283, 276],
  lidA: [33, 246, 161, 160, 159, 158, 157, 173, 133], lidB: [263, 466, 388, 387, 386, 385, 384, 398, 362], bagA: [33, 7, 163, 144, 145, 153, 154, 155, 133], bagB: [263, 249, 390, 373, 374, 380, 381, 382, 362]
};
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/* face geometry with the photo width as the unit; q = height / width */
function faceGeo(lm, q) {
  const P = lm.map(p => [p[0], p[1] * q]), a = mid(P[33], P[133]), b = mid(P[263], P[362]), l = dist(a, b) || 1e-6, ex = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return { P, ex, ey: [-ex[1], ex[0]], fw: Math.max(dist(P[234], P[454]), l * 1.6), fh: dist(P[10], P[152]), ew: Math.max((dist(P[33], P[133]) + dist(P[263], P[362])) / 2, l * .3), mw: dist(P[61], P[291]), nw: dist(P[129], P[358]), ea: a, eb: b, c: mid(P[10], P[152]) };
}
/* ---------- reshaping: every op maps an output point back to the source ---------- */
function faceOps(lm, v, q) {
  if (!v) return []; const G = faceGeo(lm, q), { P, ex, ey, fw, fh, ew, mw, nw } = G, ops = [], X = (d, e = 0) => [ex[0] * d + ey[0] * e, ex[1] * d + ey[1] * e];
  const side = p => ((p[0] - G.c[0]) * ex[0] + (p[1] - G.c[1]) * ex[1]) < 0 ? 1 : -1; // towards the middle
  const grp = (list, r) => { if (list.length) ops.push({ k: 'g', p: list.map(([p, d]) => [p[0], p[1], d[0], d[1]]), r }); };
  const mag = (c, r, a) => ops.push({ k: 'm', c, r, a }), n = k => (v[k] || 0) / 100;
  if (n('small')) mag(G.c, fh * 1.05, -.2 * n('small'));
  if (n('slim')) grp([[234, .25], [93, .45], [132, .7], [58, .9], [172, 1], [136, 1], [150, .85], [149, .6], [454, .25], [323, .45], [361, .7], [288, .9], [397, 1], [365, 1], [379, .85], [378, .6]].map(([i, w]) => [P[i], X(side(P[i]) * fw * .075 * n('slim') * w)]), fw * .165);
  if (n('jaw')) grp([132, 58, 172, 136, 361, 288, 397, 365].map(i => [P[i], X(side(P[i]) * fw * .06 * n('jaw') * -1)]), fw * .14);
  if (n('cheek')) grp([234, 93, 227, 116, 454, 323, 447, 345].map(i => [P[i], X(side(P[i]) * fw * .05 * n('cheek') * -1)]), fw * .15);
  if (n('chin')) grp([152, 148, 377, 176, 400].map(i => [P[i], X(0, fh * .08 * n('chin'))]), fw * .17);
  if (n('fore')) grp([10, 338, 109, 67, 297, 103, 332].map(i => [P[i], X(0, -fh * .08 * n('fore'))]), fw * .2);
  if (n('eye')) { mag(G.ea, ew * 1.15, .3 * n('eye')); mag(G.eb, ew * 1.15, .3 * n('eye')); }
  if (n('eyeD')) grp([[G.ea, X(-ew * .16 * n('eyeD'))], [G.eb, X(ew * .16 * n('eyeD'))]], ew * .85);
  if (n('eyeT')) grp([[P[33], X(0, -ew * .22 * n('eyeT'))], [P[263], X(0, -ew * .22 * n('eyeT'))]], ew * .5);
  if (n('brow')) grp([...FI.browA, ...FI.browB].map(i => [P[i], X(0, -fw * .035 * n('brow'))]), fw * .07);
  if (n('nose')) mag(P[4], nw * 1.05, .28 * n('nose'));
  if (n('noseW')) grp([129, 358, 98, 327, 49, 279].map(i => [P[i], X(-side(P[i]) * nw * .13 * n('noseW'))]), nw * .32);
  if (n('noseL')) grp([1, 2, 4, 94, 19, 98, 327].map(i => [P[i], X(0, nw * .2 * n('noseL'))]), nw * .45);
  if (n('mouth')) mag(mid(P[61], P[291]), mw * .85, .28 * n('mouth'));
  if (n('lip')) grp([...[37, 0, 267, 39, 269].map(i => [P[i], X(0, -mw * .055 * n('lip'))]), ...[84, 17, 314, 181, 405].map(i => [P[i], X(0, mw * .065 * n('lip'))])], mw * .16);
  if (n('smile')) grp([[P[61], X(-mw * .05 * n('smile'), -mw * .13 * n('smile'))], [P[291], X(mw * .05 * n('smile'), -mw * .13 * n('smile'))]], mw * .34);
  if (n('mouthY')) grp([61, 291, 0, 17, 40, 270, 91, 321].map(i => [P[i], X(0, mw * .12 * n('mouthY'))]), mw * .32);
  return ops;
}
function bodyOps(lm, v, q) {
  if (!has(v)) return []; const P = lm.map(p => [p[0], p[1] * q, p[2]]), ok = (...i) => i.every(k => P[k][2] > .4 && P[k][1] < q * 1.08), ops = [], n = k => (v[k] || 0) / 100 + (k !== 'head' && k !== 'long' && k !== 'tall' && k !== 'sh' ? (v.all || 0) / 100 * .6 : 0);
  const S = mid(P[11], P[12]), E = mid(P[23], P[24]), sw = Math.max(dist(P[11], P[12]), dist(S, E) * .5), hw = Math.max(dist(P[23], P[24]), sw * .55), at = t => [S[0] + (E[0] - S[0]) * t, S[1] + (E[1] - S[1]) * t];
  const limb = (a, b, w, k, soft) => { if (k) ops.push({ k: 'l', a, b, w, s: k, soft }); }; // k > 0 = thinner
  if (n('head')) { const c = mid(P[7], P[8]), r = Math.max(dist(P[7], P[8]) * 1.9, sw * .55); ops.push({ k: 'm', c: [c[0], c[1] - r * .1], r: r * 1.35, a: -.22 * n('head') }); }
  if (ok(11, 12)) limb(at(-.1), at(.2), sw * .62, n('sh') * -.2, .5);
  if (ok(11, 12, 23, 24)) { limb(at(.42), at(.82), Math.max(sw * .5, hw * .72), n('waist') * .24, .55); limb(at(.88), at(1.22), hw * .95, n('hip') * .2, .5); }
  for (const [a, b, c] of [[11, 13, 15], [12, 14, 16]]) { if (ok(a, b)) limb(P[a], P[b], sw * .15, n('arm') * .26, .25); if (ok(b, c)) limb(P[b], P[c], sw * .12, n('arm') * .22, .25); }
  for (const [a, b, c] of [[23, 25, 27], [24, 26, 28]]) { if (ok(a, b)) limb(mid(P[a], mid(P[a], P[b])), P[b], hw * .42, n('leg') * .24, .4); if (ok(b, c)) limb(P[b], P[c], hw * .32, n('calf') * .24, .35); }
  return ops;
}
/* legs and height: stretch a band and take the room from the empty space above and below */
function tallMap(ps, v, q) {
  const L = (v.long || 0) / 100, T = (v.tall || 0) / 100; if (!ps.length || (!L && !T)) return null;
  const p = ps[0], y = i => p[i][1] * q, hip = (y(23) + y(24)) / 2, foot = Math.min(q, Math.max(y(27), y(28), y(29), y(30), y(31), y(32)) + .01), nose = y(0), top = Math.max(0, nose - Math.abs((y(11) + y(12)) / 2 - nose) * .95), neck = (y(11) + y(12)) / 2;
  const cropped = foot > q * .97, up = top * .8, dn = cropped ? 0 : (q - foot) * .8, seg = []; if (foot > hip) seg.push([hip, foot, .22 * L + .1 * T]); if (hip > neck) seg.push([neck, hip, .08 * T]);
  const grow = seg.reduce((s, [a, b, k]) => s + (b - a) * k, 0), room = up + dn, f = cropped ? 1 : Math.min(1, room / Math.max(1e-6, grow)), g = grow * f; // feet already out of the picture may slide further out
  let o = top - (cropped ? Math.min(up, g * .5) : room ? up * g / room : 0); const K = [[0, 0], [o, top]], ys = [top, Math.max(top, neck), Math.max(neck, hip), Math.max(hip, foot)];
  for (let i = 0; i < 3; i++) if (ys[i + 1] > ys[i] + 1e-6) { const s = seg.find(s => ys[i] >= s[0] - 1e-6 && ys[i + 1] <= s[1] + 1e-6); o += (ys[i + 1] - ys[i]) * (1 + (s ? s[2] * f : 0)); K.push([o, ys[i + 1]]); }
  if (o < q - 1e-6) K.push([q, q]); return K; // output y → source y
}
const knot = (K, y) => { for (let i = 1; i < K.length; i++) if (y <= K[i][0] || i === K.length - 1) { const a = K[i - 1], b = K[i], t = (y - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return y; };
function warpOps(rt, ai, q) {
  const F = (ai.face || []).flatMap((lm, i) => faceOps(lm, rt.f[i], q)), B = (ai.pose || []).flatMap(lm => bodyOps(lm, rt.b, q)); return { ops: [...B, ...F], tall: tallMap(ai.pose || [], rt.b, q) };
}
const PUSH = 256; // liquify grid cells along the long side
const pushGrid = q => { const w = q > 1 ? Math.round(PUSH / q) : PUSH, h = Math.max(2, Math.round(w * q)); return { w: w + 1, h: h + 1, d: new Float32Array((w + 1) * (h + 1) * 2) }; };
function gridAt(g, x, y, q, o) { const X = x * (g.w - 1), Y = y / q * (g.h - 1), i = Math.max(0, Math.min(g.w - 2, X | 0)), j = Math.max(0, Math.min(g.h - 2, Y | 0)), u = X - i, v = Y - j, k = (j * g.w + i) * 2, d = g.d, a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, e = u * v; o[0] = d[k] * a + d[k + 2] * b + d[k + g.w * 2] * c + d[k + g.w * 2 + 2] * e; o[1] = d[k + 1] * a + d[k + 3] * b + d[k + g.w * 2 + 1] * c + d[k + g.w * 2 + 3] * e; }
function pushStroke(g, q, mode, x, y, dx, dy, r, amt) {
  const c = 1 / (g.w - 1), i0 = Math.max(0, Math.floor((x - r) / c)), i1 = Math.min(g.w - 1, Math.ceil((x + r) / c)), sy = q / (g.h - 1), j0 = Math.max(0, Math.floor((y - r) / sy)), j1 = Math.min(g.h - 1, Math.ceil((y + r) / sy)), nw = i1 - i0 + 1, out = new Float32Array(Math.max(0, nw * (j1 - j0 + 1) * 2)), o = [0, 0];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const X = i * c, Y = j * sy, d = Math.hypot(X - x, Y - y) / r, k = (j * g.w + i) * 2, n = ((j - j0) * nw + i - i0) * 2; if (d >= 1) { out[n] = g.d[k]; out[n + 1] = g.d[k + 1]; continue; }
    const w = (1 - d * d) ** 2 * amt; let ox = 0, oy = 0;
    if (mode === 'undo') { out[n] = g.d[k] * (1 - w * .25); out[n + 1] = g.d[k + 1] * (1 - w * .25); continue; }
    if (mode === 'push') { ox = dx * w; oy = dy * w; } else { const s = mode === 'big' ? .07 : -.07; ox = (X - x) * w * s; oy = (Y - y) * w * s; }
    gridAt(g, Math.max(0, Math.min(1, X - ox)), Math.max(0, Math.min(q, Y - oy)), q, o); out[n] = o[0] + ox; out[n + 1] = o[1] + oy;
  }
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = (j * g.w + i) * 2, n = ((j - j0) * nw + i - i0) * 2; g.d[k] = out[n]; g.d[k + 1] = out[n + 1]; }
}
/* returns (x, y) → where that point came from in the unshaped photo, or null when nothing moves */
function warpMap(rt, ai, q) {
  const { ops, tall } = warpOps(rt, ai, q), o = [0, 0]; if (!ops.length && !tall && !rt.push) return null;
  for (const p of ops) { // bounds, so far-away points are skipped
    if (p.k === 'm') p.bb = [p.c[0] - p.r, p.c[1] - p.r, p.c[0] + p.r, p.c[1] + p.r];
    else if (p.k === 'g') { const m = p.r * 2; p.bb = [Math.min(...p.p.map(a => a[0])) - m, Math.min(...p.p.map(a => a[1])) - m, Math.max(...p.p.map(a => a[0])) + m, Math.max(...p.p.map(a => a[1])) + m]; }
    else { const m = p.w * 2.4 + dist(p.a, p.b) * p.soft; p.bb = [Math.min(p.a[0], p.b[0]) - m, Math.min(p.a[1], p.b[1]) - m, Math.max(p.a[0], p.b[0]) + m, Math.max(p.a[1], p.b[1]) + m]; const l = dist(p.a, p.b) || 1e-6; p.l = l; p.u = [(p.b[0] - p.a[0]) / l, (p.b[1] - p.a[1]) / l]; }
  }
  return (x, y) => {
    if (rt.push) { gridAt(rt.push, x, y, q, o); x -= o[0]; y -= o[1]; }
    if (tall) y = knot(tall, y);
    for (const p of ops) {
      if (x < p.bb[0] || y < p.bb[1] || x > p.bb[2] || y > p.bb[3]) continue;
      if (p.k === 'm') { const dx = x - p.c[0], dy = y - p.c[1], d = (dx * dx + dy * dy) / (p.r * p.r); if (d < 1) { const f = 1 - p.a * (1 - d) * (1 - d); x = p.c[0] + dx * f; y = p.c[1] + dy * f; } }
      else if (p.k === 'g') { let sx = 0, sy = 0, sw = 0; const r2 = p.r * p.r; for (const c of p.p) { const dx = x - c[0], dy = y - c[1], d = (dx * dx + dy * dy) / r2; if (d < 4) { const w = Math.exp(-d * 1.6) - .0017; sx += c[2] * w; sy += c[3] * w; sw += w; } } if (sw > 0) { const k = 1.2 / Math.sqrt(1 + sw * sw); x -= sx * k; y -= sy * k; } }
      else { const dx = x - p.a[0], dy = y - p.a[1], t = (dx * p.u[0] + dy * p.u[1]) / p.l, s = -dx * p.u[1] + dy * p.u[0], e = t < 0 ? -t : t > 1 ? t - 1 : 0, a = Math.abs(s) / p.w; if (e < p.soft && a < 2.3) { const ce = Math.cos(e / p.soft * Math.PI) * .5 + .5, m = a <= 1 ? 1 : (1 - (a - 1) / 1.3) ** 2 * (1 + 2 * (a - 1) / 1.3), f = s * p.s * ce * m * (a <= 1 ? 1 : 1 / a); x -= p.u[1] * f; y += p.u[0] * f; } }
    }
    return [x, y];
  };
}
function warp(src, rt, ai) {
  const W = src.width, H = src.height, q = H / W, map = warpMap(rt, ai, q); if (!map) return src;
  const small = (ai.face || []).some((f, i) => has(rt.f[i]) && Math.abs(f[234][0] - f[454][0]) < .22), N = small ? 420 : 260, gw = q > 1 ? Math.round(N / q) : N, gh = Math.max(2, Math.round(gw * q)), G = new Float32Array((gw + 1) * (gh + 1) * 2);
  for (let j = 0; j <= gh; j++) for (let i = 0; i <= gw; i++) { const p = map(i / gw, j / gh * q), k = (j * (gw + 1) + i) * 2; G[k] = p[0] * W; G[k + 1] = p[1] * W; }
  const S = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, out = mkCanvas(W, H), ox = out.getContext('2d', { willReadFrequently: true }), im = ox.createImageData(W, H), D = im.data, r4 = W * 4;
  for (let y = 0; y < H; y++) {
    const gy = y / H * gh, j = Math.min(gh - 1, gy | 0), v = gy - j, R = j * (gw + 1);
    for (let i = 0; i < gw; i++) {
      const x0 = Math.ceil(i * W / gw), x1 = i === gw - 1 ? W : Math.ceil((i + 1) * W / gw), k = (R + i) * 2, n = k + (gw + 1) * 2, ax = G[k] * (1 - v) + G[n] * v, ay = G[k + 1] * (1 - v) + G[n + 1] * v, bx = G[k + 2] * (1 - v) + G[n + 2] * v, by = G[k + 3] * (1 - v) + G[n + 3] * v, st = gw / W;
      let u = x0 * st - i, sx = ax + (bx - ax) * u, sy = ay + (by - ay) * u; const px = (bx - ax) * st, py = (by - ay) * st;
      for (let x = x0, t = (y * W + x0) * 4; x < x1; x++, t += 4, sx += px, sy += py) {
        const cx = sx < 0 ? 0 : sx > W - 1.001 ? W - 1.001 : sx, cy = sy < 0 ? 0 : sy > H - 1.001 ? H - 1.001 : sy, ix = cx | 0, iy = cy | 0, fx = cx - ix, fy = cy - iy, s = (iy * W + ix) * 4;
        if (fx < .004 && fy < .004) { D[t] = S[s]; D[t + 1] = S[s + 1]; D[t + 2] = S[s + 2]; D[t + 3] = S[s + 3]; continue; }
        const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy, z = s + r4;
        D[t] = S[s] * a + S[s + 4] * b + S[z] * c + S[z + 4] * d; D[t + 1] = S[s + 1] * a + S[s + 5] * b + S[z + 1] * c + S[z + 5] * d; D[t + 2] = S[s + 2] * a + S[s + 6] * b + S[z + 2] * c + S[z + 6] * d; D[t + 3] = S[s + 3] * a + S[s + 7] * b + S[z + 3] * c + S[z + 7] * d;
      }
    }
  }
  ox.putImageData(im, 0, 0); return out;
}

/* ---------- skin and make-up ---------- */
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function retouchFace(cv, lm, v) {
  if (!v || ![...SKIN, ...MAKEUP].some(t => v[t[0]])) return;
  const W = cv.width, H = cv.height, q = H / W, G = faceGeo(lm, q), { P, fw, fh, ew, mw, ex, ey } = G, xs = FI.oval.map(i => P[i][0]), ys = FI.oval.map(i => P[i][1]), pad = fw * .16;
  const x0 = Math.max(0, Math.floor((Math.min(...xs) - pad) * W)), y0 = Math.max(0, Math.floor((Math.min(...ys) - pad) * W)), w = Math.min(W, Math.ceil((Math.max(...xs) + pad) * W)) - x0, h = Math.min(H, Math.ceil((Math.max(...ys) + pad) * W)) - y0; if (w < 8 || h < 8) return;
  const x = cv.getContext('2d', { willReadFrequently: true }), im = x.getImageData(x0, y0, w, h), d = im.data, n = w * h, U = v_ => v_ * W; // units → px
  // masks are drawn small and blurred, three to a canvas (red, green, blue)
  const k = Math.min(1, 420 / Math.max(w, h)), mw_ = Math.max(8, Math.round(w * k)), mh = Math.max(8, Math.round(h * k)), T = p => [(U(p[0]) - x0) * k, (U(p[1]) - y0) * k];
  const mask = (draw, blur) => { const c = mkCanvas(mw_, mh), y = c.getContext('2d', { willReadFrequently: true }); y.fillStyle = y.strokeStyle = '#fff'; y.lineCap = y.lineJoin = 'round'; draw(y); const p = y.getImageData(0, 0, mw_, mh).data, a = new Float32Array(mw_ * mh); for (let i = 0; i < a.length; i++) a[i] = p[i * 4 + 3] / 255; const r = blur * W * k; return r >= .5 ? boxBlur(a, mw_, mh, r, 2) : a; };
  const poly = (y, ids, erase) => { y.save(); if (erase) y.globalCompositeOperation = 'destination-out'; y.beginPath(); (typeof ids[0] === 'number' ? ids.map(i => P[i]) : ids).forEach((p, i) => { const t = T(p); i ? y.lineTo(...t) : y.moveTo(...t); }); y.closePath(); y.fill(); y.restore(); };
  const off = (p, a, b = 0) => [p[0] + ex[0] * a + ey[0] * b, p[1] + ex[1] * a + ey[1] * b], grow = (ids, s) => { const c = ids.reduce((a, i) => [a[0] + P[i][0] / ids.length, a[1] + P[i][1] / ids.length], [0, 0]); return ids.map(i => [c[0] + (P[i][0] - c[0]) * s, c[1] + (P[i][1] - c[1]) * s]); };
  const blob = (y, c, a, b, rot = 0) => { const t = T(c); y.beginPath(); y.ellipse(t[0], t[1], Math.max(.5, a * W * k), Math.max(.5, b * W * k), Math.atan2(ex[1], ex[0]) + rot, 0, TAU); y.fill(); };
  const M = {}, on = key => v[key] > 0;
  if (['sm', 'br', 'ev', 'rd', 'sn'].some(on)) M.skin = mask(y => { poly(y, grow(FI.oval, 1.0)); poly(y, grow(FI.eyeA, 1.35), 1); poly(y, grow(FI.eyeB, 1.35), 1); poly(y, FI.browA, 1); poly(y, FI.browB, 1); poly(y, grow(FI.lipO, 1.04), 1); y.save(); y.globalCompositeOperation = 'destination-out'; blob(y, off(P[98], nwOf(G) * .1), ew * .12, ew * .09); blob(y, off(P[327], -nwOf(G) * .1), ew * .12, ew * .09); y.restore(); }, fw * .018);
  const lift = (ids, dy, dx = 0) => ids.map(i => off(P[i], dx, dy));
  if (on('ub')) M.bag = mask(y => { for (const b of [FI.bagA, FI.bagB]) poly(y, [...lift(b, ew * .1), ...lift([...b].reverse(), ew * .52)]); }, ew * .09);
  if (on('ey') || on('dt')) M.eye = mask(y => { poly(y, FI.eyeA); poly(y, FI.eyeB); }, ew * .025);
  if (on('dt')) M.eyeW = mask(y => { poly(y, grow(FI.eyeA, 1.5)); poly(y, grow(FI.eyeB, 1.5)); poly(y, FI.browA); poly(y, FI.browB); }, ew * .06);
  if (on('tw')) M.teeth = mask(y => poly(y, FI.lipI), mw * .012);
  if (on('lp')) M.lip = mask(y => { poly(y, FI.lipO); poly(y, FI.lipI, 1); }, mw * .018);
  if (on('bs')) M.blush = mask(y => { blob(y, mid(P[50], P[205]), fw * .13, fw * .08, .35); blob(y, mid(P[280], P[425]), fw * .13, fw * .08, -.35); }, fw * .05);
  if (on('sd')) M.shadow = mask(y => { for (const [l, s] of [[FI.lidA, -1], [FI.lidB, 1]]) poly(y, [...l.map(i => P[i]), ...[...l].reverse().map((i, t) => off(P[i], s * ew * .06, -ew * (.18 + .24 * Math.sin((t + 1) / 10 * Math.PI))))]); poly(y, FI.eyeA, 1); poly(y, FI.eyeB, 1); }, ew * .06);
  if (on('ln')) M.liner = mask(y => { for (const [l, s] of [[FI.lidA, -1], [FI.lidB, 1]]) { y.beginPath(); const p = [off(P[l[0]], s * ew * .16, -ew * .09), ...l.map(i => P[i])].map(T); y.lineWidth = Math.max(1, ew * W * k * .07); p.forEach((t, i) => i ? y.lineTo(...t) : y.moveTo(...t)); y.stroke(); } }, ew * .014);
  if (on('bw')) M.brow = mask(y => { poly(y, FI.browA); poly(y, FI.browB); }, ew * .04);
  if (on('ls') && P.length > 477) M.iris = mask(y => { for (const [c, e, eye] of [[468, [469, 471], FI.eyeA], [473, [474, 476], FI.eyeB]]) { y.save(); y.beginPath(); eye.forEach((i, j) => { const t = T(P[i]); j ? y.lineTo(...t) : y.moveTo(...t); }); y.clip(); const r = dist(P[e[0]], P[e[1]]) / 2; blob(y, P[c], r * .96, r * .96); y.globalCompositeOperation = 'destination-out'; blob(y, P[c], r * .4, r * .4); y.restore(); } }, ew * .012);
  if (on('ct')) M.cont = mask(y => { y.lineWidth = fw * W * k * .085; for (const l of [[234, 93, 132, 58, 172, 136], [454, 323, 361, 288, 397, 365]]) { y.beginPath(); l.forEach((i, j) => { const t = T(P[i]); j ? y.lineTo(...t) : y.moveTo(...t); }); y.stroke(); } y.lineWidth = fw * W * k * .022; for (const s of [-1, 1]) { y.beginPath(); y.moveTo(...T(off(P[168], s * nwOf(G) * .26))); y.lineTo(...T(off(P[4], s * nwOf(G) * .34))); y.stroke(); } }, fw * .035);
  if (on('hl')) M.high = mask(y => { y.lineWidth = fw * W * k * .026; y.beginPath(); y.moveTo(...T(P[168])); y.lineTo(...T(P[4])); y.stroke(); blob(y, off(P[116], fw * .05, -fw * .01), fw * .07, fw * .03, -.5); blob(y, off(P[345], -fw * .05, -fw * .01), fw * .07, fw * .03, .5); blob(y, P[151], fw * .1, fw * .05); blob(y, off(P[0], 0, -mw * .05), mw * .08, mw * .04); blob(y, off(P[17], 0, mw * .28), mw * .12, mw * .07); }, fw * .028);
  // the person's own skin colour, from the cheeks
  let sr = 0, sg = 0, sb = 0, sc = 0; for (const i of [50, 205, 280, 425, 101, 330, 151]) { const cx = Math.round(U(P[i][0]) - x0), cy = Math.round(U(P[i][1]) - y0), r = Math.max(1, Math.round(fw * W * .02)); for (let yy = cy - r; yy <= cy + r; yy++) for (let xx = cx - r; xx <= cx + r; xx++) if (xx >= 0 && yy >= 0 && xx < w && yy < h) { const t = (yy * w + xx) * 4; sr += d[t]; sg += d[t + 1]; sb += d[t + 2]; sc++; } }
  sc = sc || 1; sr /= sc; sg /= sc; sb /= sc; const sl = sr * .299 + sg * .587 + sb * .114, su = sr - sl, sv = sb - sl;
  let L = null, F = null; if (on('sm') || on('ev') || on('ub')) { const ch = c => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[i * 4 + c]; return a; }; L = [0, 1, 2].map(c => boxBlur(ch(c), w, h, fw * W * .026, 2)); F = [0, 1, 2].map(c => boxBlur(ch(c), w, h, Math.max(1, fw * W * .0035))); }
  let E = null; if (on('dt')) { E = new Float32Array(n); for (let i = 0; i < n; i++) E[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114; boxBlur(E, w, h, Math.max(1, ew * W * .05), 2); }
  const V = key => (v[key] || 0) / 100, C = {}; for (const [key, , , c] of MAKEUP) if (c) C[key] = hex(v[key + '#'] || c);
  const g = (m, i, j) => sampleF(m, mw_, mh, i * mw_ / w, j * mh / h), sm = V('sm'), br = V('br'), ev = V('ev'), rd = V('rd'), sn = V('sn');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const p = j * w + i, t = p * 4; let r = d[t], gg = d[t + 1], b = d[t + 2];
    if (M.skin) {
      let a = g(M.skin, i, j);
      if (a > .01) {
        let l = r * .299 + gg * .587 + b * .114; const du = r - l - su, dv = b - l - sv, dl = l < sl ? (sl - l) / 90 : 0; a *= Math.exp(-(du * du + dv * dv) / 2600 - dl * dl * 1.1); // leave hair, glasses and beard alone
        if (sm) for (let c = 0; c < 3; c++) { const s = c ? (c === 1 ? gg : b) : r, lo = L[c][p], fi = F[c][p], e = fi - lo, ae = Math.abs(e), keep = ae < 10 ? 1 - sm * .92 : ae > 46 ? 1 : 1 - sm * .92 * (1 - (ae - 10) / 36), o = s + (lo + e * keep + (s - fi) * (1 - sm * .5) - s) * a; if (c === 0) r = o; else if (c === 1) gg = o; else b = o; }
        l = r * .299 + gg * .587 + b * .114;
        if (ev) { const m = a * ev * .7, lo = L[0][p] * .299 + L[1][p] * .587 + L[2][p] * .114; r += (su - (r - l)) * m; b += (sv - (b - l)) * m; gg += ((sg - sl) - (gg - l)) * m; const q2 = (sl - lo) * m * .22; r += q2; gg += q2; b += q2; }
        if (rd) { const ex_ = r - gg - (sr - sg); if (ex_ > 0) { const m = ex_ * a * rd * .85; r -= m * .75; gg += m * .2; b += m * .05; } }
        if (sn) { const ov = l - Math.min(235, sl * 1.14); if (ov > 0) { const m = ov * a * sn * .7; r -= m * .9; gg -= m; b -= m * 1.1; } }
        if (br) { const m = a * br * .34; r += (255 - r) * m * (r / 255) * 1.05; gg += (255 - gg) * m * (gg / 255 * .8 + .2); b += (255 - b) * m * (b / 255 * .7 + .3); }
      }
    }
    if (M.bag) { const a = g(M.bag, i, j) * V('ub'); if (a > .01) { const l = r * .299 + gg * .587 + b * .114, up = Math.max(0, sl * .97 - l) * .62 * a; r += up + (su - (r - l)) * a * .35; gg += up + ((sg - sl) - (gg - l)) * a * .35; b += up + (sv - (b - l)) * a * .35; } }
    if (M.cont) { const m = g(M.cont, i, j) * V('ct') * .34; r *= 1 - m * .85; gg *= 1 - m; b *= 1 - m * 1.05; }
    if (M.high) { const m = g(M.high, i, j) * V('hl') * .42; r += (255 - r) * m; gg += (250 - gg) * m; b += (238 - b) * m; }
    const tint = (m, c, s) => { const a = g(m, i, j) * s; if (a > .004) { const l = (r * .299 + gg * .587 + b * .114) / 255, cl = (c[0] * .299 + c[1] * .587 + c[2] * .114) / 255, f = .35 + l / Math.max(.25, cl) * .62, sp = l > .72 ? (l - .72) * 220 : 0; r += (Math.min(255, c[0] * f + sp) - r) * a; gg += (Math.min(255, c[1] * f + sp) - gg) * a; b += (Math.min(255, c[2] * f + sp) - b) * a; } };
    if (M.blush) { const a = g(M.blush, i, j) * V('bs') * .5, c = C.bs; if (a > .004) { r += (c[0] * .4 + r * .66 - r) * a; gg += (c[1] * gg / 235 - gg) * a; b += (c[2] * b / 225 - b) * a; } }
    if (M.shadow) { const a = g(M.shadow, i, j) * V('sd') * .72, c = C.sd; if (a > .004) { r += (r * c[0] / 235 * 1.05 - r) * a; gg += (gg * c[1] / 215 - gg) * a; b += (b * c[2] / 215 - b) * a; } }
    if (M.brow) { const a = g(M.brow, i, j) * V('bw') * .62, l = (r * .299 + gg * .587 + b * .114) / Math.max(60, sl), c = C.bw, z = a * Math.max(.35, 1.25 - l * .75); if (a > .004) { r += (c[0] * (.55 + l * .5) - r) * z; gg += (c[1] * (.55 + l * .5) - gg) * z; b += (c[2] * (.55 + l * .5) - b) * z; } }
    if (M.lip) tint(M.lip, C.lp, V('lp') * .78);
    if (M.iris) { const a = g(M.iris, i, j) * V('ls') * .72, l = (r * .299 + gg * .587 + b * .114), c = C.ls; if (a > .004 && l < 190) { const f = .5 + l / 110; r += (Math.min(255, c[0] * f) - r) * a; gg += (Math.min(255, c[1] * f) - gg) * a; b += (Math.min(255, c[2] * f) - b) * a; } }
    if (M.teeth) { const a = g(M.teeth, i, j) * V('tw'), l = r * .299 + gg * .587 + b * .114, c = Math.max(r, gg, b) - Math.min(r, gg, b); if (a > .01 && l > 70) { const z = a * Math.min(1, (l - 70) / 60) * Math.max(0, Math.min(1, (110 - c) / 50)); r += (l * 1.08 + 8 - r) * z * .7; gg += (l * 1.09 + 8 - gg) * z * .75; b += (l * 1.1 + 10 - b) * z * .9; } }
    if (M.eye && on('ey')) { const a = g(M.eye, i, j) * V('ey'); if (a > .01) { const l = r * .299 + gg * .587 + b * .114, wht = l > 95 ? Math.min(1, (l - 95) / 60) : 0, m = a * wht; r += (l + 20 * m - r) * m * .5; gg += (l + 22 * m - gg) * m * .5; b += (l + 26 * m - b) * m * .6; const cn = (l - 105) * a * .22; r += cn + 6 * a; gg += cn + 6 * a; b += cn + 6 * a; } }
    if (M.eyeW) { const a = g(M.eyeW, i, j) * V('dt') * 1.3; if (a > .01) { const q2 = (d[t] * .299 + d[t + 1] * .587 + d[t + 2] * .114 - E[p]) * a; r += q2; gg += q2; b += q2; } }
    if (M.liner) { const a = Math.min(1, g(M.liner, i, j) * 1.5) * V('ln') * .9, c = C.ln; if (a > .004) { r += (c[0] - r) * a; gg += (c[1] - gg) * a; b += (c[2] - b) * a; } }
    d[t] = r; d[t + 1] = gg; d[t + 2] = b;
  }
  x.putImageData(im, x0, y0);
}
const nwOf = G => G.nw;

/* ---------- spot removal: copy the best matching nearby patch ---------- */
function healPick(cv, s) {
  const W = cv.width, R = Math.max(3, Math.round(s.r * W)), x = cv.getContext('2d', { willReadFrequently: true }), cx = Math.round(s.x * W), cy = Math.round(s.y * W), S = R * 4, im = x.getImageData(cx - S, cy - S, S * 2 + 1, S * 2 + 1), d = im.data, w = S * 2 + 1; let best = null, bs = 1e18;
  const ring = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; ring.push([Math.round(Math.cos(a) * R * 1.15), Math.round(Math.sin(a) * R * 1.15)]); }
  for (let i = 0; i < 24; i++) for (const m of [2.2, 2.8]) { const a = i / 24 * TAU, ox = Math.round(Math.cos(a) * R * m), oy = Math.round(Math.sin(a) * R * m); if (cx + ox - R < 0 || cy + oy - R < 0 || cx + ox + R >= W || cy + oy + R >= cv.height) continue; let e = 0, mean = [0, 0, 0]; const px = []; for (const [rx, ry] of ring) { const p = ((S + ry) * w + S + rx) * 4, t = ((S + Math.max(-S, Math.min(S, oy + ry * .8 | 0))) * w + S + Math.max(-S, Math.min(S, ox + rx * .8 | 0))) * 4; for (let c = 0; c < 3; c++) { e += (d[p + c] - d[t + c]) ** 2; mean[c] += d[t + c] / ring.length; } px.push(t); } for (const t of px) for (let c = 0; c < 3; c++) e += (d[t + c] - mean[c]) ** 2 * 1.5; if (e < bs) { bs = e; best = [ox / W, oy / W]; } }
  return best || [s.r * 2.4, 0];
}
function heal(cv, s) {
  const W = cv.width, R = Math.max(2, s.r * W), cx = s.x * W, cy = s.y * W, r = Math.ceil(R * 1.25), X = Math.round(cx) - r, Y = Math.round(cy) - r, w = r * 2 + 1, x = cv.getContext('2d', { willReadFrequently: true }), A = x.getImageData(X, Y, w, w), B = x.getImageData(X + Math.round(s.ox * W), Y + Math.round(s.oy * W), w, w), a = A.data, b = B.data, ma = [0, 0, 0], mb = [0, 0, 0]; let n = 0;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const q = Math.hypot(i - r, j - r) / R; if (q > 1 && q < 1.25) { const t = (j * w + i) * 4; for (let c = 0; c < 3; c++) { ma[c] += a[t + c]; mb[c] += b[t + c]; } n++; } }
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const q = Math.hypot(i - r, j - r) / R; if (q >= 1.1) continue; const k = q < .7 ? 1 : 1 - (q - .7) / .4, t = (j * w + i) * 4, f = k * k * (3 - 2 * k); for (let c = 0; c < 3; c++) a[t + c] += (b[t + c] + (n ? (ma[c] - mb[c]) / n : 0) - a[t + c]) * f; }
  x.putImageData(A, X, Y);
}
/* ---------- painted areas: smooth, lighten, darken, colour boost ---------- */
const newPaint = q => { const w = q > 1 ? Math.round(512 / q) : 512; return { w, h: Math.max(2, Math.round(w * q)), n: 0, sm: null, li: null, dk: null, vi: null }; };
function paintDab(p, key, x, y, r, amt, erase) { // x, y, r in photo widths
  const keys = erase ? ['sm', 'li', 'dk', 'vi'].filter(k => p[k]) : [key]; p.n++; for (const k of keys) { const m = p[k] ||= new Float32Array(p.w * p.h), R = r * p.w, X = x * p.w, Y = y * p.w; for (let j = Math.max(0, Math.floor(Y - R)); j <= Math.min(p.h - 1, Y + R); j++) for (let i = Math.max(0, Math.floor(X - R)); i <= Math.min(p.w - 1, X + R); i++) { const d = Math.hypot(i - X, j - Y) / R; if (d < 1) { const f = (1 - d * d) ** 2 * amt, t = j * p.w + i; m[t] = erase ? m[t] * (1 - f) : Math.min(1, m[t] + f * (1 - m[t])); } } }
}
function applyPaint(cv, p) {
  const W = cv.width, H = cv.height, x = cv.getContext('2d', { willReadFrequently: true }), ks = ['sm', 'li', 'dk', 'vi'].filter(k => p[k]); let a = p.w, b = p.h, c = -1, e = -1;
  for (const k of ks) for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) if (p[k][j * p.w + i] > .01) { if (i < a) a = i; if (i > c) c = i; if (j < b) b = j; if (j > e) e = j; } if (c < 0) return;
  const s = W / p.w, x0 = Math.max(0, Math.floor((a - 1) * s)), y0 = Math.max(0, Math.floor((b - 1) * s)), w = Math.min(W, Math.ceil((c + 2) * s)) - x0, h = Math.min(H, Math.ceil((e + 2) * s)) - y0, im = x.getImageData(x0, y0, w, h), d = im.data; let L = null, F = null;
  if (p.sm) { const ch = q => { const o = new Float32Array(w * h); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + q]; return o; }; L = [0, 1, 2].map(q => boxBlur(ch(q), w, h, W * .008, 2)); F = [0, 1, 2].map(q => boxBlur(ch(q), w, h, Math.max(1, W * .0012))); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const t = j * w + i, o = t * 4, at = m => sampleF(m, p.w, p.h, (x0 + i) / s, (y0 + j) / s);
    if (p.sm) { const m = at(p.sm); if (m > .01) for (let q = 0; q < 3; q++) { const e2 = F[q][t] - L[q][t], ae = Math.abs(e2), keep = ae < 12 ? 1 - m * .9 : ae > 50 ? 1 : 1 - m * .9 * (1 - (ae - 12) / 38); d[o + q] += (L[q][t] + e2 * keep + (d[o + q] - F[q][t]) * .5 - d[o + q]) * m; } }
    if (p.li) { const m = at(p.li) * .5; for (let q = 0; q < 3; q++) d[o + q] += (255 - d[o + q]) * m * (.25 + d[o + q] / 255 * .7); }
    if (p.dk) { const m = at(p.dk) * .5; for (let q = 0; q < 3; q++) d[o + q] *= 1 - m; }
    if (p.vi) { const m = at(p.vi), l = d[o] * .299 + d[o + 1] * .587 + d[o + 2] * .114; for (let q = 0; q < 3; q++) d[o + q] = l + (d[o + q] - l) * (1 + m * .9); }
  }
  x.putImageData(im, x0, y0);
}
/* ---------- background: blur, dim, remove, new colour ---------- */
const BACK = [['blur', 'เบลอหลัง', 0], ['dim', 'หลังมืดลง', 0], ['gray', 'หลังขาวดำ', 0]];
function backdrop(cv, ai, rt, q) {
  const bg = rt.bg, M = ['cut', 'color', 'ol', ...BACK.map(b => b[0])].some(k => bg[k]) && cutMask(ai, rt, q); if (!M) return cv; const W = cv.width, H = cv.height, mc = M.m;
  const who = mkCanvas(W, H), a = who.getContext('2d'); a.drawImage(cv, 0, 0); a.globalCompositeOperation = 'destination-in'; a.imageSmoothingQuality = 'high'; a.drawImage(mc, 0, 0, W, H);
  if (M.line) { a.globalCompositeOperation = 'destination-over'; a.drawImage(M.line, 0, 0, W, H); } if (bg.cut) return who;
  const out = mkCanvas(W, H), o = out.getContext('2d', { willReadFrequently: true });
  if (bg.color) { o.fillStyle = bg.color; o.fillRect(0, 0, W, H); }
  else {
    let b = cv; if (bg.blur) { // weight by "not the person" so their colours do not bleed into the blur
      const k = Math.max(28, 420 - bg.blur * 3.8) / Math.max(W, H), sw = Math.max(8, W * k), sh = Math.max(8, H * k), s = mkCanvas(sw, sh), z = s.getContext('2d'); z.imageSmoothingQuality = 'high'; const no = mkCanvas(W, H), nx = no.getContext('2d'); nx.drawImage(cv, 0, 0); nx.globalCompositeOperation = 'destination-out'; nx.drawImage(mc, 0, 0, W, H); nx.drawImage(mc, 0, 0, W, H); z.drawImage(no, 0, 0, s.width, s.height);
      const d = z.getImageData(0, 0, s.width, s.height), n = s.width * s.height, A = [0, 1, 2, 3].map(() => new Float32Array(n)); for (let i = 0; i < n; i++) { const al = d.data[i * 4 + 3] / 255; for (let c = 0; c < 3; c++) A[c][i] = d.data[i * 4 + c] * al; A[3][i] = al; } A.forEach(q => boxBlur(q, s.width, s.height, 1.6, 2)); const far = A.map(q => boxBlur(Float32Array.from(q), s.width, s.height, Math.max(s.width, s.height) / 7, 2));
      for (let i = 0; i < n; i++) { const al = A[3][i], f = al > .08 ? A : far, v = Math.max(1e-3, f[3][i]); for (let c = 0; c < 3; c++) d.data[i * 4 + c] = f[c][i] / v; d.data[i * 4 + 3] = 255; } z.putImageData(d, 0, 0); b = s;
    }
    o.imageSmoothingQuality = 'high'; o.drawImage(b, 0, 0, W, H); if (bg.gray) { o.globalCompositeOperation = 'saturation'; o.globalAlpha = bg.gray / 100; o.fillStyle = '#808080'; o.fillRect(0, 0, W, H); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; }
    if (bg.dim) { o.fillStyle = `rgba(20,12,8,${bg.dim / 100 * .8})`; o.fillRect(0, 0, W, H); }
  }
  o.drawImage(who, 0, 0); return out;
}
/* ---------- all together: first the pixels, then the shape ---------- */
function retouchPixels(src, w, h, rt, ai) {
  let c = copyOf(src, w, h); for (const s of rt.heal) heal(c, s); (ai.face || []).forEach((lm, i) => retouchFace(c, lm, rt.f[i])); if (rt.paint) applyPaint(c, rt.paint); return c;
}
const retouch = (src, w, h, rt, ai, q = h / w) => warp(backdrop(retouchPixels(src, w, h, rt, ai), ai, rt, q), rt, ai);
const bakeRt = S => { const k = Math.min(1, 3200 / Math.max(S.im.w, S.im.h)); return retouch(S.im.el, Math.round(S.im.w * k), Math.round(S.im.h * k), S.rt, S.im.ai || {}, S.q); };
