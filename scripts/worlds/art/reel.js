/* MIDNIGHT MATINEE. A 1930s-style cartoon: noodle arms, pie eyes, gray watercolor, everything on the beat.
   Our own characters and our own gags. Filmed ahead of time, so it can be as rich as it likes. */
'use strict';
const reel = (() => {
  const W0 = 1280, H0 = 720, INK = '#15120f', PAPER = '#f6efdf', G = ['#e3dac6', '#c8bfa9', '#a09784', '#746c5d', '#4a443a', '#2b2721'], BEAT = 0.5, FLOOR0 = 622;
  const hop = (t, a = 1, off = 0) => Math.abs(Math.sin(((t + off) / BEAT) * Math.PI)) * a; // lands on every beat
  const sway = (t, a = 1, off = 0) => Math.sin(((t + off) / (BEAT * 2)) * Math.PI * 2) * a;
  const shape = (x, pts, fill, lw = 6, steps = 6) => { trace(x, steps ? smooth(pts, steps) : pts); if (fill) { x.fillStyle = fill; x.fill(); } if (lw) { x.lineWidth = lw; x.strokeStyle = INK; x.lineJoin = x.lineCap = 'round'; x.stroke(); } };
  const ell = (x, a, b, rx, ry, rot = 0, fill = PAPER, lw = 6) => { x.beginPath(); x.ellipse(a, b, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } if (lw) { x.lineWidth = lw; x.strokeStyle = INK; x.stroke(); } };
  const line = (x, pts, lw = 5, col = INK, steps = 8) => { trace(x, steps ? curve(pts, steps) : pts, false); x.lineWidth = lw; x.strokeStyle = col; x.lineJoin = x.lineCap = 'round'; x.stroke(); };
  const hose = (x, pts, w = 17, fill) => { line(x, pts, w); if (fill) line(x, pts, w - 9, fill); };
  const at = (x, a, b, rot, sx, sy, draw) => { x.save(); x.translate(a, b); x.rotate(rot); x.scale(sx, sy); draw(); x.restore(); };

  function pie(x, a, b, rx, ry, { look = 0.5, shut = 0, spin = 0, up = 0 } = {}) {
    if (shut > 0.7) return line(x, [[a - rx, b + 2], [a, b - ry * 0.45], [a + rx, b + 2]], 6);
    ell(x, a, b, rx, ry, 0, '#fffdf4', 5);
    if (spin) { const p = []; for (let i = 0; i < 26; i++) p.push([a + Math.cos(i * 0.62 + spin) * i * rx * 0.034, b + Math.sin(i * 0.62 + spin) * i * ry * 0.034]); return line(x, p, 4, INK, 0); }
    const px = a + look * rx * 0.42, py = b + ry * 0.2 - up * ry * 0.3, pr = rx * 0.62, qr = ry * 0.6; ell(x, px, py, pr, qr, 0, INK, 0);
    x.beginPath(); x.moveTo(px - pr * 0.1, py + qr * 0.1); x.lineTo(px + pr * 1.2, py - qr * 1.1); x.lineTo(px + pr * 1.4, py - qr * 0.1); x.closePath(); x.fillStyle = '#fffdf4'; x.fill();
  }
  function glove(x, a, b, rot, s = 1, pose = 'open', flip = 1) {
    at(x, a, b, rot, s, s * flip, () => {
      const finger = (ang, len, from = [12, 0]) => { const e = [from[0] + Math.cos(ang) * len, from[1] + Math.sin(ang) * len]; line(x, [from, e], 20, INK, 0); line(x, [from, e], 11, '#fffdf4', 0); };
      if (pose === 'open') { finger(-0.75, 32); finger(-0.12, 37); finger(0.5, 32); finger(-1.75, 22, [6, -6]); } else if (pose === 'point') { finger(-0.05, 44); finger(-1.6, 20, [6, -6]); }
      ell(x, 12, 0, pose === 'fist' ? 23 : 19, pose === 'fist' ? 21 : 18, 0, '#fffdf4', 5); if (pose === 'fist') { finger(-1.2, 14, [14, -4]); for (const q of [-7, 1, 9]) line(x, [[24, q], [33, q + 1]], 3.5, INK, 0); } else for (const q of [-6, 1, 8]) line(x, [[8, q], [17, q * 1.1]], 3, INK, 0);
      ell(x, -7, 0, 7, 16, 0, '#fffdf4', 5);
    });
  }
  const shoe = (x, a, b, rot = 0, s = 1) => at(x, a, b, rot, s, s, () => { shape(x, [[-22, -4], [-24, -24], [-8, -32], [10, -26], [34, -24], [54, -12], [54, -2], [16, 0]], G[4], 6); line(x, [[-22, -5], [16, -3], [54, -5]], 5, INK); ell(x, 34, -17, 9, 4, 0.2, G[1], 0); });

  function hat(x, a, b, rot = 0, s = 1) { at(x, a, b, rot, s, s, () => { shape(x, [[-34, 0], [-35, -34], [0, -38], [35, -34], [34, 0], [0, 4]], '#fffaf0', 6, 3); shape(x, [[-35, -3], [-35, -16], [0, -13], [35, -16], [35, -3], [0, 0]], INK, 2, 2); ell(x, 0, 2, 58, 11, 0, '#fffaf0', 6); shape(x, [[-34, -2], [-34, -12], [0, -9], [34, -12], [34, -2], [0, 2]], INK, 0, 2); for (const q of [-20, 0, 20]) line(x, [[q - 6, -30], [q + 4, -31]], 2.5, G[2], 0); }); }

  /** Dilly, the way a studio might have drawn him in 1934. Feet at 0,0. */
  function dil(x, { ph = 0, walk = 0, sq = 0, lean = 0, look = 0.6, big = 0, wink = 0, shut = 0, mouth = 'smile', topper = true, near = [84, -150, 0.4, 'open'], far = [-70, -128, 2.6, 'open'], legs = 'walk', ears = 0, t = 0, head = 0 }) {
    x.save(); x.rotate(lean); x.scale(1 + sq, 1 - sq);
    const bob = legs === 'walk' ? -Math.abs(Math.sin(ph * 6.283)) * 24 * walk : 0, foot = (o) => { const a = (ph + o) * 6.283, up = Math.max(0, Math.sin(a)) * walk; return [-Math.cos(a) * 78 * walk + (1 - walk) * (o ? 34 : -24), -up * 62, -up * 0.6]; };
    const leg = (o, hx) => { const [fx, fy, r] = legs === 'tuck' ? [o ? 62 : 8, -54 - (o ? 26 : 0), -0.5] : foot(o); hose(x, [[hx, -96 + bob], [(hx + fx) / 2 + 20 + walk * 10, (-96 + bob + fy) / 2 - 4], [fx, fy - 20]]); shoe(x, fx, fy, r); };
    hose(x, [[-86, -122 + bob], [-140, -104 + bob], [-176, -132 + bob + sway(t, 12)], [-168, -176 + bob + sway(t, 18)], [-142, -178 + bob + sway(t, 18)]], 22, G[2]); for (const [a, b] of [[-122, -110], [-156, -114], [-176, -146]]) line(x, [[a - 5, b - 9 + bob], [a + 3, b + 9 + bob]], 4);
    if (legs !== 'wheel') leg(0.5, -14);
    const arm = ([hx, hy, r, pose], sx, sy, flip) => { hose(x, [[sx, sy + bob], [(sx + hx) / 2 + (hx > sx ? 6 : -10), (sy + hy) / 2 + 26 + bob * 0.6], [hx, hy + bob * 0.7]], 16); glove(x, hx, hy + bob * 0.7, r, 1, pose, flip); };
    arm(far, -16, -196, -1);
    x.save(); x.translate(0, bob);
    shape(x, [[-20, -90], [-80, -102], [-108, -160], [-88, -222], [-32, -250], [22, -236], [36, -170], [22, -102]], G[3]); x.save(); trace(x, smooth([[-20, -90], [-80, -102], [-108, -160], [-88, -222], [-32, -250], [22, -236], [36, -170], [22, -102]])); x.clip(); ell(x, -56, -214, 58, 40, -0.6, G[2], 0); ell(x, -20, -92, 92, 26, 0.1, G[4], 0); for (const q of [-74, -50, -26, -2]) line(x, [[q + 14, -254], [q - 12, -176], [q + 8, -88]], 5); x.restore(); shape(x, [[-20, -90], [-80, -102], [-108, -160], [-88, -222], [-32, -250], [22, -236], [36, -170], [22, -102]], null);
    shape(x, [[8, -90], [-16, -128], [-12, -190], [20, -224], [50, -210], [64, -160], [50, -106]], '#fff8e8'); line(x, [[14, -112], [28, -106], [42, -114]], 3.5, G[2]);
    /* head */
    x.save(); x.translate(16, -222); x.rotate(head + sway(t, 0.05) * walk); x.translate(-16, 222);
    const ear = (a, r) => at(x, a, -300, r + ears, 1, 1, () => { shape(x, [[-15, 6], [-19, -44], [-2, -86], [15, -46], [14, 6]], G[2]); shape(x, [[-7, -8], [-9, -44], [-1, -68], [7, -44], [7, -8]], G[0], 0); });
    ear(-10, -0.42 + sway(t, 0.1, 0.1)); ear(34, 0.12 + sway(t, 0.12, 0.16));
    const jaw = mouth === 'yell' || mouth === 'sing'; if (jaw) { const d = mouth === 'yell' ? 60 : 34 + hop(t, 18); shape(x, [[132, -236], [96, -230], [56, -226], [58, -226 + d * 0.7], [92, -222 + d], [128, -222 + d * 0.5]], INK); x.save(); trace(x, smooth([[132, -236], [96, -230], [56, -226], [58, -226 + d * 0.7], [92, -222 + d], [128, -222 + d * 0.5]])); x.clip(); ell(x, 90, -214 + d, 30, 20, 0, G[2], 4); x.restore(); }
    shape(x, [[-8, -224], [-30, -262], [-12, -304], [34, -318], [74, -298], [92, -274], [128, -268], [152, -252], [144, -232], [104, -226], [64, -216], [24, -212]], G[0]); ell(x, 38, -232, 20, 11, 0.2, G[1], 0);
    ell(x, 152, -256, 17, 14, 0.2, INK, 0); ell(x, 147, -261, 5, 3.5, -0.4, '#fffdf4', 0);
    if (!jaw) { line(x, [[138, -234], [112, -206], [76, -210], [52, -226]], 6); line(x, [[44, -234], [50, -224], [60, -222]], 5); if (mouth === 'grin') shape(x, [[132, -228], [112, -208], [78, -210], [58, -222], [96, -222]], '#fffdf4', 5); }
    pie(x, 36, -282, 16 + big * 7, 27 + big * 16, { look, shut, up: big }); pie(x, 72, -278, 15 + big * 7, 25 + big * 16, { look, shut: Math.max(shut, wink), up: big });
    if (big > 0.5) { line(x, [[18, -336], [34, -346], [48, -340]], 6); line(x, [[64, -338], [80, -342], [92, -330]], 6); }
    if (topper) hat(x, 14, -322, -0.14 + sway(t, 0.05)); x.restore();
    shape(x, [[30, -208], [4, -224], [2, -194]], INK, 6, 2); shape(x, [[30, -208], [58, -222], [58, -192]], INK, 6, 2); ell(x, 30, -208, 9, 10, 0, INK, 5); ell(x, 27, -212, 3, 3, 0, G[1], 0);
    x.restore();
    if (legs === 'wheel') { const n = 7; for (let i = 0; i < n; i++) { const a = ph * 6.283 + (i / n) * 6.283; x.globalAlpha = 0.35 + 0.65 * (i / n); shoe(x, Math.cos(a) * 62, -46 + Math.sin(a) * 40, a * 0.3, 0.86); } x.globalAlpha = 1; for (const r of [1.15, 1.35]) { x.beginPath(); x.ellipse(0, -48, 70 * r, 46 * r, 0, ph * 9, ph * 9 + 2.2); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.ellipse(0, -48, 70 * r, 46 * r, 0, ph * 9 + 3.2, ph * 9 + 5); x.stroke(); } } else leg(0, 20);
    arm(near, 34, -192, 1); x.restore();
  }

  /** The Gramoghoul: a wind-up record player with a ghoul for a horn. */
  function gramo(x, { rec: [rc, rr] = [-34, 124], t = 0, blow = 0, suck = 0, dizzy = 0, spin = 0, puffed = 0, crank = 0 }) {
    const b = hop(t, 14), sq = Math.cos((t / BEAT) * Math.PI * 2) * 0.03; x.save(); x.scale(1 + sq + puffed * 0.22, 1 - sq + puffed * 0.18);
    for (const q of [-118, -46, 40, 112]) shoe(x, q, -hop(t, 12, q > 0 ? 0 : BEAT / 2) * 0.6, 0, 0.85); x.translate(0, -b);
    const arm = 168 + Math.cos(crank) * 30, army = -120 + Math.sin(crank) * 34; line(x, [[138, -120], [arm, army]], 11, INK, 0); hose(x, [[136, -168], [196, -190], [214, -140], [arm + 6, army]], 16); glove(x, arm + 8, army + 6, 2.4, 0.95, 'fist');
    shape(x, [[-150, -40], [-158, -112], [-148, -184], [0, -190], [146, -184], [156, -112], [148, -40], [0, -34]], G[4], 8, 4); shape(x, [[-122, -58], [-126, -112], [-118, -164], [0, -168], [116, -164], [124, -112], [118, -58], [0, -54]], G[3], 5, 4);
    for (const s of [-1, 1]) line(x, [[s * 20, -84], [s * 62, -70], [s * 96, -100], [s * 74, -138], [s * 48, -116], [s * 66, -104]], 5); ell(x, 0, -112, 12, 12, 0, G[1], 5); shape(x, [[-44, -78], [44, -78], [44, -52], [-44, -52]], G[2], 5, 0); ell(x, 0, -65, 5, 5, 0, INK, 0);
    hose(x, [[-140, -150], [-196, -180 - b], [-214 + sway(t, 10), -236]], 16); glove(x, -214 + sway(t, 10), -240, -1.7 + sway(t, 0.3), 0.95, 'open');
    ell(x, rc, -200, rr, 30, 0, INK, 6); for (const r of [0.86, 0.68, 0.5]) { x.beginPath(); x.ellipse(rc, -202, rr * r, 30 * r, 0, 0, 7); x.lineWidth = 2; x.strokeStyle = G[4]; x.stroke(); } for (const k of [0, Math.PI]) { x.beginPath(); x.moveTo(rc, -202); x.ellipse(rc, -202, rr - 8, 27, 0, spin + k, spin + k + 0.42); x.closePath(); x.fillStyle = 'rgba(200,191,169,.55)'; x.fill(); } ell(x, rc, -203, 34, 9, 0, G[1], 4);
    /* horn */
    const wx = Math.cos(t * 9) * 34 * dizzy, wy = Math.sin(t * 9) * 20 * dizzy, k = 1 + blow * 0.5 - suck * 0.28 + puffed * 0.25, hx = 20 - blow * 84 + suck * 34 + wx + dizzy * 62, hy = -404 + wy + suck * 16;
    shape(x, [[104, -186], [112, -250], [96, -330], [hx + 66, hy + 58], [hx + 34, hy - 50], [hx + 104, hy - 10], [148, -340], [160, -250], [146, -186]], G[2], 7, 7); line(x, [[128, -190], [134, -262], [120, -340], [hx + 82, hy + 8]], 5, G[0]);
    at(x, hx, hy, -0.08 + blow * 0.1, k, k, () => {
      const pts = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, r = i % 2 ? 1.13 : 0.98; pts.push([Math.cos(a) * 104 * r, Math.sin(a) * 118 * r]); } shape(x, pts, G[1], 7, 5); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; line(x, [[Math.cos(a) * 80, Math.sin(a) * 92], [Math.cos(a) * 101, Math.sin(a) * 115]], 4, G[3], 0); }
      ell(x, -4, 12, 70 + blow * 8, 78 - suck * 30 + blow * 12, 0, INK, 6); x.save(); x.beginPath(); x.ellipse(-4, 12, 70 + blow * 8, 78 - suck * 30 + blow * 12, 0, 0, 7); x.clip(); shape(x, [[-50, 96], [-34, 44], [0, 32 + blow * 20], [34, 46], [48, 98]], G[2], 5); line(x, [[0, 40 + blow * 20], [-2, 92]], 4); for (const q of [-44, -14, 16, 44]) shape(x, [[q - 13, -76], [q + 13, -76], [q + 11, -40], [q - 11, -40]], '#fffdf4', 5, 2); x.restore();
      pie(x, -36, -122, 24, 33, { look: -0.7, spin: dizzy ? t * 14 : 0 }); pie(x, 24, -126, 24, 33, { look: -0.7, spin: dizzy ? -t * 14 : 0 }); if (!dizzy) { line(x, [[-68, -166 + suck * 10], [-22, -152 - suck * 6]], 9, INK, 0); line(x, [[54, -172 + suck * 10], [10, -154 - suck * 6]], 9, INK, 0); }
      at(x, -4, -166, 0.06 + sway(t, 0.06), 1, 1, () => { shape(x, [[-64, 6], [64, 6], [62, -8], [-62, -8]], G[1], 6, 0); shape(x, [[-42, -8], [42, -8], [10, -104], [-10, -104]], G[1], 6, 0); shape(x, [[-31, -38], [31, -38], [22, -66], [-22, -66]], '#fffdf4', 5, 0); });
    });
    x.restore();
  }
  function bun(x, t, flip = 1) { const h = hop(t, 40), k = Math.floor(t / BEAT) % 2; at(x, 0, -h, sway(t, 0.12), flip, 1 + (h < 8 ? -0.08 : 0.04), () => { hose(x, [[-12, -34], [-16, -16], [-18, -8]], 12); hose(x, [[12, -34], [k ? 40 : 18, -22], [k ? 48 : 20, -8 - (k ? 12 : 0)]], 12); shoe(x, -20, 0, 0, 0.62); shoe(x, k ? 46 : 18, k ? -10 : 0, k ? -0.4 : 0, 0.62); for (const [a, r] of [[-12, -0.18], [14, 0.2]]) at(x, a, -146, r + sway(t, 0.14, a), 1, 1, () => { shape(x, [[-11, 4], [-14, -40], [0, -84], [14, -40], [11, 4]], '#fff8e8', 5); shape(x, [[-4, -6], [-6, -40], [0, -64], [6, -40], [4, -6]], G[1], 0); }); ell(x, 0, -62, 34, 40, 0, '#fff8e8', 6); ell(x, 4, -56, 20, 26, 0, G[0], 0); ell(x, 2, -120, 38, 33, 0, '#fff8e8', 6); pie(x, -8, -130, 9, 16, { look: 0.4 }); pie(x, 15, -130, 9, 16, { look: 0.4 }); ell(x, 5, -111, 6, 4.5, 0, INK, 0); line(x, [[-12, -108], [4, -98], [22, -108]], 4.5); shape(x, [[0, -101], [10, -101], [10, -90], [0, -90]], '#fffdf4', 3.5, 0); hose(x, [[-26, -78], [-52, -92], [-58, -118]], 11); hose(x, [[26, -78], [52, -92], [60, -120]], 11); glove(x, -58, -122, -1.8, 0.56); glove(x, 60, -124, -1.3, 0.56); }); }
  const note = (x, a, b, s, r = 0) => at(x, a, b, r, s, s, () => { ell(x, 0, 0, 13, 9.5, -0.4, INK, 0); line(x, [[11, -3], [13, -52]], 5, INK, 0); line(x, [[13, -52], [30, -42], [32, -24]], 6); });

  /* ---------- the forest ---------- */
  const soft = (x, a, b, r, col, k = 1) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); x.globalAlpha = k; x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); x.globalAlpha = 1; };
  let sky, far, dirt, noiseTiles;
  function init() {
    sky = canvas(W0, H0); let x = sky.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, '#2c2823'); g.addColorStop(0.55, '#7a7263'); g.addColorStop(1, '#c9c0aa'); x.fillStyle = g; x.fillRect(0, 0, W0, H0); soft(x, 965, 190, 420, '#f6efdf', 0.75); const r = rng(5); x.filter = 'blur(7px)'; for (let i = 0; i < 26; i++) { const a = r() * W0, b = 60 + r() * 330, q = 40 + r() * 90; soft(x, a, b, q, i % 2 ? '#e3dac6' : '#4a443a', 0.22); } x.filter = 'none';
    far = canvas(2200, H0); x = far.getContext('2d'); x.filter = 'blur(2.5px)'; for (const [col, base, amp, s] of [['#8d8473', 430, 60, 3], ['#665e50', 490, 46, 8]]) { const p = [[-20, H0]]; for (let a = -20; a <= 2220; a += 110) p.push([a, base - noise(a / 260, s, 4) * amp * 2 + (a / 110 % 2) * 16]); p.push([2220, H0]); trace(x, curve(p, 8)); x.fillStyle = col; x.fill(); }
    for (let i = 0; i < 17; i++) { const a = 40 + i * 132 + r() * 50, h = 190 + r() * 130; at(x, a, 560, (r() - 0.5) * 0.2, 1, 1, () => { shape(x, [[-15, 0], [-9, -h * 0.5], [-24, -h], [-4, -h * 0.72], [6, -h * 1.05], [10, -h * 0.6], [34, -h * 0.86], [14, -h * 0.4], [17, 0]], '#514a3f', 0); for (let k = 0; k < 4; k++) ell(x, (r() - 0.5) * 90, -h - r() * 46, 34 + r() * 28, 26 + r() * 16, 0, '#514a3f', 0); }); } x.filter = 'none';
    dirt = canvas(2600, 150); x = dirt.getContext('2d'); g = x.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, '#d9d0bb'); g.addColorStop(0.35, '#b4ab96'); g.addColorStop(1, '#5a5347'); x.fillStyle = g; x.fillRect(0, 0, 2600, 150); x.filter = 'blur(3px)'; for (let i = 0; i < 90; i++) ell(x, r() * 2600, 14 + r() * 120, 20 + r() * 70, 3 + r() * 6, 0, r() > 0.5 ? 'rgba(74,68,58,.3)' : 'rgba(246,239,223,.4)', 0); x.filter = 'none'; line(x, [[0, 5], [700, 3], [1500, 6], [2600, 4]], 6);
    noiseTiles = [0, 1, 2, 3, 4].map((k) => { const c = canvas(320, 180), q = c.getContext('2d'), im = q.createImageData(320, 180), z = rng(k * 9 + 2); for (let i = 0; i < im.data.length; i += 4) { const v = z() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 20; } q.putImageData(im, 0, 0); return c; });
  }
  /** A tree that cannot keep still. */
  function tree(x, a, t, k) {
    const s = sway(t, 26, k * 0.21), b = hop(t, 12, k * 0.17), h = 330 + (k % 3) * 46; x.save(); x.translate(a, FLOOR0 + 4); x.scale(1, 1 + Math.cos(((t + k * 0.17) / BEAT) * 6.283) * 0.018);
    const X = (v, y) => v + s * (-y / h) ** 1.6, P2 = (v, y) => [X(v, y), y];
    for (const q of [-1, 1]) { const e = [X(q * 128, -h * 0.72) + sway(t, 14, k + q * 0.25) * q, -h * 0.86 - hop(t, 40, q > 0 ? 0 : BEAT / 2)]; hose(x, [P2(q * 24, -h * 0.56), [X(q * 92, -h * 0.5), -h * 0.5 + 18], e], 26, G[4]); for (const d of [[-24, -10], [0, -26], [24, -8], [4, 6]]) ell(x, e[0] + d[0], e[1] + d[1], 22, 19, 0, G[3], 5); for (const d of [[-20, -10], [0, -22], [18, -8], [2, 0]]) ell(x, e[0] + d[0], e[1] + d[1], 17, 14, 0, G[3], 0); }
    shape(x, [P2(-66, 0), P2(-40, -h * 0.22), P2(-36, -h * 0.6), P2(-44, -h * 0.9), P2(0, -h), P2(44, -h * 0.9), P2(36, -h * 0.6), P2(42, -h * 0.22), P2(72, 0), P2(24, -8), P2(-14, -4)], G[4], 7); for (const q of [-18, 20]) line(x, [P2(q, -20), P2(q * 1.1, -h * 0.2), P2(q * 0.8, -h * 0.33)], 4, G[5]);
    const L = [[-96, -h - 20, 58], [-46, -h - 74, 66], [28, -h - 82, 70], [92, -h - 26, 58], [0, -h - 18, 70]]; for (const [u, v, r] of L) ell(x, X(u, v), v - b, r, r * 0.84, 0, G[3], 7); for (const [u, v, r] of L) ell(x, X(u, v), v - b, r - 3, r * 0.84 - 3, 0, G[3], 0); for (const [u, v, r] of L) ell(x, X(u, v) - r * 0.25, v - b - r * 0.3, r * 0.42, r * 0.26, -0.3, G[2], 0);
    const ey = -h * 0.66; pie(x, X(-17, ey), ey, 13, 20, { look: -0.4 }); pie(x, X(16, ey), ey, 13, 20, { look: -0.4 }); ell(x, X(0, ey + 32), ey + 32, 9, 8, 0, G[2], 4); const m = hop(t, 20, k * 0.17 + 0.25); ell(x, X(0, ey + 62), ey + 62, 17, 6 + m, 0, INK, 5); line(x, [[X(-34, ey), ey - 34], [X(-10, ey), ey - 30 - m * 0.3]], 6); line(x, [[X(34, ey), ey - 34], [X(9, ey), ey - 30 - m * 0.3]], 6); x.restore();
  }
  function moonFace(x, a, b, t, wink) {
    const r = 104 + hop(t, 5); soft(x, a, b, 250, '#fffdf4', 0.6); ell(x, a, b, r, r, 0, '#fbf4e4', 7); x.save(); x.beginPath(); x.arc(a, b, r - 3, 0, 7); x.clip(); ell(x, a + 58, b + 40, r, r, 0, 'rgba(160,151,132,.38)', 0); ell(x, a - 6, b - 14, r, r, 0, '#fbf4e4', 0); for (const [u, v, q] of [[-62, -48, 13], [56, 44, 17], [30, -74, 9], [-40, 62, 10]]) ell(x, a + u, b + v, q, q * 0.8, 0, 'rgba(160,151,132,.35)', 0); x.restore();
    pie(x, a - 30, b - 18, 15, 25, { look: -0.6 }); pie(x, a + 28, b - 18, 15, 25, { look: -0.6, shut: wink }); ell(x, a - 6, b + 16, 13, 10, 0, G[1], 5); const m = hop(t, 24, 0.25); shape(x, [[a - 36, b + 36], [a, b + 40], [a + 32, b + 34], [a + 20, b + 46 + m], [a - 4, b + 52 + m], [a - 26, b + 46 + m]], INK, 5); ell(x, a - 4, b + 48 + m * 0.9, 13, 6, 0, G[2], 0); for (const q of [-1, 1]) ell(x, a + q * 62 - 4, b + 24, 13, 9, 0, 'rgba(116,108,93,.35)', 0); line(x, [[a - 48, b - 54], [a - 30, b - 62], [a - 14, b - 54]], 5); line(x, [[a + 12, b - 54], [a + 28, b - 62], [a + 46, b - 54]], 5);
  }
  const burst = (a, b, r1, r2, n, turn) => Array.from({ length: n * 2 }, (_, i) => { const q = turn + (i / (n * 2)) * 6.283, r = i % 2 ? r2 : r1; return [a + Math.cos(q) * r, b + Math.sin(q) * r]; });

  /* ---------- ten seconds, start to finish ---------- */
  const LEN = 10;
  function frame(x, time) {
    if (!sky) init(); const T0 = time % LEN, t = Math.floor(T0 * 12) / 12, go = T0 < 3 ? T0 * 210 : 630, jitter = Math.floor(T0 * 12);
    x.save(); x.fillStyle = '#000'; x.fillRect(0, 0, W0, H0); x.translate((hash(jitter, 1, 2) - 0.5) * 2.4, (hash(jitter, 2, 2) - 0.5) * 3);
    x.drawImage(sky, 0, 0); for (let i = 0; i < 24; i++) { const a = hash(i, 1, 7) * W0, b = 24 + hash(i, 2, 7) * 270, s = (3 + hash(i, 3, 7) * 5) * (0.6 + hop(t, 0.6, i * 0.11)); if (Math.hypot(a - 965, b - 190) < 150) continue; shape(x, burst(a, b, s * 1.7, s * 0.55, 4, 0.785), '#fffdf4', 0, 0); }
    moonFace(x, 965, 190, t, T0 > 8.3 && T0 < 9 ? 1 : 0); x.drawImage(far, -go * 0.25 - 60, 0);
    for (let k = 0; k < 7; k++) { const a = 140 + k * 330 - go * 0.62 - 90; if (a > -260 && a < W0 + 260) tree(x, a, t, k); }
    { const g = x.createLinearGradient(0, 120, 0, FLOOR0); g.addColorStop(0, 'rgba(214,205,186,.12)'); g.addColorStop(1, 'rgba(226,217,198,.46)'); x.fillStyle = g; x.fillRect(-9, 0, W0 + 18, FLOOR0); }
    x.drawImage(dirt, -go - 40, FLOOR0 - 14);
    for (let i = 0; i < 26; i++) { const a = i * 96 + hash(i, 4, 7) * 50 - go - 20, b = FLOOR0 + 26 + hash(i, 5, 7) * 60; if (a < -60 || a > W0 + 60) continue; if (i % 3 === 0) { const h = hop(t, 9, i * 0.13), s = 0.7 + hash(i, 6, 7) * 0.6; at(x, a, b, sway(t, 0.09, i * 0.2), s, s, () => { shape(x, [[-9, 0], [-7, -26 - h], [7, -26 - h], [10, 0]], '#fff8e8', 5, 3); shape(x, [[-36, -24 - h], [-26, -52 - h], [0, -64 - h], [27, -52 - h], [36, -24 - h], [0, -20 - h]], G[3], 6); for (const [u, v, r] of [[-15, -42, 6], [8, -50, 7], [18, -34, 4.5]]) ell(x, u, v - h, r, r * 0.8, 0, '#fff8e8', 0); }); } else for (const q of [-8, 0, 9]) line(x, [[a + q, b], [a + q * 1.4 + sway(t, 3, i), b - 14], [a + q * 2 + sway(t, 7, i), b - 24 - (q ? 0 : 7)]], 5, G[5]); }

    const slide = ease(span(T0, 2.7, 3.35)), bx = lerp(1500, 930, slide), suck = ease(span(T0, 3.75, 4.15)) * (1 - span(T0, 4.15, 4.25)), blow = ease(span(T0, 4.2, 4.32)) * (1 - ease(span(T0, 5, 5.25))), ride = span(T0, 5.85, 7.35), pop = T0 >= 7.45, shadow = (a, w, k = 0.3) => ell(x, a, FLOOR0 + 14, w, 13, 0, `rgba(21,18,15,${k})`, 0);
    if (!pop) { shadow(bx, 190); const wob = T0 > 6.9 ? Math.sin(T0 * 60) * 8 * span(T0, 6.9, 7.4) : 0; at(x, bx + wob, FLOOR0 + 12, 0, 0.88, 0.88, () => gramo(x, { t, blow, suck, dizzy: T0 > 6.2 ? 1 : 0, spin: ride > 0 ? 40 * ride * ride : t * 3, crank: t * 6 + ride * ride * 60, puffed: ease(span(T0, 7, 7.45)) })); }
    if (blow > 0.1) { const hx = bx - 80, hy = FLOOR0 - 350; for (let i = 0; i < 5; i++) { const k = ((T0 * 2.6 + i / 5) % 1), r = 60 + k * 620; x.globalAlpha = (1 - k) * blow; x.beginPath(); x.ellipse(hx - k * 130, hy + k * 110, r, r * 0.72, 0.1, 2.35, 3.85); x.lineWidth = 12 - k * 5; x.strokeStyle = INK; x.stroke(); x.lineWidth = 5 - k * 2; x.strokeStyle = PAPER; x.stroke(); } x.globalAlpha = 1; for (let i = 0; i < 6; i++) { const k = (T0 * 1.9 + i / 6) % 1; note(x, hx - 60 - k * 640, hy + 20 + k * 190 + Math.sin(k * 14 + i) * 36, 1 + k * 0.6, Math.sin(k * 9 + i) * 0.5); } }
    if (ride > 0 && !pop) for (let i = 0; i < 9; i++) { const k = (T0 * 1.5 + i / 9) % 1; note(x, bx - 60 + Math.cos(i * 2.2) * (90 + k * 260), FLOOR0 - 480 - k * 230 + Math.sin(i * 3) * 30, 0.8 + k * 0.4, Math.sin(k * 8 + i) * 0.6); }

    /* Dilly */
    const home = 330; let hatAt = null;
    if (T0 < 2.95) { shadow(home, 88); at(x, home, FLOOR0 + 12, 0, 1, 1, () => dil(x, { t, ph: t / (BEAT * 2), walk: 1, sq: -0.02 + hop(t, 0.05), mouth: 'sing', near: [92 - Math.sin((t / BEAT) * 3.1416) * 54, -146 - hop(t, 26), 0.2 - sway(t, 0.5), 'open'], far: [-70 + Math.sin((t / BEAT) * 3.1416) * 40, -140, 2.5, 'open'] })); }
    else if (T0 < 4.2) { shadow(home, 88); const w = span(T0, 3.3, 3.6); at(x, home, FLOOR0 + 12, -0.04 * w, 1, 1, () => dil(x, { t, sq: -w * 0.03, big: w * 0.6, mouth: w > 0.4 ? 'flat' : 'smile', near: [74, -128 + w * -20, 0.9, 'open'], far: [-62, -120, 2.4, 'open'] })); }
    else if (T0 < 5.1) { const k = span(T0, 4.2, 5), a = home - ease(k) * 130, w = Math.sin(T0 * 50) * 4; shadow(a, 88); at(x, a + w, FLOOR0 + 12, -0.34, 1, 1, () => dil(x, { t, big: 1, mouth: 'yell', topper: false, ears: -0.85 + Math.sin(T0 * 40) * 0.1, near: [118, -236, -0.9, 'open'], far: [10, -286, -1.4, 'open'], head: -0.16 })); hatAt = [a - 90 - k * 90, FLOOR0 - 330 - Math.sin(k * 2.2) * 250, k * 5]; }
    else if (T0 < 5.85) { const k = span(T0, 5.1, 5.85), a = lerp(200, bx - 62, ease(k)), y = Math.sin(k * 3.1416) * 190 + k * 170, z = 1 - k * 0.2; shadow(a, 60, 0.2); at(x, a, FLOOR0 + 12 - y, 0.1 - k * 0.2, z, z, () => dil(x, { t, sq: k < 0.12 ? 0.18 : -0.1 * (1 - k), big: 0.7, legs: 'tuck', mouth: 'yell', topper: false, near: [104, -270, -1, 'open'], far: [-78, -270, -2.2, 'open'], ears: 0.2 })); }
    else if (!pop) { const wob = Math.sin(T0 * 22) * 7; at(x, bx - 62 + wob, FLOOR0 - 164 - hop(t, 6), -0.05, 0.8, 0.8, () => dil(x, { t, ph: ride * ride * 16, legs: 'wheel', topper: false, mouth: 'grin', big: 0.25, near: [94, -166 + Math.sin(T0 * 26) * 22, -0.1, 'open'], far: [-64, -166 - Math.sin(T0 * 26) * 22, 2.9, 'open'] })); }
    else {
      const k = span(T0, 7.45, 7.8), a = lerp(bx - 62, 640, ease(span(T0, 7.45, 7.95))), y = T0 < 7.95 ? 190 * (1 - k) + Math.sin(k * 3.14) * 120 : 0, bow = T0 > 8.2 && T0 < 8.7 ? Math.sin(span(T0, 8.2, 8.7) * 3.14) : 0, caught = T0 > 7.98;
      for (const [q, f] of [[-245, 1], [245, -1], [-400, 1], [400, -1]]) { const s = ease(span(T0, 7.6 + Math.abs(q) / 2000, 8)); if (s > 0) { shadow(640 + q, 42 * s, 0.25); at(x, 640 + q, FLOOR0 + 12, 0, s, s, () => bun(x, t + (q % 2), f)); } }
      shadow(a, 88); at(x, a, FLOOR0 + 12 - y, bow * 0.16, 1, 1, () => dil(x, { t, sq: T0 > 7.9 && T0 < 8.05 ? 0.14 : hop(t, 0.04), mouth: 'grin', topper: caught, wink: T0 > 8.85 ? 1 : 0, near: bow > 0.1 ? [96, -140, 0.6, 'open'] : T0 > 8.7 ? [112, -150, 0.2, 'open'] : [130, -262 + hop(t, 16), -0.8, 'open'], far: bow > 0.1 ? [-80, -170, 2.8, 'open'] : [-92, -250 + hop(t, 16), -2.3, 'open'] }));
      if (!caught) hatAt = [640 + 14 - 30 * (1 - k), FLOOR0 - 900 + span(T0, 7.45, 7.98) * 590, 4 - span(T0, 7.45, 7.98) * 4.14];
      const e = span(T0, 7.45, 8.05); if (e < 1) { x.globalAlpha = 1 - ease(span(e, 0.55, 1)); shape(x, burst(bx, FLOOR0 - 240, 210 + e * 330, 130 + e * 200, 13, e * 0.4), '#fffdf4', 9, 0); for (const pass of [0, 1, 2]) for (let i = 0; i < 26; i++) { const ring = i % 2, q = (i / 26) * 6.283 + e * 0.5, d = (ring ? 60 : 130) + e * (ring ? 150 : 250), z = (ring ? 84 : 70) * (1 - e * 0.35), a2 = bx + Math.cos(q) * d, b2 = FLOOR0 - 230 + Math.sin(q) * d * 0.66; if (pass === 0) ell(x, a2, b2, z + 4, z * 0.84 + 4, 0, INK, 0); else if (pass === 1) ell(x, a2, b2, z - 3, z * 0.84 - 3, 0, G[0], 0); else if (hash(i, 3, 3) > 0.4) ell(x, a2 - z * 0.16, b2 - z * 0.2, z * 0.7, z * 0.54, 0, '#fffaf0', 0); } ell(x, bx, FLOOR0 - 230, 120 + e * 160, 70 + e * 100, 0, '#fffaf0', 0); for (let i = 0; i < 9; i++) { const q = i * 0.7 + 0.3, d = 60 + e * 560; note(x, bx + Math.cos(q) * d, FLOOR0 - 260 + Math.sin(q) * d * 0.7 + e * e * 200, 1.3, e * 5 + i); } x.globalAlpha = 1; }
    }
    if (hatAt) hat(x, hatAt[0], hatAt[1], hatAt[2], 1);
    /* leaves close to the camera */
    x.filter = 'blur(6px)'; for (const [a, b, r, f] of [[-20, 730, -0.5, 1], [1310, 740, 0.4, -1], [-10, -12, 1.9, 1]]) at(x, a, b, r + sway(t, 0.03), f, 1, () => { for (let i = 0; i < 6; i++) at(x, 0, 0, -0.9 + i * 0.34, 1, 1, () => shape(x, [[0, 0], [70, -26], [190, -10], [230, 0], [190, 12], [70, 24]], '#1b1814', 0)); }); x.filter = 'none'; x.restore();
    /* old film: grain, scratches, uneven light, dark corners */
    x.globalCompositeOperation = 'overlay'; x.drawImage(noiseTiles[jitter % 5], 0, 0, W0, H0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 0.16; for (let i = 0; i < 3; i++) if (hash(jitter >> 1, i, 5) > 0.45) { const a = hash(jitter >> 2, i, 6) * W0; x.fillStyle = i % 2 ? '#fff' : '#000'; x.fillRect(a, 0, 1.6, H0); } x.globalAlpha = 0.5; for (let i = 0; i < 4; i++) if (hash(jitter, i, 8) > 0.7) ell(x, hash(jitter, i, 9) * W0, hash(jitter, i, 10) * H0, 2 + hash(jitter, i, 11) * 4, 2, 1, i % 2 ? '#15120f' : '#fff', 0); x.globalAlpha = 1;
    x.fillStyle = `rgba(0,0,0,${0.02 + hash(jitter >> 1, 3, 12) * 0.045})`; x.fillRect(0, 0, W0, H0); const v = x.createRadialGradient(W0 / 2, H0 / 2, 330, W0 / 2, H0 / 2, 800); v.addColorStop(0, 'rgba(10,8,6,0)'); v.addColorStop(1, 'rgba(10,8,6,.66)'); x.fillStyle = v; x.fillRect(0, 0, W0, H0);
    /* the iris */
    const open = T0 < 0.7 ? ease(span(T0, 0.08, 0.7)) * 860 : T0 > 9 ? (T0 < 9.35 ? lerp(860, 135, ease(span(T0, 9, 9.35))) : T0 < 9.72 ? 135 : lerp(135, 0, ease(span(T0, 9.72, 9.9)))) : 900; if (open < 860) { const ix = T0 < 1 ? 360 : 700, iy = T0 < 1 ? 380 : 350, ir = Math.max(0, open); x.beginPath(); x.rect(-9, -9, W0 + 18, H0 + 18); x.moveTo(ix + ir, iy); x.arc(ix, iy, ir, 0, Math.PI * 2, true); x.fillStyle = '#0c0a08'; x.fill('evenodd'); }
  }
  return { w: W0, h: H0, len: LEN, fps: 24, init, frame, kit: { dil, gramo, bun, tree, moonFace, note, hat, shape, ell, line, hose, at, pie, glove, shoe, burst, soft, INK, PAPER, G } };
})();
