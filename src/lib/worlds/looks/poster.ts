/**
 * Rush Hour. A concert poster that moves: three inks on colored paper. The
 * street is made of traffic noise, so the letters are the ground. Every time
 * Dilly turns the light green, a new set of inks is pulled across the screen.
 */
import { type Across, type Plat } from '../core';
import { clamp01, ease, lerp, Pen, speck, spring, type SceneLayer, type View } from '../scene';
import { nextLight, STREET } from '../tricks';
import { drawFoes, drawFx, drawHero, drawPicks, seen, type HeroPose } from './across-look';

/** The paper and the ink of each set. The same numbers are in scripts/worlds/art/poster.js. */
const SETS = [
  { paper: '#ffe3a8', ink: '#1c1638', a: '#ff4b33' },
  { paper: '#c9e9ff', ink: '#15123a', a: '#ff5fa0' },
  { paper: '#ffd84a', ink: '#1a1a2e', a: '#ff6a1f' },
];
export const POSTER_BACK = SETS[0].paper;
/** The words of the street, in Spanish. They must have as many letters as the English ones. */
const SPANISH: Record<string, string[]> = { HONK: [...'TUUT'], BEEP: [...'MEEC'], VROOM: [...'BRUUM'], TOOT: [...'TUTU'], SCREECH: [...'RECHINA'], BLAT: ['M', 'O', 'O', 'Cx'] };
const ENGLISH: Record<string, string[]> = { BLAT: ['B', 'L', 'A', 'Tx'] };
const WIPE = 0.55;
/** How long after a green light the new inks start to come down. */
const WAIT = 0.25;

export function posterScene(s: Across, v: View): SceneLayer[] {
  const hits = s.boss.max - s.boss.hp;
  const since = (s.phase === 'boss' ? (s.boss.mode === 'ouch' ? s.boss.t : 9) : s.won) - WAIT;
  if (hits === 0 || since >= WIPE) return print(s, v, hits % 3, 'n');
  const y = since <= 0 ? -30 : lerp(-20, v.h + 40, ease(since / WIPE));
  const old = print(s, v, (hits - 1) % 3, 'o');
  if (y <= -20) return old;
  if (v.calm) return print(s, v, hits % 3, 'n');
  const cut = Math.min(v.h, Math.max(0, y));
  const bar = new Pen('poster');
  const next = SETS[hits % 3];
  bar.box('ink', next.a, 0, y - 2, v.w, 9);
  bar.box('rubber', '#241c2e', 0, y - 10, v.w, 8);
  bar.box('wood', '#e2a45e', 0, y - 26, v.w, 16);
  bar.box('shine', '#f6cf94', 0, y - 26, v.w, 3);
  return [...old.map((l) => ({ ...l, clip: [cut, v.h] as const })), ...print(s, v, hits % 3, 'n').map((l) => ({ ...l, clip: [0, cut] as const })), bar.layer('bar')];
}

const RAMPS = [
  { set: 'a', y: 55, slide: 0.14, cars: 3, size: 0.72, way: 1 },
  { set: 'b', y: 85, slide: 0.27, cars: 3, size: 0.86, way: -1 },
  { set: 'c', y: 116, slide: 0.42, cars: 3, size: 1, way: 1 },
];
const CAR_LOOP = 330;

function print(s: Across, v: View, set: number, id: string): SceneLayer[] {
  const n = String(set);
  const calm = v.calm;
  const free = s.phase === 'rescue' || s.phase === 'won';
  const out: SceneLayer[] = [];
  const still = new Pen('poster', n);
  still.box('paper', SETS[set].paper, 0, 0, v.w, v.h);
  still.put('rays', 'rays', 'all', 0, v.w * 0.28, 56, { r: calm ? 0 : (s.t * 0.16) % 6.283 });
  const beat = calm ? 0 : Math.abs(Math.sin(s.t * 6.283)) * 0.05;
  still.put('sun', 'sun', 'all', 0, v.w * 0.28, 56, { sx: 1 + beat, sy: 1 + beat });
  out.push(still.layer(`${id}still`));
  /* ramps on top of ramps, full of cars that do not move until the light turns green */
  RAMPS.forEach((r, d) => {
    const at = calm ? 0 : s.cam * r.slide;
    const p = new Pen('poster', n);
    for (let i = 0; i < r.cars; i++) {
      const go = s.t * (free ? 120 : 5) * r.way + i * (CAR_LOOP / r.cars) + d * 40;
      const x = at - 60 + ((((go - at) % CAR_LOOP) + CAR_LOOP) % CAR_LOOP);
      if (x < at + v.w + 30) p.put(`c${i}`, 'car', 'abc'[(i + d) % 3], (i * 3 + d) % 4, x, r.y - 6, { sx: r.size * r.way, sy: r.size });
    }
    p.strip('w', 'wall', r.set, 0, r.y, at, at + v.w);
    out.push(p.layer(`${id}ramp${d}`, -at, -s.camY * (0.2 + d * 0.15)));
  });
  const w = new Pen('poster', n);
  w.strip('road', 'road', 'all', 0, 172, s.cam, s.cam + v.w);
  if (!calm && !free) for (let i = 0; i < 4; i++) {
    const k = (speck(i, 1) + s.t * (0.9 + speck(i, 2))) % 1;
    w.put(`sp${i}`, 'streak', 'all', 0, s.cam + v.w + 20 - k * (v.w + 110), 18 + speck(i, 3) * 80);
  }
  truck(s, w);
  if (free) critters(s, w);
  s.plats.forEach((p) => {
    if (p.art === 'help' && seen(s, p.x, p.w)) {
      // The helping bridge is a dash between two words.
      w.box(`h${p.id}`, SETS[set].ink, p.x, p.y, p.w, 16);
      w.box(`i${p.id}`, SETS[set].a, p.x + 3, p.y + 3, p.w - 6, 8);
    }
    if (p.kind === 'letter' && seen(s, p.x, p.w) && (p.on || s.won < 1)) letter(s, p, w, v.es);
  });
  const light = s.phase === 'boss' || free ? lightNow(s) : null;
  if (light) {
    w.box('wire', SETS[set].ink, light.x - 0.9, s.camY - 4, 1.8, light.y - 24 - s.camY + 4);
    w.put('light', 'light', light.green ? 'green' : 'red', 0, light.x, light.y, { r: calm ? 0 : Math.sin(s.t * 3) * 0.07 });
  }
  drawPicks(s, w);
  drawFoes(s, w);
  drawHero(s, w, { hop: 0, pose: pose(s) });
  drawFx(s, w);
  out.push(w.layer(`${id}world`, -s.cam, -s.camY));
  return out;
}

function pose(s: Across): HeroPose {
  const h = s.hero;
  if (s.phase === 'rescue' || s.phase === 'won') return h.on < 0 ? { anim: 'fist', i: 0 } : { anim: 'cheer', i: s.t * 8 };
  if (h.safe > (s.gentle ? 1.9 : 1.2)) return { anim: 'hurt', i: 0 };
  if (h.on < 0) return h.vy < 0 ? { anim: s.boss.mode === 'ouch' ? 'fist' : 'jump', i: 0 } : { anim: 'fall', i: 0 };
  return h.land > 0 ? { anim: 'land', i: 0 } : { anim: 'ride', i: s.t * 9 };
}

function letter(s: Across, p: Plat, w: Pen, es: boolean): void {
  const press = s.hero.on === p.id ? 0.6 : 0;
  if (p.art === 'GO') {
    for (let i = 0; i * 208 < p.w; i++) if (seen(s, p.x + 38 + i * 208, 208)) w.put(`go${i}`, es ? 'goEs' : 'goEn', 'all', 0, p.x + 38 + i * 208, p.y + press);
    return;
  }
  const word = p.art!.slice(0, -1);
  const i = Number(p.art!.slice(-1));
  const ch = (es ? SPANISH[word] : (ENGLISH[word] ?? word))[i];
  // When the light goes green for good, the old words drop off the poster.
  const drop = p.on ? 0 : s.won * s.won * 260;
  w.put(`l${p.id}`, es ? 'lettersEs' : 'lettersEn', ch, (i + word.length) % 3, p.x, p.y + press + drop, { sx: p.w / 44, r: p.on ? 0 : s.won * (i % 2 ? 0.7 : -0.5) });
}

/** The light that is coming up, or the one that was just hit (green for a moment). */
function lightNow(s: Across): { x: number; y: number; green: boolean } | null {
  if (s.phase === 'boss' && s.boss.hurt <= 0) {
    const l = nextLight(s);
    return l && l.x < s.cam + s.viewW + 30 ? { ...l, green: false } : null;
  }
  const last = [...s.plats].reverse().find((p) => p.art === 'BLAT3' && p.x < s.hero.x + 40);
  return last ? { x: last.x + last.w - 10, y: last.y - 52, green: true } : null;
}

/** Gridlock backs up in front of you and shouts the street. */
function truck(s: Across, w: Pen): void {
  const b = s.boss;
  if (!b.awake) return;
  const x = s.cam + s.viewW - 40;
  if (b.gone) {
    // Everything lets go at once.
    const k = clamp01(s.won / 1.5);
    if (k < 1)
      for (let i = 0; i < 9; i++) {
        const a = speck(i, 1) * 6.283;
        const d = 20 + (1 - (1 - k) ** 3) * (60 + speck(i, 2) * 90);
        w.put(`fly${i}`, 'car', 'abc'[i % 3], i % 4, b.x + Math.cos(a) * d, 90 + Math.sin(a) * d * 0.7 + k * k * 90, { r: a + k * 8, a: k > 0.8 ? (1 - k) / 0.2 : 1 });
      }
    return;
  }
  const come = b.mode === 'rise' ? spring(clamp01(b.t / 0.8)) : 1;
  const shouting = b.mode === 'idle' && s.t % 1.6 < 0.7;
  w.put('boss', 'boss', b.mode === 'ouch' ? 'ouch' : shouting ? 'open' : 'idle', s.t * 8, x + (1 - come) * 150 + (b.mode === 'ouch' ? Math.sin(b.t * 30) * 2 : 0), 118, { r: Math.sin(s.t * 3) * 0.02 });
}

/** The raccoons pop up behind the letters and wave. */
function critters(s: Across, w: Pen): void {
  for (let i = 0; i < 3; i++) {
    const k = clamp01((s.won - 1.3 - i * 0.16) / 0.45);
    if (k <= 0) continue;
    const hop = k >= 1 ? Math.abs(Math.sin(s.t * 5 + i)) * 5 : 0;
    w.put(`friend${i}`, 'friend', 'wave', s.t * 9 + i, s.lv.cage + [-26, 12, 48][i], STREET + 14 - spring(k) * 24 - hop, { r: Math.sin(s.t * 6 + i) * 0.08 });
  }
}
