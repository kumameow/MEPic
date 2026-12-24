'use strict';
/* MEPic mascots: น้องหมี (brown bear) and น้องสลิด (tabby cat), plus festival stickers drawn in code. */

/* The two friends come from one picture supplied by the project owner (cut by tools/cut_mascot.py).
   m_*.webp is the picture, m_*_t.webp marks the hat and scarf so they can change colour with the season. */
const MASCOT_PICS = {};
const mascotReady = Promise.all(['all', 'duo', 'bear', 'cat', 'bearhead', 'cathead'].map(n => Promise.all(['', '_t'].map(t => new Promise(done => {
  const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = (window.MASCOT_BASE || '') + `stickers/m_${n}${t}.webp`;
}))).then(([img, mask]) => { if (img) MASCOT_PICS[n] = { img, mask, looks: {} }; })));
const LOOKS = { brown: '#8a5a34', green: '#3f7d55', gold: '#b9812a', pink: '#cf6f7c', blue: '#3f86ad', purple: '#6f4f8e', navy: '#4a5a86', orange: '#cf7434' };
function mascotPic(n, look) {
  const p = MASCOT_PICS[n]; if (!p) return null;
  const key = look || 'red'; if (p.looks[key]) return p.looks[key];
  const w = p.img.naturalWidth, h = p.img.naturalHeight, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const c = mk(), x = c.getContext('2d'); x.drawImage(p.img, 0, 0);
  if (key === 'white') { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
  else if (LOOKS[key] && p.mask) {
    const m = mk(), y = m.getContext('2d'); y.drawImage(p.mask, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = LOOKS[key]; y.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'color'; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .55; x.drawImage(m, 0, 0);
  }
  return p.looks[key] = c;
}
/* fit the picture in a box 100 wide, standing on its bottom edge */
function mascotAt(g, n, look, H) {
  const c = mascotPic(n, g.ghost ? 'white' : look); if (!c) return;
  const s = Math.min(100 / c.width, H / c.height), w = c.width * s, h = c.height * s, X = (100 - w) / 2, Y = H - h;
  g.x.imageSmoothingQuality = 'high';
  if (g.ghost) for (let i = 0; i < 20; i++) g.x.drawImage(c, X + Math.cos(i * TAU / 20) * 3.2, Y + Math.sin(i * TAU / 20) * 3.2, w, h);
  else g.x.drawImage(c, X, Y, w, h);
}
const prop = (g, id, x, y, s) => { const d = STICKERS[id]; if (d) g.at(x, y - 100 * s * d[1], 0, s, g => d[3](g, ...d[2])); };
const mk = (who, look, thing) => ['mascot', 1.17, ['#a0714a'], g => { mascotAt(g, who, look, 117); if (thing) prop(g, thing, who === 'bear' ? 62 : 0, 118, .36); }];
const pk = (who, look) => ['mascot', who === 'bear' ? .8 : .9, ['#a0714a'], g => mascotAt(g, who + 'head', look, who === 'bear' ? 80 : 90)];
const du = (look, thing, all) => ['mascot', .92, ['#a0714a'], g => { mascotAt(g, all ? 'all' : 'duo', look, 92); if (thing) prop(g, thing, 36, 94, .24); }];

const FESTIVE = {
  duoall: du('', '', true), duoxmas: du(''), bearsanta: mk('bear'), tabbysanta: mk('cat'), bearpeekx: pk('bear'), tabbypeekx: pk('cat'),
  duo: du('brown'), bearhi: mk('bear', 'brown'), tabbyhi: mk('cat', 'brown'), bearpeek: pk('bear', 'brown'), tabbypeek: pk('cat', 'brown'),
  beardeer: mk('bear', 'green', 'bell'), tabbydeer: mk('cat', 'green', 'bell'), bearscarf: mk('bear', 'green'), tabbyscarf: mk('cat', 'green'),
  beartree: mk('bear', '', 'xtree2'), tabbytree: mk('cat', '', 'xtree2'), beargift: mk('bear', '', 'gift'), tabbygift: mk('cat', '', 'gift'),
  bearparty: mk('bear', 'gold', 'popper'), tabbyparty: mk('cat', 'gold', 'popper'), duoparty: du('gold', 'popper'),
  bearheart: mk('bear', 'pink', 'heart'), tabbyheart: mk('cat', 'pink', 'heart'), duoheart: du('pink', 'heart'),
  bearwitch: mk('bear', 'purple', 'pumpkin'), tabbywitch: mk('cat', 'purple', 'pumpkin'), duowitch: du('purple', 'pumpkin'),
  bearangpao: mk('bear', '', 'angpao'), tabbyangpao: mk('cat', '', 'angpao'),
  bearwater: mk('bear', 'blue', 'watergun'), tabbywater: mk('cat', 'blue', 'watergun'), duowater: du('blue'),
  bearkra: mk('bear', 'purple', 'krathong'), tabbykra: mk('cat', 'purple', 'krathong'),
  beargrad: mk('bear', 'navy', 'gradcap'), tabbygrad: mk('cat', 'navy', 'gradcap'),
  bearflower: mk('bear', 'orange', 'daisy'), tabbyflower: mk('cat', 'orange', 'daisy'),
  bearcam: mk('bear', 'brown', 'camera'), tabbycam: mk('cat', 'brown', 'camera'), bearcafe: mk('bear', 'brown', 'cocoa'), tabbycafe: mk('cat', 'brown', 'cocoa'),

  santahat: ['xmas', .7, ['#d63d3d'], (g, a) => g.p('M8 54C10 20 40 0 66 8C86 14 94 34 92 50C84 38 74 30 64 30L78 54Z', a).r(2, 48, 80, 17, 8, '#fff').c(91, 54, 9, '#fff')],
  antler: ['xmas', .8, ['#7a4e2c'], (g, a) => g.l('M36 76Q24 52 28 8M27 34L10 22M29 54L12 48M64 76Q76 52 72 8M73 34L90 22M71 54L88 48', a, 8)],
  rudolph: ['xmas', 1, ['#b07a4c'], (g, a) => { g.l('M34 34Q26 18 28 4M27 17L14 10M66 34Q74 18 72 4M73 17L86 10', '#6e4526', 5.4).e(16, 46, 12, 7, a, .3).e(84, 46, 12, 7, a, -.3).e(50, 60, 32, 33, a).e(50, 76, 20, 15, '#f0d9b8'); face(g, 50, 56, 1.1); g.c(50, 67, 7.5, '#e23a3a').c(47, 64, 2.2, '#fff'); }],
  santa: ['xmas', 1.05, ['#d63d3d'], (g, a) => { g.c(50, 62, 32, '#ffd9bd').p('M16 58C16 100 38 104 50 104C62 104 84 100 84 58C76 70 66 66 50 66C34 66 24 70 16 58Z', '#fff').c(38, 54, 3.2, INK).c(62, 54, 3.2, INK).c(50, 62, 5, '#f2a07f').e(29, 61, 5, 3.4, '#ff8f7faa').e(71, 61, 5, 3.4, '#ff8f7faa').p('M50 67Q36 62 30 72Q42 78 50 71Q58 78 70 72Q64 62 50 67Z', '#f3ece2').l('M45 78Q50 82 55 78', '#c96b5a', 2.6).p('M18 42C22 12 48 0 70 8C88 16 94 32 92 44C86 34 78 28 72 28L82 42Z', a).r(12, 36, 76, 13, 6.5, '#fff').c(91, 48, 8, '#fff'); }],
  ginger: ['xmas', 1.1, ['#b9763f'], (g, a) => g.p('M50 4C64 4 72 14 71 25C70 34 66 38 62 41L88 38C98 38 98 54 88 55L68 58L78 92C80 104 64 108 60 98L50 74L40 98C36 108 20 104 22 92L32 58L12 55C2 54 2 38 12 38L38 41C34 38 30 34 29 25C28 14 36 4 50 4Z', a).c(42, 22, 2.8, INK).c(58, 22, 2.8, INK).l('M43 30Q50 36 57 30', '#fff', 2.6).l('M12 43L15 50M88 43L85 50M26 92L36 95M74 92L64 95', '#fff', 2.8).c(50, 50, 3.4, '#d63d3d').c(50, 61, 3.4, '#4c9a62')],
  cane: ['xmas', 1, ['#d63d3d'], (g, a) => { const d = 'M34 92V34Q34 12 52 12Q70 12 70 34V40'; g.l(d, '#fff', 15); if (!g.ghost) { g.l('M27 84L41 74M27 66L41 56M27 48L41 38M30 26L42 32M47 5L51 19M66 12L60 24M77 32L63 34', a, 6); } g.at(35, 62, 0, 1, g => bow(g, 0, 0, .5, '#4c9a62', '#35784a')); }],
  bauble: ['xmas', 1.1, ['#c9483f', '#f4cf72'], (g, a, b) => g.l('M50 18V2', '#a08860', 2.6).r(41, 14, 18, 12, 3, b).c(50, 64, 41, a).l('M12 54Q31 66 50 54T88 54M12 72Q31 84 50 72T88 72', b, 4).e(33, 44, 6, 11, '#fff8', .6)],
  baublegr: ['xmas', 1.1, ['#4f7d5c', '#f7e6c4'], (g, a, b) => { g.l('M50 18V2', '#a08860', 2.6).r(41, 14, 18, 12, 3, '#f4cf72').c(50, 64, 41, a); [[50, 64], [28, 52], [72, 52], [36, 84], [64, 84]].forEach(p => g.at(p[0] - 8, p[1] - 8, 0, .16, g => g.p(SPARK, b))); }],
  stocking: ['xmas', 1.05, ['#c9483f'], (g, a) => g.p('M28 20H70V58C70 66 88 68 92 80C96 94 82 100 70 100H42C28 100 28 86 28 78Z', a).p('M70 100C82 100 96 94 92 80C89 72 80 69 75 66C66 74 64 88 70 100Z', '#f7e6c4').r(22, 6, 54, 20, 8, '#fff8ea').at(38, 40, 0, .22, g => g.p(HEART, '#f7e6c4'))],
  holly: ['xmas', .75, ['#4c8a5a'], (g, a) => { const L = 'M50 44Q40 30 34 34Q34 22 24 24Q20 12 4 12Q8 26 2 34Q14 38 14 48Q24 44 30 54Q38 46 50 44Z'; g.p(L, a).l('M46 43Q28 30 10 18', '#2f6640', 2.4).at(100, 0, 0, 1, g => { g.x.scale(-1, 1); g.p(L, a).l('M46 43Q28 30 10 18', '#2f6640', 2.4); }); g.c(42, 52, 9, '#d63d3d').c(59, 52, 9, '#d63d3d').c(50, 62, 9, '#d63d3d').c(39, 49, 2.4, '#fff9').c(56, 49, 2.4, '#fff9'); }],
  wreath: ['xmas', 1.05, ['#4c8a5a'], (g, a) => { for (let i = 0; i < 22; i++) { const t = i / 22 * TAU; g.at(50 + Math.cos(t) * 34, 50 + Math.sin(t) * 34, t + (i % 2 ? 1 : 2.2), .42, g => g.p('M-22 0C-10 -16 14 -16 26 0C14 16 -10 16 -22 0Z', i % 2 ? a : '#6aa873')); } for (let i = 0; i < 8; i++) { const t = i / 8 * TAU + .3; g.c(50 + Math.cos(t) * 34, 50 + Math.sin(t) * 34, 3.8, i % 2 ? '#d63d3d' : '#f4cf72'); } bow(g, 50, 86, .62, '#d63d3d', '#a92c2c'); }],
  bell: ['xmas', 1, ['#f0b93f'], (g, a) => { bow(g, 50, 16, .5, '#d63d3d', '#a92c2c'); g.c(50, 88, 9, '#b97f1d').p('M50 20C74 20 76 44 78 62Q80 74 90 82H10Q20 74 22 62C24 44 26 20 50 20Z', a).l('M20 72H80', '#fff8', 4).e(38, 42, 4, 10, '#fff8', .25); }],
  globe: ['xmas', 1.05, ['#8a5a3c'], (g, a) => { g.c(50, 45, 41, '#dcecf5').p('M12 60Q50 48 88 60Q78 86 50 86Q22 86 12 60Z', '#fff').p('M50 18L66 42H60L72 62H28L40 42H34Z', '#4c8a5a'); [[24, 30], [74, 26], [30, 48], [78, 48], [50, 10]].forEach(p => g.c(p[0], p[1], 2.6, '#fff')); g.p('M18 80H82L90 102H10Z', a).l('M24 92H76', '#f4cf72', 4).l('M22 30Q28 18 38 14', '#fff', 4); }],
  cocoa: ['xmas', 1, ['#c9483f'], (g, a) => { steam(g, '#cbb8aa'); g.l('M74 46Q94 46 92 60Q90 74 70 72', a, 8).p('M14 36H80V78Q80 92 66 92H28Q14 92 14 78Z', a).e(47, 37, 33, 7, '#6a4028').r(30, 28, 13, 12, 4, '#fff').r(46, 26, 13, 12, 4, '#fff6ea').l('M16 70L25 62L34 70L43 62L52 70L61 62L70 70L78 63', '#fff', 3.4); }],
  xtree2: ['xmas', 1.05, ['#6d8a5a'], (g, a) => { g.r(44, 88, 12, 14, 2, '#8a5a3c'); [[50, 12, 24], [50, 34, 32], [50, 58, 40]].forEach(p => g.p(`M50 ${p[1]}L${50 + p[2]} ${p[1] + 34}Q50 ${p[1] + 42} ${50 - p[2]} ${p[1] + 34}Z`, a)); g.l('M34 40Q50 50 66 38M26 64Q50 78 76 62', '#f4cf72', 3).at(37, 0, 0, .26, g => g.p(starD(5, 48, 22), '#f4cf72')); [[42, 34], [58, 58], [38, 58], [64, 82], [46, 84], [28, 84]].forEach((p, i) => g.c(p[0], p[1], 4, i % 2 ? '#c9483f' : '#fbeeda')); }],
  wxmas: ['xmas', .62, ['#c9483f', '#ffffff'], (g, a, b) => g.t('Merry', 50, 18, 25, 'Pacifico', a, b, 6).t('Christmas', 50, 43, 22, 'Pacifico', a, b, 6)],
  whny: ['xmas', .62, ['#8a5a3c', '#fff6e2'], (g, a, b) => g.t('Happy', 50, 18, 24, 'Pacifico', a, b, 6).t('New Year', 50, 43, 22, 'Pacifico', a, b, 6)],
  wsawasdee: ['xmas', .4, ['#c98a3a', '#ffffff'], (g, a, b) => badge(g, 'สวัสดีปีใหม่', a, b, 15)],
  firework: ['xmas', 1, ['#f0b93f', '#d9674c'], (g, a, b) => { for (let i = 0; i < 12; i++) g.at(50, 50, i * TAU / 12, 1, g => g.l(i % 2 ? 'M14 0H34' : 'M12 0H42', i % 2 ? b : a, 4.4)); g.c(50, 50, 4.6, a); }],
  bottle: ['xmas', 1.1, ['#4f6b4a'], (g, a) => g.p('M42 10H58V34C70 42 72 50 72 62V98Q72 106 64 106H36Q28 106 28 98V62C28 50 30 42 42 34Z', a).r(40, 4, 20, 22, 4, '#f0c65a').r(28, 62, 44, 24, 0, '#fff4da').at(41, 65, 0, .18, g => g.p(HEART, '#c9483f'))],
  angpao: ['fest', 1.15, ['#d1352f'], (g, a) => g.r(16, 4, 68, 106, 6, a).l('M17 26Q50 52 83 26', '#f4c542', 4).c(50, 58, 17, '#f4c542').at(39, 47, 0, .22, g => g.p(HEART, a)).l('M32 92H68', '#f4c542', 4)],
  dragon: ['fest', 1, ['#5f9a6a'], (g, a) => { g.l('M32 28Q24 12 14 12M68 28Q76 12 86 12', '#f0b93f', 6).p('M16 58L6 40L22 42L20 26L36 34L50 20L64 34L80 26L78 42L94 40L84 58Z', '#e8743a').e(50, 58, 33, 30, a).e(50, 70, 22, 15, '#f4e3b0'); face(g, 50, 54, 1.1, 'happy'); g.c(43, 66, 2, '#4a3a2a').c(57, 66, 2, '#4a3a2a').l('M30 72Q14 74 10 88M70 72Q86 74 90 88', '#f0b93f', 3); }],
  watergun: ['fest', .8, ['#e88a3a', '#4f9fc4'], (g, a, b) => g.p('M14 26H72V44H50L44 72H28L32 44H14Q8 44 8 35Q8 26 14 26Z', a).r(24, 6, 34, 22, 9, b).r(70, 30, 12, 9, 2, '#6b4a34').l('M88 34H97M87 26L95 20M87 42L95 48', '#7cc6f2', 4)],
  jasmine: ['fest', 1, ['#ffffff'], (g, a) => { leaf(g, 50, 50, 2.5, 1.15, '#5f9a5a', '#3f7a42'); leaf(g, 50, 50, .6, 1.15, '#5f9a5a', '#3f7a42'); flower(g, 50, 48, 38, 7, a, '#f7edc0', .42); }],
  bat: ['fest', .6, ['#54435f'], (g, a) => { g.p('M50 20L42 8L40 20C26 8 12 8 2 14C10 20 10 30 10 38C20 32 28 36 32 44C38 38 44 40 50 52C56 40 62 38 68 44C72 36 80 32 90 38C90 30 90 20 98 14C88 8 74 8 60 20L58 8Z', a).c(45, 26, 2.4, '#ffd23f').c(55, 26, 2.4, '#ffd23f'); }],
  web: ['fest', 1, ['#6b5b75'], (g, a) => { for (let i = 0; i < 5; i++) g.l(`M2 2L${2 + Math.cos(i * Math.PI / 8) * 94} ${2 + Math.sin(i * Math.PI / 8) * 94}`, a, 2); for (let r = 24; r < 95; r += 22) { let d = ''; for (let i = 0; i < 5; i++) { const t = i * Math.PI / 8, X = 2 + Math.cos(t) * r, Y = 2 + Math.sin(t) * r, q = t - Math.PI / 16; d += i ? `Q${2 + Math.cos(q) * r * .86} ${2 + Math.sin(q) * r * .86} ${X} ${Y}` : `M${X} ${Y}`; } g.l(d, a, 2); } }],
  thaiflower: ['fest', 1, ['#c08a2e', '#f7e3ae'], (g, a, b) => { for (let i = 0; i < 4; i++) g.at(50, 50, i * TAU / 4, 1, g => g.p('M0 -8C-20 -14 -18 -30 0 -48C18 -30 20 -14 0 -8Z', a).p('M0 -14C-9 -18 -8 -26 0 -37C8 -26 9 -18 0 -14Z', b)); for (let i = 0; i < 4; i++) g.at(50, 50, i * TAU / 4 + TAU / 8, 1, g => g.p('M0 -8C-8 -14 -8 -22 0 -32C8 -22 8 -14 0 -8Z', a)); g.c(50, 50, 10, b).c(50, 50, 5, a); }]
};
// mascots and Christmas come first in the picker
{ const rest = { ...STICKERS }; for (const k in STICKERS) delete STICKERS[k]; Object.assign(STICKERS, FESTIVE, rest); }
{ const c = { ...STICKER_CATS }; for (const k in c) delete STICKER_CATS[k]; Object.assign(STICKER_CATS, { all: c.all, mascot: 'น้องหมี & น้องสลิด', xmas: 'คริสต์มาส & ปีใหม่', fest: 'เทศกาล', ...c }); }
