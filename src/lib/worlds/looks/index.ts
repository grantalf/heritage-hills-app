/** Which look belongs to which level. */
import type { Across } from '../core';
import type { Scene, SceneLayer, View } from '../scene';
import { isClimb, type Game } from '../session';
import type { WorldId } from '../types';
import { ANIME_BACK, animeScene } from './anime';
import { CARTOON_BACK, cartoonScene } from './cartoon';
import { CLIMB_BACK, climbScene } from './climb';
import { FINALE_BACK, finaleScene } from './finale';
import { INK_BACK, inkScene } from './ink';
import { PAPER_BACK, paperScene } from './paper';
import { POSTER_BACK, posterScene } from './poster';

const ACROSS_LOOKS: Partial<Record<WorldId, [back: string, draw: (s: Across, v: View) => SceneLayer[]]>> = {
  ink: [INK_BACK, inkScene],
  cartoon: [CARTOON_BACK, cartoonScene],
  poster: [POSTER_BACK, posterScene],
  paper: [PAPER_BACK, paperScene],
  anime: [ANIME_BACK, animeScene],
  finale: [FINALE_BACK, finaleScene],
};

export function sceneOf(g: Game, v: View): Scene {
  if (isClimb(g)) return { w: v.w, h: v.h, back: CLIMB_BACK, layers: climbScene(g, v) };
  const [back, draw] = ACROSS_LOOKS[g.id]!;
  return { w: v.w, h: v.h, back, layers: draw(g as Across, v) };
}
