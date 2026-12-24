"""
The place where The Quilting Bee happens: the picnic quilt, felt hills, a button moon, the sewing tray.
  python3 quilt_place.py <folder> [name ...]     writes one PNG per sheet
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from cloth import cast, felt, fibers, light, noise, over, poly, rgb, save, stitches

COLS, ROWS, CELL = 5, 6, 36
W, TOP, SIDE, FOOT = 200, 8, 10, 24
H = TOP + ROWS * CELL + FOOT


def grid(h, w, ppu):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); return (x + 0.5) / ppu, (y + 0.5) / ppu


def dots(u, v, step, r, shift=True):
    row = np.floor(v / step); uu = u + (np.mod(row, 2) * step / 2 if shift else 0); a = np.mod(uu, step) - step / 2; b = np.mod(v, step) - step / 2
    return np.clip((r - np.hypot(a, b)) * 3 + 0.5, 0, 1)


def flower(u, v, step, r, seed=0):
    row = np.floor(v / step); uu = u + np.mod(row, 2) * step / 2; a = np.mod(uu, step) - step / 2; b = np.mod(v, step) - step / 2; an = np.arctan2(b, a) + seed; q = np.hypot(a, b); R = r * (0.72 + 0.28 * np.cos(an * 5))
    return np.clip((R - q) * 3 + 0.5, 0, 1), np.clip((r * 0.28 - q) * 3 + 0.5, 0, 1)


def printed(kind, u, v):
    """Eight cotton prints. Kept pale and quiet, so the critters stand out."""
    base, ink, more = [('#efe3cb', '#d98d7e', '#c9a24a'), ('#e9c9bd', '#f7ece0', '#c4776c'), ('#e8cf97', '#f6ecd0', '#b98a3f'), ('#ecdcc6', '#8fa98c', '#c98f6a'),
                       ('#a9bdc4', '#e9eee9', '#6c8a9a'), ('#b3c3a4', '#eef0df', '#7a946d'), ('#97a9bb', '#cfdbe2', '#5f7688'), ('#c0c9c0', '#7f9a98', '#f3efe2')][kind]
    c = np.ones(u.shape + (3,), np.float32) * rgb(base)
    lay = lambda c, a, col: c * (1 - a[..., None]) + rgb(col) * a[..., None]
    if kind == 0: f, m = flower(u, v, 9, 3.1); c = lay(lay(lay(c, dots(u + 4.5, v, 9, 0.6), '#9db08a'), f * 0.9, ink), m, more)
    elif kind == 1: c = lay(c, dots(u, v, 6, 1.35), ink)
    elif kind == 2: a = (np.mod(u, 6) < 3) * 0.42; b = (np.mod(v, 6) < 3) * 0.42; c = lay(lay(c, a, ink), b, ink); c = lay(c, ((np.mod(u, 6) < 3) & (np.mod(v, 6) < 3)) * 0.35, more)
    elif kind == 3: c = lay(c, np.clip(1.1 - np.abs(np.mod(u + 0.6 * np.sin(v * 0.6), 6) - 3) * 2.4, 0, 1) * 0.8, ink); c = lay(c, dots(u + 3, v, 6, 0.8, False), more)
    elif kind == 4: c = lay(c, dots(u, v, 7.2, 0.9), ink); c = lay(c, dots(u + 1.8, v + 1.8, 3.6, 0.36), more)
    elif kind == 5: f, m = flower(u + 3, v, 11, 3.4, 0.6); c = lay(lay(c, f * 0.85, ink), m, '#d6b24e'); c = lay(c, dots(u + 5.5, v + 5.5, 11, 0.7), more)
    elif kind == 6: c = lay(c, (np.mod(u + v, 4) < 0.9) * 0.55, ink); c = lay(c, (np.mod(u - v, 12) < 1.0) * 0.55, more)
    elif kind == 7: c = lay(c, np.clip(1.0 - np.abs(np.mod(u, 5) - 2.5) * 2.2, 0, 1) * 0.55, ink); c = lay(c, np.clip(1.0 - np.abs(np.mod(v, 9) - 4.5) * 2.2, 0, 1) * 0.6, more)
    return c


def quilt(ppu=3.6):
    h, w = round(H * ppu), round(W * ppu); x, y = grid(h, w, ppu); gx, gy = x - SIDE, y - TOP
    c, r = np.clip(np.floor(gx / CELL), 0, COLS - 1), np.clip(np.floor(gy / CELL), 0, ROWS - 1); u, v = gx - c * CELL - CELL / 2, gy - r * CELL - CELL / 2
    inside = (gx > 0) & (gx < COLS * CELL) & (gy > 0) & (gy < ROWS * CELL); sash = CELL / 2 - 1.7
    col = np.ones((h, w, 3), np.float32) * rgb('#7d3b46'); warm, cool = [0, 2, 1, 3], [4, 5, 6, 7]
    for cc in range(COLS):
        for rr in range(ROWS):
            m = (c == cc) & (r == rr) & inside; kind = (warm if cc % 2 == 0 else cool)[(rr * 2 + cc + rr // 3) % 4]; turn = (rr + cc) % 2
            t = printed(kind, (v if turn else u) + 40 + cc * 7, (u if turn else v) + 40 + rr * 11); col[m] = t[m]
    strip = inside & (np.abs(u) > sash); s = printed(3, x * 0 + 1.4, y * 0 + 40); s = np.ones_like(col) * rgb('#f4ead7'); col[strip] = s[strip]
    # the border: a dark red print with a pale edge
    bd = ~inside; b = np.ones_like(col) * rgb('#8f3f4c'); f = dots(x, y, 5.2, 0.85); b = b * (1 - f[..., None]) + rgb('#e9b9a4') * f[..., None]; col[bd] = b[bd]
    # batting puffs up between the seams
    puff = 1 - np.power(np.clip(np.abs(u) / sash, 0, 1), 5); puff *= 1 - np.power(np.clip(np.abs(v) / (CELL / 2), 0, 1), 6); hgt = np.where(inside & ~strip, puff * 2.0, 0.55) * ppu
    hgt = np.where(strip, (1 - np.power(np.clip((np.abs(u) - CELL / 2) / 1.7, -1, 1), 4)) * 0.8 * ppu, hgt); hgt = np.where(bd, 1.0 * ppu, hgt)
    near = np.exp(-np.square((CELL / 2 - np.abs(v)) / 2.6)) + np.exp(-np.square((sash - np.abs(u)) / 2.2)); pucker = noise(h, w, 2.6 * ppu, 2, 5) - 0.5; hgt += np.where(inside, pucker * near * 1.5 * ppu, 0); hgt += (noise(h, w, 16 * ppu, 3, 9) - 0.5) * 3.4 * ppu
    for cc in range(1, COLS): pass
    col = col.astype(np.float32); hgt = hgt.astype(np.float32); thread = '#fbf5e6'
    for cc in range(COLS):
        for rr in range(ROWS):
            ox, oy = SIDE + cc * CELL + CELL / 2, TOP + rr * CELL + CELL / 2; t = np.linspace(0, 6.2832, 60)
            if (cc + rr) % 2 == 0: p = np.stack([ox + np.cos(t) * 12.4, oy + np.sin(t) * 13.4], 1)
            else: k = 12.6; p = np.array([[ox, oy - k - 1], [ox + k, oy], [ox, oy + k + 1], [ox - k, oy], [ox, oy - k - 1]], np.float32); p = np.concatenate([np.linspace(p[i], p[i + 1], 12) for i in range(4)])
            m = np.zeros((h, w), np.uint8); cv2.polylines(m, [np.round(p * ppu * 16).astype(np.int32)], True, 255, max(1, int(0.9 * ppu)), cv2.LINE_AA, 4); hgt -= cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 0.9 * ppu) * 1.7 * ppu
            stitches(col, hgt, p, ppu, thread, 1.7, 1.5, 0.42)
    for cc in range(COLS + 1): stitches(col, hgt, [[SIDE + cc * CELL, TOP - 1], [SIDE + cc * CELL, TOP + ROWS * CELL + 1]], ppu, '#c9776a', 2.0, 1.6, 0.45)
    for yy in (TOP - 4, TOP + ROWS * CELL + 4): stitches(col, hgt, [[4, yy], [W - 4, yy]], ppu, '#f3d9b0', 2.6, 1.8, 0.55)
    for xx in (5, W - 5): stitches(col, hgt, [[xx, 3], [xx, H - 3]], ppu, '#f3d9b0', 2.6, 1.8, 0.55)
    weave = np.sin(x * 6.2832 * 1.25) * np.sin(y * 6.2832 * 1.25); col *= (1 + 0.035 * weave + 0.07 * (noise(h, w, 30 * ppu, 2, 3) - 0.5))[..., None]
    out = light(hgt + weave * 0.16, col, 0.95, 0.22, ao=3.2)
    return out * np.array([0.965, 0.955, 0.985], np.float32), None


def hill(w, h, ppu, f):
    x = np.linspace(-6, w + 6, 90); return poly(round(h * ppu), round(w * ppu), [[a, f(a)] for a in x] + [[w + 6, h + 6], [-6, h + 6]], ppu), [[a, f(a)] for a in x]


def sky(ppu=2.6):
    w, h = 200, 170; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu); k = np.clip(y / h, 0, 1)[..., None]
    c = rgb('#141a3d') * (1 - k) + rgb('#4a4a8c') * k; c = np.where(k > 0.55, c * (1 - (k - 0.55) / 0.45 * 0.65) + rgb('#c77a8f') * (k - 0.55) / 0.45 * 0.65, c)
    f = fibers(hh, ww, int(hh * ww / 26), 3.2 * ppu, 3); n = noise(hh, ww, 26 * ppu, 4, 8); col = c * (0.88 + 0.24 * n)[..., None] * (1 + 0.16 * f)[..., None]
    out = light(f * 1.0 + noise(hh, ww, 2 * ppu, 2, 5) * 1.6, col.astype(np.float32), 1.0, 0.5); r = np.random.default_rng(4)
    for i in range(46):  # sequins
        px, py, R = r.random() * w, r.random() * h * 0.78, 0.5 + r.random() * 0.75; cv2.circle(out, (int(px * ppu * 16), int(py * ppu * 16)), int(R * ppu * 16), (1.0, 0.93, 0.74), -1, cv2.LINE_AA, 4); cv2.circle(out, (int((px - R * 0.2) * ppu * 16), int((py - R * 0.2) * ppu * 16)), int(R * 0.35 * ppu * 16), (1, 1, 0.95), -1, cv2.LINE_AA, 4)
    return out, None


def far(ppu=3.0):
    """Downtown, far away, cut from dark felt with windows sewn in, behind the first hill."""
    w, h = 240, 64; hh, ww = round(h * ppu), round(w * ppu); col = np.zeros((hh, ww, 3), np.float32); al = np.zeros((hh, ww), np.float32); r = np.random.default_rng(12)
    B = [(20, 9, 20), (31, 8, 27), (41, 10, 22), (53, 9, 34), (64, 11, 28), (77, 8, 40), (87, 10, 30), (99, 12, 24), (113, 9, 33), (124, 8, 26), (134, 11, 20), (150, 9, 25), (161, 8, 18)]
    for i, (x0, bw, bh) in enumerate(B):
        base = 46; top = base - bh; pts = [[x0, base + 8], [x0, top], [x0 + bw * 0.5, top - (5 if i % 3 == 2 else 0)], [x0 + bw, top + (2 if i % 2 else 0)], [x0 + bw, base + 8]]; m = poly(hh, ww, pts, ppu); t, a = felt(m, ['#2b2f63', '#343a72', '#262a59'][i % 3], ppu, 0.9, 20 + i); col = cast(col, a, ppu, 0.6, 0.6, 0.8, 0.4); hgt = np.zeros((hh, ww), np.float32)
        for yy in np.arange(top + 4, base - 2, 4.2):
            for xx in np.arange(x0 + 2, x0 + bw - 1.4, 2.8):
                if r.random() < 0.62: stitches(t, hgt, [[xx, yy], [xx + 1.1, yy]], ppu, '#ffd98a' if r.random() < 0.8 else '#ffb36b', 1.1, 9, 0.75)
        col = over(col, t, a); al = np.maximum(al, a)
    m, line = hill(w, h, ppu, lambda a: 44 - 7 * np.sin(a / 240 * 6.2832 + 0.5) - 3 * np.sin(a / 240 * 6.2832 * 2 + 1)); t, a = felt(m, '#3c5b74', ppu, 1.4, 41); hgt = np.zeros((hh, ww), np.float32); stitches(t, hgt, [[p[0], p[1] + 2.6] for p in line], ppu, '#a9c4cf', 2.6, 2.0, 0.5); col = over(cast(col, a, ppu, 0, -0.8, 1.2, 0.35), t, a); al = np.maximum(al, a)
    return col, al


def near(ppu=3.4):
    w, h = 240, 58; hh, ww = round(h * ppu), round(w * ppu); col = np.zeros((hh, ww, 3), np.float32); al = np.zeros((hh, ww), np.float32); r = np.random.default_rng(5)
    f1 = lambda a: 30 - 8 * np.sin(a / 240 * 6.2832 + 2.6) - 3 * np.sin(a / 240 * 6.2832 * 3); f2 = lambda a: 40 + 6 * np.sin(a / 240 * 6.2832 + 0.4) - 2 * np.sin(a / 240 * 6.2832 * 2 + 2)
    def oak(col, al, x0, y0, s, tint, seed):
        t, a = felt(poly(hh, ww, [[x0 - 1.1 * s, y0 + 3], [x0 - 0.8 * s, y0 - 9 * s], [x0 + 0.8 * s, y0 - 9 * s], [x0 + 1.1 * s, y0 + 3]], ppu), '#5b3b33', ppu, 0.7, seed); col = over(cast(col, a, ppu, 0.8, 0.5, 0.8, 0.4), t, a); al = np.maximum(al, a)
        for i, (dx, dy, rr) in enumerate([(-5, -10, 5.4), (5, -10.5, 5.2), (0, -14.5, 6.2), (-1, -9, 5.0)]):
            q = np.linspace(0, 6.2832, 30); m = poly(hh, ww, np.stack([x0 + dx * s + np.cos(q) * rr * s, y0 + dy * s + np.sin(q) * rr * s * 0.92], 1), ppu); t, a = felt(m, tint[i % len(tint)], ppu, 3.0 * s, seed + i + 1, 1.4); col = over(cast(col, a, ppu, 0.8, 1.0, 1.0, 0.4), t, a); al = np.maximum(al, a)
        return col, al
    m, line = hill(w, h, ppu, f1); t, a = felt(m, '#3f7a6c', ppu, 1.6, 61); hgt = np.zeros((hh, ww), np.float32); stitches(t, hgt, [[p[0], p[1] + 3] for p in line], ppu, '#b7dcc4', 2.8, 2.1, 0.55)
    for i, x0 in enumerate([18, 58, 96, 150, 186, 222]): col, al = oak(col, al, x0, f1(x0) + 1, 0.86 + 0.22 * r.random(), ['#2f6b58', '#3b7f62', '#2a5f55'], 70 + i * 9)
    col = over(cast(col, a, ppu, 0, -0.8, 1.2, 0.35), t, a); al = np.maximum(al, a)
    m, line = hill(w, h, ppu, f2); t, a = felt(m, '#5b9a6a', ppu, 1.8, 81); hgt = np.zeros((hh, ww), np.float32); stitches(t, hgt, [[p[0], p[1] + 3.2] for p in line], ppu, '#e3efbf', 3.0, 2.2, 0.6)
    for i in range(24):  # bluebonnets, one knot each
        x0 = r.random() * w; y0 = f2(x0) + 6 + r.random() * 9; stitches(t, hgt, [[x0, y0], [x0 + 0.2, y0 - 3.4]], ppu, '#2f6b4d', 3.4, 9, 0.5)
        for j in range(3): cv2.circle(t, (int(x0 * ppu * 16), int((y0 - 3.4 - j * 1.1) * ppu * 16)), int((1.15 - j * 0.24) * ppu * 16), tuple(float(q) for q in rgb(['#5b6fd6', '#7d8df0', '#eef0ff'][j])), -1, cv2.LINE_AA, 4)
    col = over(cast(col, a, ppu, 0, -0.9, 1.3, 0.35), t, a); return col, np.maximum(al, a)


def tray(ppu=3.6):
    """The sewing box: dark wood with a strip of tape measure along its edge."""
    w, h = 200, 60; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu)
    g = noise(hh, ww * 1, 5 * ppu, 4, 31); wave = noise(hh, ww, 46 * ppu, 3, 33); lines = np.sin((y * 1.7 + wave * 26) * 2.2) * 0.5 + 0.5; col = rgb('#5b3527') * (0.72 + 0.5 * lines * 0.5 + 0.35 * g)[..., None]; hgt = lines * 1.0 + np.where(y < 3, (y / 3) * 2.2 * ppu, 2.2 * ppu)
    return light(hgt.astype(np.float32), col.astype(np.float32), 1.0, 0.2, 0.10, 22), None


def pinked(x0, y0, x1, y1, step=2.6, deep=1.25):
    """A rectangle cut with zigzag scissors."""
    p = []; nx, ny = max(2, round((x1 - x0) / step)), max(2, round((y1 - y0) / step)); xs, ys = np.linspace(x0, x1, nx * 2 + 1), np.linspace(y0, y1, ny * 2 + 1)
    for i, a in enumerate(xs[:-1]): p.append([a, y0 + (deep if i % 2 else 0)])
    for i, b in enumerate(ys[:-1]): p.append([x1 - (deep if i % 2 else 0), b])
    for i, a in enumerate(xs[::-1][:-1]): p.append([a, y1 - (deep if i % 2 else 0)])
    for i, b in enumerate(ys[::-1][:-1]): p.append([x0 + (deep if i % 2 else 0), b])
    return p


def card(ppu=4.5, face='#f3e6cc', edge='#d98d7e', dot='#e9cfae'):
    w, h = 40, 62; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu); m = poly(hh, ww, pinked(2.5, 2.5, w - 2.5, h - 3), ppu); col = np.ones((hh, ww, 3), np.float32) * rgb(face); f = dots(x, y, 4.6, 0.62); col = col * (1 - f[..., None]) + rgb(dot) * f[..., None]
    d = cv2.distanceTransform((m > 0.5).astype(np.uint8), cv2.DIST_L2, 5) / ppu; hgt = np.clip(d / 0.8, 0, 1) * 0.8 * ppu + (noise(hh, ww, 9 * ppu, 3, 2) - 0.5) * 1.4 * ppu
    weave = np.sin(x * 6.2832 * 1.2) * np.sin(y * 6.2832 * 1.2); col *= (1 + 0.04 * weave)[..., None]; hgt = hgt.astype(np.float32); col = col.astype(np.float32); q = [[5.4, 5.4], [w - 5.4, 5.4], [w - 5.4, h - 6], [5.4, h - 6], [5.4, 5.4]]; stitches(col, hgt, np.concatenate([np.linspace(q[i], q[i + 1], 10) for i in range(4)]), ppu, edge, 2.2, 1.5, 0.5)
    out = light(hgt, col, 1.0, 0.25); s = cv2.GaussianBlur(cv2.warpAffine(m, np.float32([[1, 0, 0.7 * ppu], [0, 1, 1.0 * ppu]]), (ww, hh)), (0, 0), 0.7 * ppu) * 0.5
    return np.where(m[..., None] > 0.5, out, out * 0) * (m[..., None]) / np.maximum(1e-3, m[..., None] + (s * (1 - m))[..., None]), m + s * (1 - m)


MAKE = {'quilt': quilt, 'sky': sky, 'far': far, 'near': near, 'tray': tray, 'card': card, 'cardon': lambda: card(face='#fff3c9', edge='#e0574c', dot='#f7dc93')}
if __name__ == '__main__':
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[2:] or MAKE: c, a = MAKE[name](); save(out / f'{name}.png', c, a); print(name, c.shape)
