/**
 * What the line under the game says when something happens, and which sounds to
 * play. Screen readers read the line out loud, so it carries everything the
 * picture shows: hints, danger, and how it is going.
 */
import type { SoundName } from '../arcade/sound';
import type { StringKey } from '../i18n/en';
import type { Game } from './session';
import type { Happening, WorldEvent, WorldId } from './types';

export type News = { key: StringKey; vars?: Record<string, number> };

/** Lines that belong to one level. */
const OWN: Record<WorldId, Partial<Record<Happening, StringKey>>> = {
  ink: { gap: 'world.ink.gap', wake: 'world.ink.wake', aim: 'world.ink.aim', stuck: 'world.ink.stuck' },
  cartoon: { wake: 'world.cartoon.wake', aim: 'world.cartoon.aim', tired: 'world.cartoon.tired' },
  climb: { warn: 'world.climb.warn', wake: 'world.climb.wake', lamp: 'world.climb.lamp' },
  poster: { wake: 'world.poster.wake', gap: 'world.poster.gap' },
  paper: { tab: 'world.paper.tab', warn: 'world.paper.warn', nope: 'world.paper.nope', wake: 'world.paper.wake', aim: 'world.paper.aim', stuck: 'world.paper.stuck' },
  anime: { updraft: 'world.anime.updraft', wake: 'world.anime.wake' },
  finale: { wake: 'world.finale.wake', aim: 'world.finale.aim', stuck: 'world.finale.stuck', roar: 'world.finale.roar', bosspoof: 'world.finale.bosspoof' },
};
const START: Record<WorldId, StringKey> = { ink: 'world.ink.start', cartoon: 'world.cartoon.start', climb: 'world.climb.start', poster: 'world.poster.start', paper: 'world.paper.start', anime: 'world.anime.start', finale: 'world.finale.start' };
export const startNews = (id: WorldId): News => ({ key: START[id] });

/** The line for one event, or null when it is not worth saying. */
export function newsFor(id: WorldId, e: WorldEvent, g: Pick<Game, 'hero'>): News | null {
  if (id === 'anime' && e.kind === 'warn') return { key: e.n ? (e.n > 0 ? 'world.anime.windRight' : 'world.anime.windLeft') : 'world.anime.warn' };
  const own = OWN[id][e.kind];
  if (own) return { key: own };
  switch (e.kind) {
    case 'back':
      return { key: e.n ? 'world.say.flag' : 'world.say.back' };
    case 'hurt':
      return g.hero.hearts > 0 ? { key: 'world.say.hurt', vars: { count: g.hero.hearts } } : null;
    case 'save':
      return { key: 'world.say.save' };
    case 'pick':
      return { key: 'world.say.pick', vars: { n: e.n ?? 1 } };
    case 'help':
      return { key: 'world.say.help' };
    case 'bosshit':
      return e.n ? { key: 'world.say.bosshit', vars: { count: e.n } } : null;
    case 'bosspoof':
      return { key: 'world.say.bosspoof' };
    case 'thanks':
      return { key: 'world.say.thanks' };
    default:
      return null;
  }
}

const SOUND: Partial<Record<Happening, SoundName>> = {
  jump: 'hop',
  highjump: 'boing',
  spring: 'boing',
  land: 'step',
  bonk: 'poof',
  hurt: 'oof',
  back: 'down',
  help: 'snack',
  pick: 'coin',
  save: 'go',
  crack: 'crunch',
  swing: 'swing',
  paint: 'splat',
  pull: 'rip',
  hop: 'flip',
  nope: 'tick',
  gap: 'tick',
  tab: 'tick',
  warn: 'tick',
  shot: 'swing',
  gust: 'gust',
  zap: 'zap',
  updraft: 'lift',
  wake: 'creak',
  aim: 'charge',
  slam: 'stomp',
  stuck: 'clang',
  charge: 'charge',
  crash: 'crash',
  roar: 'angry',
  tired: 'calm',
  bosshit: 'bigBonk',
  bosspoof: 'calm',
  lamp: 'cageOpen',
  thanks: 'cheer',
  win: 'win',
};
/** Which sounds one step makes. Three at most, never the same one twice. */
export function soundsOf(id: WorldId, events: readonly WorldEvent[]): SoundName[] {
  const out: SoundName[] = [];
  for (const e of events) {
    // The city lights come on one by one, each a little chime.
    const name = id === 'climb' && e.kind === 'lamp' ? 'coin' : SOUND[e.kind];
    if (name && !out.includes(name)) out.push(name);
  }
  return out.slice(0, 3);
}
