/**
 * The Quilting Bee: the rules, with no drawing. Tangles of yarn come down the
 * five strips of a quilt. You sew critters onto the squares, and they flick
 * buttons, block the way or make the tangles sleepy until each one comes undone.
 *
 * Distances are in squares: y is 0 at the top edge of the quilt and 6 at the
 * bottom. The same moves always give the same game, so a robot can play it in a
 * test and "Watch it play" can repeat it (moves.ts).
 */
import { STEP, type WorldEvent } from './types';

export const STRIPS = 5;
export const ROWS = 6;
export const HELPERS = ['cotton', 'buzz', 'turtle', 'possum', 'ollie', 'dilly'] as const;
export type HelperId = (typeof HELPERS)[number];
export type TangleKind = 'tangle' | 'slip' | 'bundle' | 'snag';

/** What each critter costs in buttons, how much pulling it stands, how often it does its thing, and how long its card rests. */
export const HELP: Record<HelperId, { cost: number; hp: number; every: number; rest: number }> = {
  cotton: { cost: 4, hp: 6, every: 1.5, rest: 3 },
  buzz: { cost: 2, hp: 6, every: 15, rest: 4 },
  turtle: { cost: 2, hp: 30, every: 0, rest: 9 },
  possum: { cost: 1, hp: 7, every: 13, rest: 7 },
  ollie: { cost: 5, hp: 7, every: 6, rest: 9 },
  dilly: { cost: 6, hp: 99, every: 0, rest: 28 },
};
/** Sew the same critter on its own square again and it is stitched double: gold thread, twice the help. */
export const mostHp = (p: { kind: HelperId; lv: 1 | 2 }): number => HELP[p.kind].hp * (p.lv === 2 ? (p.kind === 'turtle' ? 2.2 : 1.5) : 1);
/** Hits before it comes undone, and squares a second. A bundle wears a hat and a scarf that come off first. */
export const TANGLES: Record<TangleKind, { hp: number; pace: number }> = { tangle: { hp: 7, pace: 0.21 }, slip: { hp: 5, pace: 0.46 }, bundle: { hp: 18, pace: 0.19 }, snag: { hp: 11, pace: 0.29 } };
/** The hat comes off when this much of its yarn is left, and then the scarf. */
export const HAT_AT = 0.67;
export const SCARF_AT = 0.45;

export type Patch = { id: number; kind: HelperId; lv: 1 | 2; c: number; r: number; hp: number; t: number; /** Seconds until it does its thing again. */ wait: number; /** Seconds since it last did it. */ act: number; hurt: number };
export type Tangle = { id: number; kind: TangleKind; c: number; y: number; hp: number; /** How much yarn it came with. More yarn, bigger ball. */ most: number; pace: number; sleepy: number; /** The patch it is pulling on, or -1. */ on: number; hurt: number; /** 0 to 1 while a snag swings over somebody. */ vault: number; from: number; to: number; vaulted: boolean; /** Squares it is still being pushed back. */ back: number; /** Seconds it has been pulling. */ pulls: number; t: number };
export type Flick = { id: number; c: number; y: number; k: number; cozy: boolean };
/** A button or a gold star lying on the quilt. `got` counts up once it is picked up. */
export type Loose = { id: number; x: number; y: number; to: number; t: number; star: boolean; got: number };
export type Zip = { c: number; /** 1 while it still works. */ ready: boolean; /** 0 to 1 while it runs up the strip, else -1. */ run: number };
export type Lasso = { c: number; r: number; t: number; knots: number };
export type Shake = { x: number; y: number; t: number };
export type Snarl = { hp: number; max: number; awake: boolean; mode: 'away' | 'roll' | 'dizzy' | 'undone'; t: number; x: number; y: number; dir: 1 | -1; /** Hits left in this third. */ life: number; hurt: number; next: number; cough: number };
export type QuiltFx = { id: number; kind: 'undone' | 'hit' | 'sew' | 'heart' | 'hoot' | 'puff' | 'spark' | 'bye'; x: number; y: number; t: number; n: number };
export const QUILT_FX = 0.8;

export type QuiltState = {
  id: 'quilt';
  gentle: boolean;
  t: number;
  dice: number;
  phase: 'play' | 'boss' | 'rescue' | 'won';
  hero: { hearts: number };
  part: number;
  /** Seconds since this part began. Negative while everyone catches their breath. */
  clock: number;
  cue: number;
  buttons: number;
  sky: number;
  cards: { id: HelperId; rest: number; since: number }[];
  patches: Patch[];
  tangles: Tangle[];
  flicks: Flick[];
  loose: Loose[];
  zips: Zip[];
  lasso: Lasso | null;
  shake: Shake | null;
  boss: Snarl;
  picks: { got: boolean }[];
  fx: QuiltFx[];
  events: WorldEvent[];
  falls: number;
  undone: number;
  /** Tangles that reached the edge in the whole game, zipped up or not. Fewer is better. */
  slipped: number;
  /** Buttons picked up by hand, so the first hint knows when to stop. */
  picked: number;
  won: number;
  ids: number;
  /** The game as it was when this part began, for a fresh try. */
  save: string;
};
/** What a player can do: sew a critter on a square, tap a spot on the quilt, or slide a finger over buttons to pick them up. */
export type QuiltMove = { do: 'sew'; who: HelperId; c: number; r: number } | { do: 'tap' | 'sweep'; x: number; y: number };

/* ---------- the evening ---------- */
type Come = readonly [at: number, kind: TangleKind, strips: readonly number[]];
type Part = { gives: readonly (readonly [number, HelperId])[]; come: readonly Come[]; /** Only on Classic. */ more: readonly Come[]; stars: readonly number[]; /** When the big bunch at the end begins. */ bunch: number };
export const PARTS: readonly Part[] = [
  {
    gives: [[0, 'cotton'], [11, 'buzz']],
    stars: [18, 36],
    bunch: 44,
    come: [[4, 'tangle', [2]], [19, 'tangle', [1]], [27, 'tangle', [3]], [35, 'tangle', [2]], [39, 'slip', [1]], [47, 'tangle', [1, 3]], [51, 'tangle', [2]], [53, 'slip', [3]]],
    more: [[43, 'slip', [2]]],
  },
  {
    gives: [[0, 'turtle'], [21, 'possum']],
    stars: [14, 41],
    bunch: 50,
    come: [[3, 'tangle', [0]], [8, 'tangle', [4]], [14, 'bundle', [2]], [20, 'slip', [1, 3]], [26, 'tangle', [0]], [30, 'bundle', [1]], [34, 'tangle', [4]], [38, 'slip', [0, 2]], [42, 'bundle', [3]], [46, 'tangle', [1]], [53, 'tangle', [0, 2, 4]], [56, 'slip', [1, 3]], [59, 'bundle', [2]], [61, 'tangle', [3]]],
    more: [[17, 'tangle', [3]], [36, 'slip', [4]], [48, 'bundle', [0]], [63, 'slip', [2, 4]]],
  },
  {
    gives: [[0, 'ollie'], [19, 'dilly']],
    stars: [11, 38],
    bunch: 48,
    come: [[3, 'snag', [2]], [8, 'tangle', [0, 4]], [13, 'bundle', [1]], [18, 'bundle', [3]], [23, 'snag', [0]], [26, 'slip', [2, 4]], [30, 'tangle', [1, 2]], [34, 'bundle', [4]], [37, 'snag', [3]], [41, 'slip', [0, 1]], [44, 'tangle', [2]], [51, 'tangle', [0, 1, 3, 4]], [54, 'bundle', [2]], [57, 'slip', [1, 3]], [60, 'snag', [0, 4]], [64, 'bundle', [1, 3]], [68, 'tangle', [2]], [70, 'slip', [0, 2, 4]]],
    more: [[16, 'slip', [2]], [28, 'bundle', [0]], [39, 'tangle', [4]], [56, 'tangle', [2]], [66, 'snag', [2]], [72, 'bundle', [0, 4]]],
  },
];
/** Hits in each third of the Big Snarl. */
const SNARL_LIFE = [95, 120, 150];
export const snarlLife = (s: Pick<QuiltState, 'gentle'>, third: number): number => (SNARL_LIFE[third] ?? 1) * (s.gentle ? 0.78 : 1);
const SHELF = 5.4;

export const sayQ = (s: QuiltState, kind: WorldEvent['kind'], x = 2.5, y = 3, n?: number): void => void s.events.push(n === undefined ? { kind, x, y } : { kind, x, y, n });
const puff = (s: QuiltState, kind: QuiltFx['kind'], x: number, y: number, n = 0): void => void s.fx.push({ id: (s.ids += 1), kind, x, y, t: 0, n });
function roll(s: QuiltState): number {
  s.dice = (Math.imul(s.dice, 1664525) + 1013904223) >>> 0;
  return s.dice / 4294967296;
}
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

export function createQuilt(opt: { gentle: boolean; seed: number }): QuiltState {
  const s: QuiltState = {
    id: 'quilt', gentle: opt.gentle, t: 0, dice: (opt.seed * 2654435761) >>> 0, phase: 'play', hero: { hearts: 3 }, part: 0, clock: 0, cue: 0, buttons: 4, sky: 6,
    cards: [], patches: [], tangles: [], flicks: [], loose: [], zips: Array.from({ length: STRIPS }, (_, c) => ({ c, ready: true, run: -1 })), lasso: null, shake: null,
    boss: { hp: 3, max: 3, awake: false, mode: 'away', t: 0, x: 2.5, y: -1.6, dir: 1, life: snarlLife(opt, 0), hurt: 0, next: 3, cough: 0 },
    picks: Array.from({ length: 6 }, () => ({ got: false })), fx: [], events: [], falls: 0, undone: 0, slipped: 0, picked: 0, won: 0, ids: 0, save: '',
  };
  keep(s);
  return s;
}
export const copyQuilt = (s: QuiltState): QuiltState => ({ ...(JSON.parse(JSON.stringify({ ...s, save: '' })) as QuiltState), save: s.save });
/** Remembers this moment, so losing every heart only goes back this far. */
function keep(s: QuiltState): void {
  s.save = '';
  s.save = JSON.stringify({ ...s, events: [], fx: [], flicks: [] });
}

export const canDouble = (p: Patch, who: HelperId): boolean => p.kind === who && p.lv === 1 && who !== 'dilly' && p.hp > 0;
export const patchAt = (s: QuiltState, c: number, r: number): Patch | undefined => s.patches.find((p) => p.c === c && p.r === r);
export const cardOf = (s: QuiltState, who: HelperId) => s.cards.find((k) => k.id === who);
export const canPay = (s: QuiltState, who: HelperId): boolean => s.buttons >= HELP[who].cost;
export const isReady = (s: QuiltState, who: HelperId): boolean => canPay(s, who) && (cardOf(s, who)?.rest ?? 1) <= 0;
/** Neighbors share their gifts: does this patch touch one of that kind? */
export const touches = (s: QuiltState, p: { c: number; r: number }, kind: HelperId): boolean => s.patches.some((q) => q.kind === kind && Math.abs(q.c - p.c) + Math.abs(q.r - p.r) === 1);
/** Where on the strip a patch stands, for whoever walks into it. */
const edge = (p: { r: number }): number => p.r + 0.22;

/* ---------- what the player does ---------- */
export function moveQuilt(s: QuiltState, m: QuiltMove): void {
  if (s.phase === 'rescue' || s.phase === 'won') return;
  if (m.do !== 'sew') return tap(s, m.x, m.y, m.do === 'sweep');
  const { who, c, r } = m;
  const card = cardOf(s, who);
  if (c < 0 || c >= STRIPS || r < 0 || r >= ROWS || !card) return;
  const there = patchAt(s, c, r);
  if ((there && !canDouble(there, who)) || !isReady(s, who)) return sayQ(s, 'nope', c + 0.5, r + 0.5, there && !canDouble(there, who) ? 2 : canPay(s, who) ? 1 : 0);
  s.buttons -= HELP[who].cost;
  card.rest = HELP[who].rest * (s.gentle ? 0.8 : 1);
  if (there) {
    there.lv = 2;
    there.hp = mostHp(there);
    there.wait = Math.min(there.wait, 1);
    puff(s, 'sew', c + 0.5, r + 0.5, 1);
    return sayQ(s, 'double', c + 0.5, r + 0.5, HELPERS.indexOf(who));
  }
  s.patches.push({ id: (s.ids += 1), kind: who, lv: 1, c, r, hp: HELP[who].hp, t: 0, wait: who === 'buzz' ? 6 : who === 'possum' ? 2.2 : who === 'dilly' ? 0.5 : 0.7, act: 9, hurt: 0 });
  puff(s, 'sew', c + 0.5, r + 0.5);
  sayQ(s, 'sew', c + 0.5, r + 0.5, HELPERS.indexOf(who));
  // The first time two neighbors share something, say so.
  const p = s.patches[s.patches.length - 1];
  for (const q of s.patches) if (q !== p && Math.abs(q.c - c) + Math.abs(q.r - r) === 1 && (shares(q.kind, who) || shares(who, q.kind))) {
    puff(s, 'heart', (q.c + c) / 2 + 0.5, (q.r + r) / 2 + 0.5);
    sayQ(s, 'gift', c + 0.5, r + 0.5, HELPERS.indexOf(shares(q.kind, who) ? q.kind : who));
    break;
  }
}
/** Buzz makes neighbors quicker, the turtle makes them tougher, and Ollie makes their buttons cozy. */
export const shares = (from: HelperId, to: HelperId): boolean => (from === 'buzz' && (to === 'cotton' || to === 'ollie' || to === 'possum')) || (from === 'turtle' && to !== 'turtle' && to !== 'dilly') || (from === 'ollie' && to === 'cotton');

function tap(s: QuiltState, x: number, y: number, sweep: boolean): void {
  const l = s.lasso;
  if (!sweep && l && Math.abs(l.c + 0.5 - x) < 0.8 && Math.abs(l.r + 0.45 - y) < 0.9) {
    l.knots -= 1;
    puff(s, 'spark', l.c + 0.5, l.r + 0.4);
    sayQ(s, 'untie', l.c + 0.5, l.r + 0.4, l.knots);
    if (l.knots <= 0) s.lasso = null;
    return;
  }
  let best: Loose | null = null;
  let near = 0.62;
  for (const b of s.loose) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (b.got === 0 && d < near) [near, best] = [d, b];
  }
  if (!best) return;
  s.picked += best.star ? 0 : 1;
  pickUp(s, best);
}
function pickUp(s: QuiltState, b: Loose): void {
  b.got = STEP;
  if (b.star) {
    const next = s.picks.find((p) => !p.got);
    if (next) next.got = true;
    sayQ(s, 'pick', b.x, b.y, s.picks.filter((p) => p.got).length);
    puff(s, 'spark', b.x, b.y);
  } else {
    s.buttons += 1;
    sayQ(s, 'button', b.x, b.y, s.buttons);
  }
}

/* ---------- one step ---------- */
const drop = (s: QuiltState, x: number, y: number, to: number, star = false): void => void s.loose.push({ id: (s.ids += 1), x: clamp(x, 0.35, STRIPS - 0.35), y, to: clamp(to, 0.5, ROWS - 0.2), t: 0, star, got: 0 });

/** How many buttons a second fly up a strip. */
export const mightOf = (s: QuiltState, c: number): number => s.patches.reduce((n, p) => n + (p.c === c && p.kind === 'cotton' ? (p.lv / HELP.cotton.every) * (touches(s, p, 'buzz') ? 1.4 : 1) : 0), 0);
/**
 * A strip that is well defended gets bigger balls of yarn: enough to keep it
 * busy for about this many seconds, part by part. A strip with few friends gets
 * the plain ones. So a quick player stays busy and a slow one is not swamped.
 * On Classic the numbers are smaller, but tangles walk and pull faster, and more come.
 */
const BUSY = { gentle: [0, 10, 14, 8], classic: [0, 9, 12, 6] };
/** But never more than this many times the plain size. */
const BIGGEST = 7;
/** Every fresh try is a little easier than the one before. */
const mercy = (s: QuiltState): number => Math.min(4, s.falls);
function spawn(s: QuiltState, kind: TangleKind, c: number, y = -0.7): Tangle {
  const k = TANGLES[kind];
  const hp = Math.round(Math.min(k.hp * (kind === 'bundle' ? BIGGEST * 0.6 : BIGGEST), Math.max(k.hp, mightOf(s, c) * (s.gentle ? BUSY.gentle : BUSY.classic)[s.part] * (1 - 0.15 * mercy(s)))));
  const made: Tangle = { id: (s.ids += 1), kind, c, y, hp, most: hp, pace: k.pace * (s.gentle ? 0.9 : 1.02) * (0.96 + roll(s) * 0.08), sleepy: 0, on: -1, hurt: 0, vault: 0, from: 0, to: 0, vaulted: false, back: 0, pulls: 0, t: roll(s) };
  s.tangles.push(made);
  return made;
}
/** Takes yarn off a tangle. True when it came undone. */
function unwind(s: QuiltState, g: Tangle, much: number, cozy = false): boolean {
  g.hp -= much;
  g.hurt = 0.28;
  if (cozy) g.sleepy = Math.max(g.sleepy, 1.4);
  if (g.hp > 0) return false;
  s.undone += 1;
  puff(s, 'undone', g.c + 0.5, g.y - 0.35, ['tangle', 'slip', 'bundle', 'snag'].indexOf(g.kind));
  sayQ(s, 'undone', g.c + 0.5, g.y);
  // Its button eyes roll off, and one of them is still good.
  if (g.y > -0.2 && (g.kind === 'bundle' || g.kind === 'snag' || roll(s) < (s.gentle ? 0.4 : 0.34))) drop(s, g.c + 0.5 + (roll(s) - 0.5) * 0.5, g.y - 0.3, g.y + 0.1);
  g.y = 99;
  return true;
}

export function stepQuilt(s: QuiltState, moves: readonly QuiltMove[] = []): void {
  s.t += STEP;
  for (const m of moves) moveQuilt(s, m);
  for (const f of s.fx) f.t += STEP;
  s.fx = s.fx.filter((f) => f.t < QUILT_FX);
  for (const b of s.loose) {
    b.t += STEP;
    if (b.got) b.got += STEP;
    else if (b.y < b.to) b.y = Math.min(b.to, b.y + STEP * (0.9 + b.t * 1.4));
    // Nobody has to be quick: buttons come over by themselves after a while.
    else if (!b.star && b.t > (s.gentle ? 3.2 : 6)) pickUp(s, b);
  }
  s.loose = s.loose.filter((b) => b.got < 0.45 && !(b.star && !b.got && b.t > (s.gentle ? 16 : 11)));
  if (s.shake) {
    s.shake.t += STEP;
    if (s.shake.t > 1.5) s.shake = null;
  }
  if (s.phase === 'rescue' || s.phase === 'won') return finish(s);

  s.clock += STEP;
  for (const k of s.cards) {
    k.rest = Math.max(0, k.rest - STEP);
    k.since += STEP;
  }
  s.sky -= STEP;
  if (s.sky <= 0 && s.clock > 0) {
    s.sky = s.gentle ? 7.5 : 8.4;
    drop(s, 0.6 + roll(s) * 3.8, -0.9, 0.9 + roll(s) * 4);
  }
  if (s.phase === 'play') evening(s);
  else snarl(s);
  for (const p of s.patches) patch(s, p);
  for (const f of s.flicks) flick(s, f);
  s.flicks = s.flicks.filter((f) => f.y > -1.2);
  for (const g of s.tangles) tangle(s, g);
  zips(s);
  s.tangles = s.tangles.filter((g) => g.y < 90);
  s.patches = s.patches.filter((p) => p.hp > 0);
  if (s.hero.hearts <= 0) again(s);
}

/** Who comes, and when. */
function evening(s: QuiltState): void {
  const p = PARTS[s.part];
  const was = s.clock - STEP;
  const due = (at: number) => was < at && s.clock >= at;
  for (const [at, who] of p.gives) if (due(at) || (at === 0 && was < 0 && s.clock >= 0) || (at === 0 && s.t <= STEP * 1.5)) give(s, who);
  for (const [at, kind, strips] of s.gentle ? p.come : [...p.come, ...p.more]) if (due(at)) for (const c of strips) spawn(s, kind, c);
  if (due(p.bunch)) sayQ(s, 'bunch');
  for (const at of p.stars) if (due(at)) starFall(s);
  const last = Math.max(...(s.gentle ? p.come : [...p.come, ...p.more]).map((q) => q[0]));
  if (s.clock > last + 0.5 && !s.tangles.length) nextPart(s);
}
function starFall(s: QuiltState): void {
  // Somewhere free, so nobody stands in front of it.
  for (let i = 0; i < 12; i++) {
    const c = Math.floor(roll(s) * STRIPS);
    const r = 1 + Math.floor(roll(s) * 4);
    if (!patchAt(s, c, r) || i === 11) return drop(s, c + 0.5, -0.9, r + 0.6, true);
  }
}
function give(s: QuiltState, who: HelperId): void {
  if (cardOf(s, who)) return;
  s.cards.push({ id: who, rest: 0, since: 0 });
  // A new friend comes with the buttons to try it once.
  s.buttons = Math.max(s.buttons, HELP[who].cost);
  sayQ(s, 'card', 2.5, 5, HELPERS.indexOf(who));
}
function nextPart(s: QuiltState): void {
  s.part += 1;
  s.clock = -2.6;
  s.lasso = null;
  s.hero.hearts = 3;
  for (const z of s.zips) if (!z.ready && z.run < 0) z.ready = true;
  if (s.part >= PARTS.length) {
    s.phase = 'boss';
    s.boss.awake = true;
    s.boss.mode = 'roll';
    s.boss.t = 0;
    s.buttons += 3;
    sayQ(s, 'wake');
  } else {
    s.buttons += 1;
    sayQ(s, 'part', 2.5, 3, s.part + 1);
  }
  for (const p of s.patches) p.hp = mostHp(p);
  keep(s);
}
/** Out of hearts: this part starts over, with a few more buttons. */
function again(s: QuiltState): void {
  const { events, t, dice, falls, picks, save, undone, slipped, picked, ids } = s;
  const old = JSON.parse(save) as QuiltState;
  Object.assign(s, old, { events, t, dice, falls: falls + 1, picks, save, undone, slipped, picked, ids, fx: [], flicks: [] });
  s.buttons += 4 + Math.min(8, s.falls * 2);
  s.hero.hearts = 3;
  for (const z of s.zips) [z.ready, z.run] = [true, -1];
  sayQ(s, 'back', 2.5, 3, 1);
}

function patch(s: QuiltState, p: Patch): void {
  p.t += STEP;
  p.act += STEP;
  p.hurt = Math.max(0, p.hurt - STEP);
  if (p.t < 0.45) return;
  p.wait -= STEP * (touches(s, p, 'buzz') && shares('buzz', p.kind) ? 1.4 : 1);
  if (p.wait > 0) return;
  const every = HELP[p.kind].every;
  switch (p.kind) {
    case 'cotton': {
      const b = s.boss;
      const seen = s.tangles.some((g) => g.c === p.c && g.y > -0.15 && g.y < p.r + 0.5) || (s.phase === 'boss' && b.mode === 'roll' && Math.abs(b.x - (p.c + 0.5)) < 1.45);
      if (!seen) return;
      p.act = 0;
      p.wait = every;
      for (let i = 0; i < p.lv; i++) s.flicks.push({ id: (s.ids += 1), c: p.c, y: p.r - 0.35 + i * 0.42, k: s.ids % 4, cozy: touches(s, p, 'ollie') });
      return sayQ(s, 'flick', p.c + 0.5, p.r);
    }
    case 'buzz':
      p.act = 0;
      p.wait = every;
      for (let i = 0; i < p.lv; i++) drop(s, p.c + 0.5 + (i ? 0.26 : -0.02) + (roll(s) - 0.5) * 0.2, p.r + 0.35, p.r + 0.85);
      return;
    case 'ollie': {
      const awake = s.tangles.filter((g) => Math.abs(g.c - p.c) <= p.lv && g.y > -0.2 && g.y < p.r + 0.6 && g.sleepy < 0.8);
      if (!awake.length) return;
      p.act = 0;
      p.wait = every;
      for (const g of awake) g.sleepy = p.lv === 2 ? 4.4 : 3;
      puff(s, 'hoot', p.c + 0.5, p.r);
      return sayQ(s, 'hoot', p.c + 0.5, p.r);
    }
    case 'possum': {
      // Asleep and waiting. Whoever bumps into her gets the fright of their life.
      const who = s.tangles.filter((g) => g.c === p.c && g.vault === 0 && g.y > p.r - 0.25 && g.y < p.r + 1);
      if (!who.length) return;
      p.act = 0;
      p.wait = every / p.lv;
      p.hp = mostHp(p);
      for (const g of who) if (!unwind(s, g, 14)) g.back = 0.8;
      puff(s, 'puff', p.c + 0.5, p.r + 0.4);
      return sayQ(s, 'boo', p.c + 0.5, p.r + 0.4);
    }
    case 'dilly': {
      if (p.act > 5 && p.t < 1.2) {
        // Up he goes. The landing comes a moment later.
        p.act = 0;
        p.wait = 0.55;
        return sayQ(s, 'jump', p.c + 0.5, p.r);
      }
      p.hp = 0;
      s.shake = { x: p.c + 0.5, y: p.r + 0.6, t: 0 };
      for (const g of s.tangles) if (!unwind(s, g, 7)) g.back = Math.max(g.back, 1.4);
      if (s.phase === 'boss' && s.boss.mode === 'roll') hitSnarl(s, 14);
      puff(s, 'bye', p.c + 0.5, p.r + 0.5, 5);
      return sayQ(s, 'shake', p.c + 0.5, p.r);
    }
  }
}

const FLICK = 6.4;
function flick(s: QuiltState, f: Flick): void {
  f.y -= FLICK * STEP;
  let hit: Tangle | null = null;
  for (const g of s.tangles) if (g.c === f.c && g.vault === 0 && g.y < 90 && f.y < g.y - 0.12 && f.y > g.y - 0.72 && (!hit || g.y > hit.y)) hit = g;
  if (hit) {
    puff(s, 'hit', f.c + 0.5, f.y, f.k);
    if (!unwind(s, hit, 1, f.cozy)) sayQ(s, 'hit', f.c + 0.5, f.y);
    f.y = -9;
    return;
  }
  const b = s.boss;
  if (s.phase === 'boss' && b.mode === 'roll' && Math.abs(b.x - (f.c + 0.5)) < 1.4 && f.y < b.y - 0.3) {
    puff(s, 'hit', f.c + 0.5, f.y, f.k);
    hitSnarl(s, 1);
    f.y = -9;
  }
}

function tangle(s: QuiltState, g: Tangle): void {
  if (g.y > 90) return;
  g.t += STEP;
  g.hurt = Math.max(0, g.hurt - STEP);
  g.sleepy = Math.max(0, g.sleepy - STEP);
  if (g.back > 0) {
    const d = Math.min(g.back, STEP * 3.2);
    g.back -= d;
    g.y = Math.max(-0.7, g.y - d);
    g.on = -1;
    return;
  }
  if (g.vault > 0) {
    g.vault += STEP / 0.85;
    g.y = g.from + (g.to - g.from) * Math.min(1, g.vault);
    if (g.vault >= 1) [g.vault, g.vaulted, g.pace] = [0, true, g.pace * 0.8];
    return;
  }
  const slow = g.sleepy > 0 ? 0.35 : 1;
  const p = s.patches.find((q) => q.c === g.c && q.hp > 0 && g.y >= edge(q) && g.y < q.r + 0.95 && q.kind !== 'dilly' && !(q.kind === 'possum' && q.wait <= 0));
  if (p && g.kind === 'snag' && !g.vaulted) {
    g.vault = 0.001;
    g.from = g.y;
    g.to = Math.min(p.r + 1.25, ROWS - 0.05);
    return sayQ(s, 'hop', g.c + 0.5, g.y);
  }
  if (p) {
    // It picks at the stitches until the patch comes off.
    if (g.on !== p.id) sayQ(s, 'pull', g.c + 0.5, p.r);
    g.on = p.id;
    g.pulls += STEP;
    // The longer it pulls, the harder, so nobody waits forever behind a thimble.
    p.hp -= STEP * slow * (1 + g.pulls / 9) * (s.gentle ? 0.8 : 1) * (p.kind !== 'turtle' && touches(s, p, 'turtle') ? 0.5 : 1);
    p.hurt = 0.2;
    if (p.hp <= 0) {
      g.on = -1;
      puff(s, 'bye', p.c + 0.5, p.r + 0.5, HELPERS.indexOf(p.kind));
      sayQ(s, 'loose', p.c + 0.5, p.r, HELPERS.indexOf(p.kind));
    }
    return;
  }
  g.on = -1;
  g.pulls = 0;
  g.y += g.pace * slow * STEP;
  if (g.y < ROWS + 0.15) return;
  const z = s.zips[g.c];
  if (z.ready) {
    z.ready = false;
    z.run = 0;
    s.slipped += 1;
    return sayQ(s, 'zip', g.c + 0.5, ROWS);
  }
  if (z.run >= 0) return;
  g.y = 99;
  s.slipped += 1;
  s.hero.hearts -= 1;
  puff(s, 'puff', g.c + 0.5, ROWS);
  sayQ(s, 'hurt', g.c + 0.5, ROWS);
}

/** The zipper at the foot of a strip runs up once and swallows every tangle in it. */
function zips(s: QuiltState): void {
  for (const z of s.zips) {
    if (z.run < 0) continue;
    z.run += STEP / 1.15;
    const at = ROWS + 0.4 - z.run * (ROWS + 1.2);
    for (const g of s.tangles) if (g.c === z.c && g.y > at && g.y < 90) unwind(s, g, 99);
    if (z.run >= 1) z.run = -1;
  }
}

/* ---------- the Big Snarl ---------- */
function hitSnarl(s: QuiltState, much: number): void {
  const b = s.boss;
  b.life -= much * (1 + 0.25 * mercy(s));
  b.hurt = 0.3;
  if (b.life > 0) return sayQ(s, 'hit', b.x, b.y);
  b.hp -= 1;
  b.t = 0;
  s.lasso = null;
  for (const g of s.tangles) if (g.y < 90) unwind(s, g, 99);
  if (b.hp <= 0) {
    b.mode = 'undone';
    s.phase = 'rescue';
    s.won = 0;
    s.flicks = [];
    s.hero.hearts = 3;
    return sayQ(s, 'bosspoof', b.x, b.y);
  }
  b.mode = 'dizzy';
  b.life = snarlLife(s, 3 - b.hp);
  for (let i = 0; i < 4; i++) drop(s, b.x - 1.2 + i * 0.8, b.y - 0.4, 1.6 + roll(s) * 2);
  sayQ(s, 'bosshit', b.x, b.y, b.hp);
}
function snarl(s: QuiltState): void {
  const b = s.boss;
  b.t += STEP;
  b.hurt = Math.max(0, b.hurt - STEP);
  b.cough = Math.max(0, b.cough - STEP);
  if (s.clock < 0) {
    b.y = -1.6 + (1 + s.clock / 2.6) * 2.7;
    return;
  }
  if (b.mode === 'dizzy') {
    b.y = Math.max(0.6, b.y - STEP * 0.5);
    if (b.t > 2.6) [b.mode, b.t, b.next] = ['roll', 0, 1.6];
    return;
  }
  const angry = 3 - b.hp;
  // Side to side across the quilt, and slowly closer.
  b.x += b.dir * STEP * (0.2 + angry * 0.07) * (s.gentle ? 0.8 : 1);
  if (b.x > 3.4) b.dir = -1;
  if (b.x < 1.6) b.dir = 1;
  b.y = Math.min(2.1, b.y + STEP * (s.gentle ? 0.012 : 0.022));
  b.next -= STEP;
  if (b.next <= 0) {
    // Fewer friends on the quilt, more time between coughs.
    const might = [0, 1, 2, 3, 4].reduce((n, c) => n + mightOf(s, c), 0) / STRIPS;
    b.next = ((s.gentle ? 4.4 : 3.6) - angry * 0.45) * (might < 2 ? 1.35 : 1) * (1 + 0.2 * mercy(s));
    b.cough = 0.6;
    const free = [0, 1, 2, 3, 4].filter((c) => Math.abs(c + 0.5 - b.x) < 2.2);
    const kinds: TangleKind[] = angry === 0 ? ['tangle', 'slip'] : angry === 1 ? ['tangle', 'slip', 'bundle'] : ['tangle', 'slip', 'snag', 'bundle'];
    const g = spawn(s, kinds[Math.floor(roll(s) * kinds.length)], free[Math.floor(roll(s) * free.length)], b.y + 0.2);
    if (g.kind === 'bundle' && s.gentle) g.hp = g.most * HAT_AT;
    sayQ(s, 'shot', g.c + 0.5, g.y);
    if (!s.lasso && s.patches.length > 3 && roll(s) < (s.gentle ? 0.45 : 0.4)) {
      // A loop of yarn drops over somebody. Tap it three times and it comes undone.
      const who = s.patches.filter((p) => p.kind !== 'dilly' && p.r > 1);
      const p = who[Math.floor(roll(s) * who.length)];
      if (p) {
        s.lasso = { c: p.c, r: p.r, t: 0, knots: 3 };
        sayQ(s, 'lasso', p.c + 0.5, p.r);
      }
    }
  }
  const l = s.lasso;
  if (!l) return;
  l.t += STEP;
  if (l.t < (s.gentle ? 5.5 : 4)) return;
  const p = patchAt(s, l.c, l.r);
  s.lasso = null;
  if (!p) return;
  p.hp = 0;
  puff(s, 'bye', p.c + 0.5, p.r + 0.5, HELPERS.indexOf(p.kind));
  sayQ(s, 'yank', p.c + 0.5, p.r, HELPERS.indexOf(p.kind));
}

/** The yarn comes undone, the cage opens, the sun comes up. */
export const SHELF_Y = SHELF;
function finish(s: QuiltState): void {
  const was = s.won;
  s.won += STEP;
  s.boss.t += STEP;
  // A button flicked in the very last step would hang in the air.
  s.flicks = [];
  for (const p of s.patches) p.act += STEP;
  const at = (t: number) => was < t && s.won >= t;
  if (at(1.9)) sayQ(s, 'lamp', 2.5, 2.6);
  if (at(3.1)) sayQ(s, 'thanks');
  if (at(3.3)) sayQ(s, 'win');
  if (s.won > 5.4) s.phase = 'won';
}
