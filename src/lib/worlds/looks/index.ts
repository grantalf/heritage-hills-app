/** Which look belongs to which level. */
import type { Across } from '../core';
import { type Scene, type View } from '../scene';
import { type Game } from '../session';
import { INK_BACK, inkScene } from './ink';

export function sceneOf(g: Game, v: View): Scene {
  return { w: v.w, h: v.h, back: INK_BACK, layers: inkScene(g as Across, v) };
}
