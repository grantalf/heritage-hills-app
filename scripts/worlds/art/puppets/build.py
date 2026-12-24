"""
Draws every picture of the two handmade levels and packs them into sheets.
  python3 scripts/worlds/art/puppets/build.py quilt pinata      (or quilt:cotton,ring for some of the sheets)
Needs gcc, NumPy, OpenCV and Pillow. Two small programs (quilt.c, pinata.c) draw the characters; quilt_place.py,
shop.py and extras.py draw the flat things. Pictures that did not change come from a cache in the temp folder.
Writes assets/worlds/<level>/*.webp and the sizes in scripts/worlds/art/atlas.json, then the two generated files.
"""
import hashlib
import json
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parents[1]))
import extras  # noqa: E402
import quilt_place  # noqa: E402
import shop  # noqa: E402
from cloth import save  # noqa: E402
from write_atlas import write_atlas  # noqa: E402

TMP = Path(tempfile.gettempdir()) / 'handmade'
CACHE = TMP / 'cache'
CACHE.mkdir(parents=True, exist_ok=True)
loop = lambda n, **o: [dict(T=i / n, **o) for i in range(n)]
steps = lambda key, *v, **o: [{key: q, **o} for q in v]


def quilt_sheets():
    """Sheet: (dots per unit, rays, {set of pictures: how each is drawn})."""
    s = {
        'cotton': (4.5, 3, {'idle': loop(8), 'load': [dict(A=a, K=1, I=i) for i in range(4) for a in (0.3, 0.7, 1)], 'snap': steps('B', 0.4, 0.95, 0.5, 0.15)}),
        'buzz': (4.5, 3, {'idle': loop(8), 'give': [dict(T=i / 5, A=a) for i, a in enumerate((0.4, 1, 1, 1, 0.5))]}),
        'turtle': (4.5, 3, {f'{n}{k}': fr for k in range(3) for n, fr in (('idle', loop(6, K=k)), ('duck', steps('A', 0.55, 1, K=k)))}),
        'possum': (4.5, 3, {'nap': loop(8), 'peek': [dict(T=i / 4, B=1) for i in range(4)], 'boo': steps('A', 0.2, 0.7, 1, 1.1, 0.8, 0.35, K=1)}),
        'ollie': (4.5, 3, {'idle': loop(8), 'hoot': steps('A', 0.35, 0.8, 1, 0.9, 1, 0.45)}),
        'dilly': (4.5, 3, {'idle': loop(8), 'jump': steps('A', 0.5, 1), 'land': steps('B', 1, 0.55, 0.2), 'cheer': loop(8, K=1)}),
        'snarl': (3.6, 2, {'idle': loop(8), 'yell': [dict(T=i / 8, A=a) for i, a in enumerate((0.5, 1, 1, 0.6))], 'ouch': [dict(T=i / 4, OUCH=1, A=0.5) for i in range(4)], 'dizzy': loop(4, LID=0.55)}),
        'coin': (5, 4, {f'c{k}': [dict(K=k, SPIN=i * 0.5236) for i in range(6)] for k in range(5)}),
        'star': (5, 4, {'spin': [dict(SPIN=i * 0.5236) for i in range(6)]}),
        'heart': (5, 4, {'all': [{}]}),
        'cage': (4.5, 3, {'shut': [{}], 'open': [dict(K=1)]}),
        'zipper': (5, 4, {'hang': loop(6), 'run': loop(2, K=1)}),
        'teeth': (5, 4, {'all': [{}]}),
        'lasso': (4.2, 3, {f'k{k}': loop(3, K=k) for k in (1, 2, 3)}),
        'cord': (4.2, 4, {'all': [{}]}),
        'hand': (4.5, 4, {'all': [{}]}),
        'needle': (5, 4, {'all': [{}]}),
        'pin': (5, 4, {'all': [{}]}),
        'tuft': (4, 3, {'all': steps('A', 0.05, 0.3, 0.6, 0.85)}),
        'curl': (4, 3, {f'y{i}': steps('A', 0.18, 0.42, 0.66, 0.88, 1, I=i) for i in range(4)}),
    }
    for n in ('tangle', 'slip'): s[n] = (4.5, 3, {'walk': loop(8), 'doze': loop(4, LID=0.6), 'ouch': [dict(OUCH=1)]})
    s['snag'] = (4.5, 3, {'walk': loop(8), 'doze': loop(4, LID=0.6), 'ouch': [dict(OUCH=1)], 'vault': steps('A', 0.25, 0.6, 1, 0.7, 0.3)})
    s['bundle'] = (4.5, 3, {f'{n}{d}': fr for d in (2, 1, 0) for n, fr in (('walk', loop(8, DRESS=d)), ('doze', loop(4, LID=0.6, DRESS=d)), ('ouch', [dict(OUCH=1, DRESS=d)]))})
    return s


def pinata_sheets():
    look = [(0, -0.2), (0, -1), (0.75, -0.7), (1, 0), (0.75, 0.7), (0, 1), (-0.75, 0.7), (-1, 0), (-0.75, -0.7)]  # ahead, then all the way around from straight down
    face = {}
    for k in range(7): face |= {f'calm{k}': [dict(K=k, LX=x, LY=y) for x, y in look], f'blink{k}': [dict(K=k, MOOD=3)], f'glad{k}': [dict(K=k, MOOD=1, LX=x, LY=-0.8) for x in (-0.7, 0, 0.7)], f'yell{k}': [dict(K=k, MOOD=2, LY=-0.6, LX=x) for x in (-0.4, 0.4)]}
    return {
        'piece': (5, 3, face),
        'soggy': (5, 3, {'all': loop(1)}),
        'egg': (5, 3, {'plain': loop(4, K=0), 'gold': loop(4, K=1), 'crack': [dict(K=2)]}),
        'cage': (5, 3, {'shut': [{}], 'cheep': [dict(MOOD=1)], 'open': [dict(K=1)]}),
        'grackle': (4.5, 3, {'sit': [{}], 'sing': [dict(MOOD=1)], 'fly': loop(6, K=1)}),
        'blanket': (4.2, 3, {**{n: loop(4, LX=x, LY=-0.9) for n, x in (('left', -1), ('down', 0), ('right', 1))}, 'crank': [dict(A=a, T=i / 4, LX=-1, LY=0.2) for i, a in enumerate((0.2, 0.9, 1.1, 0.5))], 'shock': loop(2, B=1, LY=-0.4), 'happy': loop(8, K=1)}),
        'dilly': (4.4, 3, {'idle': [dict(A=0.12 + 0.04 * i) for i in (0, 1, 2, 1)], 'toss': steps('A', 0.0, 1, 0.8, 0.4), 'worry': steps('B', 0.7, 1), 'cheer': loop(8, K=1)}),
        'spoon': (4.5, 4, {'all': [{}]}),
        'candy': (5, 4, {'all': [dict(K=k) for k in range(6)]}),
        'bulb': (5, 4, {'on': [dict(K=k, A=1) for k in range(5)], 'off': [{}]}),
        'hand': (4.5, 4, {'all': [{}]}),
        'crank': (4.5, 4, {'all': [{}]}),
        'star': (5.5, 4, {'all': [dict(SPIN=q) for q in (-0.5, 0, 0.5, 0)]}),
    }


# The picture program calls the painted egg by its Spanish name.
CALLED = {'egg': 'cascaron'}
# Flat sheets: (who draws it, units wide and high for one picture, where its feet are, names of its sets). `None` for pictures without holes.
FLAT = {
    'quilt': {
        'sky': (quilt_place.sky, 200, 170, 0, 170, {'all': 1}), 'dawn': (extras.dawn, 200, 170, 0, 170, {'all': 1}), 'far': (lambda: quilt_place.far(3.6), 240, 64, 0, 64, {'all': 1}), 'near': (lambda: quilt_place.near(4.0), 240, 58, 0, 58, {'all': 1}),
        'quilt': (lambda: quilt_place.quilt(4.4), 200, 248, 0, 0, {'all': 1}), 'tray': (lambda: quilt_place.tray(4.0), 200, 60, 0, 0, {'all': 1}), 'card': (quilt_place.MAKE['card'], 40, 62, 20, 31, {'all': 1}), 'cardon': (quilt_place.MAKE['cardon'], 40, 62, 20, 31, {'all': 1}),
        'digit': (extras.digit, 11, 13, 5.5, 6.5, {'all': 10}), 'zed': (extras.zed, 11, 12, 5.5, 6, {'all': 1}), 'pocket': (extras.pocket, 30, 40, 15, 20, {'all': 1}), 'tape': (extras.tape, 184, 10, 92, 5, {'all': 1}), 'ring': (extras.ring, 36, 36, 18, 18, {'sew': 6, 'gold': 1, 'free': 1}),
        'link': (extras.link, 36, 12, 18, 6, {'all': 1}), 'scar': (extras.scar, 20, 12, 10, 6, {'all': 1}), 'halo': (extras.halo, 100, 100, 50, 50, {'moon': 1, 'sun': 1, 'hoot': 1}), 'spark': (extras.spark, 14, 14, 7, 7, {'all': 4}),
    },
    'pinata': {
        'back': (shop.back, 200, 400, 0, 400, {'all': 1}), 'lit': (shop.lit, 200, 400, 0, 400, {'all': 1}), 'beam': (shop.beam, 200, 24, 0, 13, {'all': 1}), 'flag': (shop.flag, 34, 30, 17, 3, {'all': 5}), 'counter': (lambda: shop.counter(4.0), 200, 66, 0, 0, {'all': 1}), 'glow': (shop.glow, 34, 34, 17, 17, {'all': 6}),
        'burst': (extras.shred, 56, 56, 28, 28, {f'k{k}': 6 for k in range(9)}), 'splash': (extras.splash, 36, 36, 18, 18, {'all': 5}), 'dot': (extras.guide, 7, 7, 3.5, 3.5, {'all': 3}), 'spot': (extras.spot, 34, 34, 17, 17, {'land': 1, 'glad': 1}), 'bit': (extras.bits, 6, 6, 3, 3, {'all': 21}),
        'rope': (extras.rope, 5, 20, 2.5, 0, {'all': 1}), 'plate': (extras.plate, 40, 22, 20, 10, {'all': 1}), 'warm': (extras.warm, 200, 200, 100, 70, {'all': 1}), 'spark': (extras.spark, 14, 14, 7, 7, {'all': 4}),
    },
}
# These hang in front of a wall, so each picture brings its own soft shadow: how far it falls, in units, and how dark it is.
SHADOW = {'piece': (1.6, 2.4, 0.5), 'soggy': (1.6, 2.4, 0.5), 'egg': (1.6, 2.4, 0.5), 'cage': (1.6, 2.4, 0.45)}
QUALITY = {'back': 70, 'lit': 72, 'sky': 74, 'dawn': 74, 'warm': 70, 'tray': 78}


def program(level):
    """Compiles the picture maker, unless this very one was compiled before."""
    src = (HERE / 'march.h').read_bytes() + (HERE / f'{level}.c').read_bytes(); mark = hashlib.sha256(src).hexdigest()[:12]; exe = TMP / f'{level}-{mark}'
    if not exe.exists(): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-fno-finite-math-only', '-o', str(exe), str(HERE / f'{level}.c'), '-lm'], check=True)
    return exe


ARGS = {'quilt': (('T', 0), ('A', 0), ('B', 0), ('K', 0), ('I', 0), ('LID', 0), ('OUCH', 0), ('DRESS', 2), ('SPIN', 0)), 'pinata': (('T', 0), ('A', 0), ('B', 0), ('K', 0), ('I', 0), ('LX', 0), ('LY', 0), ('MOOD', 0), ('SPIN', 0))}


def shot(level, exe, sheet, rays, scale, o, seed):
    args = [CALLED.get(sheet, sheet), *[f'{o.get(k, d):.4g}' for k, d in ARGS[level]], str(rays), f'{scale:.5g}', str(seed)]; f = CACHE / (hashlib.sha256(' '.join([exe.name, *args]).encode()).hexdigest()[:24] + '.png')
    if f.exists(): return Image.open(f).convert('RGBA')
    r = subprocess.run([str(exe), *args], capture_output=True)
    if r.returncode: sys.exit(f'Could not draw {level}/{sheet}: {r.stderr[:200]}')
    w, h = map(int, r.stderr.split()); im = Image.frombytes('RGBA', (w, h), r.stdout); im.save(f, compress_level=1); return im


def sizes(exe):
    """Asks the program how big each picture is: width, height, where the feet are, dots per unit."""
    return {n: tuple(map(float, r)) for n, *r in (l.split() for l in subprocess.run([str(exe), 'list'], capture_output=True, text=True, check=True).stdout.splitlines())}


def soft_edges(im, margin):
    """A shadow that runs off the paper fades out before the edge, so nobody sees where the picture ends. The puppet itself is left alone."""
    a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]; k = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / margin, 0, 1); f = np.outer(k(h), k(w)); f = f * f * (3 - 2 * f)
    # Shadows are drawn in black, and nothing else is. Where a hair lies over the shadow the two are mixed, so the fade is mixed too.
    lit = np.clip(a[..., :3].max(axis=2) / 40, 0, 1); a[..., 3] *= 1 - (1 - f) * (1 - lit); return Image.fromarray(a.round().astype(np.uint8), 'RGBA')


def shaded(im, ppu, dx, dy, dark, soft=1.5, room=(4, 5)):
    """Adds a shadow behind a picture, on a slightly bigger sheet of paper. The feet stay where they were."""
    a = np.asarray(im); h, w = a.shape[:2]; W, H = w + round(room[0] * ppu), h + round(room[1] * ppu); al = np.zeros((H, W), np.float32); al[:h, :w] = a[..., 3] / 255; s = cv2.GaussianBlur(cv2.warpAffine(al, np.float32([[1, 0, dx * ppu], [0, 1, dy * ppu]]), (W, H)), (0, 0), soft * ppu) * dark; top = np.zeros((H, W, 3), np.float32); top[:h, :w] = a[..., :3]
    out = al + s * (1 - al); col = top * (al / np.maximum(out, 1e-4))[..., None] + np.array([18, 4, 26], np.float32) * (s * (1 - al) / np.maximum(out, 1e-4))[..., None]; return Image.fromarray(np.dstack([col, out * 255]).round().astype(np.uint8), 'RGBA')


def pack(frames, w, h, ax, ay, anims, pad_dots=2):
    """Puts pictures of one size in rows, with a little empty space around each so they never bleed into each other."""
    fw, fh = frames[0].size; cw, ch = fw + pad_dots * 2, fh + pad_dots * 2; n = len(frames); best = None
    for cols in range(1, n + 1):
        rows = -(-n // cols)
        if cols * cw > 4096 or rows * ch > 4096: continue
        waste = cols * rows - n; score = (waste * cw * ch, max(cols * cw, rows * ch))
        if best is None or score < best[0]: best = (score, cols, rows)
    if not best: sys.exit('Too many pictures for one sheet.')
    _, cols, rows = best; im = Image.new('RGBA', (cols * cw, rows * ch))
    for i, f in enumerate(frames): im.paste(f, ((i % cols) * cw + pad_dots, (i // cols) * ch + pad_dots))
    at, sets = 0, {}
    for name, count in anims.items(): sets[name] = [at, count]; at += count
    num = lambda v: int(v) if float(v).is_integer() else round(v, 4); return im, {'w': num(w), 'h': num(h), 'ax': num(ax), 'ay': num(ay), 'pad': num(pad_dots * w / fw), 'cols': cols, 'rows': rows, 'anims': sets}


def main():
    store = HERE.parent / 'atlas.json'; atlas = json.loads(store.read_text())
    for want in sys.argv[1:]:
        level, _, only = want.partition(':'); only = only.split(',') if only else None; exe = program(level); shop.PROGRAM = str(program('pinata')); out = ROOT / 'assets/worlds' / level; out.mkdir(parents=True, exist_ok=True); total = memory = 0; size = sizes(exe); puppets = quilt_sheets() if level == 'quilt' else pinata_sheets()
        if not only: [f.unlink() for f in out.glob('*.webp')]; atlas[level] = {}
        for name in [*FLAT[level], *puppets]:
            if only and name not in only: continue
            if name in puppets:
                ppu, rays, sets = puppets[name]; w, h, ax, ay, own = size[CALLED.get(name, name)]; jobs = [o for fr in sets.values() for o in fr]
                with ThreadPoolExecutor(2) as pool: frames = list(pool.map(lambda q: shot(level, exe, name, rays, ppu / own, q[1], 1 + q[0] % 3), enumerate(jobs)))
                if level == 'quilt': frames = [soft_edges(f, round(6 * ppu)) for f in frames]
                if name in SHADOW: frames = [shaded(f, ppu, *SHADOW[name]) for f in frames]; w, h = frames[0].width / ppu, frames[0].height / ppu
                im, meta = pack(frames, w, h, ax, ay, {k: len(v) for k, v in sets.items()})
            else:
                make, w, h, ax, ay, sets = FLAT[level][name]; c, a = make(); tmp = TMP / f'{level}-{name}.png'; save(tmp, c, a); im = Image.open(tmp); n = sum(sets.values())
                if n == 1: im, meta = (im.convert('RGB') if a is None else im), {'w': w, 'h': h, 'ax': ax, 'ay': ay, 'pad': 0, 'cols': 1, 'rows': 1, 'anims': {k: [0, 1] for k in sets}}
                else: fw = im.width / n; im, meta = pack([im.crop((round(i * fw), 0, round((i + 1) * fw), im.height)) for i in range(n)], w, h, ax, ay, sets)
            f = out / f'{name}.webp'; im.save(f, 'WEBP', quality=QUALITY.get(name, 84), method=5, alpha_quality=90); total += f.stat().st_size; memory += im.width * im.height * 4; atlas[level][name] = meta; print(f'  {name}: {sum(v[1] for v in meta["anims"].values())} pictures, {im.width}x{im.height}, {f.stat().st_size // 1024} KB', flush=True)
        print(level, len(atlas[level]), 'sheets', round(total / 1e6, 2), 'MB on disk', round(memory / 1e6), 'MB in memory')
    store.write_text(json.dumps(atlas, indent=1)); write_atlas(atlas)


if __name__ == '__main__': main()
