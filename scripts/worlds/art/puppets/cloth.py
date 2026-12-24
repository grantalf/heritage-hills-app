"""
Brushes for flat handmade things: felt shapes, printed cotton, stitches and quilting. Used by quilt_place.py and shop.py.
A picture is a height map plus a color map; light comes from the upper left, the same as in march.h.
"""
import cv2
import numpy as np

KEY = np.array([-0.50, -0.62, 0.60]); KEY = KEY / np.linalg.norm(KEY)


def rgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def noise(h, w, size, octaves=4, seed=1):
    """Soft clouds between 0 and 1. `size` is how many dots the biggest cloud takes."""
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp, total = 1.0, 0.0
    for _ in range(octaves):
        gh, gw = max(2, int(np.ceil(h / size)) + 2), max(2, int(np.ceil(w / size)) + 2)
        g = r.random((gh, gw)).astype(np.float32); big = cv2.resize(g, (int(gw * size) + 1, int(gh * size) + 1), interpolation=cv2.INTER_CUBIC)
        oy, ox = int(r.integers(0, max(1, big.shape[0] - h))), int(r.integers(0, max(1, big.shape[1] - w)))
        out += big[oy:oy + h, ox:ox + w] * amp; total += amp; amp *= 0.5; size = max(1.6, size / 2.1)
    return np.clip(out / total, 0, 1)


def fibers(h, w, n, length, seed=1, thick=1):
    """Loose wool: thousands of short curved hairs. Gives a map from about -1 to 1."""
    r = np.random.default_rng(seed); up = np.zeros((h, w), np.uint8); dn = np.zeros((h, w), np.uint8)
    x, y, a, l, b = r.random(n) * w, r.random(n) * h, r.random(n) * 6.283, length * (0.5 + r.random(n)), (r.random(n) - 0.5) * 1.4
    for i in range(n):
        t = np.linspace(0, 1, 5); ang = a[i] + b[i] * t; px = x[i] + np.cumsum(np.cos(ang)) * l[i] / 5; py = y[i] + np.cumsum(np.sin(ang)) * l[i] / 5
        cv2.polylines(up if i % 5 < 3 else dn, [np.stack([px * 8, py * 8], 1).astype(np.int32)], False, int(90 + 150 * r.random()), thick, cv2.LINE_AA, 3)
    return (up.astype(np.float32) - dn.astype(np.float32)) / 255


def light(height, color, scale=1.0, wrap=0.25, gloss=0.0, shine=30, ao=2.6, warm=(1.12, 1.04, 0.92), sky=(0.36, 0.40, 0.52)):
    """Lights a height map. `color` is what the thing looks like in plain daylight, 0 to 1."""
    gx = cv2.Sobel(height, cv2.CV_32F, 1, 0, ksize=3) / 8 * scale; gy = cv2.Sobel(height, cv2.CV_32F, 0, 1, ksize=3) / 8 * scale
    n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    lit = np.clip((n @ KEY.astype(np.float32) + wrap) / (1 + wrap), 0, 1)
    low = cv2.GaussianBlur(height, (0, 0), 7) - height; occ = np.clip(1 - np.clip(low * scale, 0, None) * ao * 0.06, 0.45, 1)
    lin = np.power(np.clip(color, 0, 1), 2.2); up = 0.62 + 0.38 * n[..., 2]
    out = lin * (lit[..., None] * np.array(warm, np.float32) * 0.98 + (up * occ)[..., None] * np.array(sky, np.float32))
    if gloss:
        half = KEY + np.array([0, 0, 1]); half /= np.linalg.norm(half); out += (gloss * np.power(np.clip(n @ half.astype(np.float32), 0, 1), shine))[..., None]
    return np.power(np.clip(out / (1 + 0.10 * out), 0, 1), 1 / 2.2)


def felt(mask, color, ppu, thick=1.2, seed=1, hair=1.0):
    """A piece of wool felt cut to `mask` (0 to 1). Gives color (h, w, 3) and how solid it is (h, w)."""
    h, w = mask.shape; solid = (mask > 0.5).astype(np.uint8); d = cv2.distanceTransform(solid, cv2.DIST_L2, 5) / ppu
    r = thick; k = np.clip(d / r, 0, 1); body = np.sqrt(np.clip(1 - (1 - k) ** 2, 0, 1)) * r * ppu
    n1, n2 = noise(h, w, 13 * ppu, 3, seed), noise(h, w, 1.5 * ppu, 3, seed + 1); f = fibers(h, w, int(h * w / 34 * hair), 2.3 * ppu, seed + 2)
    col = rgb(color) * (0.86 + 0.20 * n1 + 0.12 * n2)[..., None]; col = col * (1 + 0.20 * f)[..., None]
    out = light(body + n2 * 1.6 * ppu * 0.5 + f * 1.1, col, 1.0, 0.35)
    a = cv2.GaussianBlur(mask, (0, 0), max(0.5, 0.09 * ppu)); edge = np.clip(np.abs(fibers(h, w, int(h * w / 60 * hair), 1.8 * ppu, seed + 3)), 0, 1); near = cv2.dilate(mask, np.ones((3, 3), np.uint8), iterations=max(1, int(0.32 * ppu)))
    return out, np.clip(a + edge * near * 0.75 * (1 - a), 0, 1)


def over(base, top, a):
    """Lays `top` on `base`. Both are color pictures; `a` is how solid the top one is."""
    return base * (1 - a[..., None]) + top * a[..., None]


def cast(base, a, ppu, dx=1.0, dy=1.4, soft=1.2, dark=0.45):
    """The shadow a shape throws on what is behind it."""
    m = np.float32([[1, 0, dx * ppu], [0, 1, dy * ppu]]); s = cv2.GaussianBlur(cv2.warpAffine(a, m, (a.shape[1], a.shape[0])), (0, 0), soft * ppu)
    return base * (1 - dark * s[..., None])


def poly(h, w, pts, ppu):
    m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.round(np.array(pts) * ppu * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m.astype(np.float32) / 255


def stitches(col, height, pts, ppu, color, dash=2.4, gap=1.7, thick=0.55, start=0.0):
    """A running stitch along a line, in place: thread that dips in and out of the cloth."""
    p = np.array(pts, np.float32); seg = np.linalg.norm(np.diff(p, axis=0), axis=1); at = np.concatenate([[0], np.cumsum(seg)]); s = start; h, w = height.shape; c = rgb(color)
    hole = np.zeros((h, w), np.uint8); thr = np.zeros((h, w), np.uint8)
    while s < at[-1]:
        t = np.linspace(s, min(at[-1], s + dash), 6); xy = np.stack([np.interp(t, at, p[:, 0]), np.interp(t, at, p[:, 1])], 1) * ppu
        cv2.polylines(thr, [np.round(xy * 16).astype(np.int32)], False, 255, max(1, int(round(thick * ppu))), cv2.LINE_AA, 4)
        for q in (xy[0], xy[-1]): cv2.circle(hole, tuple(np.round(q * 16).astype(int).tolist()), int(0.42 * ppu * 16), 255, -1, cv2.LINE_AA, 4)
        s += dash + gap
    a = thr.astype(np.float32) / 255; b = cv2.GaussianBlur(hole.astype(np.float32) / 255, (0, 0), 0.22 * ppu); sh = cv2.GaussianBlur(cv2.warpAffine(a, np.float32([[1, 0, 0.25 * ppu], [0, 1, 0.35 * ppu]]), (w, h)), (0, 0), 0.25 * ppu)
    col *= (1 - 0.45 * b - 0.40 * sh * (1 - a))[..., None]; col[:] = col * (1 - a[..., None]) + c * a[..., None]; height += cv2.GaussianBlur(a, (0, 0), 0.16 * ppu) * 0.55 * ppu - b * 0.5 * ppu
    return col


def save(path, col, a=None):
    q = np.clip(col, 0, 1) * 255; im = np.dstack([q, np.full(q.shape[:2], 255.0) if a is None else np.clip(a, 0, 1) * 255]).round().astype(np.uint8)
    cv2.imwrite(str(path), cv2.cvtColor(im, cv2.COLOR_RGBA2BGRA))
