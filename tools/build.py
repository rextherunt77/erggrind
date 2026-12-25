#!/usr/bin/env python3
"""Builds index.html, sw.js and version.json from src/."""
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda f: open(os.path.join(R, 'src', f), encoding='utf-8').read()
def wr(f, s): open(os.path.join(R, f), 'w', encoding='utf-8').write(s)
part = lambda s: re.sub(r'/\*\{\{([\w.]+)\}\}\*/', lambda m: part(rd(m[1])).strip(), s)   # files can include files
html = part(rd('app.html'))
v = re.search(r'VERSION = "([\d.]+)"', html)[1]
news = json.loads(rd('news.js').split('=', 1)[1].strip().rstrip(';'))
assert news[0][0] == v, 'add %s to news.js' % v
wr('index.html', html)
wr('version.json', json.dumps({'version': v, 'notes': news[0][1]}, ensure_ascii=False) + '\n')
wr('sw.js', rd('sw.js').replace('{{VERSION}}', v))
print('built ERGGrind', v, len(html) // 1024, 'KB')
