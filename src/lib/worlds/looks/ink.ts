/**
 * Wet Ink. The world is a pen drawing on paper until Dilly runs past it; then
 * color soaks in behind him. The Big Blot drinks the color, and it all bursts
 * back when the Blot goes.
 */
import { FLOOR, type Across, type Plat } from '../core';
import { clamp01, ease, Pen, spring, type SceneLayer, type View } from '../scene';
import { drawFlags, drawFoes, drawFx, drawHero, drawPicks, drawRescue, seen, shake } from './across-look';

export const INK_BACK = '#fffaf0';
const SLIDE = 0.3;
const TILE = 120;
const PIECES = 3;

export function inkScene(s: Across, v: View): SceneLayer[] {
  const slide = v.calm ? 0 : SLIDE;
  const [qx, qy] = shake(s, v);
  const wet = s.phase === 'boss' ? 1 - s.drain : 1;
  /* paper, then color soaking in, then the pen lines on top */
  const paper = new Pen('ink');
  paper.put('paper', 'paper', 'all', 0, 0, 0, { sx: v.w / 220 });
  const far = new Pen('ink');
  const from = s.cam * slide;
  // The wet edge sits where Dilly has been, on the bridge and in the hills alike.
  const front = s.phase === 'rescue' || s.phase === 'won' ? from + s.lv.cage - s.cam - 200 + ease(s.burst) * 700 : s.soak - s.cam + from;
  for (let n = Math.floor(from / TILE); n * TILE < from + v.w; n++) {
    const steps = ((front - n * TILE) / TILE + 0.43) / 0.25 - 1;
    const i = Math.min(7, Math.floor(steps));
    const tile = `t${((n % 4) + 4) % 4}`;
    if (i >= 0) far.put(`s${n}`, 'soak', tile, i, n * TILE, 0, { a: wet });
    if (i > -2 && i < 7) far.put(`n${n}`, 'soak', tile, Math.max(0, i + 1), n * TILE, 0, { a: (steps - Math.floor(steps)) * wet });
  }
  far.strip('l', 'lines', 'all', 0, 0, from, from + v.w);

  const w = new Pen('ink');
  const b = s.boss;
  /** How much color this spot holds: 0 is pen only, 1 is painted. */
  const color = (x: number): number => (s.phase === 'rescue' || s.phase === 'won' ? clamp01((ease(s.burst) * 420 - Math.abs(x - b.x)) / 60) : clamp01((s.soak - x) / 46) * (x > s.lv.arena.x - 60 ? wet : 1));
  const both = (k: string, sheet: string, i: number, x: number, y: number, mid: number, sx = 1) => {
    const c = color(mid);
    if (c < 0.98) w.put(k, sheet, 'pen', i, x, y, { sx });
    if (c > 0.02) w.put(`${k}c`, sheet, 'paint', i, x, y, { sx, a: c });
  };
  const steady = s.phase === 'play';
  for (const p of s.plats) if (seen(s, p.x, p.w)) plat(s, p, w, both, steady);
  for (const g of s.ghosts) {
    if (!seen(s, g.x0, g.x1 - g.x0)) continue;
    const set = `w${g.x1 - g.x0}`;
    if (g.k === 0) w.put(`gh${g.x0}`, 'ghost', set, 0, g.x0, g.y, { a: 0.55 + 0.35 * Math.sin(s.t * 4) });
    else w.once(`pt${g.x0}`, 'painted', set, g.k * 6, g.x0, g.y);
  }
  drawFlags(s, w);
  drawRescue(s, w);
  if (b.awake && !b.gone) blot(s, w, v);
  if (b.gone && s.won < 0.5) w.put('boss', 'boss', 'ouch', 0, b.x, FLOOR, { sx: 1 + s.won, sy: Math.max(0.05, 1 - s.won * 2.2), a: 1 - s.won * 2 });
  drawPicks(s, w);
  drawFoes(s, w);
  s.shots.forEach((q, i) => {
    if (q.warn > 0) w.put(`q${i}`, 'drop', 'warn', q.warn < 0.4 ? 1 : 0, q.x, 14);
    else w.put(`q${i}`, 'drop', 'drop', 0, q.x, q.y, { r: q.vx ? Math.atan2(q.vy, q.vx) - Math.PI / 2 : 0 });
  });
  drawHero(s, w);
  if (b.awake && !b.gone) arm(s, w);
  drawFx(s, w);

  const near = new Pen('ink');
  const go = v.calm ? 1 : 1.25;
  const c = color(s.cam + v.w / 2);
  if (c < 0.98) near.strip('g', 'front', 'pen', 0, v.h + 5, s.cam * go, s.cam * go + v.w);
  if (c > 0.02) near.strip('h', 'front', 'paint', 0, v.h + 5, s.cam * go, s.cam * go + v.w, { a: c });
  return [paper.layer('paper'), far.layer('far', -from, 0), w.layer('world', -s.cam + qx, -s.camY + qy), near.layer('near', -s.cam * go, -s.camY * 1.3)];
}

/** While he runs, the paint creeps along each piece of bridge in ragged steps. */
const STEPS = ['pen', 'q1', 'q2', 'q3', 'paint'];
function plat(s: Across, p: Plat, w: Pen, both: (k: string, sheet: string, i: number, x: number, y: number, mid: number, sx?: number) => void, steady: boolean): void {
  if (p.kind === 'ground') {
    const n = Math.round(p.w / 60);
    for (let i = 0; i < n; i++) {
      const x = p.x + i * 60;
      const f = n === 1 ? 5 : i === 0 ? 0 : i === n - 1 ? 4 : 1 + ((p.id + i) % PIECES);
      if (steady) w.put(`p${p.id}_${i}`, 'ground', STEPS[Math.round(clamp01((s.soak - x) / 80) * 4)], f, x, p.y);
      else both(`p${p.id}_${i}`, 'ground', f, x, p.y, x + 30);
    }
  } else if (p.kind === 'beam') both(`p${p.id}`, 'beam', p.w > 50 ? 0 : 1, p.x, p.y, p.x + p.w / 2, p.w > 64 ? p.w / 60 : 1);
  else if (p.kind === 'crumble' && !(p.gone > 0)) w.put(`p${p.id}`, 'crack', 'pen', p.shake > 0 ? 1 : 0, p.x + (p.shake > 0 ? Math.sin(p.shake * 50) : 0), p.y);
}

/** He puddles up, glares, opens wide to spit, and goes cross-eyed when painted. */
function blot(s: Across, w: Pen, v: View): void {
  const b = s.boss;
  const hits = Math.min(2, b.max - b.hp);
  const rise = b.mode === 'rise' ? spring(clamp01(b.t / 0.7)) : 1;
  const open = b.mode === 'spit' || (b.mode === 'rise' && b.t > 0.8) || b.mode === 'stuck';
  const breath = v.calm ? 0 : Math.sin(s.t * 4) * 0.02;
  const anim = b.mode === 'ouch' ? 'ouch' : `${open ? 'open' : 'idle'}${hits}`;
  w.put('boss', 'boss', anim, s.t * 3, b.x + (b.mode === 'ouch' ? Math.sin(b.t * 30) * 2 : 0), FLOOR, { sx: 1 - breath, sy: Math.max(0.06, rise) + breath });
}
/** The long arm: first only a mark on the ground, then the slam, then it is stuck. */
function arm(s: Across, w: Pen): void {
  const b = s.boss;
  if (b.mode === 'aim') w.put('mark', 'mark', 'all', b.t > 0.62 ? 1 : 0, b.aimX, FLOOR, { sx: 1 + Math.sin(s.t * 9) * 0.06 });
  const down = b.mode === 'aim' ? clamp01((b.t - 0.9) / 0.15) : b.mode === 'stuck' ? 1 : b.mode === 'ouch' ? 1 - clamp01(b.t / 0.25) : b.mode === 'idle' && b.t < 0.3 && b.n > 0 ? 1 - b.t / 0.3 : 0;
  if (down > 0) w.put('arm', 'arm', 'all', b.mode === 'stuck' ? s.t * 5 : 0, b.aimX + (b.mode === 'stuck' ? Math.sin(s.t * 22) * 1.6 : 0), FLOOR + 2 - (1 - down) * 170);
}
