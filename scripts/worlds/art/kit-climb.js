/* The 8-Bit Climb, as game pictures. One dot of art is one game unit; every dot is stored four times larger so it stays sharp. */
'use strict';
KITS.climb = () => {
  const { put, text, backdrop, rand, C, W } = Climb, tall = ClimbRules.FLOOR + 40, box = (x, col, a, b, w, t) => { x.fillStyle = C[col]; x.fillRect(Math.round(a), Math.round(b), w, t); }, up = 4, one = (w, h, ax, ay, anims, draw, cols) => ({ w, h, ax, ay, ppu: 1, up, cols, anims, draw });
  const widths = { beam: [40, 44, 48, 52, 56, 60, 64, 68, 96], plank: [32, 40], crack: [32, 40], lift: [32], save: [52, 56, 96], crown: [144] }, beams = {}; for (const [k, l] of Object.entries(widths)) for (const w of l) beams[k + w] = 1;
  const burstOf = (x, k, colors, n, dust) => { const r = 4 + k * 17, z = k < 0.36 ? 3 : k < 0.65 ? 2 : 1; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; box(x, colors[i % colors.length], Math.cos(a) * r - 1, Math.sin(a) * r - 1 + (dust ? k * 30 : 0), z, z); } };
  const walk = ['walk1', 'stand', 'walk2', 'stand'];
  return {
    dark: { w: W, h: tall, ax: 0, ay: 0, ppu: 1, up: 3, anims: { all: 1 }, draw(x) { x.drawImage(backdrop(false), 0, 0); } },
    lit: { w: W, h: 35, ax: 0, ay: 0, ppu: 1, up: 3, cols: 1, anims: { all: 36 }, draw(x, n, i) { this.c = this.c || backdrop(true); x.drawImage(this.c, 0, -35 * i); } },
    hero: one(18, 18, 9, 17, { idle: 1, run: 4, jump: 1, fall: 1, hurt: 1, cheer: 1 }, (x, n, i) => put(x, n === 'run' ? walk[i] : n === 'idle' ? 'stand' : n === 'cheer' ? 'cheer' : 'jump', 0, 0)),
    foe: one(18, 18, 9, 17, { walk: 2 }, (x, n, i) => put(x, i ? 'ghoul1' : 'ghoul2', 0, 0)),
    boss: one(24, 26, 12, 25, { idle: 1, ouch: 1 }, (x, n) => put(x, 'boss', 0, 0, false, n === 'ouch' ? { p: 'm', P: 'r' } : { p: 'P', P: 'n' })),
    beam: one(146, 12, 1, 4, beams, (x, name) => { const kind = name.replace(/\d+/, ''), w = Number(name.replace(/\D+/, '')), [top, mid, low] = kind === 'plank' || kind === 'crack' ? ['y', 'B', 'B'] : kind === 'lift' ? ['w', 'e', 'E'] : kind === 'save' ? ['w', 'Y', 'B'] : kind === 'crown' ? ['w', 'g', 'd'] : ['w', 's', 'b']; box(x, top, 0, 0, w, 1); box(x, mid, 0, 1, w, 4); box(x, low, 0, 5, w, 2); if (kind === 'plank' || kind === 'crack') { for (let u = 7; u < w; u += 8) box(x, 'k', u, 0, 1, 7); box(x, 'k', 4, 3, 1, 1); box(x, 'k', w - 5, 3, 1, 1); if (kind === 'crack') box(x, 'k', w / 2, 0, 1, 7); } else for (let u = 0; u < w - 3; u += 8) box(x, 'k', u + 3, 2, 2, 2); if (kind === 'lift') { box(x, 'g', 2, -3, 2, 3); box(x, 'g', w - 4, -3, 2, 3); } }, 1),
    flag: one(14, 10, 7, 9, { off: 1, on: 1 }, (x, n) => put(x, 'box', 0, 0, false, n === 'on' ? { k: 'e', w: 'w', e: 'w' } : null)),
    pick: one(24, 14, 12, 11, { all: 2 }, (x, n, i) => { put(x, 'lamp', 0, 0); if (i) { box(x, 'w', -8, -8, 1, 3); box(x, 'w', -9, -7, 3, 1); } }),
    lamp: one(10, 12, 5, 11, { on: 1, got: 1, off: 1 }, (x, n) => put(x, 'lamp', 0, 0, false, n === 'on' ? null : n === 'got' ? { y: 'g', w: 'w', g: 'd' } : { y: 'd', w: 'd', g: 'd' })),
    glow: one(52, 52, 26, 0, { all: 1 }, (x) => { x.fillStyle = C.y; for (let v = 0; v < 50; v++) for (let p = -Math.floor((v + 8) * 0.42); p <= (v + 8) * 0.42; p++) if (((p + v) & 1) === 0 && v & 1) x.fillRect(p, v, 1, 1); }),
    cage: one(40, 30, 26, 28, { shut: 1, open: 1 }, (x, n) => { box(x, 'g', -12, -2, 24, 2); box(x, 'g', -12, -22, 24, 2); box(x, 'w', -12, -22, 24, 1); box(x, 'g', -3, -25, 6, 3); if (n === 'shut') for (let i = 0; i < 6; i++) box(x, 'g', -12 + i * 4.6, -20, 1, 18); else { box(x, 'g', -12, -20, 1, 18); box(x, 'g', 11, -20, 1, 18); for (let i = 0; i < 4; i++) box(x, 'g', -22 + i * 2, -20, 1, 18); } }),
    friend: one(16, 10, 8, 8, { in: 2, fly: 2 }, (x, n, i) => put(x, i ? 'bat1' : 'bat2', 0, 0, false, n === 'in' ? { g: 'p' } : { g: 'k' })),
    cone: one(12, 9, 6, 8, { all: 1, warn: 1 }, (x, n) => (n === 'all' ? put(x, 'cone', 0, 0) : (box(x, 'k', -4, -8, 9, 9), text(x, '!', -3, -7, 'r')))),
    star: one(5, 5, 2, 2, { all: 1 }, (x) => { box(x, 'w', -1, 0, 3, 1); box(x, 'w', 0, -1, 1, 3); }),
    fx: one(52, 52, 26, 26, { poof: 5, spark: 5, dust: 5 }, (x, n, i) => burstOf(x, i / 5, n === 'spark' ? ['w', 'y'] : n === 'poof' ? ['w', 'p'] : ['Y'], n === 'spark' ? 8 : 6, n === 'dust'), 5),
  };
  void rand;
};
