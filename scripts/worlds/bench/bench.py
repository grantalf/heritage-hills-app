"""Opens the test bench in Chrome. Shared by shots.py and cards.py."""
import base64, subprocess, tempfile
from contextlib import contextmanager
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
CHROME = '/usr/bin/google-chrome'


@contextmanager
def bench():
    with tempfile.TemporaryDirectory() as tmp:
        built = subprocess.run([str(ROOT / 'node_modules/.bin/esbuild'), str(ROOT / 'scripts/worlds/bench/main.ts'), '--bundle', f'--outfile={tmp}/main.js', f'--alias:@={ROOT}/src', '--log-level=warning'], capture_output=True, text=True)
        if built.returncode: raise SystemExit(built.stderr[:3000])
        Path(tmp, 'index.html').write_text('<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><script src="main.js"></script>')
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=CHROME if Path(CHROME).exists() else None, args=['--no-sandbox', '--allow-file-access-from-files', '--disable-background-networking'])
            page = b.new_page(viewport={'width': 1600, 'height': 1200})
            page.on('pageerror', lambda e: print('ERROR', str(e)[:600]))
            page.goto(Path(tmp, 'index.html').as_uri())
            yield page
            b.close()


def shoot(page, level, times, **o):
    """Paints the moments. Returns what was going on in each, and the picture as PNG bytes."""
    o = {'scale': 2, 'cols': 4, 'gap': 6, 'es': False, 'calm': False, 'slide': 0.5, **o}
    page.evaluate('([root, id]) => bench.load(root, id)', [ROOT.as_uri(), level])
    info = page.evaluate('([id, times, o]) => bench.shoot(id, times, o)', [level, times, o])
    data = page.evaluate("async () => { const b = await new Promise((r) => document.getElementById('page').convertToBlob ? r(null) : document.getElementById('page').toBlob(r)); const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); }")
    return info, base64.b64decode(data)
