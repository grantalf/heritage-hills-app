/* Shared by every contender: the same cast, the same place, the same eight seconds of play.
   Shapes are lists of points, so each art style can draw them its own way. */
'use strict';
const W = 320, H = 180, GROUND = 131, LOOP = 9.5;

function rng(seed) { let n = seed >>> 0 || 1; return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296); }
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => k * k * (3 - 2 * k);
const span = (t, a, b) => clamp((t - a) / (b - a));
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixHex = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* ---------- shape helpers ---------- */
/** A smooth closed outline through a few points. */
function smooth(pts, steps = 6) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  return out;
}
/** A smooth open line through a few points. */
function curve(pts, steps = 6) {
  const q = [pts[0], ...pts, pts[pts.length - 1]], out = [];
  for (let i = 1; i < q.length - 2; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps, t2 = t * t, t3 = t2 * t, [p0, p1, p2, p3] = [q[i - 1], q[i], q[i + 1], q[i + 2]];
    out.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)));
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function oval(cx, cy, rx, ry = rx, rot = 0, n = 18) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * c - y * s, cy + x * s + y * c]; });
}
function trace(ctx, pts, closed = true) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (closed) ctx.closePath(); }
const part = (role, pts, more) => ({ role, pts, ...more });
/** The smallest box around a drawing, with room for outlines and shadows. */
function fit(parts, scale, room = 7) { let x0 = 0, x1 = 0, y0 = 0, y1 = 0; for (const p of parts) for (const [x, y] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const m = room * Math.sqrt(Math.max(1, scale)); return { w: Math.ceil((x1 - x0) * scale + m * 2), h: Math.ceil((y1 - y0) * scale + m * 2), ox: Math.ceil(-x0 * scale + m), oy: Math.ceil(-y0 * scale + m) }; }
const move = (parts, dx, dy, sx = 1, sy = sx) => parts.map((p) => ({ ...p, w: p.w && p.w * Math.abs(sy), pts: p.pts.map(([x, y]) => [x * sx + dx, y * sy + dy]) }));

/* ---------- the cast. Feet at 0,0, facing right ---------- */
/** Dilly, a nine-banded armadillo. Startled armadillos really do jump straight up. */
function dilly({ walk = 0, legs = 1, wide = false, happy = false, up = 0, lean = 0 } = {}) {
  const swing = (o) => Math.sin(walk * Math.PI * 2 + o) * 4.4 * legs, lift = (o) => Math.max(0, Math.cos(walk * Math.PI * 2 + o)) * 3 * legs;
  const bob = Math.abs(Math.sin(walk * Math.PI * 2)) * 1.1 * legs;
  const leg = (x, o, back) => { const a = swing(o), l = lift(o) + up * (back ? -1 : 2.5), x2 = x + a + up * (back ? -4 : 4); return part(back ? 'skinDark' : 'skin', smooth([[x - 3.4, -9], [x + 3.4, -9], [x2 + 3.4, -l - 1.4], [x2 + 5, -l], [x2 - 3, -l]], 3)); };
  const tw = Math.sin(walk * Math.PI * 2 + 1) * 1.6, B = (pts) => pts.map(([x, y]) => [x, y - bob + x * lean]);
  const eyeR = wide ? 3.3 : 2.5;
  return [
    leg(-7, Math.PI, true), leg(10, 0, true),
    part('tail', B(smooth([[-15, -13], [-22, -10 - tw], [-30, -7 - tw * 2], [-37, -8 - tw * 3], [-30, -4.5 - tw * 2], [-21, -5 - tw], [-14, -6]], 4))),
    part('shell', B(smooth([[-18, -5], [-18.5, -14], [-12, -22], [-2, -25], [7, -22.5], [13, -15], [13, -6], [-2, -3.5]]))),
    part('shellLit', B(smooth([[-14, -16], [-10, -21.5], [-2, -24], [6, -21.5], [2, -20], [-6, -19]]))),
    part('shellDark', B(smooth([[-17.5, -8], [-6, -7], [6, -7.5], [13, -9], [12.5, -5.5], [-2, -3.5], [-17, -4.5]]))),
    ...[-9.5, -6, -2.5, 1, 4.5].map((x, i) => part('band', B(curve([[x + 0.8, -23.4 + Math.abs(x + 2) * 0.28], [x - 1.4, -15], [x - 0.2, -5]])), { open: true, w: 1.1, i })),
    leg(-11, 0, false), leg(6, Math.PI, false),
    part('skinDark', B(smooth([[14.5, -20], [12, -28], [15.5, -31], [18.5, -21]]))),
    part('skin', B(smooth([[10, -11], [12, -20], [19, -22.5], [26, -18], [34, -11], [35, -8], [30, -6.6], [18, -6]]))),
    part('belly', B(smooth([[14, -7], [24, -9.5], [34, -8.6], [30, -6.4], [18, -5.6]]))),
    part('skin', B(smooth([[17.5, -20], [16.5, -29], [20.5, -31.5], [22.5, -21]]))),
    part('ear', B(smooth([[18.8, -21.5], [18.4, -27.5], [20.2, -28.6], [21.2, -22]]))),
    part('nose', B(oval(34.6, -9.4, 1.9, 1.6))),
    part('cheek', B(oval(22, -10.8, 2.6, 1.7))),
    ...(happy ? [part('ink', B(curve([[21.4, -14.4], [24, -17], [26.6, -14.4]])), { open: true, w: 1.5 })] : [part('white', B(oval(24, -15.4, eyeR + 0.6, eyeR + 1))), part('ink', B(oval(24.7, -15.2, eyeR - 0.5, eyeR + 0.1))), part('white', B(oval(25.4, -16.7, 0.95)))]),
    part('scarf', B(smooth([[9, -19], [15, -12], [14, -5], [8.6, 0.6], [6.6, -7], [6, -14]], 4))),
    part('scarfLit', B(smooth([[8.6, -17], [11.6, -12.5], [9.6, -9], [7.4, -13]], 3))),
  ];
}
/** A goofy ghoul from the Roaring Wall. It wears a traffic cone. */
function ghoul({ sway = 0, boo = 0 } = {}) {
  const s = Math.sin(sway * Math.PI * 2), arm = -12 - boo * 15 + s * 2;
  const L = (pts) => pts.map(([x, y]) => [x + s * 1.6 * (-y / 34) - boo * 5 * (-y / 34), y * (1 + boo * 0.12)]);
  return [
    part('ghoulDark', L(smooth([[9, -18], [16, arm - 4], [20, arm], [17, arm + 4], [9, -12]], 4))),
    part('ghoul', L(smooth([[-12, 0], [-13, -16], [-9, -31], [0, -36], [9, -31], [13, -16], [13, 0], [9, -4], [5, 0], [0.5, -4], [-4, 0], [-8, -4]], 5))),
    part('ghoulLit', L(smooth([[-10.5, -14], [-8, -28], [-1, -33.5], [-4, -26], [-7, -14]], 5))),
    part('ghoulDark', L(smooth([[-9, -18], [-18, arm - 5], [-23, arm - 1], [-19, arm + 4], [-9, -12]], 4))),
    part('white', L(oval(-5.4, -24, 4.6, 5.2 + boo))), part('white', L(oval(4.6, -24, 4, 4.6 + boo))),
    part('ink', L(oval(-6.8, -23.4, 1.7, 2.1))), part('ink', L(oval(3, -23.4, 1.6, 2))),
    part('mouth', L(smooth([[-7, -15], [0, -16], [5, -15], [2, -10 + boo * 3], [-4, -10 + boo * 3]], 4))),
    part('white', L([[-4.4, -15.4], [-1.8, -15.6], [-3, -12.8]])),
    part('cone', L([[-11, -33], [11, -33], [11, -36], [-11, -36]])), part('cone', L([[-7, -36], [7, -36], [2, -50], [-2, -50]])), part('coneStripe', L([[-4.6, -41.4], [4.6, -41.4], [3.2, -45.4], [-3.2, -45.4]])),
  ];
}
/** A cottontail. `hop` 0 sits, 1 stretches out. */
function bunny({ hop = 0, happy = false } = {}) {
  const e = hop * 7;
  return [
    part('puff', oval(-10 - hop * 2, -7 - hop, 3.2)),
    part('furDark', smooth([[-9, -3], [-4 - hop * 6, -5], [-1 - hop * 7, 0], [-10 - hop * 5, 0]], 4)),
    part('fur', smooth([[-10 - hop, -5], [-7, -13 + hop * 2], [2, -13 + hop], [8 + hop * 2, -9], [7, -2], [0, -0.6], [-8, -1]])),
    part('furDark', smooth([[4, -17], [1 - e, -30 + e], [4.4 - e, -31 + e], [8, -19]], 4)),
    part('fur', smooth([[2, -10], [4, -18], [11, -19], [15.6, -13], [12, -8.4], [5, -7.6]])),
    part('fur', smooth([[7, -17], [6.4 - e, -31 + e], [10 - e, -32 + e], [11, -18]], 4)),
    part('ear', smooth([[8.2, -19], [7.8 - e, -28 + e], [9.4 - e, -28.6 + e], [9.8, -19]], 3)),
    part('belly', smooth([[2, -4], [7, -6], [8, -1], [1, -0.4]], 4)),
    part('fur', oval(7 + hop * 5, -1.6, 3.2, 1.9)),
    ...(happy ? [part('ink', curve([[9.4, -13.4], [11, -15.2], [12.6, -13.4]]), { open: true, w: 1.2 })] : [part('ink', oval(11, -14, 1.5, 1.9)), part('white', oval(11.5, -14.8, 0.6))]),
    part('nose', oval(15.2, -12.6, 1.1, 0.9)),
  ];
}
function cage(open = 0) {
  const bars = []; for (let x = -13; x <= 13; x += 5.2) bars.push([[x, -2], [x, -29]]);
  return [
    part('iron', [[-16, 0], [16, 0], [16, -3], [-16, -3]]), part('iron', smooth([[-16, -28], [-12, -33], [0, -36], [12, -33], [16, -28]], 4)), part('ironLit', [[-14, -30], [10, -30], [10, -31.4], [-14, -31.4]]),
    part('iron', oval(0, -38, 2.6)),
    ...bars.map(([a, b], i) => part('iron', open && i < 5 ? [[a[0] - open * (8 + i * 2.4), a[1]], [b[0] - open * (8 + i * 1.4), b[1]]] : [a, b], { open: true, w: 1.7 })),
  ];
}

/* ---------- eight seconds of play ---------- */
function play(time) {
  const t = ((time % LOOP) + LOOP) % LOOP, s = { t, dust: [], stars: [] };
  const walkIn = span(t, 0.2, 2.5), fall = span(t, 2.95, 3.85), land = span(t, 3.85, 4.15), back = span(t, 4.15, 4.6);
  s.dx = lerp(34, 124, walkIn); s.dy = 0; s.dilly = 'stand'; s.sx = 1; s.sy = 1;
  if (t < 2.5) { s.dilly = 'walk'; s.phase = (walkIn * 7) % 1; }
  else if (t < 2.95) { s.dilly = 'wide'; s.dx -= Math.sin(span(t, 2.5, 2.95) * Math.PI) * 5; const q = span(t, 2.75, 2.95); s.sy = 1 - q * 0.28; s.sx = 1 + q * 0.2; }
  else if (t < 3.85) { s.dilly = 'jump'; s.dx = lerp(124, 196, fall); s.dy = -Math.sin(fall * Math.PI) * 40 - fall * 24; s.sy = 1.12; s.sx = 0.92; }
  else if (t < 4.6) { s.dilly = 'happy'; s.dx = lerp(196, 188, back); s.dy = t < 4.15 ? -24 * (1 - land) : -Math.sin(back * Math.PI) * 9; if (t < 4.15) { s.sy = 1 - Math.sin(land * Math.PI) * 0.3; s.sx = 1 + Math.sin(land * Math.PI) * 0.25; } }
  else { s.dx = 188; s.dilly = 'happy'; if (t > 5.4 && t < 7.4) { const j = (t * 2) % 1; s.dy = -Math.sin(j * Math.PI) * 10; } }
  s.ghoul = t < 3.85 ? { x: 198, y: 0, sway: (time * 0.7) % 1, boo: ease(span(t, 2.4, 2.7)) * (1 - span(t, 3.4, 3.8) * 0.4) } : null;
  s.poof = t >= 3.85 && t < 5 ? { x: 198, y: -18, k: span(t, 3.85, 5) } : null;
  s.open = ease(span(t, 4.7, 5));
  const free = span(t, 5, 6.6), off = span(t, 7.3, 9.1);
  const hops = (k, n) => { const j = (k * n) % 1; return k > 0 && k < 1 ? Math.sin(j * Math.PI) : 0; };
  s.bunny = { x: lerp(246, 235, free) + off * 130, y: -hops(free, 2) * 13 - hops(off, 5) * 16 - (t > 6.6 && t < 7.3 ? Math.sin(((t * 2.4) % 1) * Math.PI) * 8 : 0), hop: Math.max(hops(free, 2), hops(off, 5)), flip: free > 0 && off === 0, happy: t > 5 && off === 0, front: t > 5 };
  s.bloom = t < 3.85 ? 0 : t < 8.7 ? ease(span(t, 3.85, 6.2)) : 1 - span(t, 8.7, LOOP);
  s.hit = t >= 3.85 && t < 4.05;
  return s;
}
const POSES = {
  walk0: () => dilly({ walk: 0 }), walk1: () => dilly({ walk: 1 / 8 }), walk2: () => dilly({ walk: 2 / 8 }), walk3: () => dilly({ walk: 3 / 8 }), walk4: () => dilly({ walk: 4 / 8 }), walk5: () => dilly({ walk: 5 / 8 }), walk6: () => dilly({ walk: 6 / 8 }), walk7: () => dilly({ walk: 7 / 8 }),
  stand: () => dilly({ legs: 0 }), wide: () => dilly({ legs: 0, wide: true }), jump: () => dilly({ legs: 0, wide: true, up: 1, lean: -0.12 }), happy: () => dilly({ legs: 0, happy: true }),
  ghoul0: () => ghoul({ sway: 0 }), ghoul1: () => ghoul({ sway: 0.25 }), ghoul2: () => ghoul({ sway: 0.5 }), ghoul3: () => ghoul({ sway: 0.75 }), boo1: () => ghoul({ sway: 0.1, boo: 0.5 }), boo2: () => ghoul({ sway: 0.1, boo: 1 }),
  bunny0: () => bunny(), bunny1: () => bunny({ hop: 0.5 }), bunny2: () => bunny({ hop: 1 }), bunnyHappy: () => bunny({ happy: true }),
  cage0: () => cage(0), cage1: () => cage(1),
};
/** Which drawings to show, and where, back to front. The same list for every style. */
function castAt(time) {
  const s = play(time), out = [];
  const d = s.dilly === 'walk' ? 'walk' + Math.floor(s.phase * 8) : s.dilly;
  const bun = { pose: s.bunny.happy ? 'bunnyHappy' : 'bunny' + Math.round(s.bunny.hop * 2), x: s.bunny.x, y: GROUND + s.bunny.y - (s.bunny.front ? 0 : 3), flip: s.bunny.flip, sx: 1, sy: 1 };
  if (!s.bunny.front) out.push(bun);
  out.push({ pose: s.open > 0.5 ? 'cage1' : 'cage0', x: 246, y: GROUND, sx: 1, sy: 1 });
  if (s.ghoul) out.push({ pose: s.ghoul.boo > 0.7 ? 'boo2' : s.ghoul.boo > 0.25 ? 'boo1' : 'ghoul' + Math.floor(s.ghoul.sway * 4), x: s.ghoul.x, y: GROUND, sx: 1, sy: 1 });
  if (s.bunny.front) out.push(bun);
  out.push({ pose: d, x: s.dx, y: GROUND + s.dy, sx: s.sx, sy: s.sy, shadow: s.dy });
  return { s, out };
}

/* ---------- the place ---------- */
const PLACE = {
  farHill: curve([[-10, 92], [40, 80], [95, 88], [150, 76], [215, 86], [270, 74], [330, 84]], 10),
  nearHill: curve([[-10, 106], [50, 97], [110, 104], [170, 95], [240, 103], [330, 96]], 10),
  arches: [[52, 34], [160, 40], [268, 34]],
};

/* ---------- the storybook map, 320 x 200. Loosely from the hand sketch, not to scale ---------- */
const MAP = {
  W: 320, H: 200,
  creek: curve([[-10, 26], [40, 31], [90, 21], [150, 29], [200, 20], [250, 23], [330, 30]], 10),
  roads: [
    curve([[40, 48], [90, 42], [150, 51], [205, 46], [245, 52], [272, 74], [270, 120], [262, 160], [268, 206]], 8),
    curve([[62, 45], [68, 85], [64, 130], [76, 206]], 8), curve([[118, 45], [128, 80], [124, 112], [104, 150], [116, 206]], 8),
    curve([[172, 48], [180, 90], [176, 130], [205, 165], [264, 168]], 8), curve([[68, 85], [100, 80], [127, 82]], 8), curve([[64, 130], [90, 128], [110, 134]], 8),
    curve([[125, 108], [150, 116], [178, 106]], 8), curve([[180, 84], [215, 84], [246, 92], [248, 130], [270, 140]], 8), curve([[245, 52], [250, 34], [246, -6]], 6),
  ],
  bridge: [249, 25], trike: [204, 118], garden: [214, 34], school: [292, 152], start: [64, 130],
};
MAP.trip = (() => { const r = MAP.roads, a = r[1].slice(8, 17).reverse(), b = r[4], c = r[2].slice(8, 16), d = r[6]; return [...a, ...b, ...c, ...d].filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.4); })();
function along(path, k) {
  if (!path.len) { path.len = [0]; for (let i = 1; i < path.length; i++) path.len.push(path.len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); }
  const L = path.len[path.len.length - 1] * clamp(k); let i = 1; while (i < path.length - 1 && path.len[i] < L) i++;
  const f = clamp((L - path.len[i - 1]) / (path.len[i] - path.len[i - 1] || 1)); return [lerp(path[i - 1][0], path[i][0], f), lerp(path[i - 1][1], path[i][1], f)];
}
const nearRoad = (x, y, d) => MAP.roads.some((r) => r.some((p, i) => i % 2 === 0 && Math.hypot(p[0] - x, p[1] - y) < d));
MAP.trees = (() => {
  const r = rng(77), out = [], clear = [MAP.trike, MAP.garden, MAP.school, MAP.bridge];
  for (let i = 0; i < 900 && out.length < 74; i++) {
    const x = 30 + r() * 250, y = 48 + r() * 146;
    if (nearRoad(x, y, 10) || clear.some((c) => Math.hypot(c[0] - x, c[1] - 4 - y) < 29) || out.some((o) => Math.hypot(o[0] - x, o[1] - y) < 9.5)) continue;
    out.push([x, y, 0.75 + r() * 0.5, r()]);
  }
  return out.sort((a, b) => a[1] - b[1]);
})();
MAP.dark = (() => { const r = rng(9), out = []; for (let i = 0; i < 400 && out.length < 30; i++) { const x = 288 + r() * 34, y = 50 + r() * 84; if (out.every((o) => Math.hypot(o[0] - x, o[1] - y) > 8)) out.push([x, y, 0.9 + r() * 0.5, r()]); } return out.sort((a, b) => a[1] - b[1]); })();
/** The metal Triceratops, our own cartoon. Feet at 0,0. */
function trike() {
  return [
    part('metalDark', smooth([[9, -8], [10, 0], [14, 0], [14, -8]], 2)), part('metalDark', smooth([[-9, -8], [-8, 0], [-4, 0], [-4, -8]], 2)),
    part('metal', smooth([[-14, -6], [-24, -4], [-16, -13], [-6, -19], [6, -18], [13, -12], [12, -5], [-2, -4]])),
    part('metalLit', smooth([[-12, -13], [-4, -17.5], [6, -17], [0, -14.5]])),
    part('metal', smooth([[3, -7], [4, 0], [8, 0], [9, -7]], 2)), part('metal', smooth([[-14, -7], [-13, 0], [-9, 0], [-8, -7]], 2)),
    part('metalDark', smooth([[8, -9], [6, -22], [13, -27], [19, -21], [18, -10]])),
    part('metal', smooth([[11, -8], [12, -17], [20, -18], [27, -10], [25, -6], [14, -5]])),
    part('horn', [[15, -17], [22, -28], [19, -16]]), part('horn', [[19, -16.500], [28, -25], [22.500, -14]]), part('horn', [[24, -12], [29, -15], [26, -9.500]]),
    part('ink', oval(19, -12.500, 1.300)),
  ];
}
