'use strict';
/* MEPic – photo layouts (grids, diagonals, shapes, scrapbook slots) and ready-made templates */

const LAYOUTS = {}; // id → { n: photo count, kind, cells, dr? }
const R_ = (...a) => ['r', a], C_ = (...a) => ['c', a];
function expand(node, x, y, w, h, out) {
  if (typeof node === 'number') { out.push({ p: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }); return out; }
  const kids = node[1].map(k => Array.isArray(k) && typeof k[0] === 'number' ? k : [typeof k === 'number' ? k : 1, typeof k === 'number' ? 1 : k]);
  const sum = kids.reduce((s, k) => s + k[0], 0); let o = 0;
  for (const [wt, k] of kids) { const f = wt / sum; node[0] === 'r' ? expand(k, x + o * w, y, w * f, h, out) : expand(k, x, y + o * h, w, h * f, out); o += f; }
  return out;
}
const layKeys = new Set();
function addLay(id, cells, kind = 'grid', extra) {
  const key = kind + JSON.stringify(cells.map(c => c.p ? c.p.map(q => q.map(v => Math.round(v * 100))).sort() : c)); if (layKeys.has(key)) return;
  layKeys.add(key); LAYOUTS[id] = { n: cells.length, kind, cells, ...extra };
}
const mapP = (cells, f) => cells.map(c => ({ p: c.p.map(f) }));
function L_(id, node, vars = 'xyt') {
  const c = Array.isArray(node[0]) || node[0].p ? node : expand(node, 0, 0, 1, 1, []);
  addLay(id, c, c === node ? 'cut' : 'grid');
  const k = c === node ? 'cut' : 'grid';
  if (vars.includes('x')) addLay(id + 'x', mapP(c, ([x, y]) => [1 - x, y]), k);
  if (vars.includes('y')) addLay(id + 'y', mapP(c, ([x, y]) => [x, 1 - y]), k);
  if (vars.includes('t')) { const t = mapP(c, ([x, y]) => [y, x]); addLay(id + 't', t, k); if (vars.includes('x')) addLay(id + 'tx', mapP(t, ([x, y]) => [1 - x, y]), k); if (vars.includes('y')) addLay(id + 'ty', mapP(t, ([x, y]) => [x, 1 - y]), k); }
}
addLay('1', expand(1, 0, 0, 1, 1, []));
L_('2h', R_(1, 1)); L_('2a', R_(1, 2)); L_('2b', R_(2, 3));
L_('3h', R_(1, 1, 1)); L_('3a', C_([3, 1], [2, R_(1, 1)])); L_('3b', C_(1, [1, R_(1, 1)])); L_('3c', R_(1, 2, 1)); L_('3d', C_([2, 1], [1, R_(1, 1)]));
L_('4g', C_(R_(1, 1), R_(1, 1))); L_('4h', R_(1, 1, 1, 1)); L_('4a', C_([2, 1], [1, R_(1, 1, 1)])); L_('4b', C_(R_(1, 2), R_(2, 1))); L_('4c', C_(1, [1.3, R_(1, 1)], 1)); L_('4d', R_(1, C_(1, [1, R_(1, 1)])));
L_('5a', C_([3, R_(1, 1)], [2, R_(1, 1, 1)])); L_('5b', R_([2, C_(1, 1)], [1, C_(1, 1, 1)])); L_('5c', R_(C_(1, 1), [1.6, 1], C_(1, 1))); L_('5d', C_([2.4, 1], [1, R_(1, 1, 1, 1)])); L_('5e', C_(1, [2, R_(1, 2, 1)], 1));
L_('5p', [{ p: [[0, 0], [2 / 3, 0], [2 / 3, 1 / 3], [0, 1 / 3]] }, { p: [[2 / 3, 0], [1, 0], [1, 2 / 3], [2 / 3, 2 / 3]] }, { p: [[1 / 3, 2 / 3], [1, 2 / 3], [1, 1], [1 / 3, 1]] }, { p: [[0, 1 / 3], [1 / 3, 1 / 3], [1 / 3, 1], [0, 1]] }, { p: [[1 / 3, 1 / 3], [2 / 3, 1 / 3], [2 / 3, 2 / 3], [1 / 3, 2 / 3]] }], 'x');
L_('6g', C_(R_(1, 1, 1), R_(1, 1, 1))); L_('6a', C_([2, R_([2, 1], [1, C_(1, 1)])], [1, R_(1, 1, 1)])); L_('6b', C_(R_(2, 1), R_(1, 2), R_(2, 1))); L_('6c', C_(R_(1, 1), [1.4, 1], R_(1, 1, 1)));
L_('7a', C_(R_(1, 1), R_(1, 1, 1), R_(1, 1))); L_('7b', C_([2, 1], R_(1, 1, 1), R_(1, 1, 1))); L_('7c', R_(C_(1, 1, 1), [1.5, 1], C_(1, 1, 1)));
L_('8g', C_(R_(1, 1, 1, 1), R_(1, 1, 1, 1))); L_('8a', C_(R_(1, 1, 1), R_(1, 1), R_(1, 1, 1))); L_('8b', C_([2, R_([2, 1], [1, C_(1, 1)])], [1, R_(1, 1, 1)], [1, R_(1, 1)]));
L_('9g', C_(R_(1, 1, 1), R_(1, 1, 1), R_(1, 1, 1))); L_('9a', C_([1.6, 1], R_(1, 1, 1, 1), R_(1, 1, 1, 1))); L_('9b', C_(R_(1, 1), R_(1, 1, 1), R_(1, 1), R_(1, 1)), 'yt');
L_('10a', C_(R_(1, 1, 1), R_(1, 1, 1, 1), R_(1, 1, 1))); L_('12g', C_(R_(1, 1, 1), R_(1, 1, 1), R_(1, 1, 1), R_(1, 1, 1))); L_('12a', C_(R_(1, 1, 1, 1), [2, R_(C_(1, 1), [2, 1], C_(1, 1))], R_(1, 1, 1))); L_('16g', C_(R_(1, 1, 1, 1), R_(1, 1, 1, 1), R_(1, 1, 1, 1), R_(1, 1, 1, 1)));
// diagonal cuts
const cut = (...ps) => ps.map(p => ({ p }));
L_('2d', cut([[0, 0], [.62, 0], [.38, 1], [0, 1]], [[.62, 0], [1, 0], [1, 1], [.38, 1]]));
L_('2e', cut([[0, 0], [1, 0], [0, 1]], [[1, 0], [1, 1], [0, 1]]), 'x');
L_('3e', cut([[0, 0], [.42, 0], [.26, 1], [0, 1]], [[.42, 0], [.74, 0], [.58, 1], [.26, 1]], [[.74, 0], [1, 0], [1, 1], [.58, 1]]));
L_('3f', cut([[0, 0], [1, 0], [1, .38], [0, .56]], [[0, .56], [.5, .47], [.5, 1], [0, 1]], [[.5, .47], [1, .38], [1, 1], [.5, 1]]));
L_('4e', cut([[0, 0], [.6, 0], [.52, .46], [0, .54]], [[.6, 0], [1, 0], [1, .386], [.52, .46]], [[0, .54], [.52, .46], [.43, 1], [0, 1]], [[.52, .46], [1, .386], [1, 1], [.43, 1]]), 'x');
L_('4f', cut([[0, 0], [1, 0], [.5, .5]], [[1, 0], [1, 1], [.5, .5]], [[1, 1], [0, 1], [.5, .5]], [[0, 1], [0, 0], [.5, .5]]), '');
L_('4z', cut([[0, 0], [1, 0], [1, .18], [0, .32]], [[0, .32], [1, .18], [1, .43], [0, .57]], [[0, .57], [1, .43], [1, .68], [0, .82]], [[0, .82], [1, .68], [1, 1], [0, 1]]));
// shapes: sh in box; hole = punches a gap in the photos below
const B = (sh, x, y, w, h, o) => ({ sh, b: [x, y, w, h], ...o }), full = { p: [[0, 0], [1, 0], [1, 1], [0, 1]] };
const g4 = expand(C_(R_(1, 1), R_(1, 1)), 0, 0, 1, 1, []);
for (const [k, s] of [['c', 'circle'], ['h', 'heart'], ['f', 'flower'], ['s', 'star'], ['k', 'cloud'], ['a', 'arch'], ['x', 'hex'], ['b', 'blob']]) {
  addLay('1' + k, [B(s, 0, 0, 1, 1)], 'shape');
  addLay('4' + k + 'q', [0, 1, 2, 3].map(i => B(s, (i % 2) / 2, (i >> 1) / 2, .5, .5)), 'shape');
  if ('chf'.includes(k)) { addLay('5' + k + 'm', [...g4, B(s, .27, .27, .46, .46, { hole: 1 })], 'shape'); addLay('9' + k + 'q', Array.from({ length: 9 }, (_, i) => B(s, (i % 3) / 3, (i / 3 | 0) / 3, 1 / 3, 1 / 3)), 'shape'); }
}
addLay('2o', [full, B('circle', .55, .55, .4, .4, { hole: 1 })], 'shape'); addLay('2i', [full, B('heart', .3, .52, .42, .42, { hole: 1 })], 'shape');
addLay('3o', [...expand(R_(1, 1), 0, 0, 1, 1, []), B('circle', .25, .25, .5, .5, { hole: 1 })], 'shape');
addLay('3u', [0, 1, 2].map(i => B('arch', i / 3, 0, 1 / 3, 1, { free: 1 })), 'shape'); addLay('2u', [0, 1].map(i => B('arch', i / 2, 0, .5, 1, { free: 1 })), 'shape');
addLay('7x', [[.5, .5], [.5, .17], [.5, .83], [.215, .335], [.785, .335], [.215, .665], [.785, .665]].map(([x, y]) => B('hex', x - .19, y - .165, .38, .33, { free: 1 })), 'shape');
// scrapbook slots: centre x,y (fraction), width & height (fraction of canvas width), rotation, card style
const S_ = (id, dr, list) => addLay(id, list.map(([x, y, w, h, r, st]) => ({ x, y, w, h, r: r * Math.PI / 180, st })), 'scrap', { dr });
S_('s1', 1.25, [[.5, .45, .74, .84, -3, 'polaroid']]);
S_('s1t', 1.25, [[.5, .47, .76, .76, 2, 'tape']]);
S_('s2', 1.25, [[.36, .31, .56, .64, -6, 'polaroid'], [.65, .68, .56, .64, 5, 'polaroid']]);
S_('s2s', 1, [[.29, .47, .46, .56, -4, 'stamp'], [.72, .53, .46, .56, 4, 'stamp']]);
S_('s3', 1.25, [[.32, .26, .5, .56, -6, 'polaroid'], [.7, .42, .48, .54, 7, 'polaroid'], [.36, .73, .54, .6, 3, 'polaroid']]);
S_('s3t', 1.25, [[.5, .3, .8, .54, -2, 'tape'], [.28, .74, .42, .5, 4, 'border'], [.73, .75, .42, .5, -4, 'tape']]);
S_('s3f', 1, [[.3, .34, .5, .5, -7, 'border'], [.71, .3, .42, .42, 6, 'border'], [.62, .7, .56, .48, -2, 'border']]);
S_('s4', 1.25, [[.28, .25, .46, .52, -6, 'polaroid'], [.73, .27, .46, .52, 5, 'polaroid'], [.27, .72, .46, .52, 4, 'polaroid'], [.73, .73, .46, .52, -5, 'polaroid']]);
S_('s4l', 1, [[.17, .5, .27, .36, -5, 'polaroid'], [.39, .54, .27, .36, 3, 'polaroid'], [.61, .5, .27, .36, -3, 'polaroid'], [.83, .54, .27, .36, 5, 'polaroid']]);
S_('s5', 1.25, [[.5, .47, .54, .62, 1, 'polaroid'], [.22, .2, .36, .36, -9, 'border'], [.8, .2, .34, .36, 8, 'tape'], [.2, .8, .36, .36, 6, 'tape'], [.79, .8, .36, .36, -7, 'border']]);
S_('s6', 1.25, [[.25, .2, .42, .4, -5, 'tape'], [.72, .19, .44, .4, 4, 'border'], [.27, .51, .42, .4, 3, 'border'], [.74, .5, .42, .4, -4, 'tape'], [.25, .81, .42, .4, -3, 'tape'], [.72, .81, .44, .4, 5, 'border']]);
S_('s3c', 1.25, [[.5, .32, .66, .66, 0, 'ccircle'], [.26, .76, .4, .4, 0, 'ccircle'], [.74, .76, .4, .4, 0, 'ccircle']]);
const LAY_GROUPS = [['all', 'ทั้งหมด', () => true], ['1', '1', l => l.n === 1], ['2', '2', l => l.n === 2], ['3', '3', l => l.n === 3], ['4', '4', l => l.n === 4], ['5', '5', l => l.n === 5], ['6', '6', l => l.n === 6], ['7', '7+', l => l.n > 6], ['cut', 'เฉียง', l => l.kind === 'cut'], ['shape', 'รูปทรง', l => l.kind === 'shape'], ['scrap', 'สแครปบุ๊ก', l => l.kind === 'scrap']];

const RATIOS = [['1:1', 1, 1], ['4:5', 4, 5], ['3:4', 3, 4], ['2:3', 2, 3], ['9:16', 9, 16], ['1:3', 1, 3, 'สตริป'], ['A4', 210, 297], ['4:3', 4, 3], ['3:2', 3, 2], ['16:9', 16, 9], ['2:1', 2, 1]];
const FONTS = [['Mitr', 'มิตร'], ['Mali', 'มะลิ'], ['Itim', 'ไอติม'], ['Sriracha', 'ศรีราชา'], ['Anuphan', 'อนุพันธ์'], ['Kanit', 'คณิต'], ['Charm', 'ชาร์ม'], ['Chonburi', 'ชลบุรี'], ['Pattaya', 'พัทยา'], ['Pacifico', 'Pacifico'], ['Caveat', 'Caveat'], ['Abril Fatface', 'Abril'], ['Bebas Neue', 'BEBAS'], ['Press Start 2P', '8-BIT']];

/* ---------- templates ---------- */
const st = (id, x, y, s, r = 0, c) => ({ t: 's', id, x, y, s, r: r * Math.PI / 180, ...(c ? { c } : {}) });
const tx = (txt, x, y, size, font, c, o = {}) => ({ t: 't', txt, x, y, size, font, c, ...o, r: (o.r || 0) * Math.PI / 180 });
const sol = c => ({ k: 'solid', c: [c] }), pat = (id, ...c) => ({ k: 'pat', id, ...(c.length ? { c } : {}) }), grad = (a, ...c) => ({ k: 'grad', a, c });
const TPL_CATS = { all: 'ทั้งหมด', xmas: 'คริสต์มาส', ny: 'ปีใหม่', cny: 'ตรุษจีน', val: 'วาเลนไทน์', song: 'สงกรานต์', loy: 'ลอยกระทง', hal: 'ฮาโลวีน', bday: 'วันเกิด', day: 'วันพิเศษ', pet: 'น้องหมี & น้องสลิด', booth: 'ตู้ถ่ายรูป', scrap: 'สแครปบุ๊ก', plain: 'มินิมอล' };
const TEMPLATES = [];
/* name, category, ratio, layout, background, frame, {gap, mar, rad}, layers */
const T = (n, cat, rt, lay, bg, f, o = {}, layers = []) => TEMPLATES.push({ n, cat: Array.isArray(cat) ? cat : [cat], rt, lay, bg, fr: typeof f === 'string' ? { id: f } : f, gap: 14, mar: 0, rad: 0, ...o, layers });
const cream = sol('#fbf2e2'), red = sol('#b83a34'), pine = sol('#4a6b52'), cocoa = sol('#6d4a34');

T('คริสต์มาสหมีสลิด', ['xmas', 'pet'], '4:5', '1', cream, 'x_duo');
T('แอบมองซานต้า', ['xmas', 'pet'], '1:1', '1', cream, 'x_peek');
T('สตริปแดงคริสต์มาส', ['xmas', 'booth'], '1:3', '3ht', red, 'x_booth', { gap: 26 });
T('สตริปป่าสน', ['xmas', 'booth'], '1:3', '4ht', pine, 'x_boothg', { gap: 26 });
T('สตริปโกโก้', ['xmas', 'booth'], '1:3', '4ht', pat('gingham', '#f3e4cb', '#d9b98f'), 'x_boothb', { gap: 26, rad: 18 });
T('สี่ช่องวันหิมะ', ['xmas', 'booth'], '4:5', '4g', red, 'x_booth', { gap: 20 });
T('พวงมาลัยสน', 'xmas', '4:5', '3a', cream, 'x_garland');
T('สเวตเตอร์คริสต์มาส', 'xmas', '1:1', '4g', sol('#fff3dc'), 'x_knit', { gap: 18 });
T('ลูกแก้วหิมะ', ['xmas', 'pet'], '4:5', '1', sol('#e6eef0'), 'x_globe');
T('พวงหรีดหน้าบ้าน', 'xmas', '1:1', '1', cream, 'x_wreath');
T('ทาร์ทันสามช่อง', 'xmas', '4:5', '3b', sol('#f3dba6'), 'x_tartan', { gap: 14 });
T('ขนมปังขิง', 'xmas', '1:1', '3bt', sol('#fff8ea'), 'x_ginger', { gap: 14, rad: 16 });
T('โพลารอยด์ซานต้า', ['xmas', 'plain'], '4:5', '1', cream, 'x_polaroid');
T('ป่าสนกลางคืน', 'xmas', '3:4', '2ht', sol('#fff8ea'), 'x_night', { gap: 14 });
T('ทองหรู', 'xmas', '4:5', '2h', sol('#3f2d23'), 'x_gold', { gap: 16, mar: 14 });
T('ถุงเท้าแขวน', 'xmas', '1:1', '2h', cream, 'x_stocking');
T('จดหมายถึงซานต้า', ['xmas', 'pet'], '4:3', '3at', cream, 'x_mail', { mar: 14 });
T('กวางน้อยจมูกแดง', ['xmas', 'pet'], '4:5', '1', cream, 'x_deer');
T('สแครปบุ๊กคริสต์มาส', ['xmas', 'scrap'], '4:5', 's3', pat('snow', '#42614f', '#ffffff'), null, {}, [st('bearsanta', .8, .77, 260, 4), st('wxmas', .76, .13, 380, 5), st('holly', .1, .5, 150, -20), st('cane', .6, .9, 120, 15)]);
T('โต๊ะห่อของขวัญ', ['xmas', 'scrap'], '4:5', 's4', pat('kraft'), null, {}, [st('gift', .5, .49, 150, 5), st('bauble', .06, .49, 130, -8), st('baublegr', .94, .5, 130, 8), st('wxmas', .5, .955, 300)]);
T('ไฟกะพริบสี่ช่อง', 'xmas', '9:16', '4ht', sol('#3f2d23'), 'x_lights', { gap: 16, mar: 26, rad: 20 });
T('คุกกี้ในถาด', ['xmas', 'pet'], '1:1', '1', cream, 'x_cookie');
T('แก๊งหมวกแดง', ['xmas', 'pet'], '4:5', '3d', sol('#fff3dc'), 'x_hats');
T('หน้าต่างหิมะ', 'xmas', '3:4', '4g', sol('#8a5a3c'), 'x_window', { gap: 0 });
T('การ์ดฮอลลี่', ['xmas', 'plain'], '3:4', '1', cream, 'x_corner', { mar: 0 });
T('แคนดี้เคน', 'xmas', '1:1', '2dt', sol('#fffaf2'), 'x_candy');
T('บันทึกเดือนธันวา', ['xmas', 'scrap'], '9:16', 's5', pat('xmasmix'), null, {}, [st('tabbysanta', .8, .9, 270), st('whny', .3, .92, 380, -4)]);

T('พลุปีใหม่', 'ny', '4:5', '1', cream, 'n_firework');
T('2027 หมีสลิด', ['ny', 'pet'], '4:5', '3h', sol('#fff3dc'), 'n_2027');
T('สวัสดีปีใหม่ ๒๕๗๐', 'ny', '1:1', '1', cream, 'n_2570');
T('สตริปเคาต์ดาวน์', ['ny', 'booth'], '1:3', '4ht', cocoa, 'n_booth', { gap: 26 });
T('ปาร์ตี้ข้ามปี', ['ny', 'pet'], '4:5', '4g', sol('#4f3b30'), 'n_party', { gap: 18 });
T('ตั๋วปีใหม่', 'ny', '16:9', '3h', sol('#e6b663'), 'n_ticket', { gap: 16 });
T('รวม 12 เดือน', 'ny', '3:4', '12g', cream, { id: 'm_double' }, { gap: 12, mar: 18, rad: 8 }, [st('whny', .5, .5, 420), st('sparkles', .8, .4, 110)]);
T('ทบทวนปีนี้', ['ny', 'scrap'], '4:5', 's6', pat('confetti'), null, {}, [tx('2026 ที่ผ่านมา', .5, .655, 78, 'Mitr', '#6d4a34', { sc: '#fff', sw: 14 }), st('popper', .5, .35, 130)]);
T('ทองโปรย', 'ny', '9:16', '1', cream, 'n_confetti');

T('อั่งเปาหมีสลิด', ['cny', 'pet'], '4:5', '2h', red, 'c_angpao');
T('มงคลแดงทอง', 'cny', '1:1', '1', red, 'c_cloud');
T('โคมแดง', 'cny', '4:5', '3a', sol('#b22f2a'), 'c_lantern');
T('มังกรน้อย', 'cny', '1:1', '4b', sol('#f6e3bd'), 'c_dragon');
T('ดอกเหมย', 'cny', '3:4', '2ht', sol('#a92c2c'), 'c_flower');

T('หน้าต่างหัวใจ', ['val', 'pet'], '1:1', '1', cream, 'v_window');
T('สตริปคู่รัก', ['val', 'booth'], '1:3', '4ht', sol('#efc0b4'), 'v_booth', { gap: 26, rad: 24 });
T('จดหมายรัก', 'val', '4:5', '2h', sol('#fff3e2'), 'v_letter');
T('ผ้าลูกไม้', 'val', '1:1', '1', cream, 'v_lace');
T('หัวใจสี่ดวง', 'val', '1:1', '4hq', pat('hearts'), null, { mar: 40, gap: 20 }, [st('duo', .5, .5, 230)]);
T('รักซ้อนรัก', 'val', '4:5', '5hm', sol('#fbe3dc'), 'v_hearts', { gap: 14 });
T('กุหลาบโกโก้', 'val', '3:4', '1', cocoa, 'v_rose');

T('สาดน้ำหมีสลิด', ['song', 'pet'], '4:5', '1', cream, 's_splash');
T('ช้างเล่นน้ำ', 'song', '1:1', '2h', sol('#f3d9a4'), 's_elephant');
T('สตริปสงกรานต์', ['song', 'booth'], '1:3', '4ht', sol('#7cc0d4'), 's_booth', { gap: 26, rad: 30 });
T('เสื้อลายดอก', 'song', '1:1', '4g', sol('#fff'), 's_shirt');
T('ลีลาวดีริมน้ำ', 'song', '3:4', '3d', sol('#4f9fb4'), 's_flower');
T('คืนวันเพ็ญ', 'loy', '4:5', '1', cream, 'l_night');
T('หมีสลิดลอยกระทง', ['loy', 'pet'], '4:5', '2h', sol('#5a4a5c'), 'l_couple');
T('กลีบบัว', 'loy', '1:1', '3bt', sol('#7d9a6a'), 'l_lotus');
T('ยี่เป็ง', 'loy', '9:16', '1', cream, 'l_yipeng');
T('ฟักทองยิ้ม', 'hal', '1:1', '2h', sol('#4b3a4f'), 'h_pumpkin');
T('แม่มดหมีสลิด', ['hal', 'pet'], '4:5', '4g', sol('#d9813a'), 'h_cats');
T('หยดหลอน', 'hal', '4:5', '3a', sol('#5b4668'), 'h_drip');
T('ใยแมงมุม', 'hal', '1:1', '1', cream, 'h_web');

T('ธงราววันเกิด', 'bday', '4:5', '3a', sol('#fff3dc'), 'b_bunting', { mar: 20, rad: 14 });
T('ปาร์ตี้วันเกิดหมีสลิด', ['bday', 'pet'], '4:5', '1', cream, 'b_party');
T('สุขสันต์วันเกิด', 'bday', '1:1', '2h', sol('#fff3dc'), 'b_thai', { rad: 16 });
T('ลูกโป่งลอย', 'bday', '3:4', '1', cream, 'b_balloon');
T('โพลารอยด์วันเกิด', ['bday', 'scrap'], '4:5', 's3t', pat('confetti'), null, {}, [st('cake', .52, .55, 170), st('whbd', .76, .085, 300, 4), st('balloons', .08, .53, 150)]);
T('รักแม่', 'day', '4:5', '1', cream, 'd_mom');
T('รักพ่อ', ['day', 'pet'], '4:5', '2ht', sol('#f0cd72'), 'd_dad');
T('รับปริญญา', ['day', 'pet'], '4:5', '3b', sol('#5a4436'), 'd_grad');
T('วันเด็ก', 'day', '1:1', '4g', sol('#fff6e4'), 'd_kid', { rad: 24 });
T('สายรุ้ง', 'day', '1:1', '1', cream, 'd_rainbow');
T('ลาพักร้อน', 'day', '4:3', '3at', sol('#ecd9b8'), 'd_travel');

T('เกาะขอบมอง', 'pet', '1:1', '1', cream, 'p_peek');
T('หูหมี', 'pet', '1:1', '1', cream, 'p_bear');
T('หูแมวสลิด', 'pet', '1:1', '1', cream, 'p_tabby');
T('คาเฟ่หมีสลิด', 'pet', '4:5', '3a', sol('#f6e6c9'), 'p_cafe');
T('แก๊งเรียงแถว', 'pet', '4:5', '4g', sol('#fff6e4'), 'p_gang', { rad: 14 });
T('ลายสลิด', 'pet', '4:5', '2dt', sol('#fbeeda'), 'p_tabbyfur');
T('รอยเท้าเดินเล่น', 'pet', '1:1', '4a', sol('#a0714a'), 'p_paw');
T('สมุดภาพหมีสลิด', ['pet', 'scrap'], '4:5', 's2', pat('mascots'), null, {}, [st('bearcam', .16, .85, 230), st('tabbyheart', .86, .27, 220), st('w555', .2, .63, 170, -8)]);

T('สตริปคลาสสิก', 'booth', '1:3', '4ht', sol('#3f3029'), 'r_booth', { gap: 26 });
T('สตริปครีม', 'booth', '1:3', '4ht', sol('#f4e4cb'), 'r_boothc', { gap: 26, rad: 16 });
T('สี่ช่องครีม', 'booth', '4:5', '4g', sol('#f4e4cb'), 'r_boothc', { gap: 20 });
T('ม้วนฟิล์ม', 'booth', '16:9', '3h', sol('#2f2620'), 'r_film', { gap: 18, mar: 10 });

T('สมุดเล่มแรก', 'scrap', '4:5', 's3', pat('grid'), null, {}, [st('tape', .32, .045, 210, -6), st('daisy', .86, .72, 170), st('arrowloop', .72, .7, 140), tx('วันดี ๆ', .8, .88, 90, 'Sriracha', '#6d4a34', { r: -6 })]);
T('คราฟต์แอนด์เทป', 'scrap', '1:1', 's3f', pat('kraft'), null, {}, [st('tapecheck', .3, .1, 190, -7), st('tapeflower', .72, .1, 170, 6), st('leaf', .12, .82, 180, -10), st('camera', .3, .8, 190, -8)]);
T('แสตมป์เดินทาง', 'scrap', '4:3', 's2s', sol('#d9bf98'), 'r_airmail', {}, [st('plane', .5, .16, 170, -8), st('pin', .5, .82, 100)]);
T('วงกลมสามวง', 'scrap', '4:5', 's3c', pat('scale'), null, {}, [st('flowerline', .1, .1, 130), st('bow', .5, .58, 190, 0, ['#b5655a', '#8f4a41'])]);
T('เรียงบนเส้นเชือก', 'scrap', '16:9', 's4l', pat('stripe', '#fff7ea', '#f0dfc6'), null, {}, [tx('one fine day', .5, .1, 70, 'Caveat', '#8a5f41'), st('branch', .06, .85, 120, 30), st('branch', .94, .85, 120, -30)]);
T('เบื้องหลังเบลอ', 'plain', '9:16', 's1t', { k: 'blur' }, null, {}, []);
T('หนึ่งรูปหนึ่งเรื่อง', ['plain', 'scrap'], '4:5', 's1', sol('#e6d3b6'), null, {}, [tx('ถ่ายเมื่อวันที่ดีที่สุด', .5, .93, 46, 'Itim', '#6d4a34')]);
T('ซุ้มโค้งสามบาน', 'plain', '4:5', '3u', sol('#e6d3b6'), null, { mar: 60, gap: 34 });
T('ซุ้มเดี่ยว', 'plain', '4:5', '1', cream, 'm_arch');
T('ขอบขาวเก้าช่อง', 'plain', '1:1', '9g', sol('#ffffff'), null, { mar: 24, gap: 12 });
T('นิตยสาร', 'plain', '3:4', '1', cream, 'r_mag');
T('ช่องมองกล้อง', 'plain', '3:2', '1', cream, 'r_rec');
T('เฉียงคม', 'plain', '4:5', '4z', sol('#ffffff'), null, { gap: 14 });
T('กังหัน', 'plain', '1:1', '5p', sol('#efe3d0'), null, { gap: 16, mar: 24, rad: 12 });
T('คอมยุคเก่า', 'plain', '4:3', '1', cream, 'r_window');
