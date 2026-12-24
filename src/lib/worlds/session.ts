/**
 * One level in progress, whatever its rules are. The screen subscribes to it
 * and repaints when the frame number changes. No React and no phone code.
 */
import { copyAcross, createAcross, stepAcross } from './across';
import { ACROSS } from './across-levels';
import { createClimb, stepClimb, type ClimbState } from './climb';
import type { Across } from './core';
import { MoveTape, type BoardMove } from './moves';
import { newsFor, startNews, type News } from './news';
import { bestToss, canToss, copyPinata, createPinata, LEAN, stepPinata, type PinataMove, type PinataState } from './pinata';
import { canPay, copyQuilt, createQuilt, isReady, STRIPS, stepQuilt, type HelperId, type QuiltMove, type QuiltState } from './quilt';
import type { Tally } from './progress';
import { REPLAYS } from './replays.generated';
import { TRICKS, type Act } from './tricks';
import { isBoardId, NO_KEYS, STEP, type Keys, type RunId, type WorldEvent, type WorldId } from './types';

/** The levels with Run and Jump, and the two you play with a finger on the picture. */
export type RunGame = Across | ClimbState;
export type BoardGame = QuiltState | PinataState;
export type Game = RunGame | BoardGame;
export const isClimb = (g: Game): g is ClimbState => g.id === 'climb';
export const isQuilt = (g: Game): g is QuiltState => g.id === 'quilt';
export const isPinata = (g: Game): g is PinataState => g.id === 'pinata';
export const isBoard = (g: Game): g is BoardGame => g.id === 'quilt' || g.id === 'pinata';

/** How well it went, for the two levels that keep a score. */
export const tallyOf = (g: Game): Tally | null => (isQuilt(g) ? { id: g.id, gentle: g.gentle, score: g.slipped, proud: g.undone } : isPinata(g) ? { id: g.id, gentle: g.gentle, score: g.tossed, proud: g.most } : null);

/** The recordings were made with this seed, on Gentle, at this width. "Watch it play" must match them exactly. */
export const REPLAY = { seed: 1, gentle: true, viewW: 195 } as const;
/** When in the rescue the photo for the card is taken, in seconds: everyone is out, and someone is in the air. */
const PHOTO_AT: Record<WorldId, number> = { ink: 3.4, cartoon: 3.1, climb: 5.2, poster: 3, paper: 4.2, anime: 3.4, quilt: 4.2, pinata: 4.1, finale: 3.5 };
/** Never catch up more than this many steps in one frame. A slow phone slows the game; it does not skip it. */
const MAX_STEPS = 5;

type NewGame = { viewW: number; gentle: boolean; seed: number };
export const newRun = (id: RunId, opt: NewGame): RunGame => (id === 'climb' ? createClimb(opt) : createAcross(ACROSS[id], opt));
export function newGame(id: WorldId, opt: NewGame): Game {
  return id === 'quilt' ? createQuilt(opt) : id === 'pinata' ? createPinata(opt) : newRun(id, opt);
}
export const stepGame = (g: RunGame, keys: Keys): void => (isClimb(g) ? stepClimb(g, keys) : stepAcross(g, keys));
export const stepBoard = (g: BoardGame, moves: readonly BoardMove[]): void => (isQuilt(g) ? stepQuilt(g, moves as QuiltMove[]) : stepPinata(g, moves as PinataMove[]));
/** Plays one step of a recording, whatever kind of level it is. */
export type Film = { step: (g: Game) => void; done: () => boolean };
export function filmOf(id: WorldId): Film {
  if (isBoardId(id)) {
    const tape = new MoveTape(REPLAYS[id]);
    return { step: (g) => isBoard(g) && stepBoard(g, tape.take()), done: () => tape.done };
  }
  const tape = unpackKeys(REPLAYS[id]);
  let over = false;
  return {
    step: (g) => {
      const keys = tape.next();
      over = !!keys.done;
      if (!isBoard(g)) stepGame(g, keys.done ? NO_KEYS : keys.value);
    },
    done: () => over,
  };
}

/** The few numbers and words around the picture. */
export type Hud = { hearts: number; found: number; phase: Game['phase']; /** Hits left to give, once the monster is awake. */ boss: number; bossMax: number; act: Act | null; desk: Desk | null };
/** What is on the table in a board level, for screen readers, keyboards and buttons. */
export type CardNow = { id: HelperId; now: 'ready' | 'poor' | 'rest' };
export type Desk = { of: 'quilt'; buttons: number; cards: CardNow[]; /** Who stands where: thirty squares, strip by strip from the top. */ squares: (string | null)[] } | { of: 'pinata'; now: number; next: number; can: boolean; lights: number; max: number };
function deskOf(g: BoardGame): Desk {
  if (isPinata(g)) return { of: 'pinata', now: g.now, next: g.next, can: canToss(g), lights: g.lights, max: g.lightsMax };
  const squares: (string | null)[] = Array.from({ length: 30 }, () => null);
  for (const p of g.patches) squares[p.r * STRIPS + p.c] = p.lv === 2 ? `${p.kind}2` : p.kind;
  return { of: 'quilt', buttons: g.buttons, cards: g.cards.map(({ id }) => ({ id, now: isReady(g, id) ? 'ready' : canPay(g, id) ? 'rest' : 'poor' })), squares };
}
export function hudOf(g: Game): Hud {
  const awake = g.phase === 'boss' && g.boss.awake;
  const run = isBoard(g) || isClimb(g) ? null : g;
  return { hearts: g.hero.hearts, found: g.picks.filter((p) => p.got).length, phase: g.phase, boss: awake ? g.boss.hp : 0, bossMax: g.boss.max, act: run ? (TRICKS[run.lv.trick].canAct?.(run) ?? null) : null, desk: isBoard(g) ? deskOf(g) : null };
}

/**
 * What the player's finger is doing on a board level. The picture shows it. The
 * rules never see it: they only get moves.
 */
export type Hand = {
  /** The Quilting Bee: the card that was picked, and whether it is being dragged. `x` and `y` are in squares. */
  card: HelperId | null;
  held: boolean;
  x: number;
  y: number;
  /** Draw a pointing hand there: only in "Watch it play". */
  show: boolean;
  /** Piñata Drop: which way the spoon leans, and whether the player is aiming. */
  lean: number;
  aiming: boolean;
  /** Seconds since the player last did something. */
  idle: number;
  /** A good toss, once somebody has thought for a while on Gentle. */
  tip: number | null;
};
export const newHand = (): Hand => ({ card: null, held: false, x: 2.5, y: 7, show: false, lean: 0, aiming: false, idle: 0, tip: null });
/** How long somebody may think before a hint shows, in seconds. */
const TIP_AFTER = 7;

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

export type Around = { hud: Hud; line: News | null; /** The card that was picked on the quilt. */ picked: HelperId | null };

export class WorldSession {
  game: Game | null = null;
  /** What the line under the picture says. Screen readers read it out loud. */
  line: News | null = null;
  /** One happy moment of the rescue, kept for the card at the end. */
  photo: Game | null = null;
  hand: Hand = newHand();
  private keys: Keys = NO_KEYS;
  private tape: Generator<Keys> | null = null;
  /** "Watch it play" on a board level. */
  private moves: MoveTape | null = null;
  private queue: BoardMove[] = [];
  /** How long the aim button has been held. */
  private turning = 0;
  /** Seconds of slow motion left, for the best moments. */
  private slow = 0;
  /** How long a toss has waited for the piñatas to settle. */
  private waited = 0;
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
  around: Around = { hud: { hearts: 0, found: 0, phase: 'play', boss: 0, bossMax: 0, act: null, desk: null }, line: null, picked: null };
  getAround = (): Around => this.around;
  private aroundKey = '';
  private changed() {
    this.frame += 1;
    const next: Around = { hud: this.game ? hudOf(this.game) : this.around.hud, line: this.line, picked: this.hand.card };
    const key = JSON.stringify(next);
    if (key !== this.aroundKey) {
      this.aroundKey = key;
      this.around = next;
    }
    for (const listener of this.listeners) listener();
  }

  start(id: WorldId, opt: { viewW: number; gentle: boolean; seed: number; watch?: boolean }) {
    this.game = newGame(id, opt.watch ? { ...opt, seed: REPLAY.seed, gentle: REPLAY.gentle, viewW: REPLAY.viewW } : opt);
    this.tape = opt.watch && !isBoardId(id) ? unpackKeys(REPLAYS[id]) : null;
    this.moves = opt.watch && isBoardId(id) ? new MoveTape(REPLAYS[id]) : null;
    this.hand = newHand();
    this.queue = [];
    this.slow = 0;
    this.keys = NO_KEYS;
    this.photo = null;
    this.line = startNews(id);
    this.events = [];
    this.late = 0;
    this.owed = 0;
    this.changed();
  }
  get watching(): boolean {
    return !!this.tape || !!this.moves;
  }
  /** The recording ran out before the rescue. It never should, but a phone that rounds numbers its own way must not leave Dilly standing there for good. */
  get lost(): boolean {
    return this.late > 4 / STEP;
  }
  /** The buttons. In Piñata Drop left and right turn the spoon, Jump tosses and the second button swaps. */
  press(keys: Keys) {
    const was = this.keys;
    this.keys = keys;
    if (!this.game || !isPinata(this.game) || this.moves) return;
    if (keys.jump && !was.jump) this.send({ do: 'toss', lean: this.hand.lean });
    if (keys.act && !was.act) this.send({ do: 'swap' });
  }
  /** A move on a board level. It happens in the next step. */
  send(move: BoardMove) {
    if (this.moves) return;
    this.queue.push(move);
    this.waited = 0;
    Object.assign(this.hand, { idle: 0, tip: null, ...(move.do === 'toss' ? { aiming: false } : null) });
  }
  /** Something the picture shows that did not come from the rules: a card that is still resting, or what a toss would do. */
  say(line: News | null, event?: WorldEvent) {
    if (event) this.events.push(event);
    if (line) this.line = line;
    this.changed();
  }
  /** Points the spoon at the best toss there is. For the hint button of screen readers. */
  aimWell() {
    const g = this.game;
    if (g && isPinata(g) && canToss(g)) this.point({ lean: bestToss(g).lean, aiming: true });
  }
  /** The finger moved. */
  point(hand: Partial<Hand>) {
    if (this.moves) return;
    Object.assign(this.hand, hand, { idle: 0 });
  }
  takeEvents(): WorldEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  advance(seconds: number, viewW: number) {
    const g = this.game;
    if (!g) return;
    this.owed += Math.min(0.1, Math.max(0, seconds)) * (this.slow > 0 ? 0.42 : 1);
    this.slow = Math.max(0, this.slow - seconds);
    let steps = 0;
    while (this.owed >= STEP && steps < MAX_STEPS) {
      if (isBoard(g)) this.stepBoard(g);
      else {
        if (!isClimb(g) && !this.tape) g.viewW = viewW;
        const taped = this.tape?.next();
        if (taped?.done && (g.phase === 'play' || g.phase === 'boss')) this.late += 1;
        stepGame(g, taped ? (taped.done ? NO_KEYS : taped.value) : this.keys);
      }
      for (const e of g.events) {
        if (this.events.length < 64) this.events.push(e);
        this.line = newsFor(g.id, e, g) ?? this.line;
        if (e.kind === 'cleared' || (e.kind === 'bosshit' && isPinata(g))) this.slow = 0.7;
      }
      g.events = [];
      if (!this.photo && g.won >= PHOTO_AT[g.id]) this.photo = photoOf(g);
      this.owed -= STEP;
      steps += 1;
    }
    if (this.owed > STEP * MAX_STEPS) this.owed = 0;
    if (steps) this.changed();
  }

  /** One step of a board level: the moves that are due, and the hand. */
  private stepBoard(g: BoardGame) {
    const h = this.hand;
    if (this.moves) {
      this.lead(g);
      if (this.moves.done && (g.phase === 'play' || g.phase === 'boss')) this.late += 1;
      return stepBoard(g, this.moves.take());
    }
    if (isPinata(g)) {
      // The longer the button is held, the faster the spoon turns, so small and large turns are both easy.
      this.turning = this.keys.x ? this.turning + STEP : 0;
      if (this.keys.x) this.point({ lean: Math.min(LEAN, Math.max(-LEAN, h.lean + this.keys.x * STEP * Math.min(1.5, 0.22 + this.turning * 0.9))), aiming: true, tip: null });
      if (g.gentle && h.tip === null && h.idle > TIP_AFTER && canToss(g)) h.tip = bestToss(g).lean;
    }
    h.idle += STEP;
    // Somebody quick lets go before the last toss has settled. That toss waits a moment; it is not lost.
    if (isPinata(g) && this.queue.length && !canToss(g) && (this.waited += STEP) < 1.4) return stepBoard(g, []);
    stepBoard(g, this.queue.splice(0));
  }
  /** "Watch it play": the hand does what a player's would, a moment before each move. */
  private lead(g: BoardGame) {
    const h = this.hand;
    const up = this.moves!.next;
    const secs = up ? up.wait * STEP : 99;
    if (isPinata(g)) {
      if (up?.move.do === 'toss' && canToss(g)) {
        h.aiming = secs < 0.75;
        if (h.aiming) h.lean += (up.move.lean - h.lean) * Math.min(1, 0.16 + 0.5 * Math.max(0, 0.2 - secs));
        if (up.wait <= 0) h.lean = up.move.lean;
      } else h.aiming = false;
      return;
    }
    const near = (x: number, y: number, k: number) => {
      h.x += (x - h.x) * k;
      h.y += (y - h.y) * k;
    };
    h.show = secs < 0.95;
    if (up?.move.do === 'sew') {
      const at = g.cards.findIndex((c) => c.id === (up.move.do === 'sew' && up.move.who));
      if (secs > 0.42) near(cardMiddle(at), CARD_Y, 0.3);
      else {
        h.card = up.move.who;
        h.held = true;
        near(up.move.c + 0.5, up.move.r + 0.6, 0.24);
      }
      if (up.wait <= 0) h.card = null;
    } else {
      h.card = null;
      h.held = false;
      if (up && up.move.do !== 'toss' && up.move.do !== 'swap' && h.show) near(up.move.x, up.move.y, 0.22);
    }
  }
}
/** Where the middle of a card is, measured in squares like everything on the quilt. The look draws them there. */
export const cardMiddle = (i: number): number => 0.94 + i * 0.783;
export const CARD_Y = 7.15;

/** A copy of the game that stands still. */
function photoOf(g: Game): Game {
  if (isQuilt(g)) return { ...copyQuilt(g), save: '' };
  if (isPinata(g)) return { ...copyPinata(g), save: '' };
  return isClimb(g) ? (JSON.parse(JSON.stringify(g)) as ClimbState) : { ...copyAcross(g), fx: g.fx.map((f) => ({ ...f })) };
}
