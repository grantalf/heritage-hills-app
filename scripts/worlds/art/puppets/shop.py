"""
The party shop where Piñata Drop happens: the dark shop behind, cut-paper banners, the beam, the counter, candy.
  python3 shop.py <folder> <pinata program> [name ...]     writes one PNG per sheet
"""
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from cloth import cast, light, noise, over, poly, rgb, save, stitches

W = 200
PROGRAM = '/tmp/pinata'


def grid(h, w, ppu):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); return (x + 0.5) / ppu, (y + 0.5) / ppu


def puppet(name, scale, **o):
    k = {'T': 0, 'A': 0, 'B': 0, 'K': 0, 'I': 0, 'LX': 0, 'LY': 0, 'MOOD': 0, 'SPIN': 0} | o; r = subprocess.run([PROGRAM, name, *[str(k[a]) for a in ('T', 'A', 'B', 'K', 'I', 'LX', 'LY', 'MOOD', 'SPIN')], '2', str(scale), '1'], capture_output=True, check=True)
    w, h = map(int, r.stderr.split()); return np.frombuffer(r.stdout, np.uint8).reshape(h, w, 4).astype(np.float32) / 255


def lay(col, im, x, y, dim=1.0, blur=0.0, tint=None):
    """Puts a cut-out picture on `col`, softened as if far behind."""
    h, w = im.shape[:2]; p = int(blur * 3) + 2; q = np.zeros((h + p * 2, w + p * 2, 4), np.float32); q[p:p + h, p:p + w] = im; q[..., :3] *= q[..., 3:]; q = cv2.GaussianBlur(q, (0, 0), blur) if blur > 0 else q
    x, y = int(x - p), int(y - p); H, WW = col.shape[:2]; x0, y0, x1, y1 = max(0, x), max(0, y), min(WW, x + q.shape[1]), min(H, y + q.shape[0]);
    if x1 <= x0 or y1 <= y0: return
    s = q[y0 - y:y1 - y, x0 - x:x1 - x]; c = s[..., :3] * dim * (1 if tint is None else np.array(tint, np.float32)); col[y0:y1, x0:x1] = col[y0:y1, x0:x1] * (1 - s[..., 3:]) + c


def back(ppu=2.0):
    """The shop at night, out of focus: shelves, jars, more piñatas, and warm lamps."""
    h, w = 400, W; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu); r = np.random.default_rng(3); k = (y / h)[..., None]
    col = rgb('#2a1440') * (1 - k) + rgb('#4b1b4a') * k; col = col + rgb('#ff7a3c') * 0.22 * np.exp(-((x - 100) ** 2 / 90 ** 2 + (y - 40) ** 2 / 120 ** 2))[..., None] + rgb('#ff3f8e') * 0.16 * np.exp(-((x - 10) ** 2 / 60 ** 2 + (y - 210) ** 2 / 110 ** 2))[..., None] + rgb('#2fb8d8') * 0.15 * np.exp(-((x - 196) ** 2 / 60 ** 2 + (y - 190) ** 2 / 120 ** 2))[..., None]; col = col.astype(np.float32)
    for yy in (150, 214, 278):  # shelves with jars of candy
        cv2.rectangle(col, (0, int(yy * ppu)), (ww, int((yy + 4) * ppu)), tuple(float(v) for v in rgb('#5c2b3c')), -1)
        xx = 4.0
        while xx < 196:
            jw, jh = 13 + r.random() * 9, 20 + r.random() * 18; c = rgb(['#ff5a8a', '#ffc845', '#35c6d0', '#9a6bff', '#6fd36a', '#ff8a3d'][int(r.integers(6))]); a, b = (int(xx * ppu), int((yy - jh) * ppu)), (int((xx + jw) * ppu), int(yy * ppu)); cv2.rectangle(col, a, b, tuple(float(v) for v in c * 0.42 + rgb('#3a1a44') * 0.3), -1)
            for _ in range(26): cv2.circle(col, (int((xx + 2 + r.random() * (jw - 4)) * ppu), int((yy - 2 - r.random() * jh * 0.72) * ppu)), int((1.2 + r.random()) * ppu), tuple(float(v) for v in np.clip(c * (0.5 + 0.5 * r.random()), 0, 1)), -1, cv2.LINE_AA)
            cv2.rectangle(col, (a[0], a[1]), (b[0], int((yy - jh + 4) * ppu)), tuple(float(v) for v in rgb('#caa28a') * 0.6), -1); xx += jw + 3 + r.random() * 5
    col = cv2.GaussianBlur(col, (0, 0), 4.2 * ppu / 2)
    for i, (px, py, kk, s) in enumerate([(22, 120, 0, 1.5), (176, 112, 4, 1.45), (58, 176, 3, 1.1), (142, 184, 5, 1.1), (8, 236, 6, 1.3), (192, 240, 2, 1.35), (100, 232, 1, 1.0)]):
        cv2.line(col, (int(px * ppu), 0), (int(px * ppu), int(py * ppu)), (0.35, 0.20, 0.30), 1, cv2.LINE_AA); im = puppet('piece', s * ppu / 5, K=kk); lay(col, im, px * ppu - im.shape[1] / 2, py * ppu - im.shape[0] / 2, 0.50 if s > 1.2 else 0.40, 3.0 * ppu / 2 * (1.5 if s < 1.2 else 1.1), (1.0, 0.86, 1.05))
    col = cv2.GaussianBlur(col, (0, 0), 1.1 * ppu); glow = np.zeros_like(col)
    for i in range(46):  # bokeh: lamps far away
        c = rgb(['#ffb45a', '#ff6f9f', '#ffd98a', '#6fd8ff', '#c79bff'][int(r.integers(5))]); R = (2.0 + r.random() * 5.5) * ppu; px, py = r.random() * ww, (0.04 + r.random() ** 1.3 * 0.8) * hh; d = np.zeros((hh, ww), np.float32); cv2.circle(d, (int(px * 16), int(py * 16)), int(R * 16), 1.0, -1, cv2.LINE_AA, 4); cv2.circle(d, (int(px * 16), int(py * 16)), int(R * 16), 1.35, max(1, int(R * 0.12)), cv2.LINE_AA, 4); glow += cv2.GaussianBlur(d, (0, 0), 0.45 * ppu)[..., None] * c * (0.10 + 0.16 * r.random())
    col = 1 - (1 - np.clip(col, 0, 1)) * (1 - np.clip(glow, 0, 0.9)); v = 1 - 0.42 * np.clip(np.hypot((x - 100) / 130, (y - 190) / 260), 0, 1)[..., None] ** 2.2
    return col * v, None


def lit(ppu=2.0):
    """The same shop once the party is on: every lamp lit, warm and bright."""
    h, w = 400, W; col, _ = back(ppu); hh, ww = col.shape[:2]; x, y = grid(hh, ww, ppu); grey = col.mean(axis=2, keepdims=True); col = np.clip(grey + (col - grey) * 1.5, 0, 1); lamp = np.exp(-((x - 100) ** 2 / 105 ** 2 + (y - 190) ** 2 / 190 ** 2))[..., None]
    light_ = rgb('#ff9a3c') * 0.62 * lamp + rgb('#ff4f8e') * 0.26 * np.exp(-((x - 8) ** 2 / 70 ** 2 + (y - 250) ** 2 / 150 ** 2))[..., None] + rgb('#ffd45a') * 0.34 * np.exp(-((x - 100) ** 2 / 60 ** 2 + (y - 120) ** 2 / 90 ** 2))[..., None] + rgb('#ff6a5a') * 0.12
    return (1 - (1 - np.clip(col * 1.25, 0, 1)) * (1 - np.clip(light_, 0, 0.92))).astype(np.float32), None


def beam(ppu=4.0):
    """The wooden beam everything hangs from. It comes down on ropes."""
    h, w = 24, W; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu); g = noise(hh, ww, 4 * ppu, 4, 7); wv = noise(hh, ww, 60 * ppu, 3, 9); lines = 0.5 + 0.5 * np.sin((y * 2.6 + wv * 16) * 2.3); m = ((y > 7) & (y < 19)).astype(np.float32); col = rgb('#8a5230') * (0.70 + 0.34 * lines + 0.30 * g)[..., None]; e = np.clip(np.minimum(y - 7, 19 - y) / 1.6, 0, 1); hgt = np.sqrt(e * (2 - e)) * 1.8 * ppu + lines * 0.8
    out = light(hgt.astype(np.float32), col.astype(np.float32), 1.0, 0.2, 0.12, 20); a = m.copy(); hs = np.zeros((hh, ww), np.float32)
    for i in range(9):  # iron hooks
        px = 100 + (i - 4) * 21.6; cv2.circle(out, (int(px * ppu * 16), int(16.2 * ppu * 16)), int(1.5 * ppu * 16), (0.16, 0.14, 0.18), -1, cv2.LINE_AA, 4); cv2.circle(out, (int((px - 0.4) * ppu * 16), int(15.8 * ppu * 16)), int(0.6 * ppu * 16), (0.62, 0.62, 0.70), -1, cv2.LINE_AA, 4); cv2.line(a, (int(px * ppu), int(17 * ppu)), (int(px * ppu), int(22 * ppu)), 1.0, max(1, int(0.8 * ppu)), cv2.LINE_AA); cv2.line(out, (int(px * ppu), int(18 * ppu)), (int(px * ppu), int(22 * ppu)), (0.52, 0.52, 0.60), max(1, int(0.8 * ppu)), cv2.LINE_AA)
    for px in (22, 178):  # ropes going up
        t = 0.5 + 0.5 * np.sin((y * 2.0 + (x - px) * 1.2) * 2.2); q = np.clip(1.5 - np.abs(x - px), 0, 1); s = np.sqrt(np.clip(1 - ((x - px) / 1.5) ** 2, 0, 1)); up = q * (y < 9); out = out * (1 - up[..., None]) + (rgb('#d8b27a') * (0.45 + 0.55 * s * (0.6 + 0.5 * t))[..., None]) * up[..., None]; a = np.maximum(a, up); cv2.circle(out, (int(px * ppu * 16), int(11.4 * ppu * 16)), int(3.0 * ppu * 16), (0.30, 0.28, 0.34), -1, cv2.LINE_AA, 4); cv2.circle(out, (int(px * ppu * 16), int(11.4 * ppu * 16)), int(1.8 * ppu * 16), (0.74, 0.58, 0.36), -1, cv2.LINE_AA, 4)
    return out.astype(np.float32), a


def flag(ppu=4.0, count=5):
    """Papel picado: thin colored paper with a pattern cut out. Five designs in a row."""
    w, h = 34, 30; hh, ww = round(h * ppu), round(w * ppu); out, al = [], []
    for i in range(count):
        x, y = grid(hh, ww, ppu); u, v = x - w / 2, y - 3; body = ((np.abs(u) < 15) & (v > 0) & (v < 21 + 2.6 * np.abs(np.sin(u * 0.42 + 0.0)))).astype(np.float32); cut = np.zeros((hh, ww), np.float32); an, q = np.arctan2(v - 10.5, np.abs(u)), np.hypot(u, v - 10.5)
        if i == 0: cut = ((np.abs(q - 5.6) < 1.0) & (np.abs(np.mod(np.arctan2(v - 10.5, u) * 8 / 6.2832, 1) - 0.5) < 0.36)) | (q < 2.4)
        elif i == 1: k = np.mod(np.arctan2(v - 10.5, u) + 0.31, 6.2832 / 5) - 0.628; cut = (q * np.cos(k) < 4.0 - np.abs(k) * 3.0) | ((q > 7.6) & (q < 8.8) & (np.mod(np.arctan2(v - 10.5, u) * 12 / 6.2832, 1) < 0.5))
        elif i == 2: hx, hy = np.abs(u), -(v - 9.0); cut = ((hx - 2.6) ** 2 + (hy - 1.4) ** 2 < 9.4) | ((hx + (-hy) * 0.72 < 4.9) & (hy < 1.6) & (hy > -6.4))
        elif i == 3: cut = ((np.hypot(np.abs(u) - 4.4, v - 8.6) < 3.0) & (np.hypot(np.abs(u) - 4.4, v - 8.6) > 1.3)) | (np.hypot(u, v - 14.4) < 1.7) | ((np.abs(np.mod(u, 5) - 2.5) < 0.9) & (np.abs(v - 4.0) < 0.9))
        else: cut = ((np.abs(np.mod(u + v, 6.4) - 3.2) + np.abs(np.mod(u - v, 6.4) - 3.2)) < 2.0) & (np.abs(u) < 12.4) & (v > 2.6) & (v < 18.6)
        edge = (np.abs(np.mod(u, 2.6) - 1.3) < 0.55) & (v > 19.3) & (v < 20.6); m = body * (1 - np.maximum(cut, edge).astype(np.float32)); m = cv2.GaussianBlur(m, (0, 0), 0.10 * ppu); fold = noise(hh, ww, 8 * ppu, 3, 40 + i) - 0.5; c = rgb(['#ff4f9a', '#ffc62e', '#1fc3cf', '#8f5cf0', '#49c763'][i]); out.append(light((fold * 5 * ppu + np.sin(u * 0.5) * 0.8 * ppu).astype(np.float32), (np.ones((hh, ww, 3), np.float32) * c * 0.96), 0.9, 0.6)); al.append(m * 0.94)
    return np.concatenate(out, 1), np.concatenate(al, 1)


def counter(ppu=3.6):
    """The counter, under oilcloth printed with fruit."""
    h, w = 66, W; hh, ww = round(h * ppu), round(w * ppu); x, y = grid(hh, ww, ppu); col = np.ones((hh, ww, 3), np.float32) * rgb('#1d6f86'); r = np.random.default_rng(8)
    chk = ((np.floor(x / 5) + np.floor(y / 5)) % 2)[..., None]; col = col * (0.94 + 0.10 * chk)
    for i in range(34):  # lemons, cherries, leaves
        px, py = (i % 9) * 24 + (i // 9 % 2) * 12 + r.random() * 5, 16 + (i // 9) * 15 + r.random() * 4; kind = i % 3
        if kind == 0: cv2.ellipse(col, (int(px * ppu), int(py * ppu)), (int(4.2 * ppu), int(3.0 * ppu)), float(r.random() * 60 - 30), 0, 360, tuple(float(v) for v in rgb('#ffd34d')), -1, cv2.LINE_AA); cv2.ellipse(col, (int((px - 1) * ppu), int((py - 0.9) * ppu)), (int(1.6 * ppu), int(0.9 * ppu)), -20, 0, 360, (1.0, 0.95, 0.7), -1, cv2.LINE_AA)
        elif kind == 1:
            for d in (-2.2, 2.2): cv2.circle(col, (int((px + d) * ppu), int((py + abs(d) * 0.3) * ppu)), int(2.5 * ppu), tuple(float(v) for v in rgb('#e8324e')), -1, cv2.LINE_AA); cv2.circle(col, (int((px + d - 0.8) * ppu), int((py - 0.4) * ppu)), int(0.7 * ppu), (1.0, 0.75, 0.75), -1, cv2.LINE_AA); cv2.line(col, (int((px + d) * ppu), int((py - 2) * ppu)), (int(px * ppu), int((py - 6) * ppu)), tuple(float(v) for v in rgb('#2f9c58')), max(1, int(0.6 * ppu)), cv2.LINE_AA)
        else:
            for a in range(5): cv2.ellipse(col, (int((px + np.cos(a * 1.257) * 2.3) * ppu), int((py + np.sin(a * 1.257) * 2.3) * ppu)), (int(1.9 * ppu), int(1.5 * ppu)), float(np.degrees(a * 1.257)), 0, 360, tuple(float(v) for v in rgb('#ff7fb2')), -1, cv2.LINE_AA)
            cv2.circle(col, (int(px * ppu), int(py * ppu)), int(1.2 * ppu), tuple(float(v) for v in rgb('#ffe27a')), -1, cv2.LINE_AA)
    edge = 5 + 1.6 * np.abs(np.sin(x * 0.42)); top = (y < edge)[..., None]; col = np.where(top, rgb('#fff3d8') * (0.9 + 0.1 * np.sin(x * 6)[..., None] ** 2), col); hgt = noise(hh, ww, 30 * ppu, 3, 5) * 5 * ppu + np.where(y < edge, 1.6 * ppu, 0) + np.clip(y / 2, 0, 1) * 1.6 * ppu
    return light(hgt.astype(np.float32), col.astype(np.float32), 0.8, 0.3, 0.26, 26) * np.clip(1.06 - (y / h)[..., None] * 0.30, 0, 1.1), None


def glow(ppu=2.0):
    """Soft light around a lit bulb, one for each color."""
    out, al = [], []
    for c in ('#ff5a5a', '#ffcf4a', '#4fd67a', '#4fb4ff', '#ff7ad0', '#fff1c9'):
        n = round(34 * ppu); x, y = grid(n, n, ppu); q = np.hypot(x - 17, y - 17) / 17; a = np.clip(1 - q, 0, 1) ** 2.4 * 0.72; out.append(np.ones((n, n, 3), np.float32) * (rgb(c) * 0.6 + 0.4)); al.append(a)
    return np.concatenate(out, 1), np.concatenate(al, 1)


MAKE = {'back': back, 'lit': lit, 'beam': beam, 'flag': flag, 'counter': counter, 'glow': glow}
if __name__ == '__main__':
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); PROGRAM = sys.argv[2]
    for name in sys.argv[3:] or MAKE: c, a = MAKE[name](); save(out / f'{name}.png', c, a); print(name, c.shape)
