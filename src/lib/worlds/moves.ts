/**
 * Moves on the two board levels, and how a whole game of them is written down
 * for "Watch it play". Every move is the number of steps since the one before,
 * a letter, and its numbers:
 *
 *   120s0,1,2    120 steps later, sew critter 0 on strip 1, square 2
 *   30t250,431   tap the quilt at 2.50, 4.31
 *   55l-345      toss with the spoon leaning -0.345
 *   20w          swap the two piñatas
 */
import type { PinataMove } from './pinata';
import { HELPERS, type HelperId, type QuiltMove } from './quilt';

export type BoardMove = QuiltMove | PinataMove;

/** Rounds a move to what the text can hold. Recordings are made with rounded moves, so they play back exactly. */
export function neat(m: BoardMove): BoardMove {
  const cents = (v: number) => Math.round(v * 100) / 100;
  if (m.do === 'tap' || m.do === 'sweep') return { ...m, x: cents(m.x), y: cents(m.y) };
  return m.do === 'toss' ? { ...m, lean: Math.round(m.lean * 1000) / 1000 } : m;
}
/** `all[i]` holds the moves made in step i. */
export function packMoves(all: readonly (readonly BoardMove[])[]): string {
  let out = '';
  let gap = 0;
  for (const moves of all) {
    for (const m of moves) {
      out += gap;
      gap = 0;
      if (m.do === 'sew') out += `s${HELPERS.indexOf(m.who)},${m.c},${m.r}`;
      else if (m.do === 'tap' || m.do === 'sweep') out += `t${Math.round(m.x * 100)},${Math.round(m.y * 100)}`;
      else if (m.do === 'toss') out += `l${Math.round(m.lean * 1000)}`;
      else out += 'w';
      out += ' ';
    }
    gap += 1;
  }
  return out.trim();
}

/** Plays a packed game back, step by step. */
export class MoveTape {
  private list: { at: number; move: BoardMove }[] = [];
  private i = 0;
  private step = 0;
  constructor(text: string) {
    let at = 0;
    for (const [, gap, code, nums] of text.matchAll(/(\d+)([stlw])(-?\d+(?:,-?\d+)*)?/g)) {
      at += Number(gap);
      const [a = 0, b = 0, c = 0] = (nums ?? '').split(',').map(Number);
      const move: BoardMove = code === 's' ? { do: 'sew', who: HELPERS[a] as HelperId, c: b, r: c } : code === 't' ? { do: 'tap', x: a / 100, y: b / 100 } : code === 'l' ? { do: 'toss', lean: a / 1000 } : { do: 'swap' };
      this.list.push({ at, move });
    }
  }
  get done(): boolean {
    return this.i >= this.list.length;
  }
  /** The move that comes next, and in how many steps. */
  get next(): { move: BoardMove; wait: number } | null {
    const up = this.list[this.i];
    return up ? { move: up.move, wait: up.at - this.step } : null;
  }
  /** The moves of this step. */
  take(): BoardMove[] {
    const out: BoardMove[] = [];
    while (this.i < this.list.length && this.list[this.i].at <= this.step) out.push(this.list[this.i++].move);
    this.step += 1;
    return out;
  }
}
