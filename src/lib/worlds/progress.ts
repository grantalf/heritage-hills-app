/**
 * What a finished level leaves behind: a stamp for every kind of critter set
 * free, and the most hidden things found. It shares the saved data of the first
 * rescue game (lib/arcade/progress.ts), so there is one thing to export and one
 * thing to delete. Kept on this phone only, with no name and no account.
 */
import { stampId, type Progress } from '../arcade/progress';
import { critters } from '../data/game-content';
import type { Critter } from '../data/game-types';
import { FINDS, type WorldInfo } from './catalog';

export const worldCritters = (w: WorldInfo): Critter[] => w.critters.map((id) => critters.find((c) => c.id === id)).filter((c): c is Critter => !!c);
export const isRescued = (p: Progress, w: WorldInfo): boolean => w.critters.every((id) => p.stamps.includes(stampId(w.id, id)));
export const bestFinds = (p: Progress, w: WorldInfo): number => Math.min(FINDS, p.best[w.id] ?? 0);

export type RescueResult = { progress: Progress; newStamps: string[]; newBest: boolean };
export function recordRescue(p: Progress, w: WorldInfo, found: number): RescueResult {
  const newStamps = w.critters.map((id) => stampId(w.id, id)).filter((s) => !p.stamps.includes(s));
  const newBest = found > bestFinds(p, w);
  return { progress: { ...p, stamps: [...p.stamps, ...newStamps], best: newBest ? { ...p.best, [w.id]: Math.min(FINDS, found) } : p.best }, newStamps, newBest };
}
