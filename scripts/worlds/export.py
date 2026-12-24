"""
Turns the drawing code in scripts/worlds/art into game pictures.
  python3 scripts/worlds/export.py ink [cartoon ...]     (needs Playwright and Pillow; fonts: see art/README.md)
Writes assets/worlds/<level>/*.webp, src/lib/worlds/atlas.generated.ts (sizes, no pictures, so tests can read it)
and src/lib/worlds/pictures.generated.ts (the pictures themselves).
"""
import base64, io, json, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
FILM = {'ink': 'wet', 'cartoon': 'reel', 'climb': None, 'poster': 'rush', 'paper': 'pop', 'anime': 'gale', 'finale': 'iron'}
ORDER = list(FILM)
store = HERE / 'art' / 'atlas.json'
atlas = json.loads(store.read_text()) if store.exists() else {}
CHROME = '/usr/bin/google-chrome'


def draw(page, name):
    try:
        return page.evaluate('(n) => sheetOut(K[n])', name)
    except Exception as e:
        sys.exit(f'Could not draw "{name}": {str(e)[:300]}')


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME if Path(CHROME).exists() else None, args=['--no-sandbox', '--allow-file-access-from-files'])
    for level in sys.argv[1:]:
        only = None
        if ':' in level:
            level, only = level.split(':'); only = only.split(',')
        g = b.new_page(); g.on('pageerror', lambda e: print('ERR', str(e)[:400])); g.goto((HERE / 'art/export.html').as_uri())
        if FILM[level]: g.add_script_tag(url=f'{FILM[level]}.js')
        else:
            g.add_script_tag(url='climb-rules.js'); g.add_script_tag(url='climb.js')
        g.add_script_tag(url=f'kit-{level}.js'); g.evaluate("()=>document.fonts.load('40px Bowlby')")
        names = g.evaluate("(l)=>{window.K=KITS[l]();return Object.keys(K)}", level); out = ROOT / 'assets/worlds' / level; out.mkdir(parents=True, exist_ok=True)
        if not only:
            for old in out.glob('*.webp'): old.unlink()
            atlas[level] = {}
        total = gpu = 0
        for n in names:
            if only and n not in only: continue
            r = draw(g, n); im = Image.open(io.BytesIO(base64.b64decode(r['png']))).convert('RGBA')
            if r['up'] > 1: im = im.resize((im.width * r['up'], im.height * r['up']), Image.NEAREST)
            if im.getextrema()[3][0] == 255: im = im.convert('RGB')
            f = out / f'{n}.webp'; im.save(f, 'WEBP', **({'lossless': True, 'quality': 90, 'method': 6} if r['up'] > 1 else {'quality': r['q'], 'method': 5, 'alpha_quality': 90}))
            total += f.stat().st_size; gpu += im.width * im.height * 4; atlas.setdefault(level, {})[n] = r['meta']
            if max(im.size) > 4096: print('  too big for some phones:', n, im.size)
        print(level, len(atlas[level]), 'sheets', round(total / 1e6, 2), 'MB on disk', round(gpu / 1e6), 'MB in memory'); g.close()
    b.close()
store.write_text(json.dumps(atlas, indent=1))
levels = [l for l in ORDER if l in atlas]
ts = lambda o: json.dumps(o, separators=(',', ':')).replace('"', '').replace(':[', ': [').replace(',', ', ')
note = '// Made by scripts/worlds/export.py. Do not edit by hand.\n'
body = '\n'.join(f"  {l}: {{\n" + '\n'.join(f"    {n}: {{ w: {m['w']}, h: {m['h']}, ax: {m['ax']}, ay: {m['ay']}, pad: {m.get('pad', 0)}, cols: {m['cols']}, rows: {m['rows']}, anims: {{ " + ', '.join(f"{k}: [{v[0]}, {v[1]}]" for k, v in m['anims'].items()) + " } }," for n, m in atlas[l].items()) + "\n  }," for l in levels)
(ROOT / 'src/lib/worlds/atlas.generated.ts').write_text(note + "// Sizes are in game units. `pad` is the empty border around every picture. `anims` says where each set of pictures starts and how many it has.\nexport type SheetMeta = { w: number; h: number; ax: number; ay: number; pad: number; cols: number; rows: number; anims: Record<string, readonly [number, number]> };\n\nexport const ATLAS: Record<string, Record<string, SheetMeta>> = {\n" + body + "\n};\n")
pics = '\n'.join(f"  {l}: {{\n" + '\n'.join(f"    {n}: require('../../../assets/worlds/{l}/{n}.webp')," for n in atlas[l]) + "\n  }," for l in levels)
(ROOT / 'src/lib/worlds/pictures.generated.ts').write_text(note + "// A picture is a number on phones and { uri, width, height } in the browser.\nexport const PICTURES: Record<string, Record<string, number>> = {\n" + pics + "\n};\n")
