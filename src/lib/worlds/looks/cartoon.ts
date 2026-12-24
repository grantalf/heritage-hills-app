/**
 * Midnight Matinee. A black-and-white cartoon where the trees, the moon and the
 * monsters all move on the beat. The four bulbs at the top count it, so nobody
 * needs to hear the music to play.
 */
import { FLOOR, type Across, type Plat } from '../core';
import { clamp01, lerp, Pen, spring, type SceneLayer, type View } from '../scene';
import { drawFlags, drawFoes, drawFx, drawHero, drawPicks, drawRescue, heroPose, seen, shake } from './across-look';

export const CARTOON_BACK = '#cfc6b0';
const TREES = ['a', 'c', 'b', 'c', 'a', 'b'];
const APART = 86;

export function cartoonScene(s: Across, v: View): SceneLayer[] {
  const [qx, qy] = shake(s, v);
  const calm = v.calm;
  /** Where we are in two beats, 0 to 8. */
  const step = (s.t % 1) * 8;
  const still = new Pen('cartoon');
  still.put('sky', 'sky', 'all', 0, 0, 0, { sx: v.w / 220 });
  const wink = s.phase === 'won' && s.won < 6.4;
  still.put('moon', 'moon', wink ? 'wink' : 'all', calm ? 0 : step % 4, v.w * 0.77, 36);

  const far = new Pen('cartoon');
  const f1 = calm ? 0 : s.cam * 0.16;
  far.strip('far', 'far', 'all', 0, 158, f1, f1 + v.w);
  far.box('fog', '#e2d9c6', f1 - 2, 0, v.w + 4, 200, 0.2);

  const mid = new Pen('cartoon');
  const f2 = calm ? 0 : s.cam * 0.46;
  for (let n = Math.floor((f2 - 60) / APART); n * APART < f2 + v.w + 60; n++) mid.put(`t${n}`, 'tree', TREES[((n % 6) + 6) % 6], calm ? 0 : step, n * APART + 20, 156, { sx: 0.86, sy: 0.86 });
  mid.box('fog', '#e2d9c6', f2 - 2, -60, v.w + 4, 270, 0.24);

  const w = new Pen('cartoon');
  w.strip('pit', 'pit', 'all', Math.floor(s.t / 2) % 2, FLOOR - 2, s.cam, s.cam + v.w);
  for (const p of s.plats) if (seen(s, p.x, p.w)) plat(s, p, w, calm ? 0 : step);
  drawFlags(s, w);
  drawRescue(s, w, { dance: 4 });
  gramoghoul(s, w);
  drawPicks(s, w);
  drawFoes(s, w, { step: () => step });
  s.shots.forEach((q, i) => w.put(`q${i}`, 'note', 'all', step / 2, q.x, q.y - 5 - Math.abs(Math.sin(s.t * 6.28)) * 6, { r: Math.sin(s.t * 9) * 0.12 }));
  const riding = s.hero.on >= 0 && s.plats[s.hero.on].kind === 'belt';
  drawHero(s, w, { hop: 0, pose: riding ? { anim: 'wheel', i: s.t * 14 } : heroPose(s, w, { idle: 4, cheer: 4, stride: 58 }) });
  drawFx(s, w);

  const near = new Pen('cartoon');
  const f3 = calm ? s.cam : s.cam * 1.3;
  near.strip('leaf', 'front', 'all', 0, v.h + 8, f3, f3 + v.w);
  const glass = new Pen('cartoon');
  glass.put('dark', 'dark', 'all', 0, 0, 0, { sx: v.w / 220 });
  for (let i = 0; i < 4; i++) glass.put(`b${i}`, 'bulb', s.beats % 4 === i ? 'on' : 'off', 0, v.w / 2 + (i - 1.5) * 13, 11, { sx: s.beats % 4 === i ? 1.25 - s.beatT * 0.3 : 1, sy: s.beats % 4 === i ? 1.25 - s.beatT * 0.3 : 1 });
  return [still.layer('still'), far.layer('far', -f1), mid.layer('mid', -f2, -s.camY * 0.3), w.layer('world', -s.cam + qx, -s.camY + qy), near.layer('near', -f3, -s.camY * 1.3), glass.layer('glass')];
}

function plat(s: Across, p: Plat, w: Pen, step: number): void {
  const k = `p${p.id}`;
  if (p.kind === 'ground') {
    const n = Math.round(p.w / 60);
    for (let i = 0; i < n; i++) w.put(`${k}_${i}`, 'ground', 'all', n === 1 ? 5 : i === 0 ? 0 : i === n - 1 ? 4 : 1 + ((p.id + i) % 3), p.x + i * 60, p.y);
  } else if (p.kind === 'beam') w.put(k, 'beam', p.w > 50 ? 'big' : 'small', step % 4, p.x, p.y, { sx: p.w > 64 ? p.w / 60 : 1 });
  else if (p.kind === 'spring') w.put(k, 'drum', 'all', p.k! < 0.3 ? 1 : p.k! < 0.8 ? 2 : 0, p.x + p.w / 2, p.y);
  else if (p.kind === 'beat') w.put(k, 'key', p.on ? 'on' : p.k! > 0 ? 'soon' : 'off', p.group ?? 0, p.x, p.y + (p.on ? 1.5 * clamp01(1 - s.beatT * 3) * (s.beats % 4 === 0 ? 1 : 0) : 0));
}

/** He breathes in, blows a row of notes, and runs out of breath. Then the record is yours to run on. */
function gramoghoul(s: Across, w: Pen): void {
  const b = s.boss;
  if (!b.awake || (b.gone && s.won > 0.4)) return;
  const riding = s.hero.on >= 0 && s.plats[s.hero.on].kind === 'belt';
  const put = (anim: string, i: number, z = 1, a = 1) => w.put('boss', 'boss', anim, i, b.x, FLOOR + 1, { sx: z, sy: z, a });
  if (b.gone) return put('full', s.won * 20, 1 + s.won, 1 - s.won / 0.4);
  if (b.mode === 'rise') return put('idle', s.t * 6, Math.max(0.05, spring(clamp01(b.t / 0.7))));
  if (b.mode === 'suck') return put('suck', s.t * 8);
  if (b.mode === 'blow') {
    put('blow', s.t * 10);
    return w.put('honk', 'honk', 'all', s.t * 9, b.x - 26, b.y - 88);
  }
  if (b.mode === 'tired') {
    if (!riding) return put('tired', s.t * 7);
    put(b.wound > 0.75 ? 'full' : 'ride', s.t * lerp(8, 20, b.wound));
    for (let i = 0; i < 4; i++) {
      const k = (s.t * 1.3 + i / 4) % 1;
      w.put(`n${i}`, 'note', 'all', i, b.x - 10 + Math.cos(i * 2.2) * (16 + k * 46), b.y - 96 - k * 40, { sx: 0.6, sy: 0.6, a: 1 - k });
    }
    return;
  }
  if (b.mode === 'ouch') return put(b.t < 0.35 ? 'full' : 'tired', s.t * 12);
  put('idle', s.t * 6);
}
