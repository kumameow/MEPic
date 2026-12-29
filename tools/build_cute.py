"""Builds stickers/cute/*.webp and js/cute.js from tools/cute_stickers.txt.
  git clone https://github.com/microsoft/fluentui-emoji   (MIT licence)
  python tools/build_cute.py path/to/fluentui-emoji/assets path/to/chrome.exe
Chrome turns each vector into a die-cut sticker: white rim, soft shadow and, where marked *, a little smiling face."""
import glob, http.server, json, os, pathlib, re, shutil, subprocess, sys, tempfile, threading, time, urllib.parse
R = pathlib.Path(__file__).resolve().parent.parent
SRC, CHROME = pathlib.Path(sys.argv[1]), sys.argv[2]
OUT = R / 'stickers' / 'cute'; OUT.mkdir(exist_ok=True); [f.unlink() for f in OUT.glob('*.webp')]
cats, todo = [], []
for line in (R / 'tools/cute_stickers.txt').read_text(encoding='utf8').splitlines():
    line = line.strip()
    if m := re.match(r'\[(\w+)\] (.+)', line): cats.append([m[1], m[2], []]); continue
    if not line or line[0] == '#': continue
    for part in line.split('|'):
        en, th = part.split('='); opt = re.search(r'\*(.*)$', th); th = th.split('*')[0]
        svg = glob.glob(str(SRC / glob.escape(en) / 'Color' / '*.svg'))[0]
        sid = 'c_' + re.sub(r'[^a-z0-9]+', '_', en.lower().replace('ñ', 'n')).strip('_')
        cats[-1][2].append([sid, th]); todo.append({'id': sid, 'svg': pathlib.Path(svg).read_text(encoding='utf8'), 'face': [float(v) for v in opt[1].split(',') if v] if opt else None})
PAGE = r'''<!DOCTYPE html><meta charset="utf-8"><script>
const S = 400, PAD = 26, TAU = Math.PI * 2, mk = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
/* widest calm spot inside the shape */
function spot(cv) {
  const n = 100, c = mk(n), x = c.getContext('2d'); x.drawImage(cv, 0, 0, n, n); const a = x.getImageData(0, 0, n, n).data, d = new Float32Array(n * n); let sx = 0, m = 0;
  for (let i = 0; i < n * n; i++) { const v = a[i * 4 + 3] > 200; d[i] = v ? 1e3 : 0; if (v) { sx += i % n; m++; } } const cx = sx / m;
  for (let y = 1; y < n - 1; y++) for (let q = 1; q < n - 1; q++) { const i = y * n + q; d[i] = Math.min(d[i], d[i - 1] + 1, d[i - n] + 1, d[i - n - 1] + 1.4, d[i - n + 1] + 1.4); }
  for (let y = n - 2; y > 0; y--) for (let q = n - 2; q > 0; q--) { const i = y * n + q; d[i] = Math.min(d[i], d[i + 1] + 1, d[i + n] + 1, d[i + n + 1] + 1.4, d[i + n - 1] + 1.4); }
  let b = -1e9, p = 0; for (let i = 0; i < n * n; i++) { const s = d[i] - Math.abs(i % n - cx) * .3 - Math.abs((i / n | 0) - 54) * .06; if (s > b) { b = s; p = i; } } return [(p % n + .5) / n, ((p / n | 0) + .5) / n, d[p] / n];
}
function face(cv, o) { // o: x, y, scale (0..1 of the picture), all optional
  const x = cv.getContext('2d'), p = spot(cv), X = (o[0] ?? p[0]) * S, Y = (o[1] ?? p[1]) * S, r = Math.min(.25, Math.max(.1, p[2])) * S * (o[2] ?? 1), e = r * .16, w = r * .5;
  const px = x.getImageData(X - w, Y - e, w * 2, e * 2).data; let l = 0; for (let i = 0; i < px.length; i += 4) l += px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11; const dark = l / (px.length / 4) < 88, ink = dark ? '#fff6e6' : '#3d2418';
  const E = (a, b, u, v, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(a, b, u, v, 0, 0, TAU); x.fill(); };
  for (const s of [-1, 1]) { E(X + s * w * 1.32, Y + e * 1.55, e * 1.15, e * .72, dark ? '#ff9d9dcc' : '#ff7d86b8'); E(X + s * w, Y, e, e * 1.18, ink); E(X + s * w - e * .3, Y - e * .42, e * .36, e * .4, dark ? '#3d2418' : '#fff'); if (!dark) E(X + s * w + e * .3, Y + e * .45, e * .17, e * .17, '#ffffffc0'); }
  x.strokeStyle = ink; x.lineWidth = Math.max(3, e * .42); x.lineCap = 'round'; x.beginPath(); x.arc(X, Y + e * .35, e * .95, .18 * Math.PI, .82 * Math.PI); x.stroke();
}
async function one(t) {
  const im = new Image(); im.src = URL.createObjectURL(new Blob([t.svg.replace('<svg width="32" height="32"', '<svg width="352" height="352"')], { type: 'image/svg+xml' })); await im.decode();
  const a = mk(S), x = a.getContext('2d'); x.drawImage(im, PAD, PAD, S - PAD * 2, S - PAD * 2); if (t.face) face(a, t.face);
  const solid = mk(S), v0 = solid.getContext('2d'), id = x.getImageData(0, 0, S, S); for (let i = 3; i < id.data.length; i += 4) id.data[i] = Math.max(0, Math.min(255, (id.data[i] - 110) * 3)); v0.putImageData(id, 0, 0); // faint glows do not count as the shape
  const w = mk(S), y = w.getContext('2d'); for (let r = 13; r > 0; r -= 5) for (let i = 0; i < 48; i++) y.drawImage(solid, Math.cos(i / 48 * TAU) * r, Math.sin(i / 48 * TAU) * r); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fffdf8'; y.fillRect(0, 0, S, S);
  const o = mk(S), z = o.getContext('2d'); z.shadowColor = '#3d2a1e55'; z.shadowBlur = 8; z.shadowOffsetY = 3; z.drawImage(w, 0, 0); z.shadowColor = '#0000'; z.drawImage(w, 0, 0); y.globalCompositeOperation = 'source-over'; x.globalCompositeOperation = 'destination-in'; x.drawImage(w, 0, 0); z.drawImage(a, 0, 0);
  const d = z.getImageData(0, 0, S, S).data; let l = S, u = S, r = 0, b = 0; for (let i = 0; i < S * S; i++) if (d[i * 4 + 3] > 6) { const q = i % S, v = i / S | 0; l = Math.min(l, q); r = Math.max(r, q); u = Math.min(u, v); b = Math.max(b, v); }
  const c = mk(r - l + 1, b - u + 1); c.getContext('2d').drawImage(o, -l, -u); const f = await new Promise(k => c.toBlob(k, 'image/webp', .86)); await fetch(`/put?id=${t.id}&r=${(c.height / c.width).toFixed(3)}`, { method: 'POST', body: f });
}
(async () => { const l = (await (await fetch('/todo')).json()).filter((_, i) => i % 3 === +location.hash.slice(1)); await Promise.all([0, 1, 2, 3].map(async k => { for (let i = k; i < l.length; i += 4) await one(l[i]).catch(e => fetch('/bad?id=' + l[i].id, { method: 'POST', body: String(e) })); })); })();
</script>'''
ratio = {}
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def reply(self, b=b'', t='text/html; charset=utf-8'): self.send_response(200); self.send_header('Content-Type', t); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self): self.reply(json.dumps(todo).encode(), 'application/json') if self.path == '/todo' else self.reply(PAGE.encode())
    def do_POST(self):
        u = urllib.parse.urlparse(self.path); q = dict(urllib.parse.parse_qsl(u.query)); b = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        if u.path == '/put' and q['id'] in known: (OUT / (q['id'][2:] + '.webp')).write_bytes(b); ratio[q['id']] = float(q['r'])
        elif u.path == '/bad': print('failed', q, b.decode()[:200])
        self.reply()
known = {t['id'] for t in todo}
http.server.ThreadingHTTPServer.request_queue_size = 256
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
runs = [] # three browsers share the work
for k in range(3): prof = tempfile.mkdtemp(); runs.append((prof, subprocess.Popen([CHROME, '--headless=new', '--disable-gpu', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--user-data-dir=' + prof, f'http://127.0.0.1:{srv.server_port}/#{k}'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)))
end = time.time() + 60
while len(ratio) < len(todo) and time.time() < end: time.sleep(.2)
for prof, p in runs: p.kill(); p.wait(); shutil.rmtree(prof, ignore_errors=True)
assert len(ratio) == len(todo), (len(ratio), len(todo))
rows = ',\n'.join(f"  {k}: ['{n}', '" + '|'.join(f'{i[2:]}:{ratio[i]:g}:{t}' for i, t in l) + "']" for k, n, l in cats)
(R / 'js/cute.js').write_text("'use strict';\n/* MEPic - cute die-cut stickers, made by tools/build_cute.py from Microsoft Fluent Emoji (MIT, see stickers/cute/LICENSE.txt).\n   file name : height / width : Thai name */\nconst CUTE = {\n" + rows + '\n};\n', encoding='utf8', newline='\n')
(OUT / 'LICENSE.txt').write_bytes((SRC.parent / 'LICENSE').read_bytes())
print(len(ratio), 'stickers', sum(f.stat().st_size for f in OUT.glob('*.webp')) // 1024, 'KB')
