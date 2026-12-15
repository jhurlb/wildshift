"""Generate the offline page and source archive using only the standard library."""
from pathlib import Path
import re
from html import escape
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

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
# Build the separate orthographic model inspector from the same game scripts.
studio = root / 'studio'
inspector = (studio / 'template.html').read_text(encoding='utf8')
inspector = inspector.replace('</head>', '<!--\n' + license_text + '-->\n</head>')
def studio_script(name):
    code = (dist / name).read_text(encoding='utf8')
    if name == 'render.js':
        code = code.replace('gl_Position=vec4(xy*view.y/vec2(view.z,1.),d*1.0006-.24007,d);',
                            'gl_Position=vec4(xy*view.y/vec2(view.z,1.),-world.z*.11,1.);')
        code = code.replace('if(g< -1.38){res=vec4(aerial(c,dir,dist),1.);return;}',
                            'if(g< -1.38){res=vec4(c,1.);return;}')
        code = code.replace(' vec3 dir=world-eye;', ' vec3 dir=vec3(0.,0.,-3.);')
        code = code.replace('ui?0:reflectScene(view)', '0')
        code = code.replace('vec3 path=world-eye;', 'vec3 path=vec3(0.,0.,-3.);')
        # Reconstruct course-space positions in the orthographic views.
        coords = (studio / 'coordinates.glsl').read_text(encoding='utf8')
        code = code.replace('`#version 300 es', '`#version 300 es\n#define STUDIO')
        code = code.replace('// STUDIO_COORDINATES', coords)
        # Six simultaneous projections must never shadow one another.
        code = code.replace('cast=!ui&&geomDetail>.132', 'cast=false')
        code = code.replace('if(pass===0)bindWash();', 'if(pass===0){bindWash();bindStudio();}')
        # Retain the local positions for tight bounds on asymmetric assemblies.
        code = code.replace('obj.extentX=x;', 'obj.studyVertices=vertices;obj.extentX=x;')
        assert '-world.z*.11' in code
    if name == 'game.js':
        code = code[:code.index('let swipe=null;')] + 'ready();'
    return '<script>\n' + code + '\n</script>'

inspector = inspector.replace('<!--studio-->', ''.join(map(studio_script, names)) +
                              '<script>\n' + (studio / 'catalog.js').read_text(encoding='utf8') + '\n' + (studio / 'viewer.js').read_text(encoding='utf8') + '\n</script>')
(root / 'Ride-Studio.html').write_text(inspector, encoding='utf8')
# The review index stays out of the WebGL game and uses local paths.
world = sorted((root / 'concepts' / 'world').glob('*/*.png'))
cards = []
for path in world:
    group = escape(path.parent.name)
    key = escape(path.stem)
    title = escape(path.stem.replace('T-pose', 'T_pose').replace('-', ' ').replace('_', '-'))
    url = escape(path.relative_to(root / 'concepts').as_posix())
    cards.append(f'<figure data-group="{group}"><a href="{url}">'
                 f'<img loading="lazy" decoding="async" src="{url}" width="3072" height="2048" '
                 f'alt="Six views of {title}"></a><figcaption>'
                 f'<div><b>{title}</b><small>{group}</small></div>'
                 f'<a href="../Ride-Studio.html#{key}" aria-label="Inspect {title}">Inspect ↗</a>'
                 f'</figcaption></figure>')
index = (studio / 'index.html').read_text(encoding='utf8').replace('<!--cards-->', '\n'.join(cards))
review = root / 'concepts' / 'World.html'
review.write_text(index, encoding='utf8')
files = [root / 'Ride-Studio.html', studio / 'index.html', review, studio / 'viewer.js', studio / 'catalog.js', studio / 'template.html', studio / 'coordinates.glsl', root / 'README.md', root / 'build.py', root / 'Preview.png', root / 'Frontier-Preview.png', root / 'Copper-Strand.png',
         root / 'Wildshift.html', root / 'Frostline.png', root / 'Frontier.png', root / 'High-Street.png', root / 'Shield.png', root / 'Train-pass.wav', root / 'Course-passes.wav', root / 'Soundscapes.wav', root / 'Yeti.wav',
         root / 'concepts' / 'Comparison.html', root / 'concepts' / 'Materials.html', *sorted((root / 'concepts').rglob('*.png')),
         root / 'tests' / 'gameplay.cjs', root / 'tests' / 'studio.cjs', dist / 'index.html', dist / 'OFL.txt',
         *(dist / name for name in names)]
with ZipFile(root / 'Wildshift-source.zip', 'w', ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(path, Path('Wildshift') / path.relative_to(root),
                      compress_type=ZIP_STORED if path.suffix == '.png' else ZIP_DEFLATED)
# Keep the high-resolution review sheets separate from the playable game.
views = sorted((root / 'concepts' / 'views').glob('*.png'))
if views or world:
    with ZipFile(root / 'Wildshift-views.zip', 'w', ZIP_DEFLATED) as archive:
        for path in views:
            archive.write(path, path.name, compress_type=ZIP_STORED)
        for path in world:
            archive.write(path, path.relative_to(root), compress_type=ZIP_STORED)
        archive.write(review, review.relative_to(root))
        for name in ('Ride-Studio.html', 'Wildshift.html', 'Course-passes.wav', 'Soundscapes.wav', 'Yeti.wav'):
            archive.write(root / name, name)
        art = sorted((root / 'concepts').glob('*.png'))
        art.extend(sorted((root / 'concepts' / 'materials').glob('*.png')))
        for path in art + sorted((root / 'concepts' / 'frames').glob('*.png')):
            archive.write(path, path.relative_to(root), compress_type=ZIP_STORED)
        for name in ('Comparison.html', 'Materials.html'):
            archive.write(root / 'concepts' / name, 'concepts/' + name)
print(f'Built Wildshift.html with {len(names)} scripts, Ride-Studio.html, '
      f'Wildshift-source.zip and {len(views)} rider and gear sheets and {len(world)} world sheets.')
