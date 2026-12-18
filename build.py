"""Bundle the playable offline game from dist/ with the Python standard library."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent
dist = root / "dist"
template = (dist / "index.html").read_text(encoding="utf8")
scripts = re.compile(r'<script src="(\w+\.js)"></script>')
# Source files may use import and export for tooling. The game still ships as classic scripts that
# share one global scope, so the build strips both and each script stays exactly as it was.
imports = re.compile(r"^import \{[^}]*\} from '\./\w+\.js'\n", re.M)
exports = re.compile(r"^export (?=(?:async )?function |const |let |class )", re.M)
names = scripts.findall(template)
if sorted(names) != sorted(path.name for path in dist.glob("*.js")):
    raise ValueError("Each game script must appear exactly once in dist/index.html")


def erase(code, name):
    code = exports.sub("", imports.sub("", code))
    if re.search(r"^(import|export)\b", code, re.M):
        raise ValueError(f"Unsupported import or export form in {name}")
    return code


def inline(match):
    code = erase((dist / match[1]).read_text(encoding="utf8"), match[1])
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
