'use strict';
/* MEPic – settings, privacy choice, install and offline use.
   Nothing is written to the device before the user agrees; "essential only" keeps just that answer. */
const store = {
  mem: {}, raw(k) { try { return localStorage.getItem('mepic.' + k); } catch { return null; } },
  ok() { return this.raw('consent') === 'all'; },
  get(k, d) { if (k in this.mem) return this.mem[k]; if (!this.ok()) return d; try { const v = JSON.parse(this.raw(k)); return v == null ? d : v; } catch { return d; } },
  set(k, v) { this.mem[k] = v; if (this.ok()) try { localStorage.setItem('mepic.' + k, JSON.stringify(v)); } catch { } },
  wipe() { try { for (const k of Object.keys(localStorage)) if (k.startsWith('mepic.')) localStorage.removeItem(k); } catch { } }
};
const prefs = { theme: 'auto', buzz: true, pals: true, size: 1, fmt: 'jpg', q: .94, ...store.get('prefs', {}) };
let installEvt = null;
const openDlg = d => { d.showModal(); d.focus(); d.scrollTop = 0; }; // focus the dialog itself, not its first button
const darkMq = matchMedia('(prefers-color-scheme: dark)');
function applyPrefs() {
  const dark = prefs.theme === 'dark' || prefs.theme === 'auto' && darkMq.matches; document.documentElement.dataset.theme = dark ? 'dark' : 'light'; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#2a1f18' : '#fffaf0';
  $('#peekers').hidden = !prefs.pals; Object.assign(out, { size: prefs.size, fmt: prefs.fmt, q: prefs.q });
}
function setPref(k, v) { prefs[k] = v; store.set('prefs', { ...prefs }); applyPrefs(); renderSettings(); }
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function installApp() {
  if (installEvt) { const e = installEvt; installEvt = null; e.prompt(); await e.userChoice.catch(() => { }); return syncInstall(); }
  openSettings(); $('#installHow')?.scrollIntoView({ block: 'center' });
}
function syncInstall() { $('#install').hidden = !installEvt || standalone(); if ($('#settings').open) renderSettings(); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; syncInstall(); });
addEventListener('appinstalled', () => { installEvt = null; syncInstall(); toast('ติดตั้ง MEPic แล้ว เปิดจากไอคอนบนหน้าจอได้เลย'); });
const howInstall = () => inApp ? 'ติดตั้งจากในแอปแชทไม่ได้ ให้เปิด MEPic ในเบราว์เซอร์ก่อน' : isIOS() ? 'บน iPhone และ iPad: แตะปุ่มแชร์ของ Safari แล้วเลือก "เพิ่มไปยังหน้าจอโฮม"' : /Android/.test(navigator.userAgent) ? 'แตะเมนู ⋮ ของ Chrome แล้วเลือก "เพิ่มลงในหน้าจอหลัก" หรือ "ติดตั้งแอป"' : 'ใน Chrome หรือ Edge: กดไอคอนติดตั้งท้ายช่องที่อยู่เว็บ หรือเมนู ⋮ แล้วเลือก "ติดตั้ง MEPic" ส่วน Safari บน Mac: เมนู ไฟล์ > เพิ่มไปยัง Dock';

/* ---------- offline copy ---------- */
async function offline(on) {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  try { if (on) await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); else { for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope === new URL('./', location.href).href) await r.unregister(); for (const k of await caches.keys()) if (k.startsWith('mepic-')) await caches.delete(k); } } catch (e) { console.warn(e); }
}
async function cacheSize() { let n = 0; try { for (const k of await caches.keys()) if (k.startsWith('mepic-')) { const c = await caches.open(k); for (const q of await c.keys()) { const r = await c.match(q); if (r && r.type !== 'opaque') n += (await r.blob()).size; } } } catch { } return n / 1048576; }

/* ---------- settings ---------- */
const setRow = (t, small, ctl) => h('div', { class: 'set' }, h('div', {}, t, small && h('small', {}, small)), ctl);
const segs = (list, cur, fn) => h('div', { class: 'seg' }, list.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: () => fn(v) }, n)));
const check = (v, fn, label) => { const i = h('input', { type: 'checkbox', 'aria-label': label, onchange: e => fn(e.target.checked) }); i.checked = v; return i; };
function openSettings() { renderSettings(); if (!$('#settings').open) openDlg($('#settings')); }
function renderSettings() {
  const sizeOut = h('small', {}, 'กำลังคำนวณ…'), B = $('#setBody'), y = $('#settings').scrollTop;
  B.replaceChildren(
    h('div', { class: 'install-card' }, h('img', { src: 'icons/icon-192.png', alt: '' }), h('div', {}, h('b', {}, standalone() ? 'กำลังใช้แบบแอปอยู่' : 'ติดตั้ง MEPic เป็นแอป'), h('p', { id: 'installHow' }, standalone() ? 'เปิดจากไอคอนบนหน้าจอได้ทุกเมื่อ' : installEvt ? 'มีไอคอนบนเดสก์ท็อปหรือหน้าจอมือถือ เปิดเต็มจอเหมือนแอป' : howInstall()), installEvt && !standalone() && h('button', { type: 'button', class: 'primary', onclick: installApp }, 'ติดตั้งแอป'), inApp && h('button', { type: 'button', class: 'primary', onclick: () => { $('#settings').close(); openInApp(); } }, 'ดูวิธีเปิด'))),
    setRow('วิธีใช้', 'เปิดจากแอปแชท ติดตั้ง และแต่งรูป', h('button', { type: 'button', class: 'soft', onclick: () => { $('#settings').close(); openGuide(); } }, 'อ่าน')),
    H3('อัปเดต'), setRow('รุ่นใหม่', 'แอปเช็กให้เองทุกครั้งที่เปิด', h('button', { type: 'button', class: 'soft', onclick: upManual }, 'เช็กตอนนี้')), setRow('บันทึกอัปเดต', 'ล่าสุดมีอะไรใหม่บ้าง', h('button', { type: 'button', class: 'soft', onclick: openLog }, 'อ่าน')),
    H3('หน้าตา'), setRow('ธีม', null, segs([['auto', 'ตามเครื่อง'], ['light', 'สว่าง'], ['dark', 'มืด']], prefs.theme, v => setPref('theme', v))), setRow('น้องหมีกับน้องสลิดเกาะขอบรูป', null, check(prefs.pals, v => setPref('pals', v), 'แสดงมาสคอตเกาะขอบรูป')), 'vibrate' in navigator && setRow('สั่นเบา ๆ ตอนกดค้างลาก', null, check(prefs.buzz, v => setPref('buzz', v), 'สั่นตอนลาก')),
    H3('ค่าเริ่มต้นตอนบันทึกรูป'), setRow('ขนาด', null, segs(SIZES.map((s, i) => [i, s[0]]), prefs.size, v => setPref('size', v))), setRow('ชนิดไฟล์', null, segs([['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']], prefs.fmt, v => setPref('fmt', v))), setRow('คุณภาพ JPG และ WebP', null, segs([[.85, 'เล็ก'], [.94, 'ดี'], [1, 'สูงสุด']], prefs.q, v => setPref('q', v))),
    H3('ความเป็นส่วนตัวและพื้นที่เก็บ'), setRow('จำการตั้งค่าและใช้แบบออฟไลน์', store.ok() ? 'เก็บในเครื่องนี้เท่านั้น' : 'ปิดอยู่ ค่าที่ตั้งจะหายเมื่อปิดหน้า', check(store.ok(), v => setConsent(v ? 'all' : 'min'), 'จำการตั้งค่าและใช้แบบออฟไลน์')), setRow(h('span', {}, 'พื้นที่ที่ใช้ในเครื่อง', sizeOut), null, h('button', { type: 'button', class: 'soft', onclick: async e => { if (!confirm('ล้างการตั้งค่า สูตรของฉัน และไฟล์ออฟไลน์ของ MEPic ในเครื่องนี้ใช่ไหม (รูปที่บันทึกไว้แล้วไม่หาย)')) return; e.target.disabled = true; await offline(false); store.wipe(); store.mem = {}; Object.assign(prefs, { theme: 'auto', buzz: true, pals: true, size: 1, fmt: 'jpg', q: .94 }); applyPrefs(); renderSettings(); toast('ล้างข้อมูลในเครื่องแล้ว'); } }, 'ล้างข้อมูล')), setRow('ประกาศความเป็นส่วนตัว', null, h('button', { type: 'button', class: 'soft', onclick: () => openPrivacy() }, 'อ่าน')),
    H3('เริ่มผืนงานใหม่'), setRow('ล้างผืนงานปัจจุบัน', 'กดย้อนกลับเพื่อเอาคืนได้', h('button', { type: 'button', class: 'soft', onclick: () => { $('#settings').close(); $('#reset').click(); } }, 'เริ่มใหม่')),
    H3('เกี่ยวกับ'), h('p', { class: 'note' }, 'MEPic ใช้ฟรี ไม่มีโฆษณา ไม่มีลายน้ำ · ', h('a', { href: 'https://github.com/kumameow/MEPic', target: '_blank', rel: 'noopener' }, 'ซอร์สโค้ด'), ' · AI หาใบหน้าและร่างกาย: ', h('a', { href: 'vendor/mediapipe/LICENSE', target: '_blank' }, 'MediaPipe, Apache 2.0'), ' · สติกเกอร์แนวน่ารักดัดแปลงจาก ', h('a', { href: 'stickers/cute/LICENSE.txt', target: '_blank' }, 'Fluent Emoji ของ Microsoft, MIT')));
  $('#settings').scrollTop = y; cacheSize().then(n => { sizeOut.textContent = n < .1 ? 'ยังไม่ได้เก็บไฟล์ออฟไลน์' : `ไฟล์ออฟไลน์ ${n.toFixed(1)} MB`; });
}
/* ---------- privacy ---------- */
function setConsent(v) {
  try { localStorage.setItem('mepic.consent', v); } catch { }
  if (v === 'all') { store.set('prefs', { ...prefs }); for (const k of ['recipes', 'inapp']) if (store.mem[k]) store.set(k, store.mem[k]); offline(true); }
  else { const r = store.mem.recipes || null; try { for (const k of ['prefs', 'recipes', 'inapp']) localStorage.removeItem('mepic.' + k); } catch { } if (r) store.mem.recipes = r; offline(false); }
  if ($('#settings').open) renderSettings();
}
function openPrivacy() {
  const first = !store.raw('consent'), D = $('#privacy'), pickC = v => { setConsent(v); D.close(); toast(v === 'all' ? 'บันทึกความยินยอมแล้ว เปลี่ยนได้ในตั้งค่า' : 'ใช้เฉพาะที่จำเป็น เปลี่ยนได้ในตั้งค่า'); };
  $('#prvBody').replaceChildren(
    h('p', {}, h('b', {}, 'เราไม่เก็บรูปและไม่เก็บข้อมูลการใช้งานของคุณ'), ' รูปทุกใบ รวมถึงการหาใบหน้าและร่างกายด้วย AI ทำงานในเครื่องของคุณ ไม่มีการอัปโหลด'),
    h('ul', {}, h('li', {}, h('b', {}, 'คุกกี้: '), 'เราไม่ใช้คุกกี้ ไม่มีโฆษณา และไม่มีตัวติดตาม'), h('li', {}, h('b', {}, 'ที่เก็บในเครื่อง: '), 'ถ้ายินยอม เราจะจำการตั้งค่าและสูตรแต่งรูปของคุณไว้ในเบราว์เซอร์นี้'), h('li', {}, h('b', {}, 'แคช: '), 'ถ้ายินยอม เราจะเก็บไฟล์ของเว็บและโมเดล AI ไว้ในเครื่อง เพื่อให้เปิดเร็วและใช้ออฟไลน์ได้ (สูงสุดราว 40 MB)')),
    h('details', {}, h('summary', {}, 'รายละเอียดเพิ่มเติม'), h('p', {}, 'เว็บนี้ฝากไว้กับ GitHub Pages และโหลดฟอนต์จาก Google Fonts ผู้ให้บริการทั้งสองเห็นหมายเลข IP และชนิดเบราว์เซอร์ของคุณตามปกติของการเปิดเว็บ ข้อมูลส่วนนั้นอยู่ภายใต้นโยบายของเขา และเราไม่ได้รับ'), h('p', {}, 'ข้อมูลตำแหน่งใบหน้าใช้ชั่วคราวในหน่วยความจำระหว่างแต่งรูป และหายไปเมื่อปิดหน้า เราไม่ได้ใช้ระบุตัวตนใคร'), h('p', {}, 'ถ้าเลือก "เฉพาะที่จำเป็น" เราจะจำแค่คำตอบนี้ ทุกเครื่องมือยังใช้ได้ครบ ถอนความยินยอมหรือล้างข้อมูลได้ทุกเมื่อในตั้งค่า')),
    h('div', { class: 'dlg-act' }, first ? [h('button', { type: 'button', class: 'primary', onclick: () => pickC('all') }, 'ยินยอม'), h('button', { type: 'button', class: 'ghost', onclick: () => pickC('min') }, 'เฉพาะที่จำเป็น')] : h('button', { type: 'button', class: 'primary', onclick: () => D.close() }, 'รับทราบ')));
  if (!D.open) openDlg(D);
}
function initSettings() {
  $('#gear').append(icon('gear')); $('#gear').onclick = openSettings; $('#setClose').onclick = () => $('#settings').close(); $('#install').onclick = installApp; darkMq.addEventListener('change', applyPrefs); applyPrefs(); syncInstall();
  $('#privacy').addEventListener('cancel', e => { if (!store.raw('consent') && !$('#privacy')._asked) { e.preventDefault(); } });
  if (store.ok()) offline(true); // the first-visit notice is opened by initGuide
}
