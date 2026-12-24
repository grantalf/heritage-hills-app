/**
 * Piñata Drop: the rules, with no drawing. Piñatas hang from a beam. Toss one
 * up; where three of a kind touch they burst, and whatever is no longer tied to
 * the beam falls into the candy. There is no clock. Every toss puts out one of
 * the party lights, big drops light them again, and when all are dark the Wet
 * Blanket cranks the beam down one row.
 *
 * Units: the picture is 200 wide. y is 0 at the beam and grows downward. The
 * same moves always give the same game (moves.ts).
 */
import { STEP, type WorldEvent } from './types';

export const WIDE = 200;
export const R = 10.8;
export const ROW = 18.7;
/** Middle of the first row, below the beam. */
export const FIRST = 17;
/** Where a toss starts, and where the counter is. */
export const HAND = { x: 100, y: 228 };
export const COUNTER = 238;
/** Pieces may hang in this many rows. One lower, and the party gets squashed. */
export const DEEP = 10;
export const LEAN = 1.3;

/** The seven piñatas: star, sun, moon, cactus, chile, ice pop, donkey. Then the others. */
export const KINDS = 7;
export const WET = 7;
export const EGG = 8;
export const CAGE = 9;
export const BOSS = 10;
export const GOLD = 11;

export type Cell = { id: number; k: number; star: boolean; /** Seconds until it has dried or been soaked. */ t: number; /** Swinging: how far it hangs from its spot, and how fast. */ ox: number; oy: number; vx: number; vy: number };
export type Flying = { x: number; y: number; vx: number; vy: number; k: number; bounced: number };
/** A piece on its way out. While `t` is below 0 it still hangs there. */
export type Popping = { id: number; k: number; x: number; y: number; t: number; n: number; star: boolean };
export type Falling = { id: number; k: number; x: number; y: number; vx: number; vy: number; r: number; vr: number; t: number; star: boolean; bounced: boolean };
export type Bird = { id: number; x: number; y: number; t: number; to: number };
export type PinataFx = { id: number; kind: 'burst' | 'candy' | 'drip' | 'ring' | 'heart'; x: number; y: number; t: number; n: number };
export const PINATA_FX = 0.9;
export const POP_LAST = 0.5;

export type PinataState = {
  id: 'pinata';
  gentle: boolean;
  t: number;
  dice: number;
  phase: 'play' | 'boss' | 'rescue' | 'won';
  hero: { hearts: number };
  board: number;
  /** Seconds since this board came down. Negative while it is still being hung. */
  clock: number;
  /** grid[row][column]. Even rows hold nine, odd rows eight, half a step to the right. */
  grid: (Cell | null)[][];
  /** Rows the beam has come down, and the same number on its way there. */
  low: number;
  slide: number;
  lights: number;
  lightsMax: number;
  now: number;
  next: number;
  /** Seconds until the next toss is allowed. */
  busy: number;
  tossed: number;
  /** The most that came down with one toss. */
  most: number;
  /** Seconds since the last toss. */
  threw: number;
  fly: Flying | null;
  pops: Popping[];
  falls_: Falling[];
  birds: Bird[];
  cages: number;
  /** Tosses in a row that made something burst. */
  streak: number;
  candy: number;
  /** Seconds since the Wet Blanket cranked, shook himself, or fell. */
  crank: number;
  soak: number;
  boss: { hp: number; max: number; awake: boolean; /** Where he falls, once he does. */ x: number; y: number; vy: number; down: number };
  picks: { got: boolean }[];
  fx: PinataFx[];
  events: WorldEvent[];
  falls: number;
  won: number;
  ids: number;
  save: string;
};
/** What a player can do: toss at an angle (0 is straight up, in radians, to the right is more), or swap the two pieces. */
export type PinataMove = { do: 'toss'; lean: number } | { do: 'swap' };

export const wideOf = (r: number): number => (r % 2 ? 8 : 9);
export const spotX = (r: number, c: number): number => 100 + (c - (r % 2 ? 3.5 : 4)) * R * 2;
export const spotY = (r: number, low: number): number => FIRST + (r + low) * ROW;
/** The six spots that touch this one. */
export function around(r: number, c: number): [number, number][] {
  const o = r % 2 ? 0 : -1;
  return ([[r, c - 1], [r, c + 1], [r - 1, c + o], [r - 1, c + o + 1], [r + 1, c + o], [r + 1, c + o + 1]] as [number, number][]).filter(([y, x]) => y >= 0 && x >= 0 && x < wideOf(y));
}
export const at = (s: Pick<PinataState, 'grid'>, r: number, c: number): Cell | null => s.grid[r]?.[c] ?? null;

/* ---------- the boards ---------- */
/**
 * How each board hangs. 0 to 6 are the piñatas; A to G are the same ones with a
 * gold star tied on. w is wet, e is a confetti egg, c is a cage, b is where the
 * Wet Blanket holds on.
 */
export const BOARDS: { rows: string[]; hand: [number, number] }[] = [
  // A lantern on two strings. One good toss brings the whole thing down, so the first thing anyone learns is how good that feels.
  { hand: [1, 0], rows: ['..00100..', '...11...', '..33133..', '..3A03..', '...0c0...', '...33...'] },
  // A heart that hangs by its two round tops.
  { hand: [2, 1], rows: ['.00...22.', '100..225', '115525511', '.1c22c5.', '.5510122.', '..0B10..', '...00....'] },
  // A rain cloud.
  { hand: [4, 1], rows: ['441155144', '4c1441c4', '15e323e51', '53w22w35', '.3w4c4w3.', '.2w44w2.', '..1F41...'] },
  { hand: [2, 5], rows: ['226656622', '25w66w52', '35566c653', '3w1bb1w3', '.311b113.', '...1C...'] },
  { hand: [0, 4], rows: ['330414033', '3w0440w3', '604c1c406', '60wbbw06', '.62ebe26.', '..2wA2..'] },
  { hand: [6, 3], rows: ['115262511', '1w5225w1', '24c5e5c42', '24w66w42', '.3wbbbw3.', '.36bb63.', '..3eDe3..'] },
];
/** The last three are his. */
export const HIS = 3;
const FULL = { gentle: 8, classic: 6 };

const say = (s: PinataState, kind: WorldEvent['kind'], x = 100, y = 120, n?: number): void => void s.events.push(n === undefined ? { kind, x, y } : { kind, x, y, n });
function roll(s: PinataState): number {
  s.dice = (Math.imul(s.dice, 1664525) + 1013904223) >>> 0;
  return s.dice / 4294967296;
}
const cell = (s: PinataState, k: number, star = false): Cell => ({ id: (s.ids += 1), k, star, t: 0, ox: 0, oy: 0, vx: 0, vy: 0 });
const puff = (s: PinataState, kind: PinataFx['kind'], x: number, y: number, n = 0): void => void s.fx.push({ id: (s.ids += 1), kind, x, y, t: 0, n });

export function createPinata(opt: { gentle: boolean; seed: number }): PinataState {
  const max = opt.gentle ? FULL.gentle : FULL.classic;
  const s: PinataState = {
    id: 'pinata', gentle: opt.gentle, t: 0, dice: (opt.seed * 2654435761) >>> 0, phase: 'play', hero: { hearts: 3 }, board: -1, clock: 0, grid: [], low: 0, slide: 0, lights: max, lightsMax: max, now: 0, next: 0, busy: 0, tossed: 0, most: 0, threw: 9,
    fly: null, pops: [], falls_: [], birds: [], cages: 0, streak: 0, candy: 0, crank: 9, soak: 9, boss: { hp: 3, max: 3, awake: false, x: 0, y: 0, vy: 0, down: -1 },
    picks: Array.from({ length: 6 }, () => ({ got: false })), fx: [], events: [], falls: 0, won: 0, ids: 0, save: '',
  };
  hang(s, 0);
  return s;
}
export const copyPinata = (s: PinataState): PinataState => ({ ...(JSON.parse(JSON.stringify({ ...s, save: '' })) as PinataState), save: s.save });

/** Hangs a board on the beam. */
function hang(s: PinataState, n: number): void {
  const b = BOARDS[n];
  s.board = n;
  s.grid = b.rows.map((row, r) => Array.from({ length: wideOf(r) }, (_, c) => read(s, row[c] ?? '.')));
  s.cages = b.rows.join('').split('c').length - 1;
  s.low = 0;
  s.slide = -9;
  s.clock = n ? -1.5 : -0.9;
  s.lights = s.lightsMax;
  [s.now, s.next] = b.hand;
  s.busy = 0;
  s.fly = null;
  s.streak = 0;
  s.hero.hearts = 3;
  if (n > 0 && n < BOARDS.length - HIS) say(s, 'board', 100, 60, n + 1);
  if (n >= BOARDS.length - HIS) {
    s.phase = 'boss';
    if (!s.boss.awake) say(s, 'wake', 100, 60, s.boss.hp);
    s.boss.awake = true;
    s.boss.down = -1;
  }
  s.save = '';
  s.save = JSON.stringify({ ...s, events: [], fx: [], pops: [], falls_: [], birds: [] });
}
function read(s: PinataState, ch: string): Cell | null {
  if (ch >= '0' && ch <= '6') return cell(s, Number(ch));
  if (ch >= 'A' && ch <= 'G') return cell(s, ch.charCodeAt(0) - 65, true);
  const k = { w: WET, e: EGG, c: CAGE, b: BOSS }[ch];
  return k === undefined ? null : cell(s, k);
}

/* ---------- where a toss goes ---------- */
export type Path = { points: [number, number][]; /** Where it would stick. */ r: number; c: number; /** How many of a kind would burst there. */ group: number };
/** Follows a toss until it sticks. The same steps as the real flight, so the dots never lie. */
export function pathOf(s: PinataState, lean: number, k = s.now): Path {
  const f = launch(lean, k);
  const points: [number, number][] = [[f.x, f.y]];
  for (let i = 0; i < 400; i++) {
    const hit = advance(s, f);
    if (i % 3 === 2) points.push([f.x, f.y]);
    if (hit) {
      const [r, c] = nest(s, f.x, f.y);
      points.push([spotX(r, c), spotY(r, s.low)]);
      return { points, r, c, group: k < KINDS ? kin(s, r, c, k).length : 9 };
    }
  }
  return { points, r: -1, c: -1, group: 0 };
}
const SPEED = 440;
const launch = (lean: number, k: number): Flying => ({ x: HAND.x, y: HAND.y, vx: Math.sin(lean) * SPEED, vy: -Math.cos(lean) * SPEED, k, bounced: 0 });
/** One step of flight, in two halves. True when it touched something. */
function advance(s: PinataState, f: Flying): boolean {
  for (let half = 0; half < 2; half++) {
    f.x += (f.vx * STEP) / 2;
    f.y += (f.vy * STEP) / 2;
    if (f.x < R || f.x > WIDE - R) {
      f.x = f.x < R ? 2 * R - f.x : 2 * (WIDE - R) - f.x;
      f.vx = -f.vx;
      f.bounced += 1;
    }
    if (f.y <= spotY(0, s.low)) return true;
    const near = Math.round((f.y - FIRST) / ROW) - s.low;
    for (let r = Math.max(0, near - 1); r <= near + 1; r++)
      for (let c = 0; c < wideOf(r); c++) if (at(s, r, c) && Math.hypot(spotX(r, c) - f.x, spotY(r, s.low) - f.y) < R * 1.68) return true;
  }
  return false;
}
/** The free spot closest to where it touched. */
function nest(s: PinataState, x: number, y: number): [number, number] {
  let best: [number, number] = [0, 0];
  let near = Infinity;
  const row = Math.round((y - FIRST) / ROW) - s.low;
  for (let r = Math.max(0, row - 2); r <= Math.max(0, row) + 2; r++)
    for (let c = 0; c < wideOf(r); c++) {
      if (at(s, r, c) || (r > 0 && !around(r, c).some(([a, b]) => at(s, a, b)))) continue;
      const d = Math.hypot(spotX(r, c) - x, spotY(r, s.low) - y);
      if (d < near) [near, best] = [d, [r, c]];
    }
  return best;
}
/** Everything of the same kind that touches, starting from one spot. */
function kin(s: PinataState, r0: number, c0: number, k: number): [number, number][] {
  const seen = new Set<string>([`${r0},${c0}`]);
  const out: [number, number][] = [[r0, c0]];
  for (let i = 0; i < out.length; i++)
    for (const [r, c] of around(out[i][0], out[i][1])) if (!seen.has(`${r},${c}`) && at(s, r, c)?.k === k) {
      seen.add(`${r},${c}`);
      out.push([r, c]);
    }
  return out;
}

/* ---------- what the player does ---------- */
/** Not while something flies or settles, and not once a board is done and everything comes down. */
export const canToss = (s: PinataState): boolean => !s.fly && s.busy <= 0 && s.clock >= 0 && ((s.phase === 'play' && s.cages > 0) || s.phase === 'boss') && s.boss.down < 0;
export function movePinata(s: PinataState, m: PinataMove): void {
  if (!canToss(s)) return;
  if (m.do === 'swap') {
    [s.now, s.next] = [s.next, s.now];
    return say(s, 'swap', HAND.x, HAND.y, s.now);
  }
  s.fly = launch(Math.min(LEAN, Math.max(-LEAN, m.lean)), s.now);
  s.tossed += 1;
  s.threw = 0;
  s.now = s.next;
  s.next = deal(s);
  say(s, 'toss', HAND.x, HAND.y, s.fly.k);
}
/** Which piñata comes next. Only kinds that still hang there, and on Gentle more often one that fits. */
function deal(s: PinataState): number {
  const kinds = new Map<number, number>();
  const fits = new Map<number, number>();
  s.grid.forEach((row, r) => row.forEach((q, c) => {
    if (!q || q.k >= KINDS) return;
    kinds.set(q.k, (kinds.get(q.k) ?? 0) + 1);
    // Two together that a toss could reach from below.
    const open = around(r, c).some(([a, b]) => a >= r && !at(s, a, b));
    if (open && around(r, c).some(([a, b]) => at(s, a, b)?.k === q.k)) fits.set(q.k, (fits.get(q.k) ?? 0) + 1);
  }));
  const pick = (m: Map<number, number>) => [...m.keys()].sort((a, b) => a - b)[Math.floor(roll(s) * m.size)];
  if (!kinds.size) return Math.floor(roll(s) * 3);
  return fits.size && roll(s) < (s.gentle ? 0.72 : 0.4) ? pick(fits) : pick(kinds);
}

/** What would happen: a copy of the game right after this toss lands. For the hint and the robot. */
export function afterToss(s: PinataState, lean: number): PinataState {
  const c = copyPinata({ ...s, fx: [], events: [], pops: [], falls_: [], birds: [] });
  movePinata(c, { do: 'toss', lean });
  for (let i = 0; i < 400 && c.fly; i++) if (advance(c, c.fly)) land(c, c.fly);
  return c;
}
const count = (s: PinataState, f: (q: Cell) => boolean) => s.grid.reduce((n, row) => n + row.filter((q) => q && f(q)).length, 0);
/** How good a toss turned out. */
export function worthOf(was: PinataState, now: PinataState): number {
  const before = count(was, () => true);
  let v = (before + 1 - count(now, () => true)) * 9 + (was.cages - now.cages) * 90 + now.lights * 2 - (now.falls - was.falls) * 900 - (was.hero.hearts - now.hero.hearts) * 300;
  if (now.boss.down >= 0 && was.boss.down < 0) v += 700;
  v += (count(was, (q) => q.k === WET) - count(now, (q) => q.k === WET)) * 6 - Math.max(0, now.grid.length + now.low - 7) * 14;
  // A miss is worth more next to its own kind, and high up.
  if (before < count(now, () => true)) now.grid.forEach((row, r) => row.forEach((q, c) => {
    if (q && q.id > was.ids && q.k < KINDS) v += (kin(now, r, c, q.k).length - 1) * 12 - r * 2;
  }));
  return v;
}
/**
 * The best toss there is right now, found by trying them all. Many leans end up
 * in the same spot, and this gives the one in the middle of them, so a hair to
 * the left or right would still land there.
 */
export function bestToss(s: PinataState, tries = 121): { lean: number; worth: number } {
  const runs: { key: string; from: number; to: number }[] = [];
  for (let i = 0; i < tries; i++) {
    const lean = (LEAN - 0.03) * ((2 * i) / (tries - 1) - 1);
    const p = pathOf(s, lean);
    const key = p.r < 0 ? '' : `${p.r},${p.c}`;
    const last = runs[runs.length - 1];
    if (last?.key === key) last.to = lean;
    else runs.push({ key, from: lean, to: lean });
  }
  let best = { lean: 0, worth: -Infinity };
  const known = new Map<string, number>();
  for (const { key, from, to } of runs) {
    if (!key) continue;
    const lean = (from + to) / 2;
    const plain = known.get(key) ?? worthOf(s, afterToss(s, lean));
    known.set(key, plain);
    const worth = plain + 3 * Math.min(4, ((to - from) / (LEAN * 2)) * tries);
    if (worth > best.worth) best = { lean, worth };
  }
  return best;
}

/* ---------- one step ---------- */
export function stepPinata(s: PinataState, moves: readonly PinataMove[] = []): void {
  s.t += STEP;
  for (const m of moves) movePinata(s, m);
  s.clock += STEP;
  s.threw += STEP;
  s.busy = Math.max(0, s.busy - STEP);
  s.crank += STEP;
  s.soak += STEP;
  s.slide += (s.low - s.slide) * Math.min(1, STEP * (s.clock < 0.4 ? 5 : 4));
  for (const f of s.fx) f.t += STEP;
  s.fx = s.fx.filter((f) => f.t < PINATA_FX);
  for (const p of s.pops) {
    const was = p.t;
    p.t += STEP;
    if (was < 0 && p.t >= 0) {
      say(s, p.k === CAGE ? 'free' : p.k === EGG || p.k === GOLD ? 'egg' : 'pop', p.x, p.y, p.n);
      if (p.star) star(s, p.x, p.y);
      if (p.k === CAGE) s.birds.push({ id: p.id, x: p.x, y: p.y, t: 0, to: s.birds.length });
    }
  }
  s.pops = s.pops.filter((p) => p.t < POP_LAST);
  for (const b of s.birds) b.t += STEP;
  swing(s);
  tumble(s);
  if (s.phase === 'rescue' || s.phase === 'won') return finish(s);
  if (s.boss.down >= 0) return dunk(s);
  if (s.fly && advance(s, s.fly)) land(s, s.fly);
  // Nothing left that matters: on to the next one.
  if (!s.fly && s.phase === 'play' && s.cages === 0 && s.busy <= 0 && !s.pops.length && !s.falls_.length) s.board + 1 < BOARDS.length && hang(s, s.board + 1);
}

/** Every piece hangs on a bit of string, so a knock goes through the whole bunch. */
function swing(s: PinataState): void {
  for (const row of s.grid)
    for (const q of row) {
      if (!q) continue;
      if (q.t > 0) q.t = Math.max(0, q.t - STEP);
      if (!q.ox && !q.oy && !q.vx && !q.vy) continue;
      q.vx += (-q.ox * 260 - q.vx * 11) * STEP;
      q.vy += (-q.oy * 260 - q.vy * 11) * STEP;
      q.ox += q.vx * STEP;
      q.oy += q.vy * STEP;
      if (Math.abs(q.ox) + Math.abs(q.oy) < 0.02 && Math.abs(q.vx) + Math.abs(q.vy) < 0.4) q.ox = q.oy = q.vx = q.vy = 0;
    }
}
function shove(s: PinataState, x: number, y: number, much: number, reach = 62): void {
  s.grid.forEach((row, r) => row.forEach((q, c) => {
    if (!q) return;
    const dx = spotX(r, c) - x;
    const dy = spotY(r, s.low) - y;
    const d = Math.max(6, Math.hypot(dx, dy));
    if (d > reach) return;
    const k = (much * (1 - d / reach)) / d;
    q.vx += dx * k;
    q.vy += dy * k;
  }));
}

function land(s: PinataState, f: Flying): void {
  const [r, c] = nest(s, f.x, f.y);
  while (s.grid.length <= r) s.grid.push(Array.from({ length: wideOf(s.grid.length) }, () => null));
  const made = cell(s, f.k);
  const [x, y] = [spotX(r, c), spotY(r, s.low)];
  // It arrives a little off its spot and swings into place.
  Object.assign(made, { ox: f.x - x, oy: f.y - y, vx: f.vx * 0.12, vy: f.vy * 0.12 });
  s.fly = null;
  s.grid[r][c] = made;
  shove(s, f.x - f.vx * 0.02, f.y - f.vy * 0.02, 150);
  const out = f.k === GOLD ? ringOf(s, r, c, 2) : kin(s, r, c, f.k);
  if (f.k !== GOLD && out.length < 3) {
    s.streak = 0;
    s.lights -= 1;
    s.busy = 0.12;
    say(s, 'stick', x, y, out.length);
    return after(s, made.id);
  }
  burst(s, out, x, y);
  after(s, made.id);
}
/** Everything within `n` steps. */
function ringOf(s: PinataState, r0: number, c0: number, n: number): [number, number][] {
  const seen = new Map<string, [number, number]>([[`${r0},${c0}`, [r0, c0]]]);
  let edge: [number, number][] = [[r0, c0]];
  for (let i = 0; i < n; i++) {
    const next: [number, number][] = [];
    for (const [r, c] of edge) for (const q of around(r, c)) if (!seen.has(`${q[0]},${q[1]}`)) {
      seen.set(`${q[0]},${q[1]}`, q);
      next.push(q);
    }
    edge = next;
  }
  return [...seen.values()].filter(([r, c]) => at(s, r, c));
}

/** Bursts a group, sets off the eggs beside it, dries the wet ones and opens cages, then lets go of whatever no longer holds. */
function burst(s: PinataState, first: [number, number][], x: number, y: number): void {
  const gone: [number, number][] = [];
  const queue = [...first];
  const done = new Set<string>();
  const beside = new Set<string>();
  while (queue.length) {
    const [r, c] = queue.shift()!;
    const key = `${r},${c}`;
    const q = at(s, r, c);
    if (done.has(key) || !q || q.k === BOSS) continue;
    done.add(key);
    gone.push([r, c]);
    if (q.k === EGG) queue.push(...around(r, c));
    if (q.k < KINDS || q.k === EGG) for (const [a, b] of around(r, c)) beside.add(`${a},${b}`);
    for (const [a, b] of around(r, c)) if (at(s, a, b)?.k === EGG && q.k !== WET) queue.push([a, b]);
  }
  let n = 0;
  for (const [r, c] of gone.sort((a, b) => Math.hypot(spotX(...a) - x, spotY(a[0], s.low) - y) - Math.hypot(spotX(...b) - x, spotY(b[0], s.low) - y))) {
    const q = s.grid[r][c]!;
    if (q.k === CAGE) s.cages -= 1;
    s.pops.push({ id: q.id, k: q.k, x: spotX(r, c), y: spotY(r, s.low), t: -0.05 * n - 0.02, n, star: q.star });
    s.grid[r][c] = null;
    n += 1;
  }
  let dried = 0;
  for (const key of beside) {
    const [r, c] = key.split(',').map(Number);
    const q = at(s, r, c);
    if (q?.k === CAGE) {
      s.cages -= 1;
      s.pops.push({ id: q.id, k: CAGE, x: spotX(r, c), y: spotY(r, s.low), t: -0.05 * n - 0.1, n, star: false });
      s.grid[r][c] = null;
    } else if (q?.k === WET) {
      // Dry again, and the same kind as most of its neighbors.
      const count = new Map<number, number>();
      for (const [a, b] of around(r, c)) {
        const w = at(s, a, b);
        if (w && w.k < KINDS) count.set(w.k, (count.get(w.k) ?? 0) + 1);
      }
      q.k = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? Math.floor(roll(s) * 5);
      q.t = 0.5;
      dried += 1;
    }
  }
  if (dried) say(s, 'dry', x, y, dried);
  const fell = letGo(s, x, 0.05 * n + 0.12);
  s.most = Math.max(s.most, n + fell);
  s.streak += 1;
  s.busy = Math.min(0.75, 0.05 * n + 0.18);
  // A match costs nothing on Gentle. Everything that falls lights the lamps again.
  if (!s.gentle) s.lights -= 1;
  const more = Math.min(s.lightsMax - s.lights, Math.floor(fell / 2) + (n >= 5 ? 1 : 0));
  if (more > 0) {
    s.lights += more;
    say(s, 'relight', 100, 0, more);
  }
  if (fell >= 5 && s.now !== GOLD && s.next !== GOLD) {
    // A big drop earns the golden egg.
    s.next = s.now;
    s.now = GOLD;
    say(s, 'golden', HAND.x, HAND.y);
  }
}

/** Lets go of everything that is no longer tied to the beam. Gives back how many fell. */
function letGo(s: PinataState, x: number, wait: number, all = false): number {
  const held = new Set<string>();
  const edge: [number, number][] = [];
  if (!all) for (let c = 0; c < wideOf(0); c++) if (at(s, 0, c)) {
    held.add(`0,${c}`);
    edge.push([0, c]);
  }
  for (let i = 0; i < edge.length; i++)
    for (const [r, c] of around(edge[i][0], edge[i][1])) if (at(s, r, c) && !held.has(`${r},${c}`)) {
      held.add(`${r},${c}`);
      edge.push([r, c]);
    }
  let n = 0;
  let him = false;
  s.grid.forEach((row, r) => row.forEach((q, c) => {
    if (!q || held.has(`${r},${c}`)) return;
    const px = spotX(r, c);
    if (q.k === BOSS) him = true;
    else {
      if (q.k === CAGE) s.cages -= 1;
      s.falls_.push({ id: q.id, k: q.k, x: px, y: spotY(r, s.low), vx: (px - x) * 0.5 + (roll(s) - 0.5) * 40, vy: -30 - roll(s) * 40, r: 0, vr: (roll(s) - 0.5) * 7, t: -wait - r * 0.03, star: q.star && !all, bounced: false });
      n += 1;
    }
    row[c] = null;
  }));
  if (n) say(s, 'drop', x, 120, n);
  if (him) dropHim(s);
  while (s.grid.length && s.grid[s.grid.length - 1].every((q) => !q)) s.grid.pop();
  return n;
}
function star(s: PinataState, x: number, y: number): void {
  const next = s.picks.find((p) => !p.got);
  if (next) next.got = true;
  puff(s, 'heart', x, y);
  say(s, 'pick', x, y, s.picks.filter((p) => p.got).length);
}

/** Things that fall: they tumble, land on the counter and burst into candy. */
function tumble(s: PinataState): void {
  for (const f of s.falls_) {
    const was = f.t;
    f.t += STEP;
    if (f.t < 0) continue;
    if (was < 0 && f.star) star(s, f.x, f.y);
    f.vy += 640 * STEP;
    f.x += f.vx * STEP;
    f.y += f.vy * STEP;
    f.r += f.vr * STEP;
    if (f.x < R || f.x > WIDE - R) {
      f.x = Math.min(WIDE - R, Math.max(R, f.x));
      f.vx *= -0.6;
    }
    if (f.y < COUNTER - 4) continue;
    if (f.k === CAGE) {
      s.birds.push({ id: f.id, x: f.x, y: f.y - 6, t: 0, to: s.birds.length });
      say(s, 'free', f.x, f.y);
    } else {
      s.candy += 1;
      puff(s, 'burst', f.x, COUNTER - 4, f.k);
      say(s, 'candy', f.x, f.y, s.candy);
    }
    f.y = 999;
  }
  s.falls_ = s.falls_.filter((f) => f.y < 900);
}

/** After every toss: is the board done, are the lights out, does anything hang too low? */
function after(s: PinataState, made: number): void {
  if (s.phase === 'play' && s.cages === 0) {
    // The last bird is out, so the whole party comes down.
    letGo(s, 100, 0.55, true);
    s.busy = 1.1;
    return say(s, 'cleared', 100, 100, s.board + 1);
  }
  if (s.boss.down >= 0) return;
  if (s.phase === 'boss' && s.tossed % (s.gentle ? 5 : 3) === 0) splash(s, made);
  if (s.lights <= 0) {
    s.low += 1;
    s.lights = s.lightsMax;
    s.crank = 0;
    // Let the beam settle before the next toss.
    s.busy = Math.max(s.busy, 0.7);
    say(s, 'crank', 100, 0, s.low);
  }
  if (s.grid.length + s.low > DEEP) squash(s);
  else if (s.grid.length + s.low >= DEEP - 1) say(s, 'low', 100, 180);
}
/** Too low: a heart goes, the beam goes back up, and the lowest ones fall. */
function squash(s: PinataState): void {
  s.hero.hearts -= 1;
  if (s.hero.hearts <= 0) {
    const { events, t, dice, falls, picks, save, ids, candy, tossed, most } = s;
    Object.assign(s, JSON.parse(save) as PinataState, { events, t, dice, falls: falls + 1, picks, save, ids, candy, tossed, most });
    return say(s, 'back', 100, 120, 1);
  }
  s.low = Math.max(0, s.low - 2);
  const keepRows = DEEP - 3 - s.low;
  s.grid.slice(keepRows).forEach((row, i) => row.forEach((q, c) => {
    if (!q || q.k === BOSS || q.k === CAGE) return;
    s.falls_.push({ id: q.id, k: q.k, x: spotX(keepRows + i, c), y: spotY(keepRows + i, s.low), vx: (roll(s) - 0.5) * 60, vy: -40, r: 0, vr: (roll(s) - 0.5) * 7, t: -0.1, star: false, bounced: false });
    row[c] = null;
  }));
  letGo(s, 100, 0.2);
  s.lights = s.lightsMax;
  say(s, 'hurt', 100, 180, s.hero.hearts);
}

/* ---------- the Wet Blanket ---------- */
/** He shakes himself like a dog, and somebody gets wet. Never the one you just tossed. */
function splash(s: PinataState, made: number): void {
  const dry: [number, number][] = [];
  s.grid.forEach((row, r) => row.forEach((q, c) => q && q.k < KINDS && r > 0 && q.id !== made && dry.push([r, c])));
  const n = s.gentle ? 1 : 2;
  for (let i = 0; i < n && dry.length > 8; i++) {
    const [r, c] = dry.splice(Math.floor(roll(s) * dry.length), 1)[0];
    const q = s.grid[r][c]!;
    q.k = WET;
    q.t = 0.5;
    puff(s, 'drip', spotX(r, c), spotY(r, s.low));
  }
  s.soak = 0;
  say(s, 'soak', 100, 60, n);
}
function dropHim(s: PinataState): void {
  let [x, y, n] = [0, 0, 0];
  BOARDS[s.board].rows.forEach((row, r) => [...row].forEach((ch, c) => ch === 'b' && ([x, y, n] = [x + spotX(r, c), y + spotY(r, s.low), n + 1])));
  Object.assign(s.boss, { x: x / Math.max(1, n), y: y / Math.max(1, n), vy: -60, down: 0, hp: s.boss.hp - 1 });
  s.fly = null;
  say(s, 'bosshit', s.boss.x, s.boss.y, s.boss.hp);
}
/** Where he hangs on this board, in the same units as the pieces. */
export function hangs(s: PinataState): { x: number; y: number } | null {
  let [x, y, n] = [0, 0, 0];
  s.grid.forEach((row, r) => row.forEach((q, c) => q?.k === BOSS && ([x, y, n] = [x + spotX(r, c) + q.ox, y + spotY(r, 0) + q.oy, n + 1])));
  return n ? { x: x / n, y: y / n } : null;
}
/** Down he goes, into the candy. Then he climbs back up, or gives in. */
function dunk(s: PinataState): void {
  const b = s.boss;
  const was = b.down;
  b.down += STEP;
  if (was === 0) letGo(s, b.x, 0.3, true);
  if (b.y < COUNTER - 6 || b.vy < 0) {
    b.vy += 640 * STEP;
    b.y = Math.min(COUNTER - 6, b.y + b.vy * STEP);
    if (b.y >= COUNTER - 6) {
      b.vy = 0;
      for (let i = 0; i < 7; i++) puff(s, 'burst', b.x + (i - 3) * 9, COUNTER - 6, i % 7);
      say(s, 'splat', b.x, b.y);
    }
  }
  if (b.down < 2.3 || s.falls_.length) return;
  if (b.hp > 0) {
    b.down = -1;
    hang(s, s.board + 1);
    return say(s, 'wake', 100, 60, b.hp);
  }
  s.phase = 'rescue';
  s.won = 0;
  s.hero.hearts = 3;
  say(s, 'bosspoof', b.x, b.y);
}

/** He tastes the candy, dries off, and joins the party. The birds come home. */
function finish(s: PinataState): void {
  const was = s.won;
  s.won += STEP;
  s.slide += (0 - s.slide) * STEP * 3;
  s.lights = Math.min(s.lightsMax, Math.floor(s.won * 6));
  const now = (t: number) => was < t && s.won >= t;
  for (let i = 0; i < 6; i++) if (now(0.5 + i * 0.35) && s.birds.length < 6) {
    s.birds.push({ id: (s.ids += 1), x: s.boss.x, y: COUNTER - 20, t: 0, to: s.birds.length });
    say(s, 'free', s.boss.x, COUNTER - 20);
  }
  if (now(3.0)) say(s, 'thanks');
  if (now(3.2)) say(s, 'win');
  if (s.won > 5.6) s.phase = 'won';
}
