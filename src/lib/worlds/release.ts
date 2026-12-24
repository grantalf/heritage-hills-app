/**
 * The release switches. This is the one place that decides which levels
 * neighbors can see. Change a word here, and nothing else.
 *
 *   'off'          nobody sees it
 *   'on'           everybody sees it
 *   '2027-03-01'   everybody sees it from the start of that day, Austin time
 *
 * While the app is a draft (`expo.extra.demo` in app.json is true), levels that
 * are off still show, with a "Not out yet" tag, so they can be tried.
 *
 * 2026-12-24: all nine are on so the founder can try them. The app is still a
 * private draft, so no neighbor sees them. See JUST_TRYING below.
 */
import { austinParts } from '../austin';
import { WORLD_IDS, type WorldId } from './types';

export type Switch = 'off' | 'on' | `${number}-${number}-${number}`;

export const RELEASE: Record<WorldId, Switch> = {
  ink: 'on',
  cartoon: 'on',
  climb: 'on',
  poster: 'on',
  paper: 'on',
  anime: 'on',
  quilt: 'on',
  pinata: 'on',
  finale: 'on',
};

/**
 * True while the switches above are only set for trying the levels out. The code
 * checks fail if anyone turns the draft switch off while this is true. Before the
 * first real release, choose each switch on purpose, then set this to false.
 */
export const JUST_TRYING: boolean = true;

/** `out`: neighbors have it. `preview`: only the draft shows it. `hidden`: not shown at all. */
export type Status = 'out' | 'preview' | 'hidden';

export function isOut(value: Switch, now: Date): boolean {
  if (value === 'on') return true;
  // Anything that is not a real day keeps the level off. A typing mistake must never release a level.
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const real = new Date(Date.UTC(y, mo - 1, d));
  if (real.getUTCMonth() !== mo - 1 || real.getUTCDate() !== d) return false;
  const today = austinParts(now);
  return today.y * 10000 + today.m * 100 + today.d >= y * 10000 + mo * 100 + d;
}

export function worldStatus(id: WorldId, now: Date, demo: boolean, switches: Record<WorldId, Switch> = RELEASE): Status {
  if (isOut(switches[id], now)) return 'out';
  return demo ? 'preview' : 'hidden';
}

/** The levels to show, in order. */
export const visibleWorlds = (now: Date, demo: boolean, switches: Record<WorldId, Switch> = RELEASE): WorldId[] => WORLD_IDS.filter((id) => worldStatus(id, now, demo, switches) !== 'hidden');
