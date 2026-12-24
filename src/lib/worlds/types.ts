/**
 * Nine levels, nine art styles (LEVELS.md, D-LEVEL-01). Shared words for all of them.
 *
 * A "world" is one level with its own look, trick, monster and rescue. Rules
 * live here in lib/worlds with no drawing and no phone code, so a robot can
 * play every level in a test. Drawing lives in components/worlds.
 */
export type WorldId = 'ink' | 'cartoon' | 'climb' | 'poster' | 'paper' | 'anime' | 'quilt' | 'pinata' | 'finale';
export const WORLD_IDS: readonly WorldId[] = ['ink', 'cartoon', 'climb', 'poster', 'paper', 'anime', 'quilt', 'pinata', 'finale'];
/** The levels you play with a finger on the picture, not with Run and Jump. */
export type BoardId = 'quilt' | 'pinata';
export type RunId = Exclude<WorldId, BoardId>;
export const isBoardId = (id: WorldId): id is BoardId => id === 'quilt' || id === 'pinata';
export const RUN_IDS = WORLD_IDS.filter((id): id is RunId => !isBoardId(id));
export const isWorldId = (id: string | undefined): id is WorldId => !!id && (WORLD_IDS as readonly string[]).includes(id);

/** What the player is pressing right now. */
export type Keys = { x: number; jump: boolean; act: boolean };
export const NO_KEYS: Keys = { x: 0, jump: false, act: false };

/** One step of the game is always 1/60 of a second, on every phone. */
export const STEP = 1 / 60;

/** Things that happen. Sounds, status lines and screen readers all listen to these. */
export type Happening =
  | 'jump' | 'highjump' | 'land' | 'spring' | 'bonk' | 'hurt' | 'back' | 'help' | 'pick' | 'save' | 'crack'
  | 'swing' | 'paint' | 'pull' | 'hop' | 'nope' | 'gap' | 'tab'
  | 'warn' | 'shot' | 'gust' | 'zap' | 'updraft'
  | 'wake' | 'aim' | 'slam' | 'stuck' | 'charge' | 'crash' | 'roar' | 'tired' | 'bosshit' | 'bosspoof'
  | 'lamp' | 'win' | 'thanks'
  /* The Quilting Bee */
  | 'sew' | 'double' | 'flick' | 'hit' | 'undone' | 'button' | 'gift' | 'loose' | 'zip' | 'hoot' | 'boo' | 'shake' | 'card' | 'part' | 'bunch' | 'lasso' | 'untie' | 'yank' | 'nap'
  /* Piñata Drop */
  | 'toss' | 'knock' | 'stick' | 'pop' | 'drop' | 'candy' | 'free' | 'crank' | 'relight' | 'dry' | 'soak' | 'egg' | 'golden' | 'swap' | 'board' | 'cleared' | 'splat' | 'low';
export type WorldEvent = { kind: Happening; x: number; y: number; n?: number };

/** Short-lived puffs and sparkles. They never change the rules. */
export type Fx = { kind: 'dust' | 'spark' | 'poof' | 'splash' | 'ring' | 'heart'; x: number; y: number; t: number; n: number };
export const FX_LIFE = 0.7;

/** What every kind of level can tell the screen, whatever its rules are. */
export type WorldGame = {
  id: WorldId;
  phase: 'play' | 'boss' | 'rescue' | 'won';
  t: number;
  hearts: number;
  picks: number;
  picksMax: number;
  falls: number;
  boss: { hp: number; max: number; awake: boolean };
  events: WorldEvent[];
};
