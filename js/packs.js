'use strict';
/* MEPic - picture stickers cut from the project owner's own sheets (see tools/cut_sheet.py).
   file name -> height / width */
const PACKS = {
  xmas: ['ชุดคริสต์มาส', { xmas01: 1.092, xmas02: 1.339, xmas03: 1.229, xmas04: 1.262, xmas05: 0.494, xmas06: 0.295, xmas07: 1.177, xmas08: 1.031, xmas09: 0.89, xmas10: 0.928, xmas11: 0.634, xmas12: 0.571, xmas13: 0.834, xmas14: 0.751, xmas15: 0.991, xmas16: 0.924, xmas17: 0.58 }],
  ny: ['ชุดปีใหม่', { ny01: 1.09, ny02: 1.147, ny03: 1.152, ny04: 1.017, ny05: 0.903, ny06: 0.902, ny07: 1.077, ny08: 1.061, ny09: 1.009, ny10: 0.876, ny11: 0.908, ny12: 0.995 }],
  val: ['ชุดวาเลนไทน์', { val01: 1.126, val02: 0.932, val03: 1.11, val04: 1.084, val05: 1.017, val06: 0.74, val07: 0.794, val08: 1.004, val09: 0.684, val10: 0.574, val11: 1.05, val12: 1.324 }],
  song: ['ชุดสงกรานต์', { song01: 0.917, song02: 1.087, song03: 0.771, song04: 0.817, song05: 0.962, song06: 0.794, song07: 1.358, song08: 1.062, song09: 0.874, song10: 0.762, song11: 0.536, song12: 1.022 }],
  kid: ['ชุดวันเด็ก', { kid01: 1.277, kid02: 1.186, kid03: 1.156, kid04: 0.789, kid05: 0.916, kid06: 1.134, kid07: 0.954, kid08: 1.034, kid09: 0.858, kid10: 0.653, kid11: 1.715, kid12: 0.9, kid13: 0.594, kid14: 1.327, kid15: 0.654, kid16: 0.953, kid17: 1.557, kid18: 0.763 }],
};
/* bear, tabby and friends, cut by tools/cut_white.py. file name : height / width : Thai name */
const PALS = {
  palbear: ['น้องหมี', 'pal01:1.016:หมีดีใจ|pal02:1.286:หมีง่วงนอน|pal03:1.129:หมีเขิน|pal04:1.06:หมีงอน|pal05:1.005:หมีร้องไห้|pal06:1.199:หมีกอดหัวใจ|pal07:1.248:หมีกินน้ำผึ้ง|pal08:0.679:หมีนอนขี้เกียจ|pal09:1.097:หมีสุดเท่|pal10:1.557:หมีฉลองวันเกิด'],
  palcat: ['น้องแมวสลิด', 'pal11:1.102:แมวสลิดยิ้มหวาน|pal12:1.088:แมวสลิดขยิบตา|pal13:1.095:แมวสลิดตกใจ|pal14:0.971:แมวสลิดห่มผ้านอน|pal16:1.218:แมวสลิดอ้อน|pal17:1.205:แมวสลิดเต้น|pal18:0.966:แมวสลิดในกล่อง|pal19:1.078:แมวสลิดกินปลา|pal20:1.047:แมวสลิดตาหัวใจ'],
  palbun: ['กระต่ายและจิ้งจอก', 'pal21:0.894:กระต่ายถือดอกไม้|pal22:0.92:กระต่ายเขิน|pal23:1.432:กระต่ายดีใจ|pal24:0.914:กระต่ายกอดหมอน|pal25:1.355:กระต่ายกอดแครอท|pal26:1.1:จิ้งจอกน้อย|pal27:1.133:จิ้งจอกขยิบตา|pal28:1.212:จิ้งจอกอาย|pal29:0.948:จิ้งจอกหลับปุ๋ย|pal30:1.138:จิ้งจอกสุดเท่'],
  palzoo: ['เพื่อนสัตว์', 'pal31:1.162:แพนด้ากอดไผ่|pal32:1.187:เพนกวินน้อย|pal33:1.091:นากน้อยถือหอย|pal34:1.397:คาปิบาราหัวส้ม|pal35:1.053:เม่นน้อยถือแอปเปิล|pal36:1.172:ลูกเป็ดน้อย|pal37:0.964:กบน้อยยิ้มกว้าง|pal38:1.142:แฮมสเตอร์กินเมล็ด|pal39:1.052:โคอาลาเกาะต้นไม้|pal40:1.034:แรคคูนถือสตรอว์เบอร์รี'],
  palduo: ['คู่ซี้และแก๊งเพื่อน', 'pal41:0.912:หมีกอดแมว|pal42:0.885:หมีกับกระต่ายชูสองนิ้ว|pal43:0.75:หมีแมวแปะมือ|pal44:0.892:หมีแบกแมว|pal45:0.82:แก๊งเพื่อนซี้|pal46:0.736:หมีแมวแย่งปลา|pal47:0.826:แก๊งนอนกอดกัน|pal48:0.859:แก๊งปาร์ตี้|pal49:0.777:ขบวนพาเหรด|pal50:0.838:หมีแมวถือหัวใจ'],
};
const STICKER_GROUPS = []; // two rows of choices: group, then category
const stickerPics = new Map(); // id -> { img, ready }
const SET_IDS = new Set(Object.values(SETS).flatMap(([, l]) => l.split('|').map(s => s.split(':')[0])));
const picUrl = id => SET_IDS.has(id) ? `stickers/sets/${id}.webp` : id.startsWith('c_') ? `stickers/cute/${id.slice(2)}.webp` : `stickers/${id}.webp`;
function stickerPic(id) {
  let p = stickerPics.get(id); if (p) return p;
  const img = new Image(); p = { img, ok: false }; stickerPics.set(id, p);
  p.ready = new Promise(done => {
    img.onload = () => { p.ok = true; done(); if (typeof paint === 'function') paint(); };
    img.onerror = () => { stickerPics.delete(id); done(); }; // allow a retry after a network problem
  });
  img.src = picUrl(id); return p;
}
{
  const packs = {}, cats = {}, add = (id, cat, ratio, name) => { packs[id] = [cat, ratio, ['#ffffff'], g => { const p = stickerPic(id); if (p.ok && !g.ghost) { g.x.imageSmoothingQuality = 'high'; g.x.drawImage(p.img, 0, 0, 100, 100 * ratio); } }, true, name]; };
  for (const [k, [name, list]] of Object.entries({ ...PALS, ...SETS })) { cats[k] = name; for (const s of list.split('|')) { const [id, ratio, th] = s.split(':'); add(id, k, +ratio, th); } }
  for (const [k, [name, list]] of Object.entries(CUTE)) { cats['cute' + k] = name; for (const s of list.split('|')) { const [id, ratio, th] = s.split(':'); add('c_' + id, 'cute' + k, +ratio, th); } }
  for (const [k, [name, list]] of Object.entries(PACKS)) {
    cats['pic' + k] = name;
    for (const [id, ratio] of Object.entries(list)) add(id, 'pic' + k, ratio, name + ' ' + parseInt(id.slice(-2), 10));
  }
  const put = (o, first) => { const rest = { ...o }; for (const k in o) delete o[k]; Object.assign(o, first, rest); };
  put(STICKERS, packs); const { all } = STICKER_CATS; delete STICKER_CATS.mascot; put(STICKER_CATS, { all, ...cats }); // the older Santa-hat mascots stay for frames and the logo only
  const g = f => Object.keys(STICKER_CATS).filter(k => k !== 'all' && f(k)), fest = k => k.startsWith('pic') || k === 'xmas' || k === 'fest', cute = k => k.startsWith('cute'), pal = k => k in PALS, folk = ['boy', 'girl', 'emo'], set = k => k in SETS;
  STICKER_GROUPS.push(['pal', 'น้องหมีและผองเพื่อน', g(pal)], ['folk', 'ตัวการ์ตูน', folk], ['deco', 'ธรรมชาติและของตกแต่ง', g(k => set(k) && !folk.includes(k))], ['cute', 'น่ารัก', g(cute)], ['fest', 'เทศกาล', g(fest)], ['draw', 'ลายวาด เปลี่ยนสีได้', g(k => !pal(k) && !set(k) && !cute(k) && !fest(k))]);
}
const tplPics = Promise.all(['pal20', 'pal42', 'pal50'].map(id => stickerPic(id).ready)); // used inside templates
