/**
 * Moonlight Tower: the one level that goes up. It has its own rules because
 * almost everything is different: beams you can jump through from below, sides
 * that wrap around, and a tower 165 feet tall (one unit is one big pixel).
 *
 * Kind like the others: a fall puts you back on the last beam, and gold beams
 * refill your hearts.
 */
import { FX_LIFE, STEP, type Fx, type Happening, type Keys, type WorldEvent } from './types';

export const CLIMB_W = 176;
export const CLIMB_H = 264;
/** How high the crown is, and where the ground is, counting down from the top of the picture. */
export const CLIMB_TOP = 1088;
export const CLIMB_FLOOR = CLIMB_TOP + 132;
/** Height above the ground, turned into a place in the picture. */
export const atHeight = (h: number): number => CLIMB_FLOOR - h;
const G = 430;
const JUMP = 192;
const RUN = 78;
const HEARTS = 3;

export type ClimbKind = 'ground' | 'beam' | 'plank' | 'lift' | 'save' | 'crown';
type Row = [x: number, height: number, w: number, kind?: ClimbKind, lo?: number, hi?: number];
/** In climbing order. */
const PLATS: Row[] = [
  [-20, 0, 216, 'ground'],
  [16, 30, 64], [96, 58, 64], [24, 88, 60], [104, 118, 56], [40, 150, 96],
  [8, 182, 40], [72, 210, 40, 'plank'], [124, 240, 44], [60, 270, 56], [4, 300, 48], [60, 328, 32, 'plank'], [108, 356, 60], [44, 386, 52, 'save'],
  [8, 420, 32, 'lift', 8, 120], [8, 452, 48], [76, 480, 44], [80, 512, 32, 'lift', 52, 136], [8, 544, 48], [68, 572, 68], [128, 604, 40], [72, 634, 32, 'plank'], [12, 664, 44], [64, 694, 96, 'save'],
  [120, 726, 44], [60, 754, 40], [4, 784, 44], [60, 812, 56], [128, 842, 40], [40, 874, 32, 'lift', 24, 116], [4, 906, 44], [64, 934, 32, 'plank'], [116, 964, 52], [52, 994, 52], [4, 1022, 44], [60, 1052, 56, 'save'],
  [16, 1088, 144, 'crown'],
];
/** Which beam each ghoul walks, and which way it starts. */
const GHOULS: [number, 1 | -1][] = [[3, 1], [5, -1], [12, 1], [19, -1], [23, 1], [27, -1], [32, 1]];
const LAMPS: [number, number][] = [[4, 0.5], [9, 0.5], [15, 0.3], [22, 0.5], [28, 0.5], [33, 0.5]];

export type ClimbPlat = { i: number; x: number; y: number; w: number; kind: ClimbKind; lo: number; hi: number; dir: 1 | -1; shake: number; gone: number };
export type ClimbState = {
  id: 'climb';
  gentle: boolean;
  t: number;
  dice: number;
  phase: 'play' | 'boss' | 'rescue' | 'won';
  won: number;
  P: ClimbPlat[];
  events: WorldEvent[];
  fx: Fx[];
  cones: { x: number; y: number; warn: number }[];
  coneIn: number;
  lampsOn: number;
  hero: { x: number; y: number; vx: number; vy: number; face: 1 | -1; on: number; coyote: number; want: number; hold: boolean; safe: number; hearts: number; run: number; land: number; last: number; knock: number; aim: number; jumpWas: boolean };
  ghouls: { i: number; p: number; x: number; dir: 1 | -1; alive: boolean }[];
  picks: { x: number; y: number; got: boolean }[];
  boss: { x: number; y: number; vx: number; vy: number; hp: number; max: number; awake: boolean; wait: number; hurt: number; alive: boolean };
  save: { p: number; x: number };
  cam: number;
  falls: number;
  bats: { t: number; k: number; i: number }[];
};

export function createClimb(opt: { gentle: boolean; seed?: number }): ClimbState {
  const P: ClimbPlat[] = PLATS.map(([x, h, w, kind = 'beam', lo = 0, hi = 0], i) => ({ i, x, y: atHeight(h), w, kind, lo, hi, dir: 1, shake: 0, gone: 0 }));
  return {
    id: 'climb',
    gentle: opt.gentle,
    t: 0,
    dice: opt.seed ?? 7,
    phase: 'play',
    won: 0,
    P,
    events: [],
    fx: [],
    cones: [],
    coneIn: 2,
    lampsOn: 0,
    hero: { x: 40, y: atHeight(0), vx: 0, vy: 0, face: 1, on: 0, coyote: 0, want: 0, hold: false, safe: 0, hearts: HEARTS, run: 0, land: 0, last: 0, knock: 0, aim: 1, jumpWas: false },
    ghouls: GHOULS.map(([p, dir], i) => ({ i, p, x: P[p].x + P[p].w / 2, dir, alive: true })),
    picks: LAMPS.map(([p, k]) => ({ x: P[p].x + P[p].w * k, y: P[p].y - 13, got: false })),
    boss: { x: 118, y: atHeight(CLIMB_TOP), vx: 0, vy: 0, hp: 3, max: 3, awake: false, wait: 1.4, hurt: 0, alive: true },
    save: { p: 0, x: 40 },
    cam: CLIMB_FLOOR + 40 - CLIMB_H,
    falls: 0,
    bats: [],
  };
}

const say = (s: ClimbState, kind: Happening, x: number, y: number, n?: number) => void s.events.push(n === undefined ? { kind, x, y } : { kind, x, y, n });
const puff = (s: ClimbState, kind: Fx['kind'], x: number, y: number) => void s.fx.push({ kind, x, y, t: 0, n: s.fx.length });
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const pace = (s: ClimbState) => (s.gentle ? 0.8 : 1);
function roll(s: ClimbState): number {
  s.dice = (Math.imul(s.dice, 1664525) + 1013904223) >>> 0;
  return s.dice / 4294967296;
}

function land(s: ClimbState, p: ClimbPlat): void {
  const h = s.hero;
  if (h.vy > 60) {
    h.land = 0.12;
    say(s, 'land', h.x, p.y);
  }
  h.y = p.y;
  h.vy = 0;
  h.on = p.i;
  h.coyote = 0.1;
  if (p.kind !== 'plank') h.last = p.i;
  else if (!p.shake) p.shake = STEP;
  if (p.kind === 'save' && s.save.p !== p.i) {
    s.save = { p: p.i, x: p.x + p.w / 2 };
    h.hearts = HEARTS;
    say(s, 'save', p.x + p.w / 2, p.y);
  }
}
function hurt(s: ClimbState, from: number): void {
  const h = s.hero;
  if (h.safe > 0 || s.phase === 'rescue') return;
  h.hearts -= 1;
  h.safe = s.gentle ? 2.2 : 1.6;
  h.vy = -120;
  h.vx = (h.x < from ? -1 : 1) * 80;
  h.on = -1;
  h.knock = 0.25;
  say(s, 'hurt', h.x, h.y);
  if (h.hearts <= 0) goBack(s, true);
}
function goBack(s: ClimbState, flag: boolean): void {
  const h = s.hero;
  const p = s.P[flag ? s.save.p : h.last];
  h.x = flag ? s.save.x : clamp(h.x, p.x + 8, p.x + p.w - 8);
  h.y = p.y - 1;
  h.vx = h.vy = 0;
  h.on = p.i;
  h.safe = s.gentle ? 2.2 : 1.6;
  h.knock = 0;
  if (flag) h.hearts = HEARTS;
  s.falls += 1;
  s.cones = [];
  say(s, 'back', h.x, h.y, flag ? 1 : 0);
}

export function stepClimb(s: ClimbState, keys: Keys): void {
  s.t += STEP;
  const h = s.hero;
  for (const f of s.fx) f.t += STEP;
  if (s.fx.some((f) => f.t > FX_LIFE)) s.fx = s.fx.filter((f) => f.t <= FX_LIFE);
  for (const p of s.P) {
    if (p.kind === 'lift') {
      const was = p.x;
      p.x += p.dir * 24 * pace(s) * STEP;
      if (p.x > p.hi || p.x < p.lo) {
        p.dir = p.dir === 1 ? -1 : 1;
        p.x = clamp(p.x, p.lo, p.hi);
      }
      if (h.on === p.i && s.phase !== 'rescue') h.x += p.x - was;
    }
    if (!p.shake) continue;
    p.shake += STEP;
    if (p.shake > (s.gentle ? 1 : 0.75) && !p.gone) {
      p.gone = STEP;
      if (h.on === p.i) h.on = -1;
      say(s, 'crack', p.x + p.w / 2, p.y);
      puff(s, 'dust', p.x + 8, p.y);
      puff(s, 'dust', p.x + p.w - 8, p.y);
    }
    if (p.gone) p.gone += STEP;
    if (p.gone > 2.4) {
      p.gone = 0;
      p.shake = 0;
    }
  }
  for (const g of s.ghouls) {
    if (!g.alive) continue;
    const p = s.P[g.p];
    g.x += g.dir * 15 * pace(s) * STEP;
    if (g.x > p.x + p.w - 7 || g.x < p.x + 7) {
      g.dir = g.dir === 1 ? -1 : 1;
      g.x = clamp(g.x, p.x + 7, p.x + p.w - 7);
    }
  }
  if (s.phase === 'rescue' || s.phase === 'won') {
    win(s);
    return;
  }
  /* run and jump */
  const x = h.knock > 0 ? 0 : clamp(keys.x, -1, 1);
  h.knock = Math.max(0, h.knock - STEP);
  if (x) h.face = x > 0 ? 1 : -1;
  if (h.knock <= 0) h.vx += (x * RUN - h.vx) * Math.min(1, (h.on >= 0 ? 16 : 9) * STEP);
  if (Math.abs(h.vx) < 2) h.vx = 0;
  h.run += Math.abs(h.vx) * STEP;
  h.land = Math.max(0, h.land - STEP);
  h.safe = Math.max(0, h.safe - STEP);
  if (keys.jump && !h.jumpWas) h.want = 0.13;
  h.jumpWas = keys.jump;
  h.want = Math.max(0, h.want - STEP);
  h.coyote = h.on >= 0 ? 0.1 : Math.max(0, h.coyote - STEP);
  if (h.want > 0 && h.coyote > 0) {
    h.vy = -JUMP;
    h.on = -1;
    h.coyote = 0;
    h.want = 0;
    h.hold = true;
    say(s, 'jump', h.x, h.y);
  }
  if (!keys.jump && h.hold && h.vy < -70) h.vy = -70;
  if (!keys.jump || h.vy >= 0) h.hold = false;
  if (h.on < 0) h.vy = Math.min(260, h.vy + G * STEP);
  const y0 = h.y;
  h.x += h.vx * STEP;
  h.y += h.vy * STEP;
  if (h.x < -6) h.x += CLIMB_W + 12;
  if (h.x > CLIMB_W + 6) h.x -= CLIMB_W + 12;
  if (h.on >= 0) {
    const p = s.P[h.on];
    if (p.gone || h.x < p.x - 4 || h.x > p.x + p.w + 4) h.on = -1;
    else h.y = p.y;
  }
  if (h.on < 0 && h.vy >= 0)
    for (const p of s.P)
      if (!p.gone && y0 <= p.y + 0.5 && h.y >= p.y && h.x > p.x - 5 && h.x < p.x + p.w + 5) {
        land(s, p);
        break;
      }
  for (const l of s.picks)
    if (!l.got && Math.abs(l.x - h.x) < 12 && Math.abs(l.y + 4 - (h.y - 8)) < 13) {
      l.got = true;
      say(s, 'pick', l.x, l.y, s.picks.filter((q) => q.got).length);
      puff(s, 'spark', l.x, l.y);
    }
  for (const g of s.ghouls) {
    if (!g.alive) continue;
    const y = s.P[g.p].y;
    if (Math.abs(g.x - h.x) >= 12 || h.y <= y - 17 || h.y - 14 >= y) continue;
    if (h.vy > 20 && h.y < y - 5) {
      g.alive = false;
      h.vy = keys.jump ? -JUMP : -140;
      h.on = -1;
      h.hold = keys.jump;
      say(s, 'bonk', g.x, y - 8);
      puff(s, 'poof', g.x, y - 8);
    } else hurt(s, g.x);
  }
  cones(s);
  blackout(s, keys);
  if (h.y > s.cam + CLIMB_H + 26) goBack(s, false);
  s.cam += (clamp(h.y - CLIMB_H * 0.62, 0, CLIMB_FLOOR + 40 - CLIMB_H) - s.cam) * (h.y - CLIMB_H * 0.62 < s.cam ? 7 : h.y > s.cam + CLIMB_H - 58 ? 6 : 1.2) * STEP;
}

/** Traffic cones fall from above in the upper part, always with a warning first. */
function cones(s: ClimbState): void {
  const h = s.hero;
  const height = CLIMB_FLOOR - h.y;
  if (height > 700 && height < 1040) {
    s.coneIn -= STEP;
    if (s.coneIn <= 0) {
      const x = clamp(h.x + (roll(s) - 0.5) * 70, 12, CLIMB_W - 12);
      s.cones.push({ x, y: s.cam - 14, warn: 0.9 / pace(s) });
      s.coneIn = 2.6 / pace(s) + roll(s) * 1.6;
      say(s, 'warn', x, s.cam, 0);
    }
  }
  for (const c of s.cones) {
    if (c.warn > 0) {
      c.warn -= STEP;
      c.y = s.cam - 14;
      continue;
    }
    c.y += 74 * STEP;
    if (Math.abs(c.x - h.x) >= 9 || c.y <= h.y - 18 || c.y >= h.y + 4) continue;
    if (h.vy > 20 && h.y < c.y) {
      h.vy = -150;
      say(s, 'bonk', c.x, h.y);
      puff(s, 'poof', c.x, h.y);
    } else hurt(s, c.x);
    c.y = 1e9;
  }
  s.cones = s.cones.filter((c) => c.y < s.cam + CLIMB_H + 20);
}

/** Blackout, the ghoul who switched off the light. He squashes down before each hop, so you can see it coming. */
function blackout(s: ClimbState, keys: Keys): void {
  const b = s.boss;
  const h = s.hero;
  const crown = s.P[s.P.length - 1];
  if (!b.alive) return;
  if (!b.awake) {
    if (h.on !== crown.i) return;
    b.awake = true;
    b.wait = 1.6;
    s.phase = 'boss';
    say(s, 'wake', b.x, b.y);
    return;
  }
  b.hurt = Math.max(0, b.hurt - STEP);
  if (b.y >= crown.y && b.vy >= 0) {
    if (b.vy > 0) say(s, 'slam', b.x, b.y);
    b.y = crown.y;
    b.vy = 0;
    b.vx = 0;
    b.wait -= STEP * pace(s);
    if (b.wait <= 0) {
      b.vy = -130 - (3 - b.hp) * 14;
      b.vx = clamp((h.x - b.x) * 0.9, -48, 48);
      b.wait = 1.5 - (3 - b.hp) * 0.2;
      say(s, 'charge', b.x, b.y);
    }
  }
  if (b.vy < 0 || b.y < crown.y) {
    b.vy += 330 * STEP;
    b.y += b.vy * STEP;
    b.x = clamp(b.x + b.vx * STEP, crown.x + 13, crown.x + crown.w - 13);
  }
  if (b.hurt > 0 || Math.abs(b.x - h.x) >= 17 || h.y <= b.y - 25 || h.y - 14 >= b.y) return;
  if (h.vy > 20 && h.y < b.y - 9) {
    b.hp -= 1;
    b.hurt = 1.3;
    b.wait = 1.4;
    h.vy = keys.jump ? -JUMP : -160;
    h.vx = (h.x < b.x ? -1 : 1) * 70;
    h.on = -1;
    h.hold = keys.jump;
    h.safe = Math.max(h.safe, 0.5);
    say(s, 'bosshit', b.x, b.y - 20, b.hp);
    puff(s, 'spark', b.x, b.y - 22);
    if (b.hp > 0) return;
    b.alive = false;
    for (const d of [-8, 0, 8]) puff(s, 'poof', b.x + d, b.y - 8 + Math.abs(d) / 2);
    say(s, 'bosspoof', b.x, b.y);
    s.phase = 'rescue';
    s.won = 0;
    s.cones = [];
  } else hurt(s, b.x);
}

/** The lamps come on one at a time, the bats fly free, and the whole city lights up below. */
function win(s: ClimbState): void {
  const h = s.hero;
  const crown = s.P[s.P.length - 1];
  const was = s.won;
  s.won += STEP;
  h.safe = 0;
  h.vx = 0;
  if (h.on < 0) {
    h.vy = Math.min(260, h.vy + G * STEP);
    const y0 = h.y;
    h.y += h.vy * STEP;
    h.x = clamp(h.x, crown.x + 8, crown.x + crown.w - 8);
    if (h.vy >= 0 && y0 <= crown.y + 0.5 && h.y >= crown.y) {
      h.y = crown.y;
      h.vy = 0;
      h.on = crown.i;
    }
  }
  const lit = Math.min(6, Math.floor((s.won - 0.9) / 0.32));
  if (lit > s.lampsOn) {
    s.lampsOn = lit;
    say(s, 'lamp', lit, 0, lit);
  }
  if (was < 3.4 && s.won >= 3.4) say(s, 'thanks', 146, crown.y);
  if (s.won > 3.2 && s.bats.length < 14 && Math.floor((s.won - 3.2) / 0.16) > s.bats.length) s.bats.push({ t: 0, k: roll(s), i: s.bats.length });
  for (const b of s.bats) b.t += STEP;
  if (s.won > 6) s.cam += (Math.min(CLIMB_FLOOR + 40 - CLIMB_H, (s.won - 6) * 170) - s.cam) * 2 * STEP;
  else s.cam += (0 - s.cam) * 5 * STEP;
  if (was < 9.4 && s.won >= 9.4) {
    s.phase = 'won';
    say(s, 'win', h.x, h.y);
  }
}

/** Plays the climb: picks the next beam, walks to a good spot, waits for a clear landing, and jumps. */
export function climbRobot(): (s: ClimbState) => Keys {
  let hold = 0;
  let stuck = 0;
  let lastX = 0;
  return (s) => {
    const h = s.hero;
    if (s.phase === 'rescue' || s.phase === 'won') return { x: 0, jump: false, act: false };
    const keys = (x: number, jump: boolean): Keys => ({ x, jump, act: false });
    const crown = s.P.length - 1;
    if (h.on === crown || (h.on < 0 && CLIMB_FLOOR - h.y > CLIMB_TOP - 6)) {
      // Get above him, then come down on his hat.
      const b = s.boss;
      const away = Math.abs(b.x - h.x);
      if (h.on < 0) return keys(Math.sign(b.x - h.x) * (away > 3 ? 1 : 0), h.vy < 0);
      if (b.hurt > 0.2) return keys(away < 46 ? (h.x < 88 ? (h.x > 26 ? -1 : 0) : h.x < 150 ? 1 : 0) : 0, false);
      if (b.y >= s.P[crown].y - 1 && away < 52 && away > 14) return keys(Math.sign(b.x - h.x), true);
      return keys(away > 50 ? Math.sign(b.x - h.x) : away < 20 ? (h.x < 88 ? 1 : -1) * (b.x > h.x ? -1 : 1) : 0, false);
    }
    const from = h.on >= 0 ? h.on : h.aim - 1;
    const next = s.P[Math.min(crown, from + 1)];
    const q = h.on >= 0 ? s.P[h.on] : null;
    h.aim = next.i;
    const foe = s.ghouls.find((g) => g.alive && g.p === next.i);
    let goal = next.x + next.w / 2;
    if (foe) goal = foe.x > goal ? next.x + 9 : next.x + next.w - 9;
    const d = goal - h.x;
    if (!q) {
      hold = Math.max(0, hold - STEP);
      return keys(Math.abs(d) > 3 ? Math.sign(d) : 0, h.vy < 0 || hold > 0);
    }
    const spot = clamp(goal, q.x + 5, q.x + q.w - 5);
    const go = spot - h.x;
    const near = Math.abs(goal - spot);
    const here = s.ghouls.find((g) => g.alive && g.p === q.i && Math.abs(g.x - h.x) < 26);
    if (here) {
      hold = 0.3;
      return keys(Math.sign(here.x - h.x) || 1, true);
    }
    const clear = !foe || Math.abs(foe.x - goal) > 24 || next.w < 50;
    const liftOk = next.kind !== 'lift' || near < 34;
    stuck = Math.abs(h.x - lastX) < 0.2 ? stuck + STEP : 0;
    lastX = h.x;
    if ((Math.abs(go) < 3 && clear && liftOk && !next.gone && near < 62) || stuck > 4) {
      stuck = 0;
      hold = 0.4;
      return keys(Math.sign(d), true);
    }
    return keys(Math.abs(go) > 2 ? Math.sign(go) * Math.min(1, Math.abs(go) / 8 + 0.3) : 0, false);
  };
}
