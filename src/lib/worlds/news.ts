/**
 * What the line under the game says when something happens, and which sounds to
 * play. Screen readers read the line out loud, so it carries everything the
 * picture shows: hints, danger, and how it is going.
 */
import type { SoundName } from '../arcade/sound';
import type { StringKey } from '../i18n/en';
import { CAGE } from './pinata';
import type { Game } from './session';
import type { Happening, WorldEvent, WorldId } from './types';

export type News = { key: StringKey; vars?: Record<string, string | number> };

/** Lines that belong to one level. */
const OWN: Record<WorldId, Partial<Record<Happening, StringKey>>> = {
  ink: { gap: 'world.ink.gap', wake: 'world.ink.wake', aim: 'world.ink.aim', stuck: 'world.ink.stuck' },
  cartoon: { wake: 'world.cartoon.wake', aim: 'world.cartoon.aim', tired: 'world.cartoon.tired' },
  climb: { warn: 'world.climb.warn', wake: 'world.climb.wake', lamp: 'world.climb.lamp' },
  poster: { wake: 'world.poster.wake', gap: 'world.poster.gap' },
  paper: { tab: 'world.paper.tab', warn: 'world.paper.warn', nope: 'world.paper.nope', wake: 'world.paper.wake', aim: 'world.paper.aim', stuck: 'world.paper.stuck' },
  anime: { updraft: 'world.anime.updraft', wake: 'world.anime.wake' },
  quilt: { bunch: 'world.quilt.bunch', wake: 'world.quilt.wake', lasso: 'world.quilt.lasso', yank: 'world.quilt.yank', loose: 'world.quilt.loose', zip: 'world.quilt.zip', double: 'world.quilt.double', shake: 'world.quilt.shake', bosspoof: 'world.quilt.bosspoof', lamp: 'world.quilt.lamp' },
  pinata: { crank: 'world.pinata.crank', low: 'world.pinata.low', golden: 'world.pinata.golden', egg: 'world.pinata.egg', dry: 'world.pinata.dry', soak: 'world.pinata.soak', wake: 'world.pinata.wake', cleared: 'world.pinata.cleared', bosspoof: 'world.pinata.bosspoof' },
  finale: { wake: 'world.finale.wake', aim: 'world.finale.aim', stuck: 'world.finale.stuck', roar: 'world.finale.roar', bosspoof: 'world.finale.bosspoof' },
};
const START: Record<WorldId, StringKey> = { ink: 'world.ink.start', cartoon: 'world.cartoon.start', climb: 'world.climb.start', poster: 'world.poster.start', paper: 'world.paper.start', anime: 'world.anime.start', quilt: 'world.quilt.start', pinata: 'world.pinata.start', finale: 'world.finale.start' };
const CARDS = ['world.quilt.card0', 'world.quilt.card1', 'world.quilt.card2', 'world.quilt.card3', 'world.quilt.card4', 'world.quilt.card5'] as const;
export const startNews = (id: WorldId): News => ({ key: START[id] });

/** The line for one event, or null when it is not worth saying. */
export function newsFor(id: WorldId, e: WorldEvent, g: Game): News | null {
  if (id === 'anime' && e.kind === 'warn') return { key: e.n ? (e.n > 0 ? 'world.anime.windRight' : 'world.anime.windLeft') : 'world.anime.warn' };
  if (id === 'quilt') {
    // `n` says who: Cotton, Buzz, Thimble, Petunia, Ollie, Dilly.
    // The first card comes with the first instruction, so Cotton is introduced once she is on the quilt.
    if (e.kind === 'card') return e.n ? { key: CARDS[e.n] ?? CARDS[0] } : null;
    if (e.kind === 'sew') return 'patches' in g && g.patches.length === 1 && !g.undone ? { key: CARDS[0] } : null;
    if (e.kind === 'gift') return { key: e.n === 2 ? 'world.quilt.giftTurtle' : e.n === 4 ? 'world.quilt.giftOllie' : 'world.quilt.giftBuzz' };
    if (e.kind === 'nope') return { key: e.n === 2 ? 'world.quilt.taken' : e.n ? 'world.quilt.resting' : 'world.quilt.poor' };
    if (e.kind === 'part') return { key: 'world.quilt.part', vars: { n: e.n ?? 2 } };
    if (e.kind === 'untie') return e.n ? { key: 'world.quilt.untie', vars: { count: e.n } } : { key: 'world.quilt.untied' };
    if (e.kind === 'back') return { key: 'world.quilt.back' };
  }
  if (id === 'pinata') {
    if (e.kind === 'stick') return e.n === 2 ? { key: 'world.pinata.two' } : 'tossed' in g && g.board === 0 ? { key: 'world.pinata.goal' } : null;
    if (e.kind === 'board') return { key: 'world.pinata.board', vars: { n: Math.max(2, e.n ?? 2) } };
    if (e.kind === 'drop') return (e.n ?? 0) > 3 ? { key: 'world.pinata.drop', vars: { n: e.n! } } : null;
    if (e.kind === 'bosshit') return e.n ? { key: 'world.pinata.bosshit', vars: { count: e.n } } : null;
    if (e.kind === 'hurt') return { key: 'world.pinata.hurt', vars: { count: g.hero.hearts } };
    if (e.kind === 'back') return { key: 'world.pinata.back' };
    if (e.kind === 'free' && 'cages' in g) {
      const left = g.grid.reduce((n, row) => n + row.filter((q) => q?.k === CAGE).length, 0);
      return left ? { key: 'world.pinata.free', vars: { count: left } } : null;
    }
  }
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
/** The two board levels have sounds of their own. */
const BOARD_SOUND: Partial<Record<WorldId, Partial<Record<Happening, SoundName>>>> = {
  quilt: { sew: 'sew', double: 'gold', gift: 'coin', flick: 'flick', hit: 'pat', undone: 'unwind', button: 'button', zip: 'zipper', hoot: 'hoot', boo: 'boo', loose: 'unstitch', yank: 'unstitch', pull: 'step', shake: 'stomp', card: 'go', part: 'go', bunch: 'creak', lasso: 'swing', untie: 'pat', jump: 'boing', hop: 'boing', shot: 'poof', lamp: 'cageOpen' },
  pinata: { toss: 'toss', swap: 'flip', stick: 'stick', drop: 'lift', candy: 'candy', free: 'grackle', crank: 'ratchet', relight: 'coin', dry: 'poof', soak: 'drip', egg: 'confetti', golden: 'gold', cleared: 'cheer', splat: 'plunge', low: 'tick', bosspoof: 'cheer' },
};
const POPS: readonly SoundName[] = ['pop0', 'pop1', 'pop2', 'pop3', 'pop4', 'pop5', 'pop6', 'pop7'];
/** Sounds that would come many times a second in a full game wait this long before they play again, in milliseconds. */
export const REST: Partial<Record<SoundName, number>> = { flick: 170, pat: 150, unwind: 110, step: 400, candy: 50, button: 70 };
/** Which sounds one step makes. Three at most, never the same one twice. */
export function soundsOf(id: WorldId, events: readonly WorldEvent[]): SoundName[] {
  const out: SoundName[] = [];
  for (const e of events) {
    // The city lights come on one by one, each a little chime.
    const name = id === 'climb' && e.kind === 'lamp' ? 'coin' : e.kind === 'pop' ? POPS[Math.min(POPS.length - 1, e.n ?? 0)] : (BOARD_SOUND[id]?.[e.kind] ?? SOUND[e.kind]);
    if (name && !out.includes(name)) out.push(name);
  }
  return out.slice(0, 3);
}
