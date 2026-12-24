/**
 * One level in progress, whatever its rules are. The screen subscribes to it
 * and repaints when the frame number changes. No React and no phone code.
 */
import { createAcross, stepAcross } from './across';
import { ACROSS } from './across-levels';
import { createClimb, stepClimb, type ClimbState } from './climb';
import type { Across } from './core';
import { REPLAYS } from './replays.generated';
import { NO_KEYS, STEP, type Keys, type WorldEvent, type WorldId } from './types';

export type Game = Across | ClimbState;
export const isClimb = (g: Game): g is ClimbState => g.id === 'climb';

/** The recordings were made with this seed, on Gentle, at this width. "Watch it play" must match them exactly. */
export const REPLAY = { seed: 1, gentle: true, viewW: 195 } as const;
/** Never catch up more than this many steps in one frame. A slow phone slows the game; it does not skip it. */
const MAX_STEPS = 5;

export function newGame(id: WorldId, opt: { viewW: number; gentle: boolean; seed: number }): Game {
  return id === 'climb' ? createClimb(opt) : createAcross(ACROSS[id], opt);
}
export const stepGame = (g: Game, keys: Keys): void => (isClimb(g) ? stepClimb(g, keys) : stepAcross(g, keys));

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

export class WorldSession {
  game: Game | null = null;
  /** The last thing worth saying out loud, for the status line. */
  news: WorldEvent | null = null;
  private keys: Keys = NO_KEYS;
  private tape: Generator<Keys> | null = null;
  private frame = 0;
  private owed = 0;
  private events: WorldEvent[] = [];
  private listeners = new Set<() => void>();

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getFrame = (): number => this.frame;
  private changed() {
    this.frame += 1;
    for (const listener of this.listeners) listener();
  }

  start(id: WorldId, opt: { viewW: number; gentle: boolean; seed: number; watch?: boolean }) {
    this.game = newGame(id, opt.watch ? { ...opt, seed: REPLAY.seed, gentle: REPLAY.gentle, viewW: REPLAY.viewW } : opt);
    this.tape = opt.watch ? unpackKeys(REPLAYS[id]) : null;
    this.keys = NO_KEYS;
    this.news = null;
    this.events = [];
    this.owed = 0;
    this.changed();
  }
  get watching(): boolean {
    return !!this.tape;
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
      stepGame(g, this.tape ? ((this.tape.next().value as Keys | undefined) ?? NO_KEYS) : this.keys);
      for (const e of g.events) {
        if (this.events.length < 64) this.events.push(e);
        this.news = e;
      }
      g.events = [];
      this.owed -= STEP;
      steps += 1;
    }
    if (this.owed > STEP * MAX_STEPS) this.owed = 0;
    if (steps) this.changed();
  }
}
