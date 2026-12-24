/* MOONLIGHT TOWER, the rules. No drawing in here, so a robot can play it and prove it can be finished.
   Everything is measured in the big square pixels of the picture. Time runs in steps of 1/60 second. */
'use strict';
const ClimbRules = (() => {
  const W = 176, H = 264, STEP = 1 / 60, TOP = 1088, FLOOR = TOP + 132;
  const Y = (h) => FLOOR - h; // height above the ground -> place in the world
  const G = 430, JUMP = 192, RUN = 78;

  /** x, height, width, kind. In climbing order. */
  const PLATS = [
    [-20, 0, 216, 'ground'],
    [16, 30, 64], [96, 58, 64], [24, 88, 60], [104, 118, 56], [40, 150, 96],
    [8, 182, 40], [72, 210, 40, 'plank'], [124, 240, 44], [60, 270, 56], [4, 300, 48], [60, 328, 32, 'plank'], [108, 356, 60], [44, 386, 52, 'save'],
    [8, 420, 32, 'lift', 8, 120], [8, 452, 48], [76, 480, 44], [80, 512, 32, 'lift', 52, 136], [8, 544, 48], [68, 572, 68], [128, 604, 40], [72, 634, 32, 'plank'], [12, 664, 44], [64, 694, 96, 'save'],
    [120, 726, 44], [60, 754, 40], [4, 784, 44], [60, 812, 56], [128, 842, 40], [40, 874, 32, 'lift', 24, 116], [4, 906, 44], [64, 934, 32, 'plank'], [116, 964, 52], [52, 994, 52], [4, 1022, 44], [60, 1052, 56, 'save'],
    [16, 1088, 144, 'crown'],
  ];
  /** Ghouls walk the platform they stand on. */
  const GHOULS = [[3, 1], [5, -1], [12, 1], [19, -1], [23, 1], [27, -1], [32, 1]];
  const LAMPS = [[4, 0.5], [9, 0.5], [15, 0.3], [22, 0.5], [28, 0.5], [33, 0.5]];

  function create(seed = 7) {
    let n = seed; const rnd = () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296);
    const P = PLATS.map(([x, h, w, kind = 'beam', lo, hi], i) => ({ i, x, h, y: Y(h), w, kind, lo, hi, dir: 1, shake: 0, gone: 0 }));
    return {
      t: 0, rnd, P, phase: 'play', won: 0, score: 0, events: [], fx: [], cones: [], coneIn: 2, lampsOn: 0,
      hero: { x: 40, y: Y(0), vx: 0, vy: 0, face: 1, on: 0, coyote: 0, want: 0, hold: false, safe: 0, hearts: 3, run: 0, land: 0, last: 0 },
      ghouls: GHOULS.map(([p, dir], i) => ({ i, p, x: P[p].x + P[p].w / 2, dir, alive: true })),
      lamps: LAMPS.map(([p, k]) => ({ x: P[p].x + P[p].w * k, y: P[p].y - 13, got: false })),
      boss: { x: 118, y: Y(TOP), vy: 0, vx: 0, hp: 3, awake: false, wait: 1.4, hurt: 0, alive: true, face: -1 },
      save: { p: 0, x: 40 }, cam: FLOOR + 40 - H, falls: 0, bats: [], prevJump: false,
    };
  }

  const say = (s, type, x, y, more) => { s.events.push({ type, x, y, ...more }); };
  const puff = (s, kind, x, y) => s.fx.push({ kind, x, y, t: 0 });

  function land(s, p) { const h = s.hero; if (h.vy > 60) { h.land = 0.12; say(s, 'land', h.x, p.y); } h.y = p.y; h.vy = 0; h.on = p.i; h.coyote = 0.1; if (p.kind !== 'plank') h.last = p.i; if (p.kind === 'plank' && !p.shake) p.shake = 0.001; if (p.kind === 'save' && s.save.p !== p.i) { s.save = { p: p.i, x: p.x + p.w / 2 }; h.hearts = 3; say(s, 'save', p.x + p.w / 2, p.y); } }
  function hurt(s, from) { const h = s.hero; if (h.safe > 0 || s.phase !== 'play') return; h.hearts--; h.safe = 1.6; h.vy = -120; h.vx = (h.x < from ? -1 : 1) * 80; h.on = -1; h.knock = 0.25; say(s, 'hurt', h.x, h.y); if (h.hearts <= 0) back(s, true); }
  function back(s, full) { const h = s.hero, p = s.P[full ? s.save.p : h.last]; h.x = full ? s.save.x : Math.max(p.x + 8, Math.min(p.x + p.w - 8, h.x)); h.y = p.y - 1; h.vx = h.vy = 0; h.on = p.i; h.safe = 1.6; h.knock = 0; if (full) h.hearts = 3; s.falls++; s.cones = []; say(s, 'back', h.x, h.y); }

  /** One step. `input` is { x: -1..1, jump: held }. */
  function step(s, input) {
    s.t += STEP; const h = s.hero;
    for (const f of s.fx) f.t += STEP; s.fx = s.fx.filter((f) => f.t < 0.6);
    /* things that move by themselves */
    for (const p of s.P) {
      if (p.kind === 'lift') { const was = p.x; p.x += p.dir * 24 * STEP; if (p.x > p.hi || p.x < p.lo) { p.dir *= -1; p.x = Math.max(p.lo, Math.min(p.hi, p.x)); } if (h.on === p.i && s.phase === 'play') h.x += p.x - was; }
      if (p.shake) { p.shake += STEP; if (p.shake > 0.75 && !p.gone) { p.gone = 0.001; if (h.on === p.i) h.on = -1; say(s, 'crack', p.x + p.w / 2, p.y); puff(s, 'dust', p.x + 8, p.y); puff(s, 'dust', p.x + p.w - 8, p.y); } if (p.gone) { p.gone += STEP; if (p.gone > 2.4) { p.gone = 0; p.shake = 0; } } }
    }
    for (const g of s.ghouls) if (g.alive) { const p = s.P[g.p]; g.x += g.dir * 15 * STEP; if (g.x > p.x + p.w - 7 || g.x < p.x + 7) { g.dir *= -1; g.x = Math.max(p.x + 7, Math.min(p.x + p.w - 7, g.x)); } }

    if (s.phase === 'play') {
      /* run and jump */
      const x = h.knock > 0 ? 0 : Math.max(-1, Math.min(1, input.x || 0)); h.knock = Math.max(0, (h.knock || 0) - STEP);
      if (x) h.face = x > 0 ? 1 : -1;
      if (!(h.knock > 0)) h.vx += (x * RUN - h.vx) * Math.min(1, (h.on >= 0 ? 16 : 9) * STEP);
      if (Math.abs(h.vx) < 2) h.vx = 0;
      h.run += Math.abs(h.vx) * STEP; h.land = Math.max(0, h.land - STEP); h.safe = Math.max(0, h.safe - STEP);
      if (input.jump && !s.prevJump) h.want = 0.13; s.prevJump = !!input.jump; h.want = Math.max(0, h.want - STEP);
      if (h.on >= 0) h.coyote = 0.1; else h.coyote = Math.max(0, h.coyote - STEP);
      if (h.want > 0 && h.coyote > 0) { h.vy = -JUMP; h.on = -1; h.coyote = 0; h.want = 0; h.hold = true; say(s, 'jump', h.x, h.y); }
      if (!input.jump && h.hold && h.vy < -70) h.vy = -70; if (!input.jump || h.vy >= 0) h.hold = false;
      if (h.on < 0) { h.vy = Math.min(260, h.vy + G * STEP); }
      const y0 = h.y; h.x += h.vx * STEP; h.y += h.vy * STEP;
      if (h.x < -6) h.x += W + 12; if (h.x > W + 6) h.x -= W + 12; // off one side, back on the other
      if (h.on >= 0) { const p = s.P[h.on]; if (p.gone || h.x < p.x - 4 || h.x > p.x + p.w + 4) h.on = -1; else h.y = p.y; }
      if (h.on < 0 && h.vy >= 0) for (const p of s.P) if (!p.gone && y0 <= p.y + 0.5 && h.y >= p.y && h.x > p.x - 5 && h.x < p.x + p.w + 5) { land(s, p); break; }
      /* lamps */
      for (const l of s.lamps) if (!l.got && Math.abs(l.x - h.x) < 12 && Math.abs(l.y + 4 - (h.y - 8)) < 13) { l.got = true; s.score += 500; say(s, 'lamp', l.x, l.y); puff(s, 'spark', l.x, l.y); }
      /* ghouls */
      for (const g of s.ghouls) if (g.alive) { const y = s.P[g.p].y; if (Math.abs(g.x - h.x) < 12 && h.y > y - 17 && h.y - 14 < y) { if (h.vy > 20 && h.y < y - 5) { g.alive = false; h.vy = input.jump ? -JUMP : -140; h.on = -1; h.hold = !!input.jump; s.score += 100; say(s, 'bonk', g.x, y - 8); puff(s, 'poof', g.x, y - 8); } else hurt(s, g.x); } }
      /* cones dropped from above, with a warning first */
      const height = FLOOR - h.y; if (height > 700 && height < 1040) { s.coneIn -= STEP; if (s.coneIn <= 0) { s.cones.push({ x: Math.max(12, Math.min(W - 12, h.x + (s.rnd() - 0.5) * 70)), y: s.cam - 14, warn: 0.9, t: 0 }); s.coneIn = 2.6 + s.rnd() * 1.6; } }
      for (const c of s.cones) { c.t += STEP; if (c.warn > 0) { c.warn -= STEP; c.y = s.cam - 14; continue; } c.y += 74 * STEP; if (Math.abs(c.x - h.x) < 9 && c.y > h.y - 18 && c.y < h.y + 4) { if (h.vy > 20 && h.y < c.y) { h.vy = -150; c.y = 1e9; s.score += 50; say(s, 'bonk', c.x, h.y); puff(s, 'poof', c.x, h.y); } else { hurt(s, c.x); c.y = 1e9; } } }
      s.cones = s.cones.filter((c) => c.y < s.cam + H + 20);
      boss(s, input);
      /* fell off the bottom of the picture: back to the last safe beam, nothing lost */
      if (h.y > s.cam + H + 26) back(s, false);
      s.cam += (Math.min(FLOOR + 40 - H, Math.max(0, h.y - H * 0.62)) - s.cam) * (h.y - H * 0.62 < s.cam ? 7 : h.y > s.cam + H - 58 ? 6 : 1.2) * STEP;
    } else win(s);
  }

  /** Blackout, the ghoul who switched off the light. He hops, and squashes down first so you can see it coming. */
  function boss(s, input) {
    const b = s.boss, h = s.hero, crown = s.P[s.P.length - 1]; if (!b.alive) return;
    if (!b.awake) { if (h.on === crown.i) { b.awake = true; b.wait = 1.6; say(s, 'boss', b.x, b.y); } return; }
    b.hurt = Math.max(0, b.hurt - STEP); b.face = h.x < b.x ? -1 : 1;
    if (b.y >= crown.y && b.vy >= 0) { if (b.vy > 0) say(s, 'thud', b.x, b.y); b.y = crown.y; b.vy = 0; b.vx = 0; b.wait -= STEP; if (b.wait <= 0) { b.vy = -130 - (3 - b.hp) * 14; b.vx = Math.max(-48, Math.min(48, (h.x - b.x) * 0.9)); b.wait = 1.5 - (3 - b.hp) * 0.2; say(s, 'hop', b.x, b.y); } }
    if (b.vy < 0 || b.y < crown.y) { b.vy += 330 * STEP; b.y += b.vy * STEP; b.x = Math.max(crown.x + 13, Math.min(crown.x + crown.w - 13, b.x + b.vx * STEP)); }
    if (b.hurt > 0) return;
    if (Math.abs(b.x - h.x) < 17 && h.y > b.y - 25 && h.y - 14 < b.y) {
      if (h.vy > 20 && h.y < b.y - 9) { b.hp--; b.hurt = 1.3; b.wait = 1.4; h.vy = input.jump ? -JUMP : -160; h.vx = (h.x < b.x ? -1 : 1) * 70; h.on = -1; h.hold = !!input.jump; h.safe = Math.max(h.safe, 0.5); s.score += 300; say(s, 'bossbonk', b.x, b.y - 20); puff(s, 'spark', b.x, b.y - 22); if (b.hp <= 0) { b.alive = false; for (const d of [-8, 0, 8]) puff(s, 'poof', b.x + d, b.y - 8 + Math.abs(d) / 2); say(s, 'bosspoof', b.x, b.y); s.phase = 'win'; s.won = 0; s.score += 1000; s.cones = []; } } else hurt(s, b.x);
    }
  }

  /** The lamps come on one at a time, the bats fly free, and the whole city lights up below. */
  function win(s) {
    const h = s.hero, crown = s.P[s.P.length - 1]; s.won += STEP; h.safe = 0; h.vx = 0;
    if (h.on < 0) { h.vy = Math.min(260, h.vy + G * STEP); const y0 = h.y; h.y += h.vy * STEP; if (h.vy >= 0 && y0 <= crown.y + 0.5 && h.y >= crown.y) { h.y = crown.y; h.vy = 0; h.on = crown.i; } if (h.x < crown.x + 8) h.x = crown.x + 8; if (h.x > crown.x + crown.w - 8) h.x = crown.x + crown.w - 8; }
    const lit = Math.min(6, Math.floor((s.won - 0.9) / 0.32)); if (lit > s.lampsOn) { s.lampsOn = lit; say(s, 'light', lit, 0); if (lit === 6) say(s, 'win', 0, 0); }
    if (s.won > 3.2 && s.bats.length < 14 && Math.floor((s.won - 3.2) / 0.16) > s.bats.length) s.bats.push({ t: 0, k: s.rnd(), i: s.bats.length }); for (const b of s.bats) b.t += STEP;
    if (s.won > 6.4) s.cam += (Math.min(FLOOR + 40 - H, (s.won - 6.4) * 150) - s.cam) * 2 * STEP; else s.cam += (0 - s.cam) * 5 * STEP;
  }

  /** "Watch it play": picks the next beam, walks to a good spot, waits for a clear landing, and jumps. */
  function robot() {
    let hold = 0, stuck = 0, lastX = 0;
    return (s) => {
      const h = s.hero; if (s.phase !== 'play') return { x: 0, jump: false };
      const crown = s.P.length - 1;
      if (h.on === crown || (h.on < 0 && FLOOR - h.y > TOP - 6)) { // the boss: get above him, come down on his hat
        const b = s.boss, far = Math.abs(b.x - h.x); if (h.on < 0) return { x: Math.sign(b.x - h.x) * (far > 3 ? 1 : 0), jump: h.vy < 0 };
        if (b.hurt > 0.2) return { x: far < 46 ? (h.x < 88 ? (h.x > 26 ? -1 : 0) : h.x < 150 ? 1 : 0) : 0, jump: false };
        return b.y >= s.P[crown].y - 1 && far < 52 && far > 14 ? { x: Math.sign(b.x - h.x), jump: true } : { x: far > 50 ? Math.sign(b.x - h.x) : far < 20 ? (h.x < 88 ? 1 : -1) * (b.x > h.x ? -1 : 1) : 0, jump: false };
      }
      const from = h.on >= 0 ? h.on : (h.aim || h.last + 1) - 1, next = s.P[Math.min(crown, (h.on >= 0 ? h.on : from) + 1)], q = h.on >= 0 ? s.P[h.on] : null;
      h.aim = next.i; let goal = next.x + next.w / 2; const foe = s.ghouls.find((g) => g.alive && g.p === next.i); if (foe) goal = foe.x > goal ? next.x + 9 : next.x + next.w - 9;
      const d = goal - h.x;
      if (!q) { hold = Math.max(0, hold - STEP); return { x: Math.abs(d) > 3 ? Math.sign(d) : 0, jump: h.vy < 0 || hold > 0 }; }
      const spot = Math.max(q.x + 5, Math.min(q.x + q.w - 5, goal)), go = spot - h.x, near = Math.abs(goal - spot);
      const here = s.ghouls.find((g) => g.alive && g.p === q.i && Math.abs(g.x - h.x) < 26); if (here) { hold = 0.3; return { x: Math.sign(here.x - h.x) || 1, jump: true }; }
      const clear = !foe || Math.abs(foe.x - goal) > 24 || next.w < 50, liftOk = next.kind !== 'lift' || near < 34;
      stuck = Math.abs(h.x - lastX) < 0.2 ? stuck + STEP : 0; lastX = h.x;
      if ((Math.abs(go) < 3 && clear && liftOk && !next.gone && near < 62) || stuck > 4) { stuck = 0; hold = 0.4; return { x: Math.sign(d), jump: true }; }
      return { x: Math.abs(go) > 2 ? Math.sign(go) * Math.min(1, Math.abs(go) / 8 + 0.3) : 0, jump: false };
    };
  }
  return { W, H, STEP, TOP, FLOOR, Y, create, step, robot };
})();
if (typeof module !== 'undefined') module.exports = ClimbRules;
