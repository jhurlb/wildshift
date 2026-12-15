"""Bundle the playable offline game from dist/ with the Python standard library."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent
dist = root / "dist"
template = (dist / "index.html").read_text(encoding="utf8")
scripts = re.compile(r'<script src="(\w+\.js)"></script>')
names = scripts.findall(template)
if sorted(names) != sorted(path.name for path in dist.glob("*.js")):
    raise ValueError("Each game script must appear exactly once in dist/index.html")


def inline(match):
    code = (dist / match[1]).read_text(encoding="utf8")
    if "</script>" in code.lower():
        raise ValueError(f"Embedded closing script tag in {match[1]}")
    return f"<script>\n{code}\n</script>"


page = scripts.sub(inline, template)
license_text = (dist / "OFL.txt").read_text(encoding="utf8")
page = page.replace("</head>", "<!--\n" + license_text + "-->\n</head>")
if "<script src=" in page or page.count("<script>") != page.count("</script>"):
    raise ValueError("Incomplete offline bundle")
(root / "Wildshift.html").write_text(page, encoding="utf8")
print(f"Built Wildshift.html from {len(names)} game scripts.")
