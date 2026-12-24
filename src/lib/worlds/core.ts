/**
 * Shared pieces of the levels that go across: what a level is made of, and the
 * small helpers that both the main rules (across.ts) and the tricks (tricks.ts)
 * use.
 */
import { type Fx, type Happening, type WorldEvent, type WorldId } from './types';

/** The picture is always 200 units tall. How wide it is depends on the phone. */
export const VIEW_H = 200;
/** Where feet stand on ordinary ground. */
export const FLOOR = 156;
/** Where feet stand on the far page of the pop-up book. */
export const FLOOR_BACK = 122;
export const HEARTS = 3;

export const RUN = 92;
export const GRAVITY = 620;
export const JUMP = 232;
export const FALL_MAX = 300;
export const GLIDE = 62;

export type Layer = 0 | 1;
export type PlatKind = 'ground' | 'beam' | 'crumble' | 'lift' | 'spring' | 'beat' | 'painted' | 'popup' | 'letter' | 'belt' | 'body';
export type Plat = {
  id: number;
  kind: PlatKind;
  x: number;
  y: number;
  w: number;
  layer: Layer;
  /** Solid right now? */
  on: boolean;
  /** Which picture to use when a kind has several. */
  art?: string;
  lo?: number;
  hi?: number;
  speed?: number;
  axis?: 'x' | 'y';
  dir: 1 | -1;
  /** Seconds since someone stepped on a cracking plank. */
  shake: number;
  gone: number;
  group?: number;
  /** 0 to 1: how far it is painted or folded open. */
  k?: number;
};
export type Hero = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  face: 1 | -1;
  /** The platform under his feet, or -1 in the air. */
  on: number;
  layer: Layer;
  /** 0, or 0 to 1 while hopping between pages. */
  hop: number;
  coyote: number;
  want: number;
  hold: boolean;
  safe: number;
  knock: number;
  run: number;
  land: number;
  /** The last platform that is safe to come back to. */
  last: number;
  /** Seconds left of a brush swing or a pull. */
  act: number;
  glide: boolean;
  hearts: number;
  jumpWas: boolean;
  actWas: boolean;
};
export type Foe = { id: number; x: number; plat: number; dir: 1 | -1; alive: boolean; layer: Layer; t: number };
export type Pick = { x: number; y: number; got: boolean; layer: Layer };
export type Shot = { kind: string; x: number; y: number; vx: number; vy: number; g: number; r: number; warn: number; t: number; life: number; layer: Layer };
export type Ghost = { x0: number; x1: number; y: number; rise: number; k: number };
export type Tab = { x: number; layer: Layer; pops: number[]; k: number };
export type Draft = { x0: number; x1: number; top: number; on: boolean; t: number };
export type Boss = {
  hp: number;
  max: number;
  awake: boolean;
  mode: string;
  /** Seconds in this mode. */
  t: number;
  x: number;
  y: number;
  face: 1 | -1;
  hurt: number;
  gone: boolean;
  aimX: number;
  aimLayer: Layer;
  /** How many times around. */
  n: number;
  /** 0 to 1: how far the record is wound up. */
  wound: number;
};
export type Trick = 'paint' | 'beat' | 'ride' | 'page' | 'wind' | 'statue';
export type AcrossLevel = {
  id: WorldId;
  trick: Trick;
  length: number;
  /** Runs by itself at this speed. */
  speed?: number;
  /** Holding Jump opens the scarf and slows the fall. */
  glide?: boolean;
  plats: (Pick2<Plat, 'kind' | 'x' | 'y' | 'w'> & Partial<Plat>)[];
  /** x, and which page. Each one walks the platform under it. */
  foes: [number, Layer?][];
  picks: [number, number, Layer?][];
  saves: number[];
  arena: { x: number; w: number; wake: number };
  cage: number;
  bossHp: number;
  ghosts?: [number, number, number?][];
  tabs?: { x: number; layer?: Layer; pops: number[] }[];
  drips?: [number, number][];
  drafts?: [number, number, number][];
};
type Pick2<T, K extends keyof T> = { [P in K]: T[P] };

export type Across = {
  id: WorldId;
  lv: AcrossLevel;
  gentle: boolean;
  t: number;
  dice: number;
  phase: 'play' | 'boss' | 'rescue' | 'won';
  viewW: number;
  cam: number;
  camY: number;
  hero: Hero;
  plats: Plat[];
  foes: Foe[];
  picks: Pick[];
  shots: Shot[];
  fx: Fx[];
  events: WorldEvent[];
  save: { x: number; layer: Layer };
  falls: number;
  /** Which platform the last fall started from, and how many times in a row. */
  missAt: number;
  misses: number;
  boss: Boss;
  won: number;
  /** Pressed on this very step. */
  actNow: boolean;
  /* what the tricks keep track of */
  ghosts: Ghost[];
  tabs: Tab[];
  drafts: Draft[];
  drips: { x: number; every: number; wait: number }[];
  soak: number;
  drain: number;
  burst: number;
  beats: number;
  beatT: number;
  onBeat: number;
  wind: number;
  gust: number;
  gustIn: number;
  light: number;
  /** Rush Hour: how far the street is built, and which part comes next. */
  built: number;
  told: string;
};

/* ---------- small helpers the tricks use too ---------- */
export const say = (s: Across, kind: Happening, x: number, y: number, n?: number): void => void s.events.push(n === undefined ? { kind, x, y } : { kind, x, y, n });
export const puff = (s: Across, kind: Fx['kind'], x: number, y: number): void => void s.fx.push({ kind, x, y, t: 0, n: s.fx.length });
/** The game's own dice: 0 up to 1. */
export function roll(s: Across): number {
  s.dice = (Math.imul(s.dice, 1664525) + 1013904223) >>> 0;
  return s.dice / 4294967296;
}
/** Dangerous things move a little slower on Gentle. */
export const pace = (s: Across): number => (s.gentle ? 0.8 : 1);
export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const mode = (s: Across, name: string): void => {
  s.boss.mode = name;
  s.boss.t = 0;
};
export const addPlat = (s: Across, p: Pick2<Plat, 'kind' | 'x' | 'y' | 'w'> & Partial<Plat>): Plat => {
  const made: Plat = { layer: 0, on: true, dir: 1, shake: 0, gone: 0, k: 1, ...p, id: s.plats.length };
  s.plats.push(made);
  return made;
};
export const floorOf = (layer: Layer): number => (layer ? FLOOR_BACK : FLOOR);
/** Throws something from one place so that it lands on another after `secs`. */
export function lob(s: Across, kind: string, from: [number, number], to: [number, number], secs: number, more: Partial<Shot> = {}): void {
  const g = more.g ?? 320;
  s.shots.push({ kind, x: from[0], y: from[1], vx: (to[0] - from[0]) / secs, vy: (to[1] - from[1] - 0.5 * g * secs * secs) / secs, g, r: 7, warn: 0, t: 0, life: secs + 0.05, layer: 0, ...more });
}

export function hurt(s: Across, fromX: number): void {
  const h = s.hero;
  if (h.safe > 0 || s.phase === 'rescue' || s.phase === 'won') return;
  h.hearts -= 1;
  h.safe = s.gentle ? 2.4 : 1.6;
  h.vy = -150;
  h.vx = (h.x < fromX ? -1 : 1) * 90;
  h.on = -1;
  h.knock = s.lv.speed ? 0 : 0.28;
  h.glide = false;
  say(s, 'hurt', h.x, h.y);
  if (h.hearts <= 0) goBack(s, true);
}

/** Back to the last safe spot. `flag` means every heart was lost: back to the flag, with all hearts. */
export function goBack(s: Across, flag: boolean): void {
  const h = s.hero;
  const last = s.plats[h.last];
  if (flag || !last || !last.on || last.gone > 0) {
    h.x = s.save.x;
    h.layer = s.save.layer;
    h.y = floorOf(h.layer) - 2;
  } else {
    h.x = s.lv.speed ? last.x + 8 : clamp(h.x, last.x + 14, Math.max(last.x + 14, last.x + last.w - 14));
    h.layer = last.layer;
    h.y = last.y - 2;
  }
  if (s.phase === 'boss' && !s.lv.speed) h.x = Math.max(h.x, s.lv.arena.x + 24);
  h.vx = 0;
  h.vy = 0;
  h.on = -1;
  h.hop = 0;
  h.knock = 0;
  h.safe = s.gentle ? 2.4 : 1.8;
  if (flag) h.hearts = HEARTS;
  s.falls += 1;
  s.shots = [];
  say(s, 'back', h.x, h.y, flag ? 1 : 0);
  if (!flag && last) lendAHand(s, last);
}

/** Things that are always there and wide enough to rest on. */
const isSafe = (p: Plat): boolean => p.kind === 'ground' || p.kind === 'letter' || (p.kind === 'beam' && p.w > 40);
/**
 * Fell in the same place again? Then the level helps: the gap gets a little
 * bridge, or the things in it hold still. Twice on Gentle, four times on Classic.
 */
function lendAHand(s: Across, from: Plat): void {
  s.misses = s.missAt === from.id ? s.misses + 1 : 1;
  s.missAt = from.id;
  if (s.misses < (s.gentle ? 2 : 4) || s.phase !== 'play') return;
  const x0 = from.x + from.w;
  const next = s.plats.filter((p) => p.layer === from.layer && p.on && isSafe(p) && p.x >= x0 - 2).sort((a, b) => a.x - b.x)[0];
  if (!next || next.x - x0 < 12) return;
  s.misses = 0;
  const ghost = s.ghosts.find((g) => g.k === 0 && g.x0 >= x0 - 4 && g.x1 <= next.x + 4);
  if (ghost) ghost.k = 0.01;
  else if (next.x - x0 <= 200) addPlat(s, { kind: 'beam', art: 'help', x: x0 + 3, w: next.x - x0 - 6, y: Math.max(next.y, from.y) - Math.min(30, Math.abs(next.y - from.y) / 2), layer: from.layer });
  for (const p of s.plats) {
    if (p.x < x0 - 4 || p.x > next.x) continue;
    if (p.kind === 'beat') {
      p.art = 'help';
      p.on = true;
      p.k = 1;
    } else if (p.kind === 'crumble') p.kind = 'beam';
  }
  say(s, 'help', x0, from.y);
}

/** Beats the boss once. The last hit starts the rescue. */
export function hitBoss(s: Across, x: number, y: number): void {
  const b = s.boss;
  b.hp -= 1;
  b.hurt = 1.1;
  b.n = 0;
  say(s, 'bosshit', x, y, b.hp);
  puff(s, 'spark', x, y);
  if (b.hp > 0) return;
  b.gone = true;
  s.phase = 'rescue';
  s.won = 0;
  s.shots = [];
  // The statue itself is a friend again. Only the ghoul who was driving it goes.
  const [px, py] = s.lv.trick === 'statue' ? [x - 20, y - 6] : [b.x - 20, b.y - 20];
  for (let i = 0; i < 4; i++) puff(s, 'poof', px + i * 14, py - (i % 2) * 24);
  say(s, 'bosspoof', b.x, b.y);
  for (const f of s.foes) f.alive = false;
  s.hero.hearts = HEARTS;
}

export function popFoe(s: Across, f: Foe): void {
  f.alive = false;
  say(s, 'bonk', f.x, s.plats[f.plat].y - 14);
  puff(s, 'poof', f.x, s.plats[f.plat].y - 14);
}
