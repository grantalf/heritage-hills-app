/* Contender 4: GIG POSTER. Printed like a concert poster: three inks on colored paper,
   dots for shade, and the plates never line up quite right. Swap the inks and it is a new world. */
'use strict';
const SETS = [
  { name: 'Hot night', paper: '#ffe3a8', a: '#ff4b33', b: '#17a2a4', k: '#1c1638' },
  { name: 'Moon tower', paper: '#c9e9ff', a: '#ff5fa0', b: '#3347d6', k: '#15123a' },
  { name: 'Creek', paper: '#ffd84a', a: '#ff6a1f', b: '#12a06c', k: '#1a1a2e' },
];
const T = (a = 0, b = 0, k = 0) => ({ a, b, k });
const PRINT = { shell: T(0.55, 0.3), shellLit: T(0.25), shellDark: T(0.9, 0.55), band: T(0, 0, 1), skin: T(0.22), skinDark: T(0.55, 0.2), tail: T(0.5), belly: T(), ear: T(0.8), nose: T(1), cheek: T(0.8), ink: T(0, 0, 1), white: T(), scarf: T(1), scarfLit: T(0.35), ghoul: T(0.5, 1), ghoulLit: T(0, 0.6), ghoulDark: T(0.75, 1), mouth: T(0, 0, 1), cone: T(1), coneStripe: T(), fur: T(0.35, 0.15), furDark: T(0.7, 0.35), puff: T(), iron: T(0, 0, 1), ironLit: T(), metal: T(0, 0.45), metalLit: T(), metalDark: T(0.15, 0.85), horn: T() };
const DOTS = {};
function dots(d) { // a printer's dot pattern
  const n = Math.round(d * 20); if (!DOTS[n]) { const s = 8, c = canvas(s, s), x = c.getContext('2d'); if (d < 0.62) { const r = Math.sqrt((d * s * s) / 2 / Math.PI); for (const [a, b] of [[0, 0], [s, 0], [0, s], [s, s], [s / 2, s / 2]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } } else { x.fillRect(0, 0, s, s); x.globalCompositeOperation = 'destination-out'; const r = Math.sqrt(((1 - d) * s * s) / 2 / Math.PI); for (const [a, b] of [[s / 2, 0], [s / 2, s], [0, s / 2], [s, s / 2]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } } DOTS[n] = c; } return DOTS[n]; }
/** One printed thing: a shape to knock out of what is behind it, and a plate for each ink. */
function plates(w, h, draw, top = 0) {
  const make = () => { const c = canvas(Math.ceil(w * PS), Math.ceil((h - top) * PS)), x = c.getContext('2d'); x.scale(PS, PS); x.translate(0, -top); return { c, x }; }, S = make(), pl = { a: make(), b: make(), k: make() };
  const fill = (x, pts, d) => { x.save(); trace(x, pts); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fill(); x.globalCompositeOperation = 'source-over'; if (d >= 0.97) x.fill(); else if (d > 0.02) { x.clip(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(dots(d), 'repeat'); x.fillRect(0, 0, x.canvas.width, x.canvas.height); } x.restore(); };
  const api = {
    shape(pts, tone, back = true) { if (back) { trace(S.x, pts); S.x.fill(); } for (const p of ['a', 'b', 'k']) fill(pl[p].x, pts, tone[p]); },
    line(pts, w = 1.6, plate = 'k', closed = false) { const x = pl[plate].x; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; trace(x, pts, closed); x.stroke(); if (plate === 'k') { S.x.lineWidth = w; S.x.lineCap = S.x.lineJoin = 'round'; trace(S.x, pts, closed); S.x.stroke(); } },
    heavy(pts, w) { const x = pl.k.x; for (const q of ['a', 'b']) { const z = pl[q].x; z.save(); z.globalCompositeOperation = 'destination-out'; z.lineWidth = w; z.lineJoin = 'round'; trace(z, pts); z.stroke(); z.restore(); } x.lineWidth = w; x.lineJoin = 'round'; trace(x, pts); x.stroke(); S.x.lineWidth = w; S.x.lineJoin = 'round'; trace(S.x, pts); S.x.stroke(); S.x.fill(); },
  };
  draw(api); return { w, h: h - top, top, s: S.c, a: pl.a.c, b: pl.b.c, k: pl.k.c };
}
function posterSprite(parts, scale = 1) { const { w, h, ox, oy } = fit(parts, scale); return { ox, oy, ...plates(w, h, (P) => { const q = move(parts, ox, oy, scale); q.forEach((p) => { if (!p.open) P.heavy(p.pts, 3.6 * Math.sqrt(scale)); }); q.forEach((p) => { if (p.open) return P.line(p.pts, p.role === 'iron' ? 2.4 : 1.5 * Math.sqrt(scale)); P.shape(p.pts, PRINT[p.role]); if (/^(shell|skin|ghoul|fur|cone|scarf|tail|ghoulDark|skinDark|metal|metalDark|horn|white)$/.test(p.role)) P.line(p.pts, 0.9 * Math.sqrt(scale), 'k', true); }); }) }; }
const zig = (x, y, r, n, seed) => { const q = rng(seed); return Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * 6.283, z = r * (i % 2 ? 0.8 : 1.08) * (0.95 + q() * 0.1); return [x + Math.cos(a) * z * 1.12, y + Math.sin(a) * z * 0.86]; }); };

const poster = {
  id: 'poster', w: VW * PS, h: VH * PS, spr: {}, SETS,
  init() {
    this.sun = plates(120, 120, (P) => { P.shape(oval(60, 60, 34, 34, 0, 50), T(1)); P.shape(oval(60, 60, 24, 24, 0, 50), T(0.35)); P.line(oval(60, 60, 34, 34, 0, 50), 2, 'k', true); });
    this.hills = plates(340, 146, (P) => { const A = down(curve([[-10, 96], [40, 80], [95, 92], [150, 74], [215, 90], [280, 72], [350, 88]], 8)), B = down(curve([[-10, 110], [60, 97], [130, 109], [190, 94], [260, 108], [350, 96]], 8)); P.shape(A, T(0, 0.35)); P.line(A, 1.4); P.shape(B, T(0.2, 0.75)); P.line(B, 1.6);
      const x = 70; for (const k of [-1, 1]) P.line([[x + k * 1.5, 38], [x + k * 5, 112]], 1.3); for (let i = 0; i < 10; i++) { const y = 42 + i * 7, w = 1.6 + (i / 10) * 3.2; P.line([[x - w, y], [x + w * 1.1, y + 7]], 0.8); P.line([[x + w, y], [x - w * 1.1, y + 7]], 0.8); } P.line([[x - 7, 39], [x + 7, 39]], 1.6); for (const k of [-6, -2, 2, 6]) P.shape(oval(x + k, 36.5, 2, 2), T()); }, 32);
    this.bank = plates(360, 152, (P) => { const r = rng(15); for (let i = 0; i < 14; i++) { const a = 2 + i * 27 + r() * 8, b = 108 - r() * 7, z = 12 + r() * 6; P.shape([[a - 2, 128], [a - 1.4, b], [a + 1.4, b], [a + 2, 128]], T(0, 0, 1)); P.heavy(zig(a, b, z, 10, i), 2.6); P.shape(zig(a, b, z, 10, i), i % 4 === 2 ? T(0.9) : T(0, 0.95)); P.shape(zig(a - z * 0.22, b - z * 0.22, z * 0.55, 8, i + 4), i % 4 === 2 ? T(0.4) : T(0, 0.4)); } P.shape(down([[-10, 123], [370, 123]]), T(0, 0, 1)); }, 78);
    this.water = plates(420, 60, (P) => { P.shape([[0, 0], [420, 0], [420, 60], [0, 60]], T(0, 1)); for (let i = 0; i < 40; i++) { const a = hash(i, 1, 2) * 420, b = 5 + Math.floor(hash(i, 2, 2) * 6) * 7, l = 12 + hash(i, 3, 2) * 24; P.shape(smooth([[a, b], [a + l / 2, b - 1.7], [a + l, b], [a + l / 2, b + 1.7]], 3), i % 3 ? T() : T(0.9), false); } });
    const arch = (cx, rad) => curve([[cx + rad, 180], [cx + rad * 0.94, 158], [cx + rad * 0.56, 147], [cx, 143.5], [cx - rad * 0.56, 147], [cx - rad * 0.94, 158], [cx - rad, 180]], 6);
    this.bridge = plates(390, H, (P) => { const body = [[-9, 121], [399, 121], [399, 180]]; for (const [a, b] of [[376, 30], [268, 35], [160, 41], [52, 35]]) body.push(...arch(a, b)); body.push([-9, 180]); P.heavy(body, 2.4); P.shape(body, T(0.22)); P.shape([[-9, 134], [399, 134], [399, 141], [-9, 141]], T(0.62, 0.2), false); P.shape([[-9, 131], [399, 131], [399, 134], [-9, 134]], T(), false); P.line([[-9, 131], [399, 131]], 1.8); P.line([[-9, 134.4], [399, 134.4]], 0.9); for (let i = 0; i < 27; i++) P.line([[i * 15, 121], [i * 15, 131]], 0.9); for (const [a, b] of [[376, 30], [268, 35], [160, 41], [52, 35]]) { P.line(arch(a, b), 2.4); P.line(arch(a, b + 5).map(([u, v]) => [u, v - 4]), 1); } }, 114);
    this.oak = plates(300, H + 6, (P) => { const t = smooth([[142, 230], [154, 130], [148, 90], [120, 68], [84, 60], [86, 55], [126, 58], [158, 72], [166, 40], [175, 40], [177, 84], [188, 130], [204, 230]]); P.shape(t, T(0, 0, 1)); for (let i = 0; i < 9; i++) P.line(curve([[158 + i * 1.2, 96 + i * 12], [160 + i, 104 + i * 12], [157 + i, 112 + i * 12]], 5), 1.1, 'a'); const r = rng(9); for (let i = 0; i < 22; i++) { const a = 64 + r() * 200, b = 38 + r() * 24 * (0.5 + (a - 64) / 200), z = 14 + r() * 8; P.heavy(zig(a, b, z, 11, i), 2.4); P.shape(zig(a, b, z, 11, i), i % 3 ? T(0, 1) : T(0.3, 1)); P.shape(zig(a - z * 0.2, b - z * 0.22, z * 0.5, 9, i + 8), T(0, 0.45), false); } }, 34);
    this.front = plates(430, 74, (P) => { const r = rng(21); for (let i = 0; i < 60; i++) { const a = r() * 430, l = 14 + r() * 24, b = (r() - 0.5) * 14; P.shape(smooth([[a - 3, 78], [a - 1.4 + b * 0.4, 70 - l * 0.5], [a + b, 70 - l], [a + 1.8 + b * 0.4, 70 - l * 0.5], [a + 3.4, 78]], 3), i % 4 ? T(0, 0, 1) : T(0, 1)); if (i % 6 === 0) { for (let k = 0; k < 6; k++) P.heavy(oval(a + b, 68 - l - k * 3.6, 4.6 - k * 0.6, 2.4), 1.8); for (let k = 0; k < 6; k++) P.shape(oval(a + b, 68 - l - k * 3.6, 4.6 - k * 0.6, 2.2), k > 4 ? T() : T(k % 2 ? 0.55 : 0.9, 0.6)); } } });
    for (const k in POSES) this.spr[k] = posterSprite(POSES[k]());
    this.bat = plates(24, 14, (P) => P.shape(smooth([[12, 8], [9, 5], [3, 3], [5, 7], [4, 10], [8, 9], [12, 12], [16, 9], [20, 10], [19, 7], [21, 3], [15, 5]], 3), T(0, 0, 1)));
    this.pl = ['a', 'b', 'k'].map(() => canvas(this.w, this.h)); this.pap = layer(VW, VH, (x) => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(grain(), 'repeat'); x.globalAlpha = 0.4; x.fillRect(0, 0, VW * PS, VH * PS); });
  },
  frame(ctx, time, setAt) {
    const { s, out } = castAt(time), cam = camera(s), n = Math.floor(time / LOOP), C = SETS[(setAt === undefined ? n : setAt) % 3], shake = s.hit ? Math.sin(time * 90) * 2.4 : 0, step = Math.floor(time * 8), jit = (i) => (hash(step, i, 3) - 0.5) * 0.5, items = [];
    const add = (p, x, y, o) => items.push({ p, x: x + shake, y, ...o });
    add(this.sun, 28 - cam * 0.15, -4); add(this.hills, -cam * 0.35 - 4, -VY); add(this.bank, -cam * 0.65 - 4, -VY); add(this.water, -cam * 0.85 - 12 + Math.sin(time * 1.2) * 3, 101); add(this.bridge, -cam - 4, -VY);
    for (let i = 0; i < 12; i++) { const k = (time * 0.07 + i / 12) % 1; add(this.bat, 250 - k * 300 - cam * 0.4 + Math.sin(i * 9) * 12, 62 - k * 50 + Math.sin(time * 3 + i * 2) * 4 + (i % 4) * 5, { sx: 0.55 + (i % 3) * 0.2, sy: (0.55 + (i % 3) * 0.2) * (0.5 + Math.abs(Math.sin(time * 11 + i))) }); }
    for (const o of out) add(this.spr[o.pose], o.x - cam, o.y - VY + 0.6, { ox: this.spr[o.pose].ox, oy: this.spr[o.pose].oy, sx: o.flip ? -o.sx : o.sx, sy: o.sy });
    const over = [[this.oak, 175 - cam * 1.35, -VY - 4], [this.front, -cam * 1.6 - 6, VH - 62]];
    ['a', 'b', 'k'].forEach((p, i) => {
      const c = this.pl[i], x = c.getContext('2d'); x.setTransform(PS, 0, 0, PS, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, VW, VH);
      if (p === 'a') { x.fillStyle = '#000'; for (let q = 0; q < 14; q++) { const a = (q / 14) * 6.283 + time * 0.05, u = 88 - cam * 0.15, v = 56; x.beginPath(); x.moveTo(u, v); x.lineTo(u + Math.cos(a) * 330, v + Math.sin(a) * 330); x.lineTo(u + Math.cos(a + 0.21) * 330, v + Math.sin(a + 0.21) * 330); x.save(); x.clip(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(dots(0.3), 'repeat'); x.fillRect(0, 0, c.width, c.height); x.restore(); } }
      const stamp = (it) => { x.save(); x.translate(it.x, it.y); x.scale(it.sx || 1, it.sy || 1); for (const [img, op] of [[it.p.s, 'destination-out'], [it.p[p], 'source-over']]) { x.globalCompositeOperation = op; x.drawImage(img, -(it.ox || 0), (it.p.top || 0) - (it.oy || 0), it.p.w, it.p.h); } x.restore(); };
      items.forEach(stamp);
      if (s.poof) { const k = s.poof.k, px = s.poof.x - cam, py = GROUND + s.poof.y - VY, R = 40 + 30 * (1 - (1 - k) ** 3); if (k < 0.6) { const b = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * 6.283 + 0.1, q = i % 2 ? R * 0.62 : R; return [px + Math.cos(a) * q, py + Math.sin(a) * q * 0.85]; }), b2 = b.map(([u, v]) => [lerp(px, u, 0.8), lerp(py, v, 0.8)]); x.globalCompositeOperation = 'destination-out'; trace(x, b); x.fill(); x.globalCompositeOperation = 'source-over'; if (p === 'a') { trace(x, b); x.fill(); x.globalCompositeOperation = 'destination-out'; trace(x, b2); x.fill(); x.globalCompositeOperation = 'source-over'; } if (p === 'k') { x.lineWidth = 2.6; trace(x, b); x.stroke(); x.font = `900 ${Math.round(15 + Math.min(1, k * 8) * 3)}px "Bowlby One", Impact, sans-serif`; x.textAlign = 'center'; x.fillText('BONK!', px, py + 7); } } }
      if (s.open > 0 && s.t < 7) for (let i = 0; i < 5; i++) { const k = (time * 0.6 + i / 5) % 1, q = heart(232 - cam + Math.sin(i * 5) * 22, GROUND - VY - 30 - k * 32, 4.2 * Math.min(1, (1 - k) * 4)); x.globalCompositeOperation = p === 'a' ? 'source-over' : 'destination-out'; trace(x, q); x.fill(); x.globalCompositeOperation = 'source-over'; if (p === 'k') { x.lineWidth = 1.4; trace(x, q); x.stroke(); } }
      over.forEach(([P, u, v]) => stamp({ p: P, x: u + shake, y: v }));
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = C[p]; x.fillRect(0, 0, c.width, c.height);
    });
    ctx.save(); ctx.setTransform(PS, 0, 0, PS, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = C.paper; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'multiply';
    const off = [[0.9 + jit(1), 0.5 + jit(2)], [-0.8 + jit(3), 0.4 + jit(4)], [0, 0]]; this.pl.forEach((c, i) => ctx.drawImage(c, off[i][0], off[i][1], VW, VH)); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(this.pap, 0, 0, VW, VH); ctx.restore();
  },
};
