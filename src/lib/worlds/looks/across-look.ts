/**
 * What the six levels that go across draw the same way: Dilly, the ghouls,
 * things to pick up, flags, the cage, the critters and the little puffs. Each
 * level's own look (ink.ts, cartoon.ts and so on) adds its world around them.
 */
import { FLOOR, type Across } from '../core';
import { clamp01, ease, Pen, speck, type View } from '../scene';
import { FX_LIFE } from '../types';

export type HeroPose = { anim: string; i: number };
/** `stride` is how far he travels in one full run cycle. The rest are pictures a second. */
export type HeroPace = { act?: number; stride?: number; idle?: number; cheer?: number };

export function heroPose(s: Across, pen: Pen, { act: actFor = 0.34, stride = 46, idle = 2.4, cheer = 5 }: HeroPace = {}): HeroPose {
  const h = s.hero;
  const runs = pen.count('hero', 'run');
  const running: HeroPose = { anim: 'run', i: (h.run / stride) * runs };
  if (s.phase === 'rescue' || s.phase === 'won') return Math.abs(h.vx) > 8 ? running : h.on < 0 ? { anim: 'fall', i: 0 } : s.won > 2.2 ? { anim: 'cheer', i: s.t * cheer } : { anim: 'idle', i: s.t * idle };
  if (h.knock > 0) return { anim: 'hurt', i: 0 };
  if (h.act > 0 && pen.has('hero', 'act')) return { anim: 'act', i: clamp01(1 - h.act / actFor) * (pen.count('hero', 'act') - 0.01) };
  if (h.glide && pen.has('hero', 'glide')) return { anim: 'glide', i: s.t * 8 };
  if (h.on < 0) return h.vy < 0 ? { anim: 'jump', i: 0 } : { anim: 'fall', i: 0 };
  if (Math.abs(h.vx) > 10) return running;
  return { anim: 'idle', i: s.t * idle };
}

export type HeroExtra = { y?: number; scale?: number; r?: number; pose?: HeroPose; /** How high he bounces when he cheers. */ hop?: number };
export function drawHero(s: Across, pen: Pen, o: HeroExtra = {}): void {
  const h = s.hero;
  const pose = o.pose ?? heroPose(s, pen);
  const squash = h.land > 0 ? h.land / 0.13 : 0;
  const z = o.scale ?? 1;
  const hop = pose.anim === 'cheer' ? Math.abs(Math.sin(s.t * 6)) * (o.hop ?? 7) : 0;
  // Hurt a moment ago: he fades in and out, slowly enough to be safe for everyone.
  const a = h.safe > 0 && s.phase !== 'rescue' ? 0.72 + 0.28 * Math.sin(s.t * 12) : 1;
  pen.put('hero', 'hero', pose.anim, pose.i, h.x, (o.y ?? h.y) - hop, { sx: h.face * z * (1 + squash * 0.1), sy: z * (1 - squash * 0.14), r: o.r ?? 0, a });
}

export const seen = (s: Across, x: number, w = 0, pad = 40): boolean => x + w > s.cam - pad && x < s.cam + s.viewW + pad;

export function drawFlags(s: Across, pen: Pen, yOf: (x: number) => number = () => FLOOR): void {
  for (const x of s.lv.saves) if (seen(s, x)) pen.put(`flag${x}`, 'flag', s.save.x >= x ? 'on' : 'off', s.t * 3, x, yOf(x));
}
export function drawPicks(s: Across, pen: Pen, show: (i: number) => boolean = () => true): void {
  s.picks.forEach((p, i) => {
    if (p.got || !seen(s, p.x) || !show(i)) return;
    pen.put(`pick${i}`, 'pick', 'all', pen.count('pick', 'all') > 6 ? s.t * 8 : i, p.x, p.y + Math.sin(s.t * 3 + i) * 2.4);
  });
}
type Foe = Across['foes'][number];
export function drawFoes(s: Across, pen: Pen, o: { show?: (f: Foe) => boolean; step?: (f: Foe) => number } = {}): void {
  for (const f of s.foes) {
    if (!f.alive || !seen(s, f.x) || (o.show && !o.show(f))) continue;
    // The pictures look left, so they turn around to walk right.
    pen.put(`foe${f.id}`, 'foe', 'walk', o.step ? o.step(f) : f.t * 7, f.x, s.plats[f.plat].y, { sx: f.dir > 0 ? -1 : 1 });
  }
}
/** The cage waits behind the monster, then opens. Three critters hop out and stay to say thank you. */
export function drawRescue(s: Across, pen: Pen, o: { y?: number; spread?: number; /** Pictures a second for a happy critter. */ dance?: number } = {}): void {
  if (s.phase !== 'boss' && s.phase !== 'rescue' && s.phase !== 'won') return;
  const y = o.y ?? FLOOR;
  const x = s.lv.cage;
  const open = s.won >= 1.7;
  if (s.phase !== 'boss') pen.put('cage', 'cage', open ? 'open' : 'shut', 0, x, y, { a: s.won < 0.3 ? s.won / 0.3 : 1 });
  if (s.phase === 'boss') return;
  for (let i = 0; i < 3; i++) {
    const out = clamp01((s.won - 1.85 - i * 0.28) / 0.75);
    const to = [-20, 17, 47][i] * (o.spread ?? 1);
    const hop = Math.sin(out * Math.PI) * 24;
    if (out <= 0) {
      if (!open && i < 2) pen.put(`in${i}`, 'friend', 'sit', 0, x - 5 + i * 10, y - 3, { sx: i ? -0.55 : 0.55, sy: 0.55, a: s.won < 0.3 ? s.won / 0.3 : 1 });
      continue;
    }
    const bounce = out >= 1 && !o.dance ? Math.abs(Math.sin(s.t * 4.4 + i * 1.1)) * 6 : 0;
    const anim = out < 1 || bounce > 3 ? 'hop' : 'happy';
    pen.put(`friend${i}`, 'friend', anim, s.t * (o.dance ?? 8) + (o.dance ? i : 0), x + to * ease(out), y - hop - bounce, { sx: i === 0 ? -1 : 1 });
  }
}
/** Puffs and sparkles. `boom` is how far the pieces of a puff fly. */
export function drawFx(s: Across, pen: Pen): void {
  for (const f of s.fx) {
    const k = f.t / FX_LIFE;
    const id = `${f.kind}${f.n}_${Math.round(f.x)}`;
    if (f.kind === 'poof') pen.once(id, 'fx', 'poof', k * pen.count('fx', 'poof'), f.x, f.y, { a: k > 0.7 ? (1 - k) / 0.3 : 1 });
    else if (f.kind === 'splash') pen.put(id, 'fx', 'splash', f.n + Math.round(f.x), f.x, f.y, { sx: 0.4 + k * 0.7, sy: 0.4 + k * 0.7, a: 1 - k });
    else if (f.kind === 'heart') pen.put(id, 'fx', 'heart', 0, f.x + Math.sin(k * 7) * 3, f.y - k * 26, { sx: 0.6 + k * 0.4, sy: 0.6 + k * 0.4, a: k > 0.6 ? (1 - k) / 0.4 : 1 });
    else if (f.kind === 'ring') pen.put(id, 'fx', 'ring', 0, f.x, f.y, { sx: 0.4 + k * 1.5, sy: 0.4 + k * 1.5, a: 1 - k });
    else if (f.kind === 'spark') pen.put(id, 'fx', 'spark', 0, f.x, f.y, { sx: 0.5 + k * 0.9, sy: 0.5 + k * 0.9, r: k * 0.6, a: 1 - k });
    else pen.put(id, 'fx', 'dust', 0, f.x, f.y - k * 4, { sx: 0.4 + k * 0.6, sy: 0.3 + k * 0.4, a: (1 - k) * 0.9 });
  }
}
/** A little shake when something heavy lands. Never with Reduce Motion. */
export function shake(s: Across, view: View): [number, number] {
  if (view.calm) return [0, 0];
  const m = s.boss.mode;
  const big = s.phase === 'boss' && ((m === 'stuck' && s.boss.t < 0.3) || (m === 'dizzy' && s.boss.t < 0.4)) ? 1 - s.boss.t / 0.4 : s.phase === 'rescue' && s.won < 0.4 ? 1 - s.won / 0.4 : 0;
  return big > 0 ? [Math.sin(s.t * 70) * 3 * big, Math.cos(s.t * 57) * 2 * big] : [0, 0];
}
/** Bits that hang in the air: leaves, dust, snow. Same place every time for the same moment. */
export const drift = (i: number, t: number, w: number, speed: number): number => (((speck(i, 3) * w + t * speed * (0.6 + speck(i, 4) * 0.8)) % w) + w) % w;
