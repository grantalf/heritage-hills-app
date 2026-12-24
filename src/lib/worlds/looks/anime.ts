/**
 * The Blue Norther. It starts on a golden evening. The further you go, the
 * darker it gets, until the storm has a face. Beat him and the sky breaks open.
 *
 * Everything outdoors is drawn in two sets of light, day and storm, and one
 * fades over the other.
 */
import { FLOOR, type Across, type Plat } from '../core';
import { clamp01, ease, fill, lerp, Pen, speck, spring, type SceneLayer, type View } from '../scene';
import { drawFlags, drawFoes, drawFx, drawHero, drawPicks, heroPose, seen, shake } from './across-look';

export const ANIME_BACK = '#25408a';

export function animeScene(s: Across, v: View): SceneLayer[] {
  const calm = v.calm;
  const [qx, qy] = shake(s, v);
  const free = s.phase === 'rescue' || s.phase === 'won';
  const bright = free ? ease(clamp01((s.won - 0.3) / 1.3)) : 0;
  const dark = free ? 1 - ease(clamp01(s.won / 1.3)) : s.phase === 'boss' ? 1 : ease(clamp01((s.hero.x - 420) / 900));

  const still = new Pen('anime');
  const wide = fill(v);
  if (dark < 0.99 && bright < 0.99) still.put('warm', 'warm', 'all', 0, 0, 0, wide);
  if (bright < 0.99) still.put('storm', 'storm', 'all', 0, 0, 0, { ...wide, a: bright > 0 ? 1 : dark });
  still.put('clear', 'clear', 'all', 0, 0, 0, { ...wide, a: bright });
  const slide = calm ? 0 : s.cam * 0.06 + s.t * 2;
  const clouds = (set: string, a: number, up: number) => {
    for (let i = 0; i < 3; i++) still.put(`${set}${i}`, 'puffs', set, i, ((((i * 128 + 60 - slide) % 384) + 384) % 384) - 90, up + (i % 2) * 20, { a });
  };
  clouds('warm', (1 - dark) * (1 - bright), 74);
  clouds('dark', free ? 0 : dark * 0.9, 88);
  clouds('clear', bright, 80);

  const both = (put: (set: 'day' | 'storm', k: string, a: number) => void) => {
    if (dark < 0.99) put('day', '', 1);
    if (dark > 0.01) put('storm', 's', dark);
  };
  const f1 = calm ? 0 : s.cam * 0.14;
  const far = new Pen('anime');
  both((set, k, a) => far.strip(`far${k}`, 'far', set, 0, 142, f1, f1 + v.w, { a }));
  const face = new Pen('anime');
  storm(s, face, v);
  const f2 = calm ? 0 : s.cam * 0.32;
  const mid = new Pen('anime');
  both((set, k, a) => mid.strip(`mid${k}`, 'mid', set, 0, 162, f2, f2 + v.w, { a }));

  const w = new Pen('anime');
  for (const d of s.drafts) if (d.on && seen(s, d.x0, d.x1 - d.x0) && !free) w.put(`d${d.x0}`, 'draft', 'all', calm ? 0 : s.t * 9, (d.x0 + d.x1) / 2, FLOOR + 6, { sx: (d.x1 - d.x0) / 60 });
  for (const p of s.plats) if (seen(s, p.x, p.w)) both((set, k, a) => plat(p, w, set, k, a));
  drawFlags(s, w);
  if (s.phase !== 'play') birds(s, w, calm);
  drawPicks(s, w);
  drawFoes(s, w);
  s.shots.forEach((q, i) => {
    if (q.kind === 'weed') w.put(`q${i}`, 'weed', 'all', 0, q.x, q.y - Math.abs(Math.sin(q.t * 5)) * 7, { r: (-q.t * 9) % 6.283 });
    else if (q.warn > 0) w.put(`q${i}`, 'mark', 'all', q.warn < 0.3 ? 1 : 0, q.x, FLOOR, { sx: 1 + Math.sin(s.t * 10) * 0.08 });
    else w.put(`q${i}`, 'bolt', 'all', Math.round(q.x), q.x, FLOOR);
  });
  dilly(s, w, dark);
  drawFx(s, w);

  const near = new Pen('anime');
  const f3 = calm ? s.cam : s.cam * 1.25;
  both((set, k, a) => near.strip(`near${k}`, 'front', set, 0, v.h + 6, f3, f3 + v.w, { a }));
  return [still.layer('still'), far.layer('far', -f1, -s.camY * 0.1), face.layer('storm', 0, -s.camY * 0.1), mid.layer('mid', -f2, -s.camY * 0.25), w.layer('world', -s.cam + qx, -s.camY + qy), near.layer('near', -f3, -s.camY * 1.25), wind(s, v).layer('wind')];
}

function plat(p: Plat, w: Pen, set: string, k: string, a: number): void {
  if (p.kind === 'ground') {
    const n = Math.round(p.w / 60);
    for (let i = 0; i < n; i++) w.put(`p${p.id}_${i}${k}`, 'ground', set, n === 1 ? 5 : i === 0 ? 0 : i === n - 1 ? 4 : 1 + ((p.id + i) % 3), p.x + i * 60, p.y, { a });
  } else w.put(`p${p.id}${k}`, 'beam', set, p.w > 50 ? 0 : 1, p.x, p.y, { a, sx: p.w > 64 ? p.w / 60 : 1 });
}

function dilly(s: Across, w: Pen, dark: number): void {
  const h = s.hero;
  const b = s.boss;
  // Riding the updraft into the storm, he goes up fist first.
  const punch = s.phase === 'boss' && ((b.mode === 'draft' && h.glide && h.vy < -30) || (b.mode === 'ouch' && b.t < 0.45));
  const before = w.items.length;
  if (punch) w.put('hero', 'leap', 'all', s.t * 9, h.x, h.y, { sx: h.face });
  else drawHero(s, w, { pose: heroPose(s, w, { stride: 62, cheer: 5, idle: 2 }) });
  if (s.phase === 'boss') w.keep('hero', punch ? 'hero' : 'leap');
  if (dark < 0.01) return;
  // The same picture again in storm light, laid over the first.
  const it = w.items[before];
  if ('s' in it) w.items.push({ ...it, k: 'heroS', s: `${it.s}S`, a: Math.round(it.a * dark * 50) / 50 });
  if (s.phase === 'boss') w.keep('heroS', punch ? 'heroS' : 'leapS');
}

/** The storm fills the sky. Eyes first, then the mouth. */
function storm(s: Across, sky: Pen, v: View): void {
  const b = s.boss;
  if (!b.awake || (b.gone && s.won > 0.7)) return;
  const x = v.w / 2 + (v.calm ? 0 : Math.sin(s.t * 0.7) * 3);
  const size = Math.max(1, v.w / 210);
  if (b.gone) return sky.put('boss', 'boss', 'ouch', 0, x, 52, { sx: size * (1 + s.won), sy: size * (1 + s.won), a: 1 - s.won / 0.7 });
  if (b.mode === 'rise') return sky.put('boss', 'boss', b.t < 0.8 ? 'sleep' : b.t < 1.05 ? 'ouch' : 'roar', 1, x, lerp(-60, 52, ease(clamp01(b.t / 0.8))), { sx: size, sy: size });
  const hit = b.mode === 'ouch';
  const roar = b.mode === 'zap' || (b.mode === 'gust' && b.t > 0.5);
  sky.put('boss', 'boss', hit ? 'ouch' : roar ? 'roar' : 'idle', s.t * 3, x + (hit && !v.calm ? Math.sin(b.t * 34) * 4 * (1 - clamp01(b.t)) : 0), 52 + (v.calm ? 0 : Math.sin(s.t * 1.3) * 2) - (hit ? Math.sin(clamp01(b.t / 0.8) * Math.PI) * 10 : 0), { sx: size, sy: size });
}

/** Lines and leaves show which way it blows. So does the arrow, before it starts. */
function wind(s: Across, v: View): Pen {
  const p = new Pen('anime');
  const blow = Math.abs(s.wind);
  const dir = s.wind < 0 ? -1 : 1;
  if (!v.calm && blow > 0.05) {
    for (let i = 0; i < 6; i++) {
      const k = (speck(i, 1) + s.t * (0.9 + speck(i, 2) * 0.7)) % 1;
      p.put(`s${i}`, 'streak', 'all', i, dir > 0 ? -50 + k * (v.w + 100) : v.w + 50 - k * (v.w + 100), 14 + speck(i, 3) * 150, { sx: dir * (0.7 + speck(i, 4) * 0.6), a: blow * 0.75 });
    }
    for (let i = 0; i < 7; i++) {
      const k = (speck(i, 5) + s.t * (0.55 + speck(i, 6) * 0.4)) % 1;
      p.put(`l${i}`, 'leaf', 'all', i, dir > 0 ? -10 + k * (v.w + 20) : v.w + 10 - k * (v.w + 20), 40 + speck(i, 7) * 110 + Math.sin(k * 16 + i) * 9, { r: (k * 14 + i) % 6.283, a: Math.min(1, blow * 1.3) });
    }
  }
  const boss = s.phase === 'boss' && s.boss.mode === 'gust';
  const coming = s.phase === 'play' ? s.gust : boss && s.boss.t < 2.9 ? -1 : 0;
  if (coming) p.put('arrow', 'arrow', blow > 0.4 ? 'blow' : 'calm', 0, v.w / 2 + coming * Math.sin(s.t * 5) * 3, 15, { sx: coming });
  return p;
}

/** Cardinals and blue jays. The cage opens and they go straight up into the light. */
function birds(s: Across, w: Pen, calm: boolean): void {
  if (s.phase === 'boss') return;
  const x = s.lv.cage;
  const open = s.won >= 1.7;
  const show = clamp01(s.won / 0.3);
  if (!open) for (let i = 0; i < 3; i++) w.put(`in${i}`, 'friend', i % 2 ? 'blue' : 'red', 0, x - 8 + i * 8, FLOOR - 9 - (i % 2) * 12, { sx: i === 1 ? -0.8 : 0.8, sy: 0.8, a: show });
  w.put('cage', 'cage', open ? 'open' : 'shut', 0, x, FLOOR, { a: show });
  for (let i = 0; i < 6; i++) {
    const q = s.won - 1.8 - i * 0.13;
    if (q <= 0) continue;
    const turn = (calm ? 0.5 : 1.25) * q + i * 1.05;
    const k = ease(clamp01(q / 0.7));
    const wide = 22 + Math.min(q, 2) * 14;
    const to = { x: x - 22 + Math.cos(turn) * wide, y: 88 - Math.min(q, 2) * 13 + Math.sin(turn * 1.3 + i) * 14 };
    const face = Math.sin(turn) > 0 ? -1 : 1;
    w.put(`bird${i}`, 'friend', i % 2 ? 'blue' : 'red', s.t * 13 + i, lerp(x, to.x, k), lerp(FLOOR - 16, to.y, k), { sx: face * lerp(0.8, 1, spring(k)), r: face * 0.12 });
  }
}
