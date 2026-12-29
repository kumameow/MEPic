'use strict';
/* MEPic – how-to page, and help for people who open a link inside a chat app.
   Chat apps use their own small browser, which often cannot install the app or save files. */
const UA = navigator.userAgent, isDroid = /Android/.test(UA);
const inApp = (() => {
  if (standalone()) return '';
  const known = [[/\bLine\//i, 'LINE'], [/Instagram/, 'Instagram'], [/Messenger|FB_IAB\/Orca|FBAN\/Messenger/, 'Messenger'], [/FBAN|FBAV|FB_IAB/, 'Facebook'], [/musical_ly|BytedanceWebview|TikTok|trill/i, 'TikTok'], [/MicroMessenger/, 'WeChat'], [/Twitter/, 'X'], [/Telegram/i, 'Telegram']].find(([r]) => r.test(UA));
  if (known) return known[1]; return (isDroid && /; wv\)/.test(UA)) || (/iPhone|iPad|iPod/.test(UA) && !/Safari\//.test(UA)) ? 'แอปนี้' : '';
})();
const siteUrl = () => location.origin + location.pathname;
{ const q = new URLSearchParams(location.search); if (q.has('openExternalBrowser') && !inApp) history.replaceState(null, '', location.pathname); }
async function copyLink() {
  let ok = false; try { await navigator.clipboard.writeText(siteUrl()); ok = true; } catch { const i = $('#linkBox'); if (i) { i.focus(); i.select(); i.setSelectionRange(0, 999); try { ok = document.execCommand('copy'); } catch { } } }
  toast(ok ? 'คัดลอกลิงก์แล้ว วางใน Chrome หรือ Safari ได้เลย' : 'แตะลิงก์ค้างไว้เพื่อคัดลอก');
}
/* LINE has an official switch; Android can hand the page to the default browser; others need their own menu */
const canJump = () => inApp === 'LINE' || isDroid;
function jumpOut() {
  const u = siteUrl(); location.href = inApp === 'LINE' ? u + '?openExternalBrowser=1' : `intent://${u.replace(/^https?:\/\//, '')}#Intent;scheme=${location.protocol.slice(0, -1)};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
}
const outSteps = () => { const b = isIOS() ? 'Safari' : 'Chrome'; return h('ol', {}, h('li', {}, 'แตะเมนู ⋯ หรือ ⋮ ที่มุมจอ'), h('li', {}, `เลือก "เปิดในเบราว์เซอร์" หรือ "เปิดใน ${b}"`), h('li', {}, `ถ้าไม่มีเมนูนี้ ให้คัดลอกลิงก์ไปวางใน ${b}`)); };
const linkBox = () => { const i = h('input', { type: 'text', id: 'linkBox', 'aria-label': 'ลิงก์ MEPic', onclick: e => e.target.select() }); i.readOnly = true; i.value = siteUrl(); return h('div', { class: 'link-row' }, i, h('button', { type: 'button', class: 'soft', onclick: copyLink }, 'คัดลอก')); };
let guideNext = null;
function showGuide(title, body, close, next) { const D = $('#guide'); guideNext = next || null; $('#guideT').textContent = title; $('#guideBody').replaceChildren(...body.filter(Boolean)); $('#guideClose').textContent = close; if (!D.open) openDlg(D); }
function openInApp(next) {
  showGuide('เปิดในเบราว์เซอร์จะใช้ได้ครบกว่า', [h('p', {}, `คุณกำลังเปิดผ่าน${inApp === 'แอปนี้' ? 'เบราว์เซอร์ในแอปแชท' : ' ' + inApp} ซึ่งอาจบันทึกรูปหรือติดตั้ง MEPic เป็นแอปไม่ได้`), canJump() && h('button', { type: 'button', class: 'primary jump', onclick: jumpOut }, 'เปิดในเบราว์เซอร์'), canJump() && h('p', { class: 'note' }, 'ถ้ากดแล้วไม่เปิด ให้ทำตามนี้'), outSteps(), linkBox()], 'ใช้ต่อที่นี่', next);
}
/* in a chat app a download may silently do nothing, so show the picture to press and hold */
async function inAppSave(blob) {
  const src = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  showGuide('แตะรูปค้างไว้เพื่อบันทึก', [h('img', { class: 'hold', src, alt: 'รูปที่แต่งเสร็จแล้ว' }), h('p', {}, 'เลือก "บันทึกรูปภาพ" จากเมนูที่ขึ้นมา ถ้าไม่มีเมนู ให้กลับไปกด "แชร์" หรือเปิด MEPic ในเบราว์เซอร์ตั้งแต่ต้น เพราะงานที่แต่งไว้ไม่ตามไปด้วย')], 'ปิด');
}
function openGuide() {
  const sec = (t, ...l) => h('section', {}, h('h3', {}, t), h('ul', {}, l.map(x => h('li', {}, x))));
  showGuide('วิธีใช้ MEPic', [
    h('section', {}, h('h3', {}, 'ได้ลิงก์มาจากแอปแชท'), h('p', {}, 'LINE, Messenger, Instagram และแอปอื่นมักเปิดลิงก์ในหน้าต่างของตัวเอง ซึ่งอาจบันทึกรูปหรือติดตั้งแอปไม่ได้ ให้ย้ายไปเปิดในเบราว์เซอร์ก่อนเริ่มแต่งรูป'), inApp && canJump() && h('button', { type: 'button', class: 'primary jump', onclick: jumpOut }, 'เปิดในเบราว์เซอร์'), outSteps(), linkBox()),
    h('section', {}, h('h3', {}, 'ติดตั้งเป็นแอป'), h('ul', {}, h('li', {}, 'Android: เปิดใน Chrome แตะเมนู ⋮ แล้วเลือก "เพิ่มลงในหน้าจอหลัก" หรือ "ติดตั้งแอป"'), h('li', {}, 'iPhone และ iPad: เปิดใน Safari แตะปุ่มแชร์ แล้วเลือก "เพิ่มไปยังหน้าจอโฮม"'), h('li', {}, 'คอมพิวเตอร์: เปิดใน Chrome หรือ Edge แล้วกดไอคอนติดตั้งท้ายช่องที่อยู่เว็บ'))),
    sec('เริ่มแต่งรูป', 'เลือกเทมเพลต แล้วแตะช่องเพื่อใส่รูป', 'ลากเพื่อจัดตำแหน่ง ถ่างสองนิ้วหรือหมุนล้อเมาส์เพื่อย่อขยาย', 'แตะรูป แล้วกด "แต่งรูป" เพื่อปรับสี ผิว หน้า หุ่น และพื้นหลัง'),
    sec('ลบพื้นหลัง', 'แตะรูป แล้วกด "ลบพื้นหลัง" เว็บจะตัดคนออกจากพื้นให้ ถ้าไม่มีคนจะลบตามสีพื้น', 'เก็บรายละเอียดด้วย "＋ เก็บ" "− ลบ" หรือ "แตะลบ" ปรับขอบเข้าออกที่ "ขอบ ±"', 'กด "สีขอบ" เพื่อใส่เส้นขอบรอบตัว เลือกสี ความหนา และความฟุ้งได้', 'กด "เสร็จ" เพื่อใช้ในภาพ หรือ "บันทึก PNG พื้นใส" เพื่อเก็บเฉพาะรูปนี้'),
    sec('ในหน้าแต่งรูป', 'ปัดซ้ายขวาบนรูปเพื่อเพิ่มหรือลดค่า', 'หมวดปรับหน้าและหุ่น จับจุดบนรูปแล้วดึงได้เลย', 'กดค้างบนรูปเพื่อดูต้นฉบับ'),
    sec('บันทึกงาน', 'กด "บันทึกรูป" ก่อนปิดหน้า เพราะงานที่แต่งค้างไว้ไม่ถูกเก็บ')], 'ปิด');
}
function initGuide() {
  $('#guideClose').onclick = () => $('#guide').close(); $('#guide').addEventListener('close', () => { const f = guideNext; guideNext = null; if (f) f(); });
  const ask = () => { if (!store.raw('consent')) openPrivacy(); };
  if (inApp && !store.get('inapp', false)) openInApp(() => { store.set('inapp', true); ask(); }); else ask();
}
