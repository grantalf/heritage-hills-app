/* Contender 2: PAPER CREEK. A cut-paper theater. Every layer is a sheet of colored paper
   with real grain, a cut edge and a shadow on the sheet behind it. The cast are jointed puppets. */
'use strict';
const PS = 3; // drawn at three times the size, so edges stay clean
const PAPER = { shell: '#b97f68', shellLit: '#d9a283', shellDark: '#96604f', band: '#7d4c42', skin: '#ecbfa0', skinDark: '#cf9a80', tail: '#cf9a80', belly: '#f8e0c4', ear: '#ef9d94', nose: '#e06a6a', cheek: '#f2a193', ink: '#3a2a35', white: '#fffaf0', scarf: '#d8433f', scarfLit: '#ee7a62', ghoul: '#7a6bc4', ghoulLit: '#a397e2', ghoulDark: '#5c4fa3', mouth: '#33285c', cone: '#f08336', coneStripe: '#fffaf0', fur: '#b98d62', furDark: '#94704c', puff: '#fffaf0', iron: '#4d5a66', ironLit: '#7e8d99', metal: '#8fa9b3', metalLit: '#c2d5da', metalDark: '#66808c', horn: '#fbf0d4' };
let grainTile;
function grain() {
  if (grainTile) return grainTile; const n = 256, c = canvas(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), r = rng(12), v = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) v[i] = r();
  for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) { const a = (v[y * n + q] + v[((y + 1) % n) * n + q] + v[y * n + ((q + 1) % n)]) / 3, big = noise(q / 21, y / 21, 6) * 0.35, f = clamp(0.5 + (a - 0.5) * 1.5 + big - 0.17), i = (y * n + q) * 4; const dark = f < 0.5; im.data[i] = im.data[i + 1] = im.data[i + 2] = dark ? 40 : 255; im.data[i + 3] = Math.abs(f - 0.5) * (dark ? 105 : 120); }
  x.putImageData(im, 0, 0);
  x.globalAlpha = 0.16; for (let i = 0; i < 90; i++) { x.strokeStyle = i % 2 ? '#fff' : '#402a20'; x.lineWidth = 0.7; x.beginPath(); const a = r() * n, b = r() * n; x.moveTo(a, b); x.quadraticCurveTo(a + r() * 14 - 7, b + r() * 14 - 7, a + r() * 26 - 13, b + r() * 26 - 13); x.stroke(); }
  return (grainTile = c);
}
/** One piece of paper: shadow, color, grain, and a pale cut edge along the top. */
function sheet(ctx, pts, color, { lift = 3, edge = 0.55, open = false, w = 1 } = {}) {
  ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(40,24,34,.42)'; ctx.shadowBlur = lift * 1.5 * PS / 3; ctx.shadowOffsetX = lift * 0.55 * PS / 3; ctx.shadowOffsetY = lift * PS / 3;
  trace(ctx, pts, !open); if (open) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); ctx.restore(); return; }
  ctx.fillStyle = color; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.clip();
  ctx.save(); ctx.scale(1 / PS, 1 / PS); ctx.fillStyle = ctx.createPattern(grain(), 'repeat'); ctx.globalAlpha = 0.6; const m = ctx.getTransform(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.setTransform(m); ctx.restore();
  if (edge) { ctx.globalAlpha = edge; ctx.strokeStyle = '#fff6e6'; ctx.lineWidth = 0.9; ctx.translate(0.15, 0.3); trace(ctx, pts); ctx.stroke(); }
  ctx.restore();
}
/** Hand-cut: small flat facets, like scissors make. */
const snip = (pts, seed, amt = 0.7) => { const r = rng(seed); return pts.filter((_, i) => i % 2 === 0).map(([x, y]) => [x + (r() - 0.5) * amt, y + (r() - 0.5) * amt]); };
function paperTree(ctx, x, y, s, cols, seed) {
  const r = rng(seed); sheet(ctx, [[x - 2.4 * s, y], [x - 1.2 * s, y - 17 * s], [x + 1.2 * s, y - 17 * s], [x + 2.6 * s, y]], '#7a5545', { lift: 1.5 });
  for (let k = 0; k < 3; k++) { const n = 11, rad = (15 - k * 4) * s, cy = y - (20 + k * 5) * s, pts = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 6.283, q = rad * (i % 2 ? 0.86 : 1.06) * (0.94 + r() * 0.12); pts.push([x + Math.cos(a) * q * 1.12, cy + Math.sin(a) * q * 0.86]); } sheet(ctx, smooth(pts, 2), cols[k], { lift: 2.4 - k * 0.4 }); }
}
/** `top` skips the part of a layer that is never on screen. */
function layer(w, h, draw, top = 0) { const c = canvas(Math.ceil(w * PS), Math.ceil((h - top) * PS)), x = c.getContext('2d'); x.scale(PS, PS); x.translate(0, -top); draw(x); c.top = top; return c; }
const down = (pts, y = H + 20) => [...pts, [pts[pts.length - 1][0], y], [pts[0][0], y]];

const paper = {
  id: 'paper', w: VW * PS, h: VH * PS, spr: {}, L: [],
  init() {
    this.L = [
      { f: 0.1, c: layer(300, H, (x) => { const g = x.createLinearGradient(0, 38, 0, 120); g.addColorStop(0, '#f7c9a0'); g.addColorStop(1, '#fbe6c4'); x.fillStyle = g; x.fillRect(0, 0, 300, H); sheet(x, [[-9, -9], [309, -9], [309, H + 9], [-9, H + 9]], '#f9d8b0', { lift: 0, edge: 0 });
        for (let i = 5; i > 0; i--) sheet(x, snip(oval(92, 78, 9 + i * 11, 9 + i * 11, 0, 60), i, 0.9), ['#fff3cf', '#ffe3a6', '#ffd58c', '#fcc67c', '#f9bd80'][i - 1], { lift: 2 }); sheet(x, oval(92, 78, 13, 13, 0, 40), '#ef6f4c', { lift: 3 }); }, 36) },
      { f: 0.2, bob: 1, c: layer(330, 124, (x) => { for (const [a, b, s, q] of [[40, 56, 1, 1], [196, 50, 1.25, 2], [282, 66, 0.9, 3], [130, 104, 0.7, 4]]) for (let k = 0; k < 2; k++) sheet(x, smooth([[a - 26 * s, b + 6 * s], [a - 17 * s, b - 4 * s], [a - 5 * s, b - 11 * s + k * 5], [a + 10 * s, b - 7 * s + k * 3], [a + 25 * s, b + 1 * s], [a + 31 * s, b + 7 * s]].map(([u, v]) => [u + k * 9, v + k * 4])), k ? '#fff7e8' : '#fbe9d6', { lift: 3 }); }, 28) },
      { f: 0.35, c: layer(340, 150, (x) => { sheet(x, down(snip(curve([[-10, 96], [40, 82], [90, 92], [150, 78], [215, 90], [280, 76], [350, 88]], 6), 1, 1)), '#a9b8c4', { lift: 4 }); sheet(x, down(snip(curve([[-10, 106], [60, 96], [120, 106], [180, 95], [250, 105], [350, 96]], 6), 2, 1)), '#7fa39d', { lift: 4 }); }, 68) },
      { f: 0.6, c: layer(360, 156, (x) => { const r = rng(5); for (let i = 0; i < 13; i++) paperTree(x, 4 + i * 29 + r() * 8, 126, 0.95 + r() * 0.4, [['#4f7f5b', '#6a9a62', '#8db56b'], ['#3f7267', '#5a8f78', '#7fae8a'], ['#a9893f', '#c9a64c', '#e2c667']][i % 5 === 3 ? 2 : i % 2], i); sheet(x, down(snip(curve([[-10, 124], [80, 119], [170, 124], [260, 118], [370, 123]], 6), 4, 1)), '#5d8a5a', { lift: 3 }); }, 74) },
    ];
    this.water = [0, 1, 2, 3].map((k) => layer(420, 46, (x) => { const pts = []; for (let i = 0; i <= 30; i++) pts.push([i * 14 - 8, 8 + (i % 2 ? 3 : 0)]); sheet(x, down(curve(pts, 5), 60), ['#5f9fa8', '#4b8c9b', '#3b788b', '#2f667b'][k], { lift: 3 }); }));
    this.bridge = layer(390, H, (x) => {
      const top = [[-9, 121], [399, 121]], arch = (cx, rad) => curve([[cx + rad, 176], [cx + rad * 0.92, 156], [cx + rad * 0.55, 146], [cx, 142.5], [cx - rad * 0.55, 146], [cx - rad * 0.92, 156], [cx - rad, 176]], 6);
      sheet(x, [[-9, 120], [399, 120], [399, 136], [-9, 136]], '#cbb48f', { lift: 3 }); for (let i = 0; i < 25; i++) sheet(x, [[i * 16 - 6, 123.5], [i * 16 + 6, 123], [i * 16 + 6, 129], [i * 16 - 6, 129.4]], ['#dcc7a2', '#d3bc95', '#e4d2b0'][i % 3], { lift: 0.8 });
      const body = [[-9, 131], [399, 131], [399, 178]]; for (const [cx, rad] of [[376, 30], [268, 36], [160, 42], [52, 36]]) body.push(...arch(cx, rad)); body.push([-9, 178]); sheet(x, body, '#e6d3ae', { lift: 5 });
      const r = rng(3); for (let i = 0; i < 70; i++) { const a = r() * 390, b = 138 + r() * 28, w = 6 + r() * 6; if (PLACE.arches.concat([[376, 28]]).some(([cx, rad]) => ((a - cx) / (rad + 12)) ** 2 + ((b - 176) / 40) ** 2 < 1)) continue; sheet(x, [[a - w / 2, b - 2], [a + w / 2, b - 2.3], [a + w / 2, b + 2], [a - w / 2, b + 1.7]], ['#d8c197', '#f0dfbe', '#cfb68b'][i % 3], { lift: 0.8 }); }
      sheet(x, [[-9, 130], [399, 130], [399, 134.5], [-9, 134.5]], '#fbeed2', { lift: 2 }); void top;
    }, 114);
    this.oak = layer(300, H + 8, (x) => { sheet(x, smooth([[146, 230], [156, 130], [150, 88], [120, 66], [86, 60], [88, 55], [126, 58], [158, 72], [166, 40], [174, 40], [176, 84], [186, 130], [200, 230]]), '#6b473c', { lift: 5 }); const r = rng(9); for (let i = 0; i < 26; i++) { const a = 70 + r() * 190, b = 38 + r() * 26 * (0.5 + (a - 70) / 190), n = 10, q = 13 + r() * 9, pts = []; for (let k = 0; k < n * 2; k++) { const t = (k / (n * 2)) * 6.283, z = q * (k % 2 ? 0.82 : 1.08); pts.push([a + Math.cos(t) * z * 1.15, b + Math.sin(t) * z * 0.8]); } sheet(x, smooth(pts, 2), ['#2f5f4b', '#3e7553', '#568c58', '#78a55d'][Math.floor((i / 26) * 4)], { lift: 4 }); } }, 34);
    this.front = layer(430, 70, (x) => { x.translate(0, 18); const r = rng(21); for (let i = 0; i < 70; i++) { const a = r() * 430, l = 14 + r() * 24, b = (r() - 0.5) * 12; sheet(x, smooth([[a - 2, 58], [a - 1.6 + b * 0.4, 52 - l * 0.5], [a + b, 52 - l], [a + 1.6 + b * 0.4, 52 - l * 0.5], [a + 2.4, 58]], 3), ['#2f6b52', '#43845a', '#6aa35c'][i % 3], { lift: 2 }); if (i % 6 === 0) for (let k = 0; k < 6; k++) for (const q of [-1, 1]) sheet(x, oval(a + b + q * (3.4 - k * 0.45), 52 - l - k * 3.4, 2.5 - k * 0.24, 1.9, 0, 8), k > 4 ? '#fffaf0' : k % 2 ? '#4a5cc0' : '#6377d8', { lift: 0.9 }); } });
    for (const k in POSES) this.spr[k] = paperSprite(POSES[k]());
  },
  frame(ctx, time, lean) {
    const { s, out } = castAt(time), sway = lean === undefined ? Math.sin(time * 0.5) * 2.2 : lean, cam = camera(s) + sway, shake = s.hit ? Math.sin(time * 90) * 1.6 : 0;
    ctx.save(); ctx.setTransform(PS, 0, 0, PS, 0, 0); const put = (c, x, y) => ctx.drawImage(c, x + shake, y + c.top, c.width / PS, c.height / PS);
    for (const l of this.L) put(l.c, -cam * l.f - 4 + (l.bob ? Math.sin(time * 0.4) * 5 : 0), -VY);
    this.water.forEach((c, k) => put(c, -cam * (0.7 + k * 0.05) - 24 + Math.sin(time * 1.1 + k * 1.6) * 6, 98 + k * 8.5 + Math.sin(time * 1.5 + k) * 0.8));
    put(this.bridge, -cam - 4, -VY);
    for (const o of out) { // step the puppets at 12 pictures a second, like stop motion
      const sp = this.spr[o.pose]; ctx.save(); ctx.translate(o.x - cam + shake, o.y - VY + 0.6); ctx.rotate(Math.sin(Math.floor(time * 12) * 2.4) * 0.012); ctx.scale(o.flip ? -o.sx : o.sx, o.sy); ctx.drawImage(sp.c, -sp.ox, -sp.oy, sp.c.width / PS, sp.c.height / PS); ctx.restore();
    }
    if (s.poof) { const k = s.poof.k, px = s.poof.x - cam, py = GROUND + s.poof.y - VY; for (let i = 0; i < 24; i++) { const a = hash(i, 1, 9) * 6.28, d = (16 + hash(i, 2, 9) * 46) * (1 - (1 - k) ** 3), z = (1 - k) * (2 + hash(i, 6, 9) * 3.4); if (z < 0.4) continue; const x = px + Math.cos(a) * d, y = py + Math.sin(a) * d * 0.8 + k * k * 34, t = k * 9 + i; sheet(ctx, i % 3 ? [[-z, -z * 0.6], [z, -z * 0.7], [z * 0.9, z * 0.6], [-z, z * 0.7]].map(([u, v]) => [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]) : star(x, y, z * 1.7, t), ['#ffd35c', '#7a6bc4', '#ee7a62', '#fffaf0', '#a397e2'][i % 5], { lift: 1.6 }); } }
    if (s.open > 0 && s.t < 7) for (let i = 0; i < 5; i++) { const k = (time * 0.6 + i / 5) % 1; ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; sheet(ctx, heart(228 - cam + Math.sin(i * 5) * 20, GROUND - VY - 30 - k * 30, 3.4), '#e2504f', { lift: 1.5 }); ctx.globalAlpha = 1; }
    put(this.oak, 175 - cam * 1.35 + Math.sin(time * 0.8) * 0.8, -VY - 6);
    put(this.front, -cam * 1.6 - 6, VH - 58);
    const v = ctx.createRadialGradient(120, 60, 60, 120, 66, 160); v.addColorStop(0, 'rgba(60,20,30,0)'); v.addColorStop(1, 'rgba(60,20,40,.34)'); ctx.fillStyle = v; ctx.fillRect(0, 0, VW, VH);
    ctx.restore();
  },
};
const star = (x, y, r, a = 0) => Array.from({ length: 10 }, (_, i) => { const t = a + (i / 10) * 6.283, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(t) * q, y + Math.sin(t) * q]; });
const heart = (x, y, r) => Array.from({ length: 22 }, (_, i) => { const t = (i / 22) * 6.283; return [x + (r * 16 * Math.sin(t) ** 3) / 16, y - (r * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 16]; });
function paperSprite(parts, scale = 1) {
  const { w, h, ox, oy } = fit(parts, scale), small = new Set(['ink', 'white', 'cheek', 'nose', 'mouth', 'coneStripe', 'ironLit']);
  return { ox, oy, c: layer(w, h, (x) => { for (const p of move(parts, ox, oy, scale)) sheet(x, p.pts, PAPER[p.role], p.open ? { open: true, w: p.w, lift: p.role === 'band' ? 0 : 0.8 } : { lift: (small.has(p.role) ? 0.4 : /Lit|Dark|belly|ear/.test(p.role) ? 0.9 : 1.8) * Math.sqrt(scale), edge: small.has(p.role) ? 0 : 0.5 }); }) };
}
