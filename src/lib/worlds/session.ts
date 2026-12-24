/**
 * One level in progress, whatever its rules are. The screen subscribes to it
 * and repaints when the frame number changes. No React and no phone code.
 */
import { copyAcross, createAcross, stepAcross } from './across';
import { ACROSS } from './across-levels';
import { createClimb, stepClimb, type ClimbState } from './climb';
import type { Across } from './core';
import { newsFor, startNews, type News } from './news';
import { REPLAYS } from './replays.generated';
import { TRICKS, type Act } from './tricks';
import { NO_KEYS, STEP, type Keys, type WorldEvent, type WorldId } from './types';

export type Game = Across | ClimbState;
export const isClimb = (g: Game): g is ClimbState => g.id === 'climb';

/** The recordings were made with this seed, on Gentle, at this width. "Watch it play" must match them exactly. */
export const REPLAY = { seed: 1, gentle: true, viewW: 195 } as const;
/** When in the rescue the photo for the card is taken, in seconds: everyone is out, and someone is in the air. */
const PHOTO_AT: Record<WorldId, number> = { ink: 3.4, cartoon: 3.1, climb: 5.2, poster: 3, paper: 4.2, anime: 3.4, finale: 3.5 };
/** Never catch up more than this many steps in one frame. A slow phone slows the game; it does not skip it. */
const MAX_STEPS = 5;

export function newGame(id: WorldId, opt: { viewW: number; gentle: boolean; seed: number }): Game {
  return id === 'climb' ? createClimb(opt) : createAcross(ACROSS[id], opt);
}
export const stepGame = (g: Game, keys: Keys): void => (isClimb(g) ? stepClimb(g, keys) : stepAcross(g, keys));

/** The few numbers and words around the picture. */
export type Hud = { hearts: number; found: number; phase: Game['phase']; /** Hits left to give, once the monster is awake. */ boss: number; bossMax: number; act: Act | null };
export function hudOf(g: Game): Hud {
  const awake = g.phase === 'boss' && g.boss.awake;
  return { hearts: g.hero.hearts, found: g.picks.filter((p) => p.got).length, phase: g.phase, boss: awake ? g.boss.hp : 0, bossMax: g.boss.max, act: isClimb(g) ? null : (TRICKS[g.lv.trick].canAct?.(g) ?? null) };
}

/**
 * A recording is a list of [steps, keys] pairs packed as text: "a12b3" means
 * hold keys "a" for 12 steps, then "b" for 3. Letters a to l stand for the
 * twelve ways to hold left or right, jump and action.
 */
export function packKeys(keys: Keys[]): string {
  let out = '';
  let last = '';
  let n = 0;
  const flush = () => (last ? (out += last + n) : '');
  for (const k of keys) {
    const code = String.fromCharCode(97 + (Math.sign(k.x) + 1) * 4 + (k.jump ? 2 : 0) + (k.act ? 1 : 0));
    if (code === last) n += 1;
    else {
      flush();
      last = code;
      n = 1;
    }
  }
  flush();
  return out;
}
export function* unpackKeys(text: string): Generator<Keys> {
  for (const [, code, count] of text.matchAll(/([a-l])(\d+)/g)) {
    const v = code.charCodeAt(0) - 97;
    const keys: Keys = { x: Math.floor(v / 4) - 1, jump: (v & 2) > 0, act: (v & 1) > 0 };
    for (let i = 0; i < Number(count); i++) yield keys;
  }
}

export type Around = { hud: Hud; line: News | null };

export class WorldSession {
  game: Game | null = null;
  /** What the line under the picture says. Screen readers read it out loud. */
  line: News | null = null;
  /** One happy moment of the rescue, kept for the card at the end. */
  photo: Game | null = null;
  private keys: Keys = NO_KEYS;
  private tape: Generator<Keys> | null = null;
  private frame = 0;
  private owed = 0;
  private late = 0;
  private events: WorldEvent[] = [];
  private listeners = new Set<() => void>();

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getFrame = (): number => this.frame;
  /** Everything around the picture. It stays the same object until something in it changes, so the screen only redraws then. */
  around: Around = { hud: { hearts: 0, found: 0, phase: 'play', boss: 0, bossMax: 0, act: null }, line: null };
  getAround = (): Around => this.around;
  private aroundKey = '';
  private changed() {
    this.frame += 1;
    const next: Around = { hud: this.game ? hudOf(this.game) : this.around.hud, line: this.line };
    const key = JSON.stringify(next);
    if (key !== this.aroundKey) {
      this.aroundKey = key;
      this.around = next;
    }
    for (const listener of this.listeners) listener();
  }

  start(id: WorldId, opt: { viewW: number; gentle: boolean; seed: number; watch?: boolean }) {
    this.game = newGame(id, opt.watch ? { ...opt, seed: REPLAY.seed, gentle: REPLAY.gentle, viewW: REPLAY.viewW } : opt);
    this.tape = opt.watch ? unpackKeys(REPLAYS[id]) : null;
    this.keys = NO_KEYS;
    this.photo = null;
    this.line = startNews(id);
    this.events = [];
    this.late = 0;
    this.owed = 0;
    this.changed();
  }
  get watching(): boolean {
    return !!this.tape;
  }
  /** The recording ran out before the rescue. It never should, but a phone that rounds numbers its own way must not leave Dilly standing there for good. */
  get lost(): boolean {
    return this.late > 4 / STEP;
  }
  press(keys: Keys) {
    this.keys = keys;
  }
  takeEvents(): WorldEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  advance(seconds: number, viewW: number) {
    const g = this.game;
    if (!g) return;
    this.owed += Math.min(0.1, Math.max(0, seconds));
    let steps = 0;
    while (this.owed >= STEP && steps < MAX_STEPS) {
      if (!isClimb(g) && !this.tape) g.viewW = viewW;
      const taped = this.tape?.next();
      if (taped?.done && (g.phase === 'play' || g.phase === 'boss')) this.late += 1;
      stepGame(g, taped ? (taped.done ? NO_KEYS : taped.value) : this.keys);
      for (const e of g.events) {
        if (this.events.length < 64) this.events.push(e);
        this.line = newsFor(g.id, e, g) ?? this.line;
      }
      g.events = [];
      if (!this.photo && g.won >= PHOTO_AT[g.id]) this.photo = isClimb(g) ? (JSON.parse(JSON.stringify(g)) as ClimbState) : { ...copyAcross(g), fx: g.fx.map((f) => ({ ...f })) };
      this.owed -= STEP;
      steps += 1;
    }
    if (this.owed > STEP * MAX_STEPS) this.owed = 0;
    if (steps) this.changed();
  }
}
