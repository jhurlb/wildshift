"""Generate the offline page using only the standard library."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent
dist = root / 'dist'
template = (dist / 'index.html').read_text(encoding='utf8')
scripts = re.compile(r'<script src="(\w+\.js)"></script>')
names = scripts.findall(template)
assert sorted(names) == sorted(p.name for p in dist.glob('*.js'))


def inline(match):
    code = (dist / match[1]).read_text(encoding='utf8')
    assert '</script>' not in code.lower()
    return f'<script>\n{code}\n</script>'


page = scripts.sub(inline, template)
license_text = (dist / 'OFL.txt').read_text(encoding='utf8')
page = page.replace('</head>', '<!--\n' + license_text + '-->\n</head>')
assert '<script src=' not in page and page.count('<script>') == page.count('</script>') == len(names)
(root / 'Wildshift.html').write_text(page, encoding='utf8')
