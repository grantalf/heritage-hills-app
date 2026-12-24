/**
 * Turns a game into a plain list of pictures, back to front. It knows nothing
 * about phones or browsers, so the same list feeds both painters:
 * components/worlds/stage.tsx (phones) and stage.web.tsx (browsers).
 *
 * Everything is measured in game units. A picture is placed by where its feet
 * stand (its anchor), and turns and stretches around that point.
 */
import { ATLAS, type SheetMeta } from './atlas.generated';
import type { Hand } from './session';

/** One picture. `s` is the sheet, `f` the frame in it. */
export type Sprite = { k: string; s: string; f: number; x: number; y: number; sx: number; sy: number; r: number; a: number };
/** One flat block of color. */
export type Box = { k: string; c: string; x: number; y: number; w: number; h: number; a: number };
export type Item = Sprite | Box;
/** Things that move together. The whole layer slides; the things in it mostly stay put. That keeps phones fast. */
export type SceneLayer = { k: string; x: number; y: number; items: Item[]; /** Show only this band of the screen, from the top down. */ clip?: readonly [number, number] };
/** How much room there is, how the player likes it, and on the two board levels what the finger is doing. */
export type View = { w: number; h: number; /** Reduce Motion is on: no shaking, no drifting backgrounds. */ calm: boolean; es: boolean; hand?: Hand };
export type Scene = { w: number; h: number; back: string; layers: SceneLayer[] };

export const isBox = (i: Item): i is Box => 'c' in i;
export const isSprite = (i: Item): i is Sprite => 's' in i;

type Place = { sx?: number; sy?: number; r?: number; a?: number };
/** Collects the pictures of one layer. Every picture needs a name that stays the same from frame to frame. */
export class Pen {
  /** Tests and the test bench stop on a picture that does not exist. In the app it is only left out: a missing leaf must never end a game. */
  static strict = false;
  readonly items: Item[] = [];
  private atlas: Record<string, SheetMeta>;
  /**
   * `tail` picks one version of a sheet: Rush Hour has each one in three sets
   * of inks ("hero0", "hero1", "hero2"). A sheet without versions is used as it
   * is. `over` lays a second version on top, see-through, so one light can fade
   * into the next.
   */
  constructor(
    private level: string,
    private tail = '',
    private over?: { tail: string; a: number },
  ) {
    this.atlas = ATLAS[level];
  }
  private name(sheet: string, tail = this.tail): string {
    if (this.atlas[sheet + tail]) return sheet + tail;
    // Some things were only drawn in the first set, because the others never show them.
    return this.atlas[sheet] || !tail ? sheet : sheet + '0';
  }
  private meta(sheet: string): SheetMeta | undefined {
    return this.atlas[this.name(sheet)];
  }
  has(sheet: string, anim?: string): boolean {
    const m = this.meta(sheet);
    return !!m && (!anim || !!m.anims[anim]);
  }
  /** How many pictures a set has. */
  count(sheet: string, anim: string): number {
    return this.meta(sheet)?.anims[anim]?.[1] ?? 0;
  }
  put(k: string, sheet: string, anim: string, i: number, x: number, y: number, o: Place = {}): void {
    const a = o.a ?? 1;
    if (a <= 0.01) return;
    const first = this.one(k, this.name(sheet), anim, i, x, y, o, a);
    const name = this.over && this.name(sheet, this.over.tail);
    const second = name && name !== this.name(sheet) && this.one(`${k}~`, name, anim, i, x, y, o, first ? a * this.over!.a : a);
    if (!first && !second && Pen.strict) throw new Error(`no picture ${this.level}/${sheet}${this.tail}/${anim}`);
  }
  private one(k: string, s: string, anim: string, i: number, x: number, y: number, o: Place, a: number): boolean {
    const at = this.atlas[s]?.anims[anim];
    if (!at) return false;
    const n = at[1];
    const f = at[0] + (((Math.floor(i) % n) + n) % n);
    if (a > 0.01) this.items.push({ k, s, f, x: tidy(x), y: tidy(y), sx: fine(o.sx ?? 1), sy: fine(o.sy ?? 1), r: Math.round((o.r ?? 0) * 200) / 200, a: Math.round(Math.min(1, a) * 50) / 50 });
    return true;
  }
  /**
   * Keeps a picture ready but unseen. A phone takes a moment to show a sheet for
   * the first time, so a hero who changes sheets would blink without this.
   */
  keep(k: string, sheet: string): void {
    const s = this.name(sheet);
    if (this.atlas[s] && !this.items.some((i) => 's' in i && i.k === k && i.s === s)) this.items.push({ k, s, f: 0, x: 0, y: 0, sx: 1, sy: 1, r: 0, a: 0 });
  }
  /** Like put, but the last picture of the set stays instead of starting over. */
  once(k: string, sheet: string, anim: string, i: number, x: number, y: number, o?: Place): void {
    this.put(k, sheet, anim, Math.min(this.count(sheet, anim) - 1, Math.max(0, Math.floor(i))), x, y, o);
  }
  box(k: string, c: string, x: number, y: number, w: number, h: number, a = 1): void {
    if (a > 0.01) this.items.push({ k, c, x: tidy(x), y: tidy(y), w: tidy(w), h: tidy(h), a: Math.round(a * 50) / 50 });
  }
  /** A strip that repeats sideways. `from` and `to` say which part of the layer can be seen. */
  strip(k: string, sheet: string, anim: string, i: number, y: number, from: number, to: number, o?: Place): void {
    const w = this.meta(sheet)!.w;
    for (let n = Math.floor(from / w); n * w < to; n++) this.put(`${k}${n}`, sheet, anim, i, n * w, y, o);
  }
  layer(k: string, x = 0, y = 0, clip?: readonly [number, number]): SceneLayer {
    return { k, x: tidy(x), y: tidy(y), items: this.items, ...(clip ? { clip } : null) };
  }
}
/** Rounds to a twentieth of a unit, so things that did not really move are not drawn again. */
const tidy = (v: number): number => Math.round(v * 20) / 20;
const fine = (v: number): number => Math.round(v * 200) / 200;
/** Stretches a background to fill the view, and a hair more, so no rounding ever leaves a gap at the edge. */
export const fill = (v: View, width = 220): Place => ({ sx: Math.ceil((v.w / width) * 100 + 0.5) / 100 });

export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** Slow, fast, slow. */
export const ease = (k: number): number => k * k * (3 - 2 * k);
/** Shoots a little past the end, then settles. */
export const spring = (k: number): number => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
/** The same "random" number every time for the same input. */
export const speck = (n: number, m = 1): number => {
  const v = Math.sin(n * 127.1 + m * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
