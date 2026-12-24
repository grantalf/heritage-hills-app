/* MOONLIGHT TOWER, the pictures and sound. Old rules on purpose: a 176 by 264 picture, three colors
   per character, 8 by 8 building blocks, and no smoothing anywhere. */
'use strict';
const Climb = (() => {
  const R = ClimbRules, { W, H, Y, FLOOR, TOP } = R;
  const C = { k: '#000000', n: '#000058', b: '#0040c8', s: '#3cbcfc', w: '#fcfcfc', g: '#8890a8', d: '#2c3860', t: '#fcc48c', B: '#b45414', r: '#f83800', p: '#a880fc', P: '#5c38d0', o: '#fc7830', y: '#fcdc70', Y: '#f8b000', e: '#58d854', E: '#006820', m: '#f878b8' };

  /* ---------- characters, one letter per pixel ---------- */
  const HEAD = ['....B..B........', '...BtB.BtB......', '...BtBBBtB......', '...BtttttttB....', '..BBttt.tttB....', '.BtBttt.ttttB...', '.tBtBttttttttB..', 'BtBtBrrrrttttk..'];
  const ART = {
    stand: [...HEAD, 'tBtBtrrrrr......', 'BtBtBttrttB.....', 'tBtBtttrtttB....', 'BtBtBttttttB....', '.BtBtBttttB.....', '..BBBttttB......', '....BB..BB......', '...BBB..BBB.....'],
    walk1: [...HEAD, 'tBtBtrrrrr......', 'BtBtBttrttB.....', 'tBtBttrrttttB...', 'BtBtBttttttB....', '.BtBtBttttB.....', '..BBBttttBB.....', '..BBB....BBB....', '..BB.......B....'],
    walk2: [...HEAD, 'tBtBtrrrrr......', 'BtBtBttrttB.....', 'tBtBtttrttB.....', 'BtBtBttttB......', '.BtBtBtttB......', '..BBBtttB.......', '....BBBB........', '....BBBBB.......'],
    jump: ['....B..B....BB..', '...BtB.BtB.BtB..', '...BtBBBtB.tB...', '...BtttttttBt...', '..BBttt.tttB....', '.BtBttt.ttttB...', '.tBtBttttttttB..', 'BtBtBrrrrttttk..', 'tBtBtrrrrr......', 'BtBtBttrttB.....', 'tBtBtttrttB.....', 'BtBtBttttttBB...', '.BtBtBttttBBBB..', '..BBBtttBB..BB..', '.BBBB...........', '.BB.............'],
    cheer: ['.B..B..B...B....', '.tBBtB.BtB.Bt...', '..tBtBBBtB.t....', '..tBtttttttB....', '..BBtBttBttB....', '.BtBttttttttB...', '.tBtBttttttttB..', 'BtBtBrrrrttttk..', 'tBtBtrrrrr......', 'BtBtBttrttB.....', 'tBtBtttrttB.....', 'BtBtBttttttB....', '.BtBtBttttB.....', '..BBBttttB......', '....BB..BB......', '...BBB..BBB.....'],
    ghoul1: ['.......oo.......', '......oooo......', '......wwww......', '.....oooooo.....', '....wwwwwwww....', '...oooooooooo...', '....pppppppp....', '...ppwwppwwpp...', '..pppw.ppw.ppp..', '.ppppwwppwwpppp.', '.p.pppppppppp.p.', '...ppp....ppp...', '...pppppppppp...', '...PPppppppPP...', '...PP.pppp.PP...', '...P...PP...P...'],
    ghoul2: ['......oo........', '.....oooo.......', '.....wwww.......', '....oooooo......', '...wwwwwwww.....', '...oooooooooo...', '....pppppppp....', '...ppwwppwwpp...', '.pppp.wpp.wpppp.', '.p.ppwwppwwpp.p.', '...pppppppppp...', '...pppp..pppp...', '...pppppppppp...', '...PPppppppPP...', '....PPppppPP....', '....P..PP..P....'],
    boss: ['..........oo..........', '.........oooo.........', '........wwwwww........', '.......oooooooo.......', '......wwwwwwwwww......', '.....oooooooooooo.....', '...oooooooooooooooo...', '.....pppppppppppp.....', '....pppppppppppppp....', '...ppwwwwppppwwwwpp...', '...ppwwwwppppwwwwpp...', '..pppw..wppppw..wppp..', '.ppppw..wppppw..wpppp.', 'pppppwwwwppppwwwwppppp', 'pp.pppppppppppppppp.pp', 'pp.ppyyyyyyyyyyyypp.pp', '...ppywywywywywyypp...', '...ppyyyyyyyyyyyypp...', '...pppyyyyyyyyyyppp...', '...pppppppppppppppp...', '...PPppppppppppppPP...', '...PPPP.PPPPPP.PPPP...', '...PPP...PPPP...PPP...', '...PP.....PP.....PP...'],
    lamp: ['..yyyy..', '.ywyyyy.', 'ywyyyyyy', 'ywyyyyyy', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '..gggg..', '..gggg..', '...gg...'],
    cone: ['....oo....', '...oooo...', '...wwww...', '..oooooo..', '..wwwwww..', '.oooooooo.', 'oooooooooo'],
    bat1: ['gg..........gg', '.ggg..gg..ggg.', '.ggggggggggggg', '..gggggggggg..', '.....gggg.....', '......gg......'], bat2: ['......gg......', '.....gggg.....', '..gggggggggg..', '.gggg.gg.gggg.', 'ggg........ggg', 'g............g'],
    heart: ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], empty: ['.dd.dd.', 'd..d..d', 'd.....d', '.d...d.', '..d.d..', '...d...'],
    box: ['yyyyyyyyyyyy', 'yYYYYYYYYYYy', 'yYkkkkkkkkYy', 'yYkwkkkkekYy', 'yYkwkkkkekYy', 'yYkkkkkkkkYy', 'yYYYYYYYYYYy', 'yyyyyyyyyyyy'],
  };
  const FONT = '000000000000005F00000007000700147F147F14242A7F2A12231308646236495522500005030000001C2241000041221C0008081C08080808083E0808005030000008080808080060600000201008040 2'.replace(/ /g, '');
  const GLYPH = { 0: '3E5149453E', 1: '00427F4000', 2: '4261514946', 3: '2141454B31', 4: '1814127F10', 5: '2745454539', 6: '3C4A494930', 7: '0171090503', 8: '3649494936', 9: '064949291E', A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941', F: '7F09090901', G: '3E4149497A', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '4649494931', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807', Z: '6151494543', '!': '00005F0000', '.': '0060600000', ',': '0050300000', "'": '0000070000', '-': '0808080808', ':': '0036360000', '?': '0201510906', '/': '2010080402' };
  void FONT;

  const pic = {}, make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function sprite(name, swap) { const key = name + (swap ? JSON.stringify(swap) : ''); if (!pic[key]) { const a = ART[name], c = make(a[0].length, a.length), x = c.getContext('2d'); a.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = C[(swap && swap[ch]) || ch]; x.fillRect(i, j, 1, 1); })); pic[key] = c; } return pic[key]; }
  function put(x, name, u, v, flip, swap) { const c = sprite(name, swap); u = Math.round(u - c.width / 2); v = Math.round(v - c.height); if (flip) { x.save(); x.translate(u + c.width, v); x.scale(-1, 1); x.drawImage(c, 0, 0); x.restore(); } else x.drawImage(c, u, v); }
  function text(x, str, u, v, color = 'w', center = false) { str = str.toUpperCase(); if (center) u -= Math.floor((str.length * 7 - 1) / 2); x.fillStyle = C[color]; for (const ch of str) { const g = GLYPH[ch]; if (g) for (let i = 0; i < 5; i++) { const col = parseInt(g.substr(i * 2, 2), 16); for (let j = 0; j < 7; j++) if (col & (1 << j)) x.fillRect(Math.round(u) + i, Math.round(v) + j, 2, 1); } u += 7; } }
  const rand = (i, j = 0) => { let n = (i * 374761393 + j * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  /* ---------- the tower, drawn once: dark, and lit ---------- */
  function backdrop(lit) {
    const h = FLOOR + 40, c = make(W, h), x = c.getContext('2d'), box = (col, a, b, w, t) => { x.fillStyle = C[col]; x.fillRect(a, b, w, t); };
    box('k', 0, 0, W, h);
    /* the sky turns bluer as you climb, in steps of dots */
    for (let v = 0; v < h; v++) { const k = Math.floor(Math.max(0, Math.min(1, (FLOOR - 260 - v) / 760)) * 12) + (lit ? 5 : 0); x.fillStyle = lit ? C.b : C.n; for (let u = 0; u < W; u++) if (BAY[(v & 3) * 4 + (u & 3)] < k) x.fillRect(u, v, 1, 1); }
    for (let i = 0; i < 150; i++) { const v = rand(i, 1) * (FLOOR - 130); x.fillStyle = rand(i, 2) > 0.7 ? C.w : C.g; x.fillRect(Math.floor(rand(i, 3) * W), Math.floor(v), 1, 1); }
    /* moon, near the top */
    { const mx = 142, my = Y(1004), r = 20; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const d = u * u + v * v; if (d > r * r) continue; const crater = [[-7, -5, 4], [6, 4, 5], [-3, 9, 3], [8, -9, 2]].some(([a, b, q]) => (u - a) ** 2 + (v - b) ** 2 < q * q); x.fillStyle = crater || (u + v > 14 && ((u + v) & 1)) ? C.g : C.w; x.fillRect(mx + u, my + v, 1, 1); } }
    /* clouds */
    for (const [a, hh, n] of [[14, 760, 4], [150, 830, 3], [30, 900, 5], [120, 720, 3], [10, 1050, 3]]) for (let i = 0; i < n; i++) { const u = a + (i - n / 2) * 11, r = 6 + Math.round(rand(i, hh) * 4), v = Y(hh); for (let q = -r; q <= 3; q++) for (let p = -r; p <= r; p++) if (p * p + q * q < r * r) { x.fillStyle = q > -1 ? (lit ? C.s : C.d) : lit ? C.w : C.g; x.fillRect(Math.round(u + p), v + q, 1, 1); } }
    /* the big city, far below: every window goes dark until you win */
    const city = [[0, 46, 18], [16, 70, 14], [32, 52, 16], [50, 92, 12], [64, 60, 16], [96, 78, 15], [112, 104, 13], [127, 66, 16], [144, 84, 14], [160, 56, 18]];
    for (const [a, t, w] of city) { box(lit ? 'P' : 'n', a, FLOOR - 26 - t, w, t + 26); box(lit ? 'p' : 'b', a, FLOOR - 26 - t, w, 1); for (let v = 4; v < t + 20; v += 5) for (let u = 2; u < w - 2; u += 4) { const on = rand(a + u, v) > (lit ? 0.22 : 0.93); if (on) box(lit ? (rand(a, u + v) > 0.8 ? 's' : 'y') : 'd', a + u, FLOOR - 26 - t + v, 2, 2); } }
    { const a = 82, b = FLOOR - 26; for (let r = 0; r < 14; r++) { const w = Math.round(Math.sqrt(196 - r * r)); box(lit ? 'm' : 'd', a - w / 2, b - 18 - r, w, 1); } box(lit ? 'm' : 'd', a - 10, b - 18, 20, 18); box(lit ? 'w' : 'g', a, b - 38, 1, 7); for (let i = -8; i <= 6; i += 4) box('k', a + i, b - 14, 2, 10); }
    for (let i = 0; i < 26; i++) { const u = i * 7 + rand(i, 5) * 4 - 4, r = 6 + rand(i, 6) * 5; for (let q = -r; q <= 8; q++) for (let p = -r; p <= r; p++) if (p * p + q * q * 1.2 < r * r || q > 2) { x.fillStyle = q < -r * 0.3 && ((p + q) & 1) ? C.e : C.E; if (!lit && x.fillStyle === C.e) x.fillStyle = C.E; x.fillRect(Math.round(u + p), Math.round(FLOOR - 9 + q), 1, 1); } }
    /* two legs, cross braces, and the wires that hold it up */
    const L = 74, Q = 100, line = (a, b, a2, b2, col) => { const n = Math.max(Math.abs(a2 - a), Math.abs(b2 - b)); x.fillStyle = C[col]; for (let i = 0; i <= n; i++) x.fillRect(Math.round(a + ((a2 - a) * i) / n), Math.round(b + ((b2 - b) * i) / n), 1, 1); };
    for (const [hh, reach] of [[380, 96], [690, 110], [1050, 120]]) { line(L, Y(hh), L - reach, Y(hh - 330), 'd'); line(Q + 3, Y(hh), Q + 3 + reach, Y(hh - 330), 'd'); }
    for (let v = Y(TOP) - 64; v < FLOOR; v += 26) { line(L + 2, v, Q, v + 26, lit ? 'b' : 'd'); line(Q, v, L + 2, v + 26, lit ? 'b' : 'd'); box(lit ? 's' : 'b', L, v, Q - L + 3, 1); }
    for (const a of [L, Q]) { box(lit ? 's' : 'b', a, Y(TOP) - 64, 3, FLOOR - Y(TOP) + 64); box(lit ? 'w' : 's', a, Y(TOP) - 64, 1, FLOOR - Y(TOP) + 64); }
    /* the ground */
    for (let u = 0; u < W; u += 8) { box('E', u, FLOOR, 8, 4); box('e', u, FLOOR, 8, 1); box('e', u + 2, FLOOR + 1, 2, 1); box('B', u, FLOOR + 4, 8, 36); box('k', u, FLOOR + 11, 8, 1); box('k', u + (((FLOOR + 12) >> 3) & 1 ? 0 : 4), FLOOR + 4, 1, 7); box('k', u, FLOOR + 19, 8, 1); box('k', u + 7, FLOOR + 12, 1, 7); box('k', u, FLOOR + 27, 8, 1); box('k', u + 3, FLOOR + 20, 1, 7); }
    /* the crown that carries the six lamps */
    const cy = Y(TOP) - 66; box('g', 28, cy, 120, 3); box('w', 28, cy, 120, 1); box('g', 86, cy - 14, 4, 14); for (const a of [40, 64, 112, 136]) line(88, cy - 14, a, cy, 'g'); line(76, cy + 2, 40, cy + 20, 'd'); line(100, cy + 2, 136, cy + 20, 'd');
    return c;
  }

  let dark, bright;
  /** Draws one picture of the world onto a 176 by 264 canvas. */
  function draw(x, s, clock = 0, hud = true) {
    if (!dark) { dark = backdrop(false); bright = backdrop(true); }
    const cam = Math.round(s.cam), h = s.hero, box = (col, a, b, w, t) => { x.fillStyle = C[col]; x.fillRect(Math.round(a), Math.round(b), w, t); };
    x.imageSmoothingEnabled = false; x.globalAlpha = 1; x.drawImage(dark, 0, -cam);
    const all = s.lampsOn >= 6; if (s.lampsOn > 0) { // the light spreads down the tower, one lamp at a time
      const reach = all ? FLOOR + 40 : Y(TOP) - 60 + s.lampsOn * 34; x.drawImage(bright, 0, 0, W, reach, 0, -cam, W, reach); }
    for (let i = 0; i < 7; i++) if (Math.sin(clock * 3 + i * 2) > 0.6) { const u = Math.floor(rand(i, 9) * W), v = Math.floor(rand(i, 8) * (FLOOR - 240)) - cam; box('w', u - 1, v, 3, 1); box('w', u, v - 1, 1, 3); }
    /* six lamps on the crown */
    const cy = Y(TOP) - 63 - cam; for (let i = 0; i < 6; i++) { const u = 34 + i * 21.6, on = i < s.lampsOn, have = s.lamps[i].got; if (on) { x.fillStyle = C.y; const len = 58; for (let v = 8; v < len; v++) for (let p = -v * 0.42; p <= v * 0.42; p++) if (((Math.round(u + p) + v) & 1) === 0 && ((v + i) & 1)) x.fillRect(Math.round(u + p), cy + v, 1, 1); } put(x, 'lamp', u, cy + 10, false, on ? null : have || s.phase === 'win' ? { y: 'g', w: 'w', g: 'd' } : { y: 'd', w: 'd', g: 'd' }); }
    /* beams */
    for (const p of s.P) {
      const v = p.y - cam; if (v < -10 || v > H + 4 || p.kind === 'ground' || p.gone) continue; const jig = p.shake ? Math.round(Math.sin(p.shake * 60)) : 0, a = Math.round(p.x) + jig;
      const [top, mid, low] = p.kind === 'plank' ? ['y', 'B', 'B'] : p.kind === 'lift' ? ['w', 'e', 'E'] : p.kind === 'save' ? ['w', 'Y', 'B'] : p.kind === 'crown' ? ['w', 'g', 'd'] : ['w', 's', 'b'];
      box(top, a, v, p.w, 1); box(mid, a, v + 1, p.w, 4); box(low, a, v + 5, p.w, 2);
      if (p.kind === 'plank') { for (let u = 7; u < p.w; u += 8) box('k', a + u, v, 1, 7); box('k', a + 4, v + 3, 1, 1); box('k', a + p.w - 5, v + 3, 1, 1); if (p.shake) box('k', a + p.w / 2, v, 1, 7); } else for (let u = 0; u < p.w - 3; u += 8) { box('k', a + u + 3, v + 2, 2, 2); }
      if (p.kind === 'lift') { box('g', a + 2, v - 3, 2, 3); box('g', a + p.w - 4, v - 3, 2, 3); }
      if (p.kind === 'save') { const lit = s.save.p === p.i; put(x, 'box', a + p.w - 10, v, false, lit ? { k: 'e', w: 'w', e: 'w' } : null); }
    }
    for (const l of s.lamps) if (!l.got) { const v = l.y - cam + 5 + Math.round(Math.sin(clock * 4 + l.x) * 1.5); if (v > -12 && v < H + 12) { put(x, 'lamp', l.x, v); if (Math.sin(clock * 6 + l.x) > 0.5) { box('w', l.x - 8, v - 8, 1, 3); box('w', l.x - 9, v - 7, 3, 1); } } }
    /* cage on the crown */
    { const u = 146, v = Y(TOP) - cam; if (v < H + 40 && v > -40) { const open = s.won > 3; box('g', u - 12, v - 2, 24, 2); box('g', u - 12, v - 22, 24, 2); box('w', u - 12, v - 22, 24, 1); box('g', u - 3, v - 25, 6, 3); if (!open) { for (let i = 0; i < 6; i++) box('g', u - 12 + i * 4.6, v - 20, 1, 18); if (!s.bats.length) for (let i = 0; i < 3; i++) put(x, Math.floor(clock * 6 + i) % 2 ? 'bat1' : 'bat2', u - 2 + (i - 1) * 5, v - 6 - (i % 2) * 6, i % 2, { g: 'p' }); } else { box('g', u - 12, v - 20, 1, 18); box('g', u + 11, v - 20, 1, 18); for (let i = 0; i < 4; i++) box('g', u - 22 + i * 2, v - 20, 1, 18); } } }
    for (const b of s.bats) { const k = b.t, a = 146 - Math.sin(k * 1.3 + b.k * 2) * (24 + k * 26), v = Y(TOP) - 14 - k * 34 - cam + Math.sin(k * 5 + b.i) * 6 + (s.cam > 60 ? s.cam * 0.4 : 0); put(x, Math.floor(clock * 9 + b.i) % 2 ? 'bat1' : 'bat2', ((a % (W + 30)) + W + 30) % (W + 30) - 15, v, false, { g: 'k' }); }
    /* ghouls, Blackout, cones */
    for (const g of s.ghouls) if (g.alive) { const v = s.P[g.p].y - cam; if (v > -4 && v < H + 20) put(x, Math.floor(clock * 5 + g.i) % 2 ? 'ghoul1' : 'ghoul2', g.x, v, g.dir < 0); }
    const b = s.boss; if (b.alive) { const v = b.y - cam, flat = b.awake && b.vy === 0 && b.wait < 0.35 && b.hurt <= 0; if (v < H + 30) { const hurt = b.hurt > 0 && Math.floor(b.hurt * 6) % 2, sp = sprite('boss', hurt ? { p: 'm', P: 'r' } : { p: 'P', P: 'n' }); const ht = flat ? 19 : 24, wd = flat ? 27 : 22; x.drawImage(sp, Math.round(b.x - wd / 2), Math.round(v - ht), wd, ht); } }
    for (const c of s.cones) if (c.warn > 0) { if (Math.floor(c.warn * 5) % 2) text(x, '!', c.x - 3, 16, 'r'); } else put(x, 'cone', c.x, c.y - cam);
    /* Dilly */
    const blink = h.safe > 0 && Math.floor(h.safe * 6) % 2 === 0; if (!blink) { const cheer = s.phase === 'win' && h.on >= 0, name = cheer ? 'cheer' : h.on < 0 ? 'jump' : Math.abs(h.vx) > 8 ? ['walk1', 'stand', 'walk2', 'stand'][Math.floor(h.run / 7) % 4] : 'stand'; for (const off of h.x < 10 ? [0, W + 12] : h.x > W - 10 ? [0, -W - 12] : [0]) put(x, name, h.x + off, h.y - cam + (h.land > 0 ? 1 : 0) - (cheer ? Math.abs(Math.round(Math.sin(s.won * 7) * 5)) : 0), h.face < 0); }
    /* puffs and sparks */
    for (const f of s.fx) { const n = f.kind === 'spark' ? 8 : 6, r = 4 + f.t * 34; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, z = f.t < 0.25 ? 3 : f.t < 0.45 ? 2 : 1; box(f.kind === 'spark' ? (i % 2 ? 'y' : 'w') : f.kind === 'poof' ? (i % 2 ? 'p' : 'w') : 'Y', f.x + Math.cos(a) * r - 1, f.y - cam + Math.sin(a) * r - 1 + (f.kind === 'dust' ? f.t * 60 : 0), z, z); } }
    if (!hud) return;
    box('k', 0, 0, W, 13); for (let i = 0; i < 3; i++) x.drawImage(sprite(i < h.hearts ? 'heart' : 'empty'), 4 + i * 9, 3); for (let i = 0; i < 6; i++) box(s.lamps[i].got ? 'y' : 'd', 48 + i * 7, 3, 4, 6); const ft = String(Math.max(0, Math.min(165, Math.round(((FLOOR - h.y) / TOP) * 165)))).padStart(3, '0'); text(x, ft + ' FT', W - 45, 3, 'w');
    const sign = (str, v, col) => { const l = str.length * 7 + 9; box('k', W / 2 - l / 2, v - 4, l, 15); text(x, str, W / 2, v, col, true); }; // words always get a dark strip behind them
    if (s.note && s.note.until > s.t) sign(s.note.text, 42, s.note.color || 'y');
    if (s.phase === 'win') { if (s.lampsOn >= 6 && s.won < 12) { sign('the light is back!', 22, 'y'); if (s.won > 4) { sign('thank you for', 37, 'w'); sign('rescuing us!', 48, 'w'); } } }
  }

  /* ---------- sound: two square waves, a triangle and noise, like the old machines ---------- */
  function sounds() {
    let ac, out, timer, step = 0, next = 0, on = false; const N = {}; 'C C# D D# E F F# G G# A A# B'.split(' ').forEach((n, i) => { for (let o = 1; o < 8; o++) N[n + o] = 440 * 2 ** ((i - 9 + (o - 4) * 12) / 12); });
    const tone = (type, f, at, len, vol, to) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, at + len * 0.6); g.gain.linearRampToValueAtTime(0.0001, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.02); };
    const hiss = (at, len, vol) => { const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v * (1 - i / n); } const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = b; g.gain.value = vol; q.connect(g).connect(out); q.start(at); };
    /* our own tune: each bar climbs, like the player */
    const LEAD = 'A4 C5 E5 A5 G5 E5 C5 E5|F4 A4 C5 F5 E5 C5 A4 C5|G4 B4 D5 G5 F5 D5 B4 D5|A4 C5 E5 A5 B5 G#5 E5 -|C5 - E5 G5 - C6 - G5|F5 - A5 C6 - A5 F5 -|D5 F5 A5 D6 C6 A5 F5 D5|E5 G#5 B5 E6 - B5 E5 -'.split('|').flatMap((b) => b.split(' '));
    const BASS = 'A2 A2 A3 A2|F2 F2 F3 F2|G2 G2 G3 G2|A2 A2 E3 E2|C3 C3 C2 C3|F2 F2 F3 F2|D3 D3 D2 D3|E2 E2 E3 E2'.split('|').flatMap((b) => b.split(' ')), beat = 60 / 148 / 2;
    const run = () => { if (!on || !ac) return; while (next < ac.currentTime + 0.25) { const i = step % 64, l = LEAD[i], b = BASS[Math.floor(i / 2)]; if (l !== '-') { tone('square', N[l], next, beat * 0.8, 0.045); if (step >= 64) tone('square', N[l] * 1.5, next + 0.01, beat * 0.5, 0.014); } if (i % 2 === 0) tone('triangle', N[b], next, beat * 1.7, 0.13); if (i % 2 === 1) hiss(next, 0.03, 0.035); if (i % 8 === 4) hiss(next, 0.11, 0.08); next += beat; step++; } };
    const FX = { jump: () => tone('square', 260, ac.currentTime, 0.14, 0.06, 620), bonk: () => { tone('square', 700, ac.currentTime, 0.06, 0.08, 180); hiss(ac.currentTime, 0.1, 0.12); }, bossbonk: () => { tone('square', 500, ac.currentTime, 0.2, 0.1, 90); hiss(ac.currentTime, 0.2, 0.16); }, bosspoof: () => { hiss(ac.currentTime, 0.6, 0.2); tone('square', 900, ac.currentTime, 0.6, 0.08, 60); }, hurt: () => tone('sawtooth', 300, ac.currentTime, 0.22, 0.07, 90), lamp: () => ['E5', 'G#5', 'B5', 'E6'].forEach((n, i) => tone('square', N[n], ac.currentTime + i * 0.06, 0.09, 0.07)), save: () => ['C5', 'G5', 'C6'].forEach((n, i) => tone('square', N[n], ac.currentTime + i * 0.09, 0.12, 0.06)), crack: () => hiss(ac.currentTime, 0.18, 0.1), thud: () => tone('triangle', 110, ac.currentTime, 0.12, 0.2, 50), back: () => tone('square', 200, ac.currentTime, 0.2, 0.05, 420), light: (e) => tone('square', N[['E4', 'G#4', 'B4', 'E5', 'G#5', 'B5'][e.x - 1] || 'E6'], ac.currentTime, 0.3, 0.08), win: () => ['E5', 'E5', 'G#5', 'B5', 'A5', 'B5', 'E6'].forEach((n, i) => { tone('square', N[n], ac.currentTime + 0.35 + i * 0.13, 0.2, 0.07); tone('triangle', N[n] / 4, ac.currentTime + 0.35 + i * 0.13, 0.2, 0.14); }) };
    return {
      get on() { return on; },
      set(v) { on = v; if (v && !ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.8; out.connect(ac.destination); } if (ac) v ? ac.resume() : ac.suspend(); clearInterval(timer); if (v) { next = ac.currentTime + 0.1; timer = setInterval(run, 60); } },
      music(v) { clearInterval(timer); if (on && v) { next = ac.currentTime + 0.1; step = 0; timer = setInterval(run, 60); } },
      play(e) { if (on && ac && FX[e.type]) FX[e.type](e); },
    };
  }
  return { draw, sounds, sprite, put, text, backdrop, rand, C, W, H };
})();
