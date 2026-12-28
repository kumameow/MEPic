'use strict';
/* MEPic – finds new releases while the app is open, updates in place, and shows what changed by month.
   version.json is the only thing asked for; nothing about the user is sent. */
const APP_V = +(document.querySelector('script[src*="js/update.js"]').src.match(/v=(\d+)/) || [])[1] || 0;
let upNew = null, upLast = 0, upHide = 0, upBusy = false;
const upFrom = +(new URLSearchParams(location.search).get('u') || 0); // set while arriving from an update
if (upFrom) history.replaceState(null, '', location.pathname);
const upInfo = async () => { const r = await fetch('version.json', { cache: 'no-store' }); if (!r.ok) throw new Error('version ' + r.status); const i = await r.json(), at = Date.parse(r.headers.get('last-modified')), now = Date.parse(r.headers.get('date')) || Date.now(); i.settling = now - at < 18e4; return i; }; // the host publishes files one by one: leave a new release alone for 3 minutes
const upIdle = () => !images.size && !dirty && !document.querySelector('dialog[open]');
async function upCheck(force) {
  if (!force && Date.now() - upLast < 6e4) return; upLast = Date.now(); const i = await upInfo();
  if (i.v > APP_V && i.settling) { setTimeout(() => upCheck(true).catch(() => { }), 2e5); return i; }
  if (i.v > APP_V) { upNew = i; if (upFrom < i.v && !force && upIdle()) return upApply(); upBar(); } else { upNew = null; upBar(); } return i;
}
function upBar() { const b = $('#upBar'); b.hidden = !upNew || upHide >= upNew.v; }
/* fetch the new files first, then reopen on a fresh address so no old copy can answer */
async function upApply() {
  if (upBusy) return; if (dirty && images.size && !confirm('งานที่แต่งอยู่จะหายไปถ้ายังไม่ได้บันทึกรูป อัปเดตตอนนี้เลยไหม')) return;
  upBusy = true; const go = $('#upGo'); go.disabled = true; go.textContent = 'กำลังอัปเดต…';
  try {
    const i = await upInfo(); // also proves the network is there before we leave the page
    const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
    if (reg) { await Promise.race([(async () => { await reg.update(); const w = reg.installing || reg.waiting; if (w) await new Promise(r => { const f = () => /activated|redundant/.test(w.state) && r(); w.addEventListener('statechange', f); f(); }); })().catch(() => { }), new Promise(r => setTimeout(r, 15000))]); }
    dirty = false; location.replace('./?u=' + i.v);
  } catch { upBusy = false; go.disabled = false; go.textContent = 'อัปเดต'; toast('อัปเดตไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่'); }
}
const upMonth = m => new Date(m + '-15T00:00:00').toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
async function openLog() {
  const D = $('#log'), B = $('#logBody'); B.replaceChildren(h('p', { class: 'note' }, 'กำลังโหลด…')); if (!D.open) openDlg(D);
  try {
    const i = await upInfo(), fresh = i.v > APP_V && !i.settling; if (fresh) { upNew = i; upBar(); }
    B.replaceChildren(...i.log.map(g => h('section', {}, h('h3', {}, upMonth(g.m)), h('ul', {}, g.items.map(t => h('li', {}, t)))))); $('#logUp').hidden = !fresh;
  } catch { B.replaceChildren(h('p', { class: 'note' }, 'ต่ออินเทอร์เน็ตเพื่ออ่านบันทึกอัปเดต')); $('#logUp').hidden = true; }
}
async function upManual(e) {
  const b = e.target; b.disabled = true; try { const i = await upCheck(true); if (i.v > APP_V && i.settling) toast('รุ่นใหม่กำลังมา ลองอีกครั้งในไม่กี่นาที'); else if (i.v > APP_V) { upHide = 0; upBar(); $('#settings').close(); openLog(); } else toast('ใช้รุ่นล่าสุดอยู่แล้ว'); } catch { toast('เช็กไม่ได้ ลองใหม่เมื่อมีอินเทอร์เน็ต'); } b.disabled = false;
}
function initUpdate() {
  $('#upGo').onclick = $('#logUp').onclick = upApply; $('#upRead').onclick = openLog; $('#logClose').onclick = () => $('#log').close(); $('#upLater').append(icon('x')); $('#upLater').onclick = () => { upHide = upNew ? upNew.v : 0; upBar(); };
  const quiet = () => { if (document.visibilityState === 'visible') upCheck().catch(() => { }); };
  document.addEventListener('visibilitychange', quiet); addEventListener('pageshow', quiet); addEventListener('focus', quiet); addEventListener('online', quiet); setInterval(quiet, 18e5); quiet();
  if (upFrom && upFrom <= APP_V) toast('อัปเดตเป็นรุ่นล่าสุดแล้ว');
}
