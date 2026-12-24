/** How big to draw a level on this screen, and which pictures it needs. No phone code. */
import { ATLAS } from './atlas.generated';
import { CLIMB_H, CLIMB_W } from './climb';
import { VIEW_H } from './core';
import { REPLAY } from './session';
import { isBoardId, type WorldId } from './types';

/** The levels were laid out for a view this wide. Wider screens may show a little more, never less. */
const LEAST_W = 190;
const MOST_W = 240;

/** The two board levels are always 200 wide. They need this much height, and show more sky or more shop when there is room. */
export const BOARD = { w: 200, least: { quilt: 320, pinata: 328 }, most: 392 };

/** `u` is points per game unit. `w` and `h` are how many units can be seen. */
export type Fit = { u: number; w: number; h: number };

/** `dots` is how many screen dots make one point (PixelRatio). */
export function fitStage(id: WorldId, width: number, height: number, dots: number, watch: boolean): Fit {
  if (isBoardId(id)) {
    // Hardly anything repeats here, so finer steps are fine, and a small phone gets a bigger picture.
    const s = Math.max(1, Math.floor(Math.min(width / BOARD.w, height / BOARD.least[id]) * dots * 20) / 20);
    // A whole number of screen dots high, so the picture is never stretched by a hair.
    const tall = Math.max(Math.ceil(BOARD.least[id] * s), Math.floor(Math.min(BOARD.most * s, height * dots)));
    return { u: s / dots, w: BOARD.w, h: tall / s };
  }
  const up = id === 'climb';
  const h = up ? CLIMB_H : VIEW_H;
  const need = up ? CLIMB_W : watch ? REPLAY.viewW : LEAST_W;
  // Quarter steps of a dot. Every repeating tile is a multiple of four units
  // wide, so tiles always meet on a whole dot and never show a line between them.
  const s = Math.max(1, Math.floor(Math.min(width / need, height / h) * dots * 4) / 4);
  const u = s / dots;
  return { u, h, w: up ? CLIMB_W : watch ? REPLAY.viewW : Math.max(LEAST_W, Math.min(MOST_W, Math.floor(width / u))) };
}

/** The picture sheets a level needs in this language. Rush Hour's letters come in two sets. */
export const sheetsFor = (id: WorldId, es: boolean): string[] => Object.keys(ATLAS[id]).filter((n) => !(es ? /^(letters|go)En/ : /^(letters|go)Es/).test(n));

/** Levels drawn in big square dots. Browsers keep their edges sharp. */
export const DOTTY: ReadonlySet<WorldId> = new Set<WorldId>(['climb', 'finale']);
