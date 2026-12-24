"""
The small flat things of both levels: numbers cut from felt, stitched rings, the tape measure, bursts of crepe paper, splashes.
  python3 extras.py <folder> [name ...]     writes one PNG per sheet. Sheets with several pictures have them side by side.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from cloth import felt, light, noise, over, poly, rgb, save, stitches
from PIL import Image, ImageDraw, ImageFont
from quilt_place import grid, dots

FONT = Path(__file__).resolve().parent.parent / 'fonts' / 'bowlby-one-latin-400-normal.woff2'


def blank(w, h, ppu):
    hh, ww = round(h * ppu), round(w * ppu); return np.zeros((hh, ww, 3), np.float32), np.zeros((hh, ww), np.float32), np.zeros((hh, ww), np.float32)


def side(frames):
    return np.concatenate([f[0] for f in frames], 1), np.concatenate([f[1] for f in frames], 1)


def lay(col, al, top, a):
    """Puts a layer on a see-through picture. Colors stay right where both are see-through."""
    out = a + al * (1 - a); return np.where(out[..., None] > 1e-4, (top * a[..., None] + col * (al * (1 - a))[..., None]) / np.maximum(out, 1e-4)[..., None], 0).astype(np.float32), out.astype(np.float32)


def under(col, al, ppu, dx, dy, soft, dark, tint=(0.10, 0.05, 0.10)):
    """A soft shadow behind the picture."""
    s = cv2.GaussianBlur(cv2.warpAffine(al, np.float32([[1, 0, dx * ppu], [0, 1, dy * ppu]]), (al.shape[1], al.shape[0])), (0, 0), soft * ppu) * dark; back = np.ones_like(col) * np.array(tint, np.float32); return lay(back, s, col, al)


def cut(text, w, h, ppu, size, dy=0.0):
    """Letters as a mask."""
    hh, ww = round(h * ppu), round(w * ppu); im = Image.new('L', (ww, hh)); ImageDraw.Draw(im).text((ww / 2, hh / 2 + dy * ppu), text, 255, ImageFont.truetype(str(FONT), int(size * ppu)), anchor='mm'); return np.asarray(im, np.float32) / 255


def digit(ppu=6.0):
    """0 to 9: cream felt on dark felt."""
    out = []
    for i in range(10):
        m = cut(str(i), 11, 13, ppu, 10.5); fat = cv2.GaussianBlur(cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(2.2 * ppu) | 1,) * 2)), (0, 0), 0.12 * ppu); c0, a0 = felt(fat, '#4a2136', ppu, 0.9, 300 + i, 0.6); c1, a1 = felt(m, '#fff1d6', ppu, 0.9, 320 + i, 0.5); c, a = lay(c0, a0, c1, a1); out.append(under(c, a, ppu, 0.4, 0.6, 0.5, 0.5))
    return side(out)


def zed(ppu=5.0):
    m = cut('Z', 11, 12, ppu, 9.5); c, a = felt(m, '#cfe0ff', ppu, 1.0, 340); return under(c, a, ppu, 0.3, 0.5, 0.4, 0.45)


def pocket(ppu=4.5):
    """The pocket that holds the buttons."""
    w, h = 30, 40; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu); t = np.linspace(0, 1, 14)
    pts = [[3, 12], [27, 12]] + [[27, 30]] + [[27 - 4 * k, 30 + 6 * np.sin(k * 1.57)] for k in t] + [[15, 37.5]] + [[3 + 4 * (1 - k), 30 + 6 * np.sin((1 - k) * 1.57)] for k in t] + [[3, 30]]
    m = poly(hh, ww, pts, ppu); c, a = felt(m, '#4f6f9f', ppu, 1.2, 350, 0.8); hgt = np.zeros((hh, ww), np.float32); inner = [[5, 17.6], [25, 17.6]]; stitches(c, hgt, inner, ppu, '#ffd98a', 1.9, 1.3, 0.5); stitches(c, hgt, [[5, 14.4], [25, 14.4]], ppu, '#ffd98a', 1.9, 1.3, 0.5)
    stitches(c, hgt, [[5, 19], [5, 30]] + [[5 + 3 * k, 30 + 4.4 * np.sin(k * 1.57)] for k in t] + [[15, 35.4]] + [[25 - 3 * (1 - k), 30 + 4.4 * np.sin((1 - k) * 1.57)] for k in t] + [[25, 30], [25, 19]], ppu, '#e8edf6', 1.7, 1.3, 0.42); return under(c, a, ppu, 0.8, 1.0, 0.8, 0.5)


def tape(ppu=4.0):
    """How far the evening has come, on a tape measure."""
    w, h = 184, 10; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu); m = ((x > 1) & (x < 183) & (y > 1.4) & (y < 8)).astype(np.float32); col = np.ones((hh, ww, 3), np.float32) * rgb('#f2c94f') * (0.95 + 0.1 * noise(hh, ww, 12 * ppu, 3, 5))[..., None]
    k = np.mod(x - 1, 4); tick = ((k < 0.45) & (y < np.where(np.mod(np.floor((x - 1) / 4), 5) == 0, 5.6, 3.6))); col[tick] = rgb('#4a2136'); hgt = np.clip(np.minimum(y - 1.4, 8 - y) / 0.6, 0, 1) * 0.6 * ppu + np.sin(x * 0.22) * 1.2 * ppu; out = light(hgt.astype(np.float32), col.astype(np.float32), 0.9, 0.35)
    for a0, b0 in ((0.6, 4.2), (179.8, 183.4)): q = (x > a0) & (x < b0) & (y > 0.9) & (y < 8.5); out[q] = (rgb('#b9c0cc') * (0.75 + 0.35 * np.sin(y[q] * 0.9)[..., None])); m[q] = 1
    return under(out, cv2.GaussianBlur(m, (0, 0), 0.1 * ppu), ppu, 0.3, 0.9, 0.7, 0.5)


def circle(rx, ry, upto=1.0, n=72, start=-1.57):
    t = np.linspace(start, start + 6.2832 * upto, max(2, int(n * upto))); return np.stack([18 + np.cos(t) * rx, 18 + np.sin(t) * ry], 1)


def thread(ppu, pts, color, dash=2.6, gap=1.5, thick=0.9, glow=None):
    """Stitches with nothing behind them."""
    hh = ww = round(36 * ppu); m = np.zeros((hh, ww), np.uint8); p = np.array(pts, np.float32); seg = np.linalg.norm(np.diff(p, axis=0), axis=1); at = np.concatenate([[0], np.cumsum(seg)]); s = 0.0
    while s < at[-1]: t = np.linspace(s, min(at[-1], s + dash), 6); xy = np.stack([np.interp(t, at, p[:, 0]), np.interp(t, at, p[:, 1])], 1) * ppu; cv2.polylines(m, [np.round(xy * 16).astype(np.int32)], False, 255, max(1, int(round(thick * ppu))), cv2.LINE_AA, 4); s += dash + gap
    a = m.astype(np.float32) / 255; hgt = cv2.GaussianBlur(a, (0, 0), 0.22 * ppu) * 1.6 * ppu; c = light(hgt, np.ones((hh, ww, 3), np.float32) * rgb(color), 1.0, 0.45, 0.12, 20); c, a = under(c, a, ppu, 0.3, 0.5, 0.35, 0.5)
    if glow: g = cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3), np.uint8), iterations=int(0.5 * ppu)).astype(np.float32) / 255, (0, 0), 1.3 * ppu) * 0.75; c, a = lay(np.ones((hh, ww, 3), np.float32) * rgb(glow), g, c, a)
    return c, a


def ring(ppu=4.0):
    """Six steps of sewing around a square, then the gold double stitch, then the glow that says you can sew here."""
    out = [thread(ppu, circle(14.2, 14.2, (i + 1) / 6), '#e0483f') for i in range(6)]
    c, a = thread(ppu, circle(14.8, 14.8), '#ffcf3f', 2.6, 1.2, 1.1); c2, a2 = thread(ppu, circle(12.4, 12.4, 1, 72, 0), '#ffe48a', 1.8, 1.4, 0.7); out.append(lay(c, a, c2, a2)); out.append(thread(ppu, circle(14.4, 14.4), '#fffbe9', 3.2, 2.0, 1.2, '#ffe9a0')); return side(out)


def link(ppu=5.0):
    """Gold thread between two neighbors who share something."""
    c, a = thread(ppu, [[7, 17], [14, 19.4], [22, 16.6], [29, 19]], '#ffcf3f', 2.4, 1.2, 0.95); q = round(12 * ppu); r = round(24 * ppu); return c[q:r], a[q:r]


def scar(ppu=5.0):
    """A strip whose zipper has been used: sewn shut."""
    c, a = thread(ppu, [[10, 18], [26, 18]], '#f3d9b0', 30, 1, 0.7)
    for i in range(4): x0 = 12.4 + i * 3.7; c2, a2 = thread(ppu, [[x0 - 1.4, 15.6], [x0 + 1.4, 20.4]], '#f3d9b0', 30, 1, 0.75); c, a = lay(c, a, c2, a2)
    q = round(12 * ppu); r = round(24 * ppu); u = round(8 * ppu); v = round(28 * ppu); return c[q:r, u:v], a[q:r, u:v]


def halo(ppu=2.0):
    """Soft light: around the moon, around the sun, and the sound of a hoot."""
    out = []; n = round(100 * ppu); x, y = grid(n, n, ppu); q = np.hypot(x - 50, y - 50) / 50
    for c, p, m in (('#ffe9bd', 2.2, 0.62), ('#ffb867', 1.6, 0.85)): out.append((np.ones((n, n, 3), np.float32) * rgb(c), np.clip(1 - q, 0, 1) ** p * m))
    b = np.clip(1 - np.abs(q - 0.86) / 0.06, 0, 1) * 0.9 + np.clip(1 - np.abs(q - 0.66) / 0.05, 0, 1) * 0.55 + np.clip(1 - np.abs(q - 0.48) / 0.04, 0, 1) * 0.3; an = np.arctan2(y - 50, x - 50); b *= (np.mod(an * 22 / 6.2832, 1) < 0.66); out.append((np.ones((n, n, 3), np.float32) * rgb('#fff0b8'), cv2.GaussianBlur(b.astype(np.float32), (0, 0), 0.35 * ppu))); return side(out)


def spark(ppu=5.0):
    out = []
    for r, w in ((2.4, 0.9), (4.6, 1.2), (5.8, 0.9), (4.0, 0.4)):
        n = round(14 * ppu); x, y = grid(n, n, ppu); u, v = np.abs(x - 7), np.abs(y - 7); a = np.clip((1 - (np.sqrt(u / r) + np.sqrt(v / r))) * 3.2, 0, 1) + np.exp(-(u * u + v * v) / (w * 2.2)) * 0.8; out.append((np.ones((n, n, 3), np.float32) * (rgb('#fff6cf')), np.clip(a, 0, 1).astype(np.float32)))
    return side(out)


def dawn(ppu=2.6):
    """The same sky in the morning."""
    w, h = 200, 170; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu); k = np.clip(y / h, 0, 1)[..., None]; stops = [(0, '#5fa9da'), (0.38, '#a9d6e6'), (0.62, '#fbe7c0'), (0.82, '#ffc79a'), (1, '#ff9f86')]; c = np.dstack([np.interp(k[..., 0], [q[0] for q in stops], [rgb(q[1])[i] for q in stops]) for i in range(3)])
    from cloth import fibers
    f = fibers(hh, ww, int(hh * ww / 26), 3.2 * ppu, 3); n = noise(hh, ww, 26 * ppu, 4, 8); out = light(f * 1.0 + noise(hh, ww, 2 * ppu, 2, 5) * 1.6, (c * (0.92 + 0.16 * n)[..., None] * (1 + 0.10 * f)[..., None]).astype(np.float32), 1.0, 0.6)
    for i, (x0, y0, s) in enumerate([(30, 104, 1.1), (84, 122, 0.8), (168, 128, 1.2), (128, 92, 0.7)]):
        m = np.zeros((hh, ww), np.uint8)
        for dx, dy, rr in ((-9, 1.6, 4.0), (-3.6, -1.6, 5.6), (3.4, -0.4, 4.9), (9, 1.8, 3.8), (0, 2.4, 4.2)): cv2.circle(m, (int((x0 + dx * s) * ppu * 16), int((y0 + dy * s) * ppu * 16)), int(rr * s * ppu * 16), 255, -1, cv2.LINE_AA, 4)
        m[int((y0 + 4.6 * s) * ppu):] = 0; t1, a1 = felt(m.astype(np.float32) / 255, '#fff6ea', ppu, 2.4, 360 + i); sh = cv2.GaussianBlur(cv2.warpAffine(a1, np.float32([[1, 0, 0.6 * ppu], [0, 1, 1.2 * ppu]]), (ww, hh)), (0, 0), 1.0 * ppu) * 0.25; out = over(out * (1 - sh[..., None]), t1, a1)
    return out, None


# ---------- the party ----------
INKS = [('#ff4f9a', '#ff86ba', '#2fd0c8'), ('#ffc62e', '#ffe06a', '#ff8a2a'), ('#5a57e0', '#8a86ff', '#d9d2ff'), ('#35b257', '#74d36c', '#ff5fa8'), ('#f0362f', '#ff6a4a', '#3fae4d'), ('#1fc3cf', '#7fe6e6', '#ff5aa0'), ('#ff8a2a', '#fff2d8', '#9a4fe0'), ('#ff4f9a', '#ffc62e', '#1fc3cf'), ('#ffd23f', '#fff1b0', '#ffb01f')]


def shred(ppu=3.6, size=56):
    """A piñata bursts: strips of crepe paper, confetti and a puff of dust. Nine sets of colors (the last two are the painted egg and the golden one), six moments each."""
    out = []; n = round(size * ppu)
    for kind, inks in enumerate(INKS):
        r = np.random.default_rng(50 + kind); bits = []
        for i in range(46): a = r.random() * 6.2832; v = 30 + 78 * r.random() ** 0.8; bits.append((np.cos(a) * v, np.sin(a) * v - 26, 1.2 + 2.6 * r.random(), 0.9 + 1.1 * r.random(), r.random() * 6.28, (r.random() - 0.5) * 22, [*inks, '#ffffff'][int(r.choice(4, p=[0.42, 0.28, 0.22, 0.08]))], r.random()))
        for t in (0.03, 0.09, 0.16, 0.25, 0.35, 0.46):
            z = 2; m = n * z; c = np.zeros((m, m, 3), np.float32); al = np.zeros((m, m), np.float32); s = ppu * z
            if t < 0.2: q = np.hypot(*[(g - size / 2) for g in grid(m, m, s)]); R = 5 + 70 * t; g = np.clip(1 - np.abs(q - R * 0.62) / (R * 0.5), 0, 1) * (0.9 if t < 0.05 else 0.6 - 2.4 * t); c[:] = rgb('#fff6e2'); al = np.clip(g, 0, 1).astype(np.float32)
            layer = np.zeros((m, m, 4), np.float32)
            for (vx, vy, l, w, a0, sp, ink, depth) in bits:
                k = (1 - np.exp(-3.4 * t)) / 3.4; px, py = size / 2 + vx * k, size / 2 + vy * k + 120 * t * t * (0.5 + 0.5 * depth); a = a0 + sp * t; flat = 0.35 + 0.65 * abs(np.cos(a * 1.7 + depth * 9)); fade = min(1, max(0, (0.56 - t) / 0.16)); u = np.array([np.cos(a), np.sin(a)]) * l; o = np.array([-np.sin(a), np.cos(a)]) * w * 0.5 * flat; p = np.array([px, py]); bend = np.array([-np.sin(a), np.cos(a)]) * l * 0.35 * np.sin(a * 2)
                pts = np.array([p - u + o, p + o + bend, p + u + o, p + u - o, p - o + bend, p - u - o]); shade = 0.72 + 0.42 * flat; tint = np.clip(rgb(ink) * shade, 0, 1); cv2.fillPoly(layer, [np.round(pts * s * 16).astype(np.int32)], (float(tint[0]), float(tint[1]), float(tint[2]), float(fade)), cv2.LINE_AA, 4)
            la = np.clip(layer[..., 3], 0, 1); lc = np.where(la[..., None] > 0.02, layer[..., :3], 0); c, al = lay(c, al, lc, la); pre = cv2.resize(np.dstack([c * al[..., None], al]), (n, n), interpolation=cv2.INTER_AREA); e = np.arange(n) / ppu; e = np.clip(np.minimum(e, size - e) / 4, 0, 1); al2 = pre[..., 3] * e[None] * e[:, None]; out.append((np.where(al2[..., None] > 1e-3, pre[..., :3] / np.maximum(pre[..., 3], 1e-3)[..., None], 0), al2))
    return side(out)


def splash(ppu=3.6, size=36):
    out = []; r = np.random.default_rng(9); bits = [(r.random() * 6.28, 24 + 60 * r.random(), 0.8 + 1.5 * r.random()) for _ in range(22)]; n = round(size * ppu)
    for t in (0.03, 0.1, 0.18, 0.28, 0.4):
        x, y = grid(n, n, ppu); al = np.zeros((n, n), np.float32); hi = np.zeros((n, n), np.float32)
        for a, v, R in bits: k = (1 - np.exp(-3 * t)) / 3; px, py = size / 2 + np.cos(a) * v * k, size / 2 + np.sin(a) * v * k * 0.8 - 26 * t + 190 * t * t; R2 = R * (1 - 0.5 * t / 0.4); al = np.maximum(al, np.clip((R2 - np.hypot(x - px, (y - py) / (1.15 + t))) * ppu * 0.8 + 0.5, 0, 1)); hi = np.maximum(hi, np.clip((R2 * 0.34 - np.hypot(x - px + R2 * 0.3, y - py + R2 * 0.35)) * ppu * 0.8 + 0.5, 0, 1))
        c = np.ones((n, n, 3), np.float32) * rgb('#8fc3ee'); c = c * (1 - hi[..., None]) + hi[..., None]; out.append((c, (al * min(1, (0.5 - t) / 0.16)).astype(np.float32)))
    return side(out)


def guide(ppu=5.0):
    """The dots that show where a toss will go: pink, yellow, blue. Each has a white edge, so they show on any color."""
    out = []; n = round(7 * ppu)
    for c in ('#ff4f9a', '#ffc62e', '#1fc3cf'): x, y = grid(n, n, ppu); q = np.hypot(x - 3.5, y - 3.5); w = np.clip((2.7 - q) * ppu * 0.8 + 0.5, 0, 1); i = np.clip((1.9 - q) * ppu * 0.8 + 0.5, 0, 1)[..., None]; out.append(((np.ones((n, n, 3)) * (1 - i) + rgb(c) * i).astype(np.float32), w.astype(np.float32)))
    return side(out)


def spot(ppu=4.0):
    """Where it will land: a white dashed ring. And a golden glow behind everything that would burst."""
    n = round(34 * ppu); x, y = grid(n, n, ppu); q = np.hypot(x - 17, y - 17); an = np.arctan2(y - 17, x - 17); a = np.clip((0.75 - np.abs(q - 11.4)) * ppu * 0.8 + 0.5, 0, 1) * (np.mod(an * 12 / 6.2832, 1) < 0.62); dark = np.clip((1.5 - np.abs(q - 11.4)) * ppu * 0.5 + 0.5, 0, 1) * 0.35
    c, al = lay(np.ones((n, n, 3), np.float32) * 0.05, dark.astype(np.float32), np.ones((n, n, 3), np.float32), cv2.GaussianBlur(a.astype(np.float32), (0, 0), 0.6)); g = np.clip(1 - np.abs(q - 9.5) / 7.0, 0, 1) ** 1.3; return side([(c, al), (np.ones((n, n, 3), np.float32) * rgb('#fff0a0'), g.astype(np.float32))])


def bits(ppu=5.0):
    """Confetti for the end: seven colors, flat and seen from the side."""
    out = []; n = round(6 * ppu)
    for i, c in enumerate(['#ff4f9a', '#ffc62e', '#1fc3cf', '#8f5cf0', '#49c763', '#ff8a2a', '#ffffff']):
        for flat in (1.0, 0.55, 0.22): x, y = grid(n, n, ppu); u, v = np.abs(x - 3) / 2.0, np.abs(y - 3) / (1.6 * flat); a = np.clip((1 - np.maximum(u, v)) * 6, 0, 1); out.append((np.ones((n, n, 3), np.float32) * np.clip(rgb(c) * (0.72 + 0.3 * flat), 0, 1).astype(np.float32), a.astype(np.float32)))
    return side(out)


def warm(ppu=1.0):
    """The lights come on: a warm glow over the whole shop."""
    n = round(200 * ppu); x, y = grid(n, n, ppu); q = np.hypot(x - 100, (y - 70) * 0.8) / 120; return np.ones((n, n, 3), np.float32) * rgb('#ffcf7a'), (np.clip(1 - q, 0, 1) ** 1.4 * 0.6).astype(np.float32)


def plate(ppu=4.0):
    """A paper doily for the piñata that comes next."""
    w, h = 40, 22; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu); u, v = (x - 20) / 1.0, (y - 10) / 0.46; q, an = np.hypot(u, v), np.arctan2(v, u); rim = 16.6 + 1.3 * np.abs(np.sin(an * 11)); a = np.clip((rim - q) * ppu * 0.4 + 0.5, 0, 1); hole = (np.abs(q - 13.6) < 0.95) & (np.mod(an * 22 / 6.2832, 1) < 0.5); a = np.where(hole, a * 0.25, a); a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 0.14 * ppu)
    c = light((np.clip((q - 9) / 4, 0, 1) * 1.6 * ppu).astype(np.float32), np.ones((hh, ww, 3), np.float32) * rgb('#fffaf0'), 0.8, 0.5); return under(c, a, ppu, 0.6, 1.6, 0.9, 0.45, (0.02, 0.10, 0.14))


def rope(ppu=5.0):
    """A piece of the rope the beam hangs from, twenty units long. The twist repeats, so pieces join."""
    w, h = 5, 20; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu); u = (x - 2.5) / 1.6; a = np.clip((1.6 - np.abs(x - 2.5)) * ppu * 0.8 + 0.5, 0, 1); t = 0.5 + 0.5 * np.sin((y / 2.5 + u * 0.28) * 6.2832); s = np.sqrt(np.clip(1 - u * u, 0, 1)); return rgb('#d8b27a') * ((0.34 + 0.62 * s) * (0.62 + 0.45 * t) * (1 - 0.22 * u))[..., None], a.astype(np.float32)


MAKE = {f.__name__: f for f in (rope, plate, digit, zed, pocket, tape, ring, link, scar, halo, spark, dawn, shred, splash, guide, spot, bits, warm)}
if __name__ == '__main__':
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[2:] or MAKE: c, a = MAKE[name](); save(out / f'{name}.png', c, a); print(name, c.shape)
