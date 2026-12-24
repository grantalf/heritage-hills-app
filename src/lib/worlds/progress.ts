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
import type { BoardId } from './types';

export const worldCritters = (w: WorldInfo): Critter[] => w.critters.map((id) => critters.find((c) => c.id === id)).filter((c): c is Critter => !!c);
export const isRescued = (p: Progress, w: WorldInfo): boolean => w.critters.every((id) => p.stamps.includes(stampId(w.id, id)));
export const bestFinds = (p: Progress, w: WorldInfo): number => Math.min(FINDS, p.best[w.id] ?? 0);

/**
 * The two board levels are worth playing again, so they also remember how well
 * it went: the fewest tosses, or the fewest tangles that reached the edge. Less
 * is better. Gentle and Classic are kept apart.
 */
export type Tally = { id: BoardId; gentle: boolean; score: number; /** The other thing to be proud of: the biggest drop, or how many tangles came undone. */ proud: number };
const tallyKey = (id: BoardId, gentle: boolean): string => `${id}-least-${gentle ? 'gentle' : 'classic'}`;
export const bestTally = (p: Progress, id: BoardId, gentle: boolean): number | null => p.best[tallyKey(id, gentle)] ?? null;

export type RescueResult = { progress: Progress; newStamps: string[]; newBest: boolean; /** The best score before this game, or null the first time. */ before: number | null };
export function recordRescue(p: Progress, w: WorldInfo, found: number, tally: Tally | null = null): RescueResult {
  const newStamps = w.critters.map((id) => stampId(w.id, id)).filter((s) => !p.stamps.includes(s));
  const newBest = found > bestFinds(p, w);
  const before = tally && bestTally(p, tally.id, tally.gentle);
  const best = { ...p.best };
  if (newBest) best[w.id] = Math.min(FINDS, found);
  if (tally && (before === null || tally.score < before)) best[tallyKey(tally.id, tally.gentle)] = tally.score;
  return { progress: { ...p, stamps: [...p.stamps, ...newStamps], best }, newStamps, newBest, before };
}
