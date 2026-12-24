"""
Makes the picture on each level's card from a moment of its own "Watch it play" run.
  python3 scripts/worlds/cards.py [level ...]
  python3 scripts/worlds/cards.py --first http://127.0.0.1:8090     (the first level's card, from a running web build)
Writes assets/worlds/cards/*.webp. The app reads them in src/components/worlds/card.tsx.
Rush Hour has words in its picture, so it has a second card in Spanish.
"""
import io, sys
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent / 'bench'))
from bench import ROOT, bench, shoot  # noqa: E402

# Level: seconds from the start, how far to slide the view left, dots per unit, and for the tall levels the part of the picture to keep.
MOMENTS = {
    'ink': (18.0, 0.3, 2.7, None),
    'cartoon': (22.0, 0.4, 2.7, None),
    'climb': (60.6, 0, 6, (38, 137)),
    'poster': (30.0, 0.12, 2.7, None),
    'poster-es': (30.0, 0.12, 2.7, None),
    'paper': (26.0, 0.45, 2.7, None),
    'anime': (20.0, 0.45, 2.7, None),
    'quilt': (226.3, 0, 4.8, (12, 124.5)),
    'pinata': (40.2, 0, 4.8, (50, 162.5)),
    'finale': (10.2, 0.4, 3, None),
}
out = ROOT / 'assets/worlds/cards'
out.mkdir(parents=True, exist_ok=True)


def save(im, name, dots):
    f = out / f'{name}.webp'
    im.convert('RGB').save(f, 'WEBP', quality=82, method=6)
    if dots:  # Big square dots often pack smaller without any loss.
        b = io.BytesIO(); im.convert('RGB').save(b, 'WEBP', lossless=True, method=6)
        if b.tell() < f.stat().st_size: f.write_bytes(b.getvalue())
    print(name, im.size, round(f.stat().st_size / 1024), 'KB')


if sys.argv[1:2] == ['--first']:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-background-networking'])
        g = b.new_page(viewport={'width': 640, 'height': 1000}, device_scale_factor=1.5)
        g.goto(sys.argv[2] + '/brawler?level=frontier-trail'); g.get_by_text('Watch it play', exact=False).first.click(); g.get_by_role('button', name='Play', exact=True).click()
        # The best moment is when the statue wakes up: its name shows in the bar at the top.
        g.get_by_label('The Iron Triceratops.', exact=False).first.wait_for(timeout=90000)
        im = Image.open(io.BytesIO(g.get_by_role('img', name='game', exact=False).first.screenshot())); b.close()
    im = im.crop((4, 0, im.width - 4, im.height))
    w = min(im.width, im.height * 16 // 9); h = w * 9 // 16
    save(im.crop(((im.width - w) // 2, im.height - h, (im.width - w) // 2 + w, im.height)), 'frontier-trail', False)
    sys.exit()

with bench() as page:
    for level in sys.argv[1:] or MOMENTS:
        t, slide, scale, keep = MOMENTS[level]
        _, png = shoot(page, level.split('-')[0], [t], scale=scale, cols=1, slide=slide, wide=356, es=level.endswith('-es'))
        im = Image.open(io.BytesIO(png))
        if keep: im = im.crop((0, round(keep[0] * scale), im.width, round(keep[1] * scale)))
        save(im, level, level in ('climb', 'finale'))
