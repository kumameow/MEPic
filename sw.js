/* MEPic offline copy. Registered only after the user agrees. Release numbers are raised by tools/release.py. */
const VER = 'mepic-10', FONTS = 'mepic-fonts', AI = 'mepic-ai-1.5.0';
const SHELL = ['./', 'manifest.webmanifest', 'version.json', 'icon.png', 'icons/icon-192.png', 'style.css?v=10', ...['art', 'mascots', 'packs', 'frames', 'layouts', 'engine', 'pro', 'cutout', 'settings', 'app', 'crop', 'studio', 'update', 'guide', 'boot'].map(f => `js/${f}.js?v=10`), ...['all', 'duo', 'bear', 'cat', 'bearhead', 'cathead'].flatMap(n => [`stickers/m_${n}.webp`, `stickers/m_${n}_t.webp`])];
/* files are published one by one: never store a release that is under 3 minutes old, the browser tries again on the next visit */
const settled = async () => { const r = await fetch('version.json', { cache: 'no-store' }), now = Date.parse(r.headers.get('date')) || Date.now(); if (!r.ok || now - Date.parse(r.headers.get('last-modified')) < 18e4) throw new Error('release still settling'); };
self.addEventListener('install', e => e.waitUntil(settled().then(() => caches.open(VER)).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mepic-') && ![VER, FONTS, AI].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = async (name, req) => { const c = await caches.open(name), hit = await c.match(req); if (hit) return hit; const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com') return e.respondWith(keep(FONTS, e.request));
  if (u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok && u.pathname === new URL('./', self.registration.scope).pathname) { const c = r.clone(); caches.open(VER).then(k => k.put('./', c)); } return r; }).catch(async () => (await caches.match('./')) || Response.error()));
  if (u.pathname.endsWith('/version.json')) return e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VER).then(k => k.put('version.json', c)); } return r; }).catch(async () => (await caches.match('version.json')) || Response.error()));
  if (u.pathname.includes('/vendor/')) return e.respondWith(keep(AI, e.request));
  e.respondWith(keep(VER, e.request));
});
