"""Raise the release number everywhere at once: python tools/release.py "what changed" ["another change" ...]
New lines go at the top of the current month in version.json."""
import datetime, json, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
f = R / 'version.json'
d = json.loads(f.read_text(encoding='utf8'))
old, new = d['v'], d['v'] + 1
m = datetime.date.today().strftime('%Y-%m')
if sys.argv[1:]:
    if not d['log'] or d['log'][0]['m'] != m:
        d['log'].insert(0, {'m': m, 'items': []})
    d['log'][0]['items'][:0] = sys.argv[1:]
d['v'] = new
for name in ('index.html', 'sw.js'):
    p = R / name
    s = p.read_text(encoding='utf8')
    s, n = re.subn(rf'(\?v=|mepic-){old}\b', rf'\g<1>{new}', s)
    assert n, name
    p.write_text(s, encoding='utf8', newline='\n')
f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n', encoding='utf8', newline='\n')
print(f'{old} -> {new}')
