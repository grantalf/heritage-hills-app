/* Contender 1: GOLDEN HOUR. Pixel art lit like a film.
   Every pixel is placed on a grid with a short list of colors. No smoothing, no blur. */
'use strict';
const VW = 240, VH = 135, VY = 40;
const camera = (s) => 80 * ease(clamp((s.dx - 60) / 130 + (s.t > 7.3 && s.t < 9.2 ? 0.0 : 0)));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const hash = (x, y, s = 0) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi); return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u), lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v); }
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;

class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  static c(h) { if (!Grid.memo[h]) { const [r, g, b] = hex(h); Grid.memo[h] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; } return Grid.memo[h]; }
  set(x, y, col) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = typeof col === 'string' ? Grid.c(col) : col; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  /** Fill an outline exactly on the grid. `col` can be a color or a function of x, y. */
  poly(pts, col) {
    let lo = Infinity, hi = -Infinity; for (const p of pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
    for (let y = Math.max(0, Math.floor(lo)); y <= Math.min(this.h - 1, Math.ceil(hi)); y++) {
      const xs = [], cy = y + 0.5;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[j], b = pts[i]; if (a[1] <= cy !== b[1] <= cy) xs.push(a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - 0.5); x < xs[i + 1] - 0.5; x++) { const v = typeof col === 'function' ? col(x, y) : col; if (v) this.set(x, y, v); }
    }
  }
  line(pts, col, w = 1) {
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.5)); for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), y = lerp(a[1], b[1], k / n); if (w <= 1) this.set(Math.floor(x), Math.floor(y), col); else for (let u = 0; u < w; u++) for (let v = 0; v < w; v++) this.set(Math.floor(x - w / 2 + 0.5 + u), Math.floor(y - w / 2 + 0.5 + v), col); } }
  }
  canvas() { const c = canvas(this.w, this.h), x = c.getContext('2d'), im = x.createImageData(this.w, this.h); new Uint32Array(im.data.buffer).set(this.d); x.putImageData(im, 0, 0); return c; }
}
Grid.memo = {};
const ramp = (list, k, x, y, soft = 1) => { const f = clamp(k) * (list.length - 1), i = Math.floor(f); return list[Math.min(list.length - 1, i + (f - i > lerp(0.5, bay(x, y), soft) ? 1 : 0))]; };

/** Leaves. A lumpy ball, lit from one side, broken into little clusters. */
function leaves(g, cx, cy, r, cols, seed, lx = -0.75, ly = -0.65, squash = 0.8) {
  for (let y = -r - 2; y <= r + 2; y++) for (let x = -r - 2; x <= r + 2; x++) {
    const a = Math.atan2(y, x), rr = r * (0.84 + 0.3 * noise(a * 2.2 + 9, seed, 3));
    const dx = x / rr, dy = y / (rr * squash), d = dx * dx + dy * dy, X = Math.round(cx + x), Y = Math.round(cy + y);
    if (d > 1 - hash(X >> 1, Y >> 1, seed) * 0.22) continue;
    const nz = Math.sqrt(Math.max(0, 1 - d)), light = dx * lx + dy * ly + nz * 0.35, leaf = (hash((X + (Y & 1)) >> 1, Y >> 1, seed + 7) - 0.5) * 0.55;
    g.set(X, Y, ramp(cols, 0.45 + light * 0.46 + leaf * 0.5, X, Y, 0.25));
  }
}

const TIMES = {
  gold: { sky: ['#3b3478', '#5a3f8c', '#8a4d96', '#c0608f', '#e67d78', '#f6a266', '#fdc873', '#ffe9a6'], sun: ['#fff6d2', '#ffe08a', '#ffc65e'], sunAt: [74, 88, 11], cloud: ['#7a4a90', '#b85f8f', '#f08e78', '#ffc985'], far: ['#7a5590', '#96618f', '#b87086'], mid: ['#4f4470', '#6a4f76', '#8c5f72', '#c98563'], tree: ['#1e2a3c', '#2b3f43', '#43593f', '#76803e', '#c39a43', '#ffd36b'], stone: ['#4b3f5c', '#6d566a', '#927070', '#b98d77', '#dfb384', '#ffe0a3'], water: ['#3a3f78', '#7b5590', '#e2927e'], glint: '#fff0b8', tint: null, oak: ['#141c2c', '#1d2c36', '#2f4438', '#56693a', '#a28c3f', '#ffd46c'], fly: '#ffe9a0', grass: ['#22303a', '#3d5539', '#7f8b3c', '#f0c255'] },
  night: { sky: ['#0a1030', '#0f1840', '#152352', '#1d3066', '#2a427a', '#3c568c', '#54709c', '#7590ae'], sun: ['#fbfbe8', '#e9efdc', '#c6d6dc'], sunAt: [74, 62, 9], cloud: ['#16234c', '#223663', '#34507f', '#5d7da4'], far: ['#1d2c5c', '#263a6a', '#324a78'], mid: ['#121c40', '#19284e', '#223660', '#38548a'], tree: ['#0a1228', '#0f1c38', '#152a48', '#1f3e5a', '#33607a', '#7fb0bc'], stone: ['#161c3c', '#222b52', '#31406a', '#455a84', '#63809f', '#9fc0cc'], water: ['#0b1434', '#16275a', '#3a5a8c'], glint: '#e4f4f4', tint: 'rgba(30,44,120,.42)', oak: ['#060b1c', '#0a1328', '#0f1f38', '#17304c', '#28506a', '#76a8b8'], fly: '#d9ff8a', grass: ['#0b1530', '#12284a', '#1f4a62', '#6aa0a8'], stars: true },
  day: { sky: ['#2f7fd0', '#3f93dc', '#57a8e4', '#73bcea', '#93cff0', '#b4e0f4', '#d3eef6', '#eefaf4'], sun: ['#fffdf0', '#fff6cc', '#ffeda0'], sunAt: [74, 56, 9], cloud: ['#a8c9e8', '#d4e6f4', '#f2f8fb', '#ffffff'], far: ['#86b4cc', '#7aae b8'.replace(' ', ''), '#74a89c'], mid: ['#3f7a78', '#4e8d6e', '#69a262', '#9cc060'], tree: ['#173f48', '#1f5a4a', '#2f7a46', '#55a045', '#97c64e', '#e2ee86'], stone: ['#6b6878', '#8f8a8c', '#b5ab9c', '#d3c7ac', '#ebe0c0', '#fffbe2'], water: ['#1f6fa0', '#3f9cc0', '#8fd4dc'], glint: '#ffffff', tint: null, oak: ['#10303a', '#174a40', '#23663e', '#438a3c', '#86b844', '#dcec7c'], fly: '#ffffff', grass: ['#1c5a44', '#33843f', '#6fb246', '#d6ea78'] },
};

function bakeGolden(name) {
  const P = TIMES[name], w = 372, out = {};
  /* sky */
  let g = new Grid(300, H); const [sx, sy, sr] = P.sunAt;
  for (let y = 0; y < 118; y++) for (let x = 0; x < 300; x++) {
    const glow = Math.max(0, 1 - Math.hypot((x - sx) * 0.8, y - sy) / 78) ** 2 * (name === 'day' ? 0.2 : 0.42);
    let k = clamp((y - 34) / 66) * 0.86 + glow; let col = ramp(P.sky, k, x, y);
    const c = (px, py) => fbm(px / 46 + 3, py / 10, 40) - 0.52 - Math.abs(py - 62) / 260, d = c(x, y);
    if (d > 0) { const lit = d - c(x + (sx - x) * 0.05, y + (name === 'gold' ? 2.4 : -2.4)); col = ramp(P.cloud, 0.32 + lit * 5.5 + d * 0.7 + glow, x, y, 0.8); }
    g.set(x, y, col);
  }
  if (P.stars) { const r = rng(5); for (let i = 0; i < 90; i++) { const x = r() * 300, y = 38 + r() * 40; if (fbm(x / 46 + 3, y / 10, 40) < 0.5) g.set(x, y, r() > 0.7 ? '#ffffff' : '#8fa8d8'); } }
  for (let y = -sr - 3; y <= sr + 3; y++) for (let x = -sr - 3; x <= sr + 3; x++) { const d = Math.hypot(x, y); if (d <= sr) g.set(sx + x, sy + y, name === 'night' && Math.hypot(x - 4, y + 2) < sr - 1.5 ? ramp(P.sky, 0.3, x, y) : P.sun[d < sr - 2.5 ? 0 : 1]); else if (d < sr + 3 && bay(sx + x, sy + y) > 0.55) g.set(sx + x, sy + y, P.sun[2]); }
  out.sky = g.canvas();
  /* hills, two depths */
  g = new Grid(330, H);
  for (let x = 0; x < 330; x++) { const top = 89 - fbm(x / 60, 1, 4) * 26 + noise(x / 3, 2, 4) * 2; for (let y = Math.round(top); y < 122; y++) g.set(x, y, ramp(P.far, 1 - (y - top) / 26, x, y)); }
  for (let x = 0; x < 330; x++) { const top = 105 - fbm(x / 44 + 5, 7, 8) * 24 + noise(x / 2.5, 3, 9) * 3; for (let y = Math.round(top); y < 126; y++) g.set(x, y, y - top < 1.5 ? P.mid[3] : ramp(P.mid.slice(0, 3), 1 - (y - top) / 15, x, y)); }
  out.hills = g.canvas();
  /* tree line on the far bank */
  g = new Grid(350, H); let r = rng(31);
  for (let i = 0; i < 64; i++) { const x = (i / 64) * 366 - 6, big = r(); leaves(g, x, 121 - big * 9, Math.round(7 + big * 8), P.tree.slice(0, 5), i, -0.8, -0.5); }
  for (let x = 0; x < 350; x++) for (let y = 126; y < 148; y++) { const k = (y - 126) / 22; g.set(x, y, ramp(P.tree.slice(0, 4), 0.72 - k * 0.7 + (hash(x >> 1, y, 3) - 0.5) * 0.35, x, y, 0.5)); }
  out.bank = g.canvas();
  /* the bridge */
  g = new Grid(w, H); const inArch = (x, y, grow = 0) => PLACE.arches.some(([cx, rad]) => ((x - cx) / (rad + grow)) ** 2 + ((y - 168) / (25 + grow)) ** 2 < 1);
  for (let y = 121; y < 168; y++) for (let x = 0; x < w; x++) {
    if (y < 131) { // low wall behind the walkers
      if (y < 123) { g.set(x, y, P.stone[y === 121 ? 5 : 3]); continue; }
      const bx = Math.floor((x + (y > 126 ? 5 : 0)) / 11), edge = (x + (y > 126 ? 5 : 0)) % 11 === 0 || y === 127; g.set(x, y, edge ? P.stone[1] : ramp(P.stone.slice(1, 5), 0.42 + hash(bx, y > 126 ? 2 : 1, 6) * 0.35 - (y - 123) * 0.03, x, y, 0.6)); continue;
    }
    if (y < 134) { g.set(x, y, P.stone[y === 131 ? 5 : y === 132 ? 4 : 2]); continue; }
    if (inArch(x, y)) continue;
    if (inArch(x, y, 4)) { const c = PLACE.arches.find(([cx, rad]) => ((x - cx) / (rad + 4)) ** 2 + ((y - 168) / 29) ** 2 < 1), a = Math.atan2((y - 168) / 25, (x - c[0]) / c[1]); g.set(x, y, Math.abs((a * 7.5) % 1) < 0.16 ? P.stone[1] : P.stone[x < c[0] ? 3 : 4]); continue; }
    const row = Math.floor((y - 134) / 5), off = hash(row, 1, 2) * 12, bx = Math.floor((x + off) / (9 + (row % 2) * 3)), px = (x + off) % (9 + (row % 2) * 3), py = (y - 134) % 5;
    const tone = 0.3 + hash(bx, row, 5) * 0.4 - (y - 134) * 0.008; let col = px < 1 || py === 4 ? P.stone[0] : py === 0 ? ramp(P.stone, tone + 0.24, x, y, 0.4) : ramp(P.stone.slice(0, 5), tone, x, y, 0.6);
    if (hash(x >> 1, y >> 1, 12) > 0.93 - (y - 140) * 0.006) col = P.tree[2 + (hash(x, y, 3) > 0.5 ? 1 : 0)];
    g.set(x, y, col);
  }
  r = rng(8); for (let i = 0; i < 26; i++) { const x = r() * w, len = 4 + r() * 13; for (let y = 0; y < len; y++) { const X = x + Math.round(Math.sin(y * 0.7 + i) * 1.2); g.set(X, 134 + y, P.tree[y % 3 ? 2 : 4]); if (r() > 0.55) g.set(X + (r() > 0.5 ? 1 : -1), 134 + y, P.tree[3]); } }
  for (const lx of [104, 214, 324]) { g.poly([[lx, 121], [lx + 3, 121], [lx + 3, 92], [lx, 92]], P.stone[0]); g.line([[lx, 120], [lx, 93]], P.stone[2]); g.poly([[lx - 3, 92], [lx + 6, 92], [lx + 5, 82], [lx - 2, 82]], name === 'day' ? '#cfe6ea' : '#ffe9a0'); g.line([[lx - 3, 92], [lx + 5, 92]], P.stone[0]); g.line([[lx - 3, 81], [lx + 5, 81]], P.stone[0]); g.line([[lx - 1, 80], [lx + 3, 80]], P.stone[1]); g.set(lx + 1, 79, P.stone[1]); g.line([[lx + 1, 82], [lx + 1, 91]], P.stone[1]); }
  out.bridge = g.canvas();
  /* the oak: branches, then leaves in three groups that sway on their own */
  g = new Grid(430, H); const limb = (pts, a, b) => { for (let i = 0; i < pts.length; i++) { const th = lerp(a, b, i / pts.length); g.poly(oval(pts[i][0], pts[i][1], th / 2 + 0.6, th / 2 + 0.6, 0, 10), (x, y) => { const k = (x - pts[i][0]) / th + 0.5, bark = noise(x / 2.2, y / 9, 71) - 0.5; return ramp([P.oak[0], P.oak[1], P.stone[0], P.stone[1], P.stone[3]], 0.98 - k * 1.25 + bark * 0.75, x, y, 0.35); }); } };
  limb(curve([[400, 178], [392, 130], [396, 90], [380, 62], [352, 48]], 26), 24, 9); limb(curve([[384, 66], [350, 62], [318, 52], [292, 52]], 22), 9, 3); limb(curve([[394, 84], [410, 60], [420, 40]], 16), 10, 5);
  out.trunk = g.canvas();
  out.oak = [0, 1, 2].map((k) => { const q = new Grid(430, H), rr = rng(60 + k); for (let i = 0; i < 26; i++) { const x = 282 + rr() * 150, y = 30 + rr() * 26 + Math.max(0, (x - 350) / 9) * rr(); leaves(q, x, y + k * 3 - 2, Math.round(8 + rr() * 8), P.oak.slice(k === 0 ? 0 : 1, k === 2 ? 6 : 5), 100 + i + k * 40, -0.85, 0.1, 0.72); } return q.canvas(); });
  /* flowers and grass close to the viewer */
  g = new Grid(430, 40); r = rng(17);
  for (let i = 0; i < 420; i++) { const x = r() * 430, base = 40, clump = noise(x / 34, 1, 5); if (clump < 0.42) continue; const len = 5 + r() * 17 * clump, bend = (r() - 0.5) * 7; for (let y = 0; y < len; y++) g.set(x + bend * (y / len) ** 2, base - y, P.grass[y / len > 0.86 ? 3 : y / len > 0.5 ? 2 : r() > 0.5 ? 1 : 0]); if (r() > 0.72 && len > 11) for (let y = 0; y < 8; y++) { const X = x + bend * ((len + y) / len) ** 2; g.set(X, base - len - y, name === 'night' ? '#6f7fd8' : '#4a56c8'); g.set(X + 1, base - len - y, y > 5 ? '#ffffff' : name === 'night' ? '#93a4f0' : '#7c8cf0'); if (y % 2) g.set(X - 1, base - len - y, name === 'night' ? '#4a58b0' : '#34409e'); } }
  out.front = g.canvas();
  /* slanting light, as a sparse pattern of pixels */
  g = new Grid(300, H); if (name !== 'night') for (let y = 34; y < 131; y++) for (let x = 0; x < 300; x++) { const a = (x - y * 0.62 + 400) / 34, k = noise(a, 0, 3); if (k > 0.58 && bay(x, y) < (k - 0.55) * 1.7) g.set(x, y, P.sun[1]); }
  out.rays = g.canvas(); out.P = P;
  return out;
}
/** A soft light, made of dots instead of blur. */
function dotGlow(r, col) { const g = new Grid(r * 2, r * 2); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const d = Math.hypot(x - r, y - r) / r; if (bay(x, y) < (1 - d) ** 1.6 * 0.8) g.set(x, y, col); } return g.canvas(); }

const PIX = { shell: '#a9746a', shellLit: '#dba886', shellDark: '#7a4a55', band: '#6b3f4e', skin: '#e2aa8f', skinDark: '#a86f68', tail: '#b98074', belly: '#f6d3b0', ear: '#f08a8a', nose: '#e8606e', cheek: '#f28c80', ink: '#2a1a35', white: '#ffffff', scarf: '#d9304c', scarfLit: '#ff6a5e', ghoul: '#7f5fd0', ghoulLit: '#b79af5', ghoulDark: '#5a3da6', mouth: '#2d1650', cone: '#ff7a2e', coneStripe: '#ffffff', fur: '#b98a5e', furDark: '#8a5f42', puff: '#fff4e2', iron: '#4a5068', ironLit: '#8d98b4', metal: '#7e97a8', metalLit: '#c6dbe2', metalDark: '#4d6274', horn: '#fff0cc' };
const ROUND = new Set(['shell', 'skin', 'skinDark', 'tail', 'ghoul', 'ghoulDark', 'fur', 'furDark', 'scarf', 'cone', 'metal', 'metalDark', 'iron']);
/** Turns a drawing into a sprite: exact pixels, light on one edge, a thick dark outline. */
function pixelSprite(parts, scale = 1, w = 100, h = 84, outline = '#231530', rim = 0.42) {
  const g = new Grid(w, h), ox = w / 2, oy = h - 6;
  for (const p of move(parts, ox, oy, scale)) {
    const col = PIX[p.role]; if (p.open) { g.line(p.pts, col, Math.max(1, Math.round((p.w || 1) / 1.15))); continue; }
    if (!ROUND.has(p.role)) { g.poly(p.pts, col); continue; }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const tones = [mixHex(col, '#ffe9b0', 0.34), mixHex(col, '#ffd9a0', 0.14), col, mixHex(col, '#5a2a78', 0.24), mixHex(col, '#40206a', 0.42)], cell = Math.max(2, Math.round(1.7 * scale));
    g.poly(p.pts, (x, y) => { const u = ((x - x0) / (x1 - x0 || 1)) * 2 - 1, v = ((y - y0) / (y1 - y0 || 1)) * 2 - 1, k = -(u * 0.42 + v * 0.9); let i = k > 0.62 ? 0 : k > 0.3 ? 1 : k > -0.34 ? 2 : k > -0.74 ? 3 : 4; if (p.role === 'shell' && (Math.floor(x / cell) + 2 * Math.floor(y / cell)) % 4 === 0) i = Math.max(0, i - 1); return tones[i]; });
  }
  const src = g.d.slice(), at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? src[y * w + x] : 0), ink = Grid.c(outline);
  const lite = (c, k, to) => { const m = (s, t) => Math.round(lerp((c >> s) & 255, t, k)); return ((255 << 24) | (m(16, to[2]) << 16) | (m(8, to[1]) << 8) | m(0, to[0])) >>> 0; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y);
    if (c) { if (!at(x - 1, y) || !at(x, y - 1)) g.d[y * w + x] = lite(c, rim, [255, 236, 170]); else if (!at(x + 1, y) || !at(x, y + 1)) g.d[y * w + x] = lite(c, 0.3, [50, 24, 84]); }
    else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) || (scale > 1.6 && (at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1)))) g.d[y * w + x] = ink;
  }
  return { c: g.canvas(), ox, oy };
}

const golden = {
  id: 'golden', pixel: true, w: VW, h: VH, set: {}, spr: {},
  init() { for (const n of ['gold', 'night', 'day']) this.set[n] = bakeGolden(n); for (const k in POSES) this.spr[k] = pixelSprite(POSES[k]()); this.lamp = dotGlow(34, '#ffd98a'); this.spark = rng(3); this.tmp = canvas(VW, VH); this.mask = [...Array(17)].map((_, i) => { const g = new Grid(4, 4); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (bay(x, y) < i / 16) g.set(x, y, '#000000'); return g.canvas(); }); },
  /** Which light, and how far it has changed into the next one. */
  light(time) { const order = ['gold', 'night', 'day'], n = Math.floor(time / LOOP) % 3, t = time % LOOP; return { now: order[n], next: order[(n + 1) % 3], k: span(t, LOOP - 1.6, LOOP) }; },
  frame(ctx, time, force) {
    const L = force ? { now: force, k: 0 } : this.light(time);
    this.scene(ctx, time, L.now);
    if (L.k > 0) { // change the light through a pattern of pixels, not a fade
      const x = this.tmp.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, VW, VH); this.scene(x, time, L.next);
      x.globalCompositeOperation = 'destination-in'; x.fillStyle = x.createPattern(this.mask[Math.round(L.k * 16)], 'repeat'); x.fillRect(0, 0, VW, VH);
      ctx.drawImage(this.tmp, 0, 0);
    }
  },
  scene(ctx, time, name) {
    const A = this.set[name], P = A.P, { s, out } = castAt(time), cam = camera(s), shake = s.hit ? Math.round(Math.sin(time * 90) * 2) : 0;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'source-over';
    const put = (img, f, y = -VY, dx = 0) => ctx.drawImage(img, Math.round(-cam * f + dx) + shake, y);
    ctx.fillStyle = P.water[0]; ctx.fillRect(0, 0, VW, VH);
    put(A.sky, 0.15); put(A.hills, 0.35); put(A.bank, 0.65);
    /* the creek mirrors whatever is above it */
    const wy = 144 - VY; for (let y = 0; y < 30; y++) { const sh = Math.round(Math.sin(y * 0.9 + time * 2.6) * (0.6 + y * 0.09)); ctx.drawImage(ctx.canvas, 0, Math.max(0, wy - 1 - Math.round(y * 2.1)), VW, 1, sh, wy + y, VW, 1); }
    ctx.globalAlpha = 0.42; ctx.fillStyle = P.water[0]; ctx.fillRect(0, wy, VW, 40); ctx.globalAlpha = 1;
    const sunX = P.sunAt[0] - cam * 0.15; for (let i = 0; i < 46; i++) { const y = hash(i, 2, 1) * 28, near = hash(i, 4, 1), x = i % 3 ? sunX + (near - 0.5) * (14 + y * 2.4) : near * VW, on = Math.sin(time * (2 + near * 3) + i * 2.3); if (on > 0.25) { ctx.fillStyle = i % 3 ? P.glint : P.water[2]; ctx.fillRect(Math.round(x), Math.round(wy + 1 + y), 2 + Math.round(on * 4), 1); } }
    ctx.globalAlpha = 0.34 + Math.sin(time * 0.7) * 0.12; put(A.rays, 0.5); ctx.globalAlpha = 1;
    put(A.bridge, 1);
    for (let y = 0; y < 12; y++) ctx.drawImage(ctx.canvas, 0, 168 - VY - 1 - y, VW, 1, Math.round(Math.sin(y + time * 3) * 1.4), 168 - VY + y, VW, 1);
    ctx.globalAlpha = 0.5; ctx.fillStyle = P.water[0]; ctx.fillRect(0, 168 - VY, VW, 12); ctx.globalAlpha = 1;
    /* cast */
    for (const o of out) {
      const sp = this.spr[o.pose], x = Math.round(o.x - cam) + shake, y = Math.round(o.y - VY);
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#1a1030'; const sw = 13 + (o.shadow || 0) * 0.12; ctx.fillRect(x - sw, GROUND - VY + 0, sw * 2, 2); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(x, y); ctx.scale(o.flip ? -o.sx : o.sx, o.sy); ctx.drawImage(sp.c, -sp.ox, -sp.oy); ctx.restore();
    }
    if (P.tint) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#9fa8e6'; ctx.fillRect(0, 78 - 40, VW, 53); ctx.globalCompositeOperation = 'source-over'; }
    if (name !== 'day') for (const lx of [104, 214, 324]) { const x = Math.round(lx - cam) + shake, y = 82 - VY, flick = 0.9 + Math.sin(time * 7 + lx) * 0.05; ctx.globalAlpha = (name === 'night' ? 0.62 : 0.26) * flick; ctx.drawImage(this.lamp, x - 33, y + 5 - 34); ctx.globalAlpha = 1; ctx.fillStyle = '#ffdf8a'; ctx.fillRect(x - 2, y, 3, 9); ctx.fillRect(x + 2, y, 3, 9); ctx.fillStyle = '#fffbe0'; ctx.fillRect(x - 1, y + 3, 2, 5); ctx.fillRect(x + 2, y + 3, 2, 5); }
    /* the poof: a ring, stars and leaves */
    if (s.poof) { const k = s.poof.k, px = s.poof.x - cam, py = GROUND + s.poof.y - VY; for (let i = 0; i < 26; i++) { const a = hash(i, 1, 9) * 6.28, v = 14 + hash(i, 2, 9) * 38, d = v * (1 - (1 - k) ** 3), x = Math.round(px + Math.cos(a) * d), y = Math.round(py + Math.sin(a) * d * 0.8 + k * k * 22); if (k > 0.55 + hash(i, 5, 9) * 0.45) continue; const c = ['#ffffff', '#ffe27a', '#b79af5', '#7f5fd0', '#ff7a2e'][i % 5]; ctx.fillStyle = c; const q = k < 0.35 ? 3 : 2; ctx.fillRect(x, y, q, q); if (i % 5 < 2 && k < 0.5) { ctx.fillRect(x - 2, y + 1, 7, 1); ctx.fillRect(x + 1, y - 2, 1, 7); } } if (k < 0.16) { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.28, d = 10 + k * 150; ctx.fillRect(Math.round(px + Math.cos(a) * d), Math.round(py + Math.sin(a) * d * 0.7), 2, 2); } } }
    if (s.open > 0 && s.t < 7) for (let i = 0; i < 7; i++) { const k = (time * 0.8 + i / 7) % 1; ctx.fillStyle = '#ff6a7e'; const x = Math.round(222 - cam + Math.sin(i * 5) * 22), y = Math.round(GROUND - VY - 26 - k * 30); if (k < 0.8) { ctx.fillRect(x, y, 2, 2); ctx.fillRect(x + 3, y, 2, 2); ctx.fillRect(x, y + 1, 5, 2); ctx.fillRect(x + 1, y + 3, 3, 1); ctx.fillRect(x + 2, y + 4, 1, 1); } }
    put(A.trunk, 1.35, -VY, -58); A.oak.forEach((c, i) => put(c, 1.35, -VY + Math.round(Math.sin(time * 1.1 + i) * 0.7), -58 + Math.round(Math.sin(time * 0.9 + i * 1.7) * 1.3)));
    ctx.drawImage(A.front, Math.round(-cam * 1.5) + shake + Math.round(Math.sin(time * 1.4) * 0.8), VH - 38);
    for (let i = 0; i < 22; i++) { const x = (hash(i, 1, 4) * 300 + time * (3 + hash(i, 2, 4) * 6) - cam * 1.2 + 600) % 260 - 10, y = 34 + hash(i, 3, 4) * 86 + Math.sin(time * 0.9 + i * 2) * 6, on = Math.sin(time * 2 + i * 1.9); if (on > -0.2) { ctx.fillStyle = P.fly; ctx.fillRect(Math.round(x), Math.round(y), name === 'night' && on > 0.6 ? 2 : 1, name === 'night' && on > 0.6 ? 2 : 1); } }
    ctx.restore();
  },
};
