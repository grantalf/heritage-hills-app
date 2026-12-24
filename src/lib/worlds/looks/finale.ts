/**
 * The Iron Triceratops. Pixel art where every dot is lit. The level starts at
 * sunset, turns to moonlight when the statue wakes, and ends at dawn, so every
 * picture comes in three lights and one fades into the next.
 */
import { FLOOR, type Across, type Plat } from '../core';
import { clamp01, ease, lerp, Pen, speck, type SceneLayer, type View } from '../scene';
import { STATUE } from '../tricks';
import { drawFlags, drawFoes, drawFx, drawHero, drawPicks, heroPose, seen, shake } from './across-look';

export const FINALE_BACK = '#19285a';
const OAKS = 236;

export function finaleScene(s: Across, v: View): SceneLayer[] {
  const calm = v.calm;
  const [qx, qy] = shake(s, v);
  const from = Math.min(1, Math.floor(s.light));
  const k = ease(clamp01(s.light - from));
  /* once a light has fully arrived, only that one is drawn */
  const pen = () => (k >= 0.99 ? new Pen('finale', String(from + 1)) : k <= 0.01 ? new Pen('finale', String(from)) : new Pen('finale', String(from), { tail: String(from + 1), a: k }));
  const night = from === 0 ? k : 1 - k;

  const still = pen();
  still.put('sky', 'sky', 'all', 0, 0, 0, { sx: v.w / 220 });
  const far = pen();
  const f1 = calm ? 0 : s.cam * 0.07;
  far.strip('far', 'far', 'all', 0, 52, f1 + 60, f1 + 60 + v.w);
  const trees = pen();
  const f2 = calm ? 0 : s.cam * 0.26;
  trees.strip('trees', 'trees', 'all', 0, 98, f2, f2 + v.w);
  const oaks = pen();
  const f3 = calm ? s.cam : s.cam * 0.6;
  for (let n = Math.floor((f3 - 110) / OAKS); n * OAKS < f3 + v.w + 110; n++) oaks.put(`oak${n}`, 'oak', 'all', n, n * OAKS + 30, 166, { sx: n % 2 ? -1 : 1 });

  const w = pen();
  const base = s.lv.arena.x + s.lv.arena.w / 2 + 10;
  if (seen(s, base - 80, 160)) w.put('base', 'base', 'all', 0, base, FLOOR);
  for (const p of s.plats) if (seen(s, p.x, p.w)) plat(p, w);
  drawFlags(s, w);
  statue(s, w, calm);
  drawPicks(s, w);
  drawFoes(s, w);
  if (s.phase === 'rescue' || s.phase === 'won') {
    driver(s, w);
    friends(s, w);
  }
  drawHero(s, w, { hop: 6, pose: heroPose(s, w, { stride: 44, cheer: 4 }) });
  drawFx(s, w);

  const near = pen();
  const f4 = calm ? s.cam : s.cam * 1.3;
  near.strip('front', 'front', 'all', 0, v.h + 4, f4, f4 + v.w);
  const air = new Pen('finale');
  for (let i = 0; i < 7; i++) {
    const x = (((speck(i, 1) * 260 + s.t * (4 + speck(i, 2) * 8) - s.cam * 0.7) % 240) + 240) % 240 - 20;
    if (night > 0.4) air.put(`f${i}`, 'glint', 'fly', 0, x, 70 + speck(i, 3) * 90 + Math.sin(s.t * 1.1 + i * 2) * 7, { a: clamp01(Math.sin(s.t * 1.7 + i * 1.9)) * night });
    else if (!calm) air.put(`l${i}`, 'glint', 'leaf', i, x + Math.sin(s.t * 1.6 + i) * 10, (speck(i, 4) * 160 + s.t * (9 + speck(i, 5) * 8)) % 165, { r: s.t * 2 + i });
  }
  return [still.layer('still'), far.layer('far', -f1 - 60, -s.camY * 0.05), trees.layer('trees', -f2, -s.camY * 0.15), oaks.layer('oaks', -f3, -s.camY * 0.5), w.layer('world', -s.cam + qx, -s.camY + qy), near.layer('near', -f4, -s.camY * 1.3), air.layer('air')];
}

function plat(p: Plat, w: Pen): void {
  const k = `p${p.id}`;
  if (p.kind === 'ground') {
    const n = Math.round(p.w / 60);
    for (let i = 0; i < n; i++) w.put(`${k}_${i}`, 'ground', 'all', n === 1 ? 5 : i === 0 ? 0 : i === n - 1 ? 4 : 1 + ((p.id + i) % 3), p.x + i * 60, p.y);
  } else if (p.art === 'stone') w.put(k, 'stone', 'all', Math.min(2, p.group ?? 0), p.x, p.y);
  else if (p.kind === 'beam') w.put(k, 'beam', 'all', 0, p.x, p.y, { sx: p.w / 60 });
  else if (p.kind === 'lift') w.put(k, 'lift', 'all', 0, p.x, p.y);
  else if (p.kind === 'crumble' && !(p.gone > 0)) w.put(k, 'crack', 'all', p.shake > 0 ? 1 : 0, p.x + (p.shake > 0 ? Math.round(Math.sin(p.shake * 50)) : 0), p.y);
}

/** Stone still, then not. He paws the ground, charges, hits the stone, and sees stars. */
function statue(s: Across, w: Pen, calm: boolean): void {
  const b = s.boss;
  if (!seen(s, b.x - 140, 280)) return;
  const put = (anim: string, i: number, y = FLOOR, dx = 0, sy = 1) => w.put('boss', 'boss', anim, i, b.x + dx, y, { sx: -b.face, sy });
  const up = 11;
  if (b.mode === 'asleep') return put('still', 0, FLOOR - up);
  if (b.gone) return put(Math.abs(s.lv.cage + 78 - b.x) > 1 ? 'walk' : 'tame', Math.abs(s.lv.cage + 78 - b.x) > 1 ? s.t * 7 : s.t * 2.4);
  if (b.mode === 'wake') {
    if (b.t < 0.7) return put('wake', 0, FLOOR - up, calm ? 0 : Math.round(Math.sin(b.t * 80)));
    const down = clamp01((b.t - 0.7) / 0.2);
    return put(b.t < 1 || b.t > 2 ? 'wake' : 'roar', b.t < 1.15 || b.t > 1.85 ? 0 : 1, FLOOR - up * (1 - down * down));
  }
  if (b.mode === 'aim') {
    put('aim', s.t * 4, FLOOR, b.t > 1 ? b.face * -4 * clamp01((b.t - 1) / 0.3) : 0);
    return w.put('stare', 'stare', 'all', s.t * 3, b.x + b.face * 84, FLOOR - 58, { sx: -b.face, a: clamp01(b.t / 0.3) });
  }
  if (b.mode === 'charge') return put('run', b.t * 13, FLOOR - Math.abs(Math.sin(b.t * 20)) * 3);
  if (b.mode === 'dizzy') {
    put('dizzy', s.t * 3, FLOOR, b.t < 0.25 ? b.face * -5 * (b.t / 0.25) : b.face * -5);
    w.put('stars', 'stars', 'all', s.t * 9, b.x + b.face * 66, FLOOR - 124);
    // Where to go: a little arrow over the hatch.
    return w.put('here', 'here', 'all', 0, b.x - b.face * STATUE.hatch, FLOOR - STATUE.back[2] - 12 - Math.abs(Math.sin(s.t * 4)) * 5);
  }
  if (b.mode === 'ouch') return put('ouch', 0, FLOOR, calm ? 0 : Math.round(Math.sin(b.t * 60) * 3 * (1 - clamp01(b.t))));
  put(b.mode === 'turn' ? 'roar' : 'wake', 0);
}

/** The ghoul who was driving leaves in a hurry. */
function driver(s: Across, w: Pen): void {
  const k = s.won / 1.1;
  if (k < 1) w.put('driver', 'foe', 'fly', 0, s.boss.x + STATUE.hatch + k * 92, FLOOR - STATUE.back[2] - Math.sin(k * 2.4) * 70 + k * 20, { r: k * 5, a: k > 0.8 ? (1 - k) / 0.2 : 1 });
}

/** They were all in there. One by one they pop out of the hatch and ride along. */
function friends(s: Across, w: Pen): void {
  const b = s.boss;
  if (s.light < 1) return;
  const hatch = { x: b.x + STATUE.hatch, y: FLOOR - STATUE.back[2] };
  const seats: [string, number, number][] = [['coon', -40, 1], ['bun', -14, 1], ['bun', 22, 2]];
  seats.forEach(([who, dx, dy], i) => {
    const q = clamp01((s.won - 1.8 - i * 0.3) / 0.6);
    if (q <= 0) return;
    const bounce = q >= 1 ? Math.abs(Math.sin(s.t * 5 + i * 1.3)) * 5 : 0;
    w.put(`friend${i}`, 'friend', who, who === 'bun' ? (q < 1 || bounce > 2.5 ? 1 : 0) : s.t * 5, lerp(hatch.x, b.x + dx, ease(q)), hatch.y + dy * 2 - Math.sin(q * Math.PI) * 34 - bounce, { sx: i === 1 ? -1 : 1 });
  });
  for (let i = 0; i < 4; i++) {
    const q = s.won - 2.3 - i * 0.18;
    if (q <= 0) continue;
    const turn = q * 1.1 + i * 1.5;
    const wide = 20 + Math.min(q, 2) * 22;
    const go = ease(clamp01(q / 0.7));
    w.put(`bird${i}`, 'friend', i % 2 ? 'blue' : 'red', s.t * 10 + i, lerp(hatch.x, s.lv.cage + 14 + Math.cos(turn) * wide, go), lerp(hatch.y, 50 + Math.sin(turn * 1.3 + i) * 14, go) + 14, { sx: Math.sin(turn) > 0 ? -1 : 1 });
  }
}
