/**
 * Paper Creek. A pop-up book with two pages, one behind the other, and paper
 * waves between them. The Fortune Teller is a folded toy on a paper spring.
 * Pull his tab three times and he unfolds: there was a heron inside.
 */
import { FLOOR, floorOf, type Across, type Layer, type Plat } from '../core';
import { clamp01, ease, lerp, Pen, spring, type SceneLayer, type View } from '../scene';
import { TELLER_TAB } from '../tricks';
import { drawFlags, drawFx, drawHero, heroPose, seen, shake } from './across-look';

export const PAPER_BACK = '#84c6d6';
/** Things on the far page look a little smaller. */
const FAR = 0.88;
const sizeOn = (layer: Layer): number => (layer ? FAR : 1);

export function paperScene(s: Across, v: View): SceneLayer[] {
  const calm = v.calm;
  const [qx, qy] = shake(s, v);
  const sway = (speed: number, by: number, off = 0) => (calm ? 0 : Math.sin(s.t * speed + off) * by);
  const still = new Pen('paper');
  still.put('sky', 'sky', 'all', 0, 0, 0, { sx: v.w / 220 });
  const slow = calm ? 0 : s.cam * 0.07;
  [36, 128, 250].forEach((x, i) => still.put(`cl${i}`, 'cloud', 'all', i, ((x - slow + 400) % 330) - 60, -16 + (i % 2) * 12, { r: sway(1.1, 0.05, i * 1.4) }));
  const hills = new Pen('paper');
  const f1 = calm ? 0 : s.cam * 0.16;
  hills.strip('h', 'hills', 'all', 0, 134, f1, f1 + v.w);
  const trees = new Pen('paper');
  const f2 = calm ? 0 : s.cam * 0.32;
  trees.strip('t', 'trees', 'all', 0, 136, f2, f2 + v.w);

  const w = new Pen('paper');
  const h = s.hero;
  const wave = (name: string, y: number, off: number) => {
    const x = sway(1.6, 5, off);
    for (let n = Math.floor((s.cam - x) / 240); n * 240 + x < s.cam + v.w; n++) w.put(`${name}${n}`, 'wave', name, 0, n * 240 + x, y + sway(2.1, 1.2, off));
  };
  const page = (layer: Layer) => {
    for (const p of s.plats) if (p.layer === layer && seen(s, p.x, p.w)) plat(p, w);
    s.tabs.forEach((t, i) => {
      if (t.layer === layer && seen(s, t.x)) tab(w, `tab${i}`, t.x + ease(t.k) * 14, floorOf(layer), sizeOn(layer), t.k === 0 && !calm ? 1 + Math.sin(s.t * 5) * 0.07 : 1);
    });
    s.picks.forEach((p, i) => {
      if (!p.got && p.layer === layer && seen(s, p.x)) w.put(`pick${i}`, 'pick', 'all', i, p.x, p.y + Math.sin(s.t * 3 + i) * 2.4, { r: calm ? 0 : (s.t * 1.6 + i) % 6.283, sx: sizeOn(layer), sy: sizeOn(layer) });
    });
    for (const f of s.foes) if (f.alive && f.layer === layer && seen(s, f.x)) w.put(`foe${f.id}`, 'foe', 'walk', f.t * 9, f.x, s.plats[f.plat].y, { sx: (f.dir > 0 ? -1 : 1) * sizeOn(layer), sy: sizeOn(layer) });
    s.shots.forEach((q, i) => {
      if (q.layer !== layer) return;
      if (q.warn > 0) w.put(`q${i}`, 'plane', 'warn', 0, s.cam + v.w - 13, q.y, { sx: 1 + Math.sin(s.t * 9) * 0.1, sy: 1 + Math.sin(s.t * 9) * 0.1 });
      else w.put(`q${i}`, 'plane', 'fly', 0, q.x, q.y + Math.sin(q.t * 5) * 2, { sx: sizeOn(layer), sy: sizeOn(layer), r: Math.sin(q.t * 5) * 0.08 });
    });
  };
  const b = s.boss;
  const bossFar = (b.mode === 'chomp' || b.mode === 'stuck') && b.aimLayer === 1;
  const hero = () => {
    const from: Layer = h.layer ? 0 : 1;
    const k = h.hop;
    const y = k > 0 ? lerp(floorOf(from), floorOf(h.layer), k) - Math.sin(k * Math.PI) * 38 : h.y;
    drawHero(s, w, { y, scale: k > 0 ? lerp(sizeOn(from), sizeOn(h.layer), k) : sizeOn(h.layer), r: k > 0 ? Math.sin(k * Math.PI) * -0.3 * h.face : 0, pose: k > 0 ? { anim: 'jump', i: 0 } : heroPose(s, w, { act: 0.4, cheer: 4, stride: 50 }) });
  };

  wave('back', 126, 0);
  if (b.mode === 'aim' && b.aimLayer === 1) danger(s, w, 1, calm);
  page(1);
  if (h.layer === 1 && h.hop <= 0) hero();
  if (bossFar) teller(s, w);
  wave('front', 146, 1.7);
  if (!bossFar && b.awake && !b.gone) teller(s, w);
  page(0);
  drawFlags(s, w);
  if (b.mode === 'aim' && b.aimLayer === 0) danger(s, w, 0, calm);
  if (b.mode === 'stuck') tab(w, 'btab', b.x - TELLER_TAB, FLOOR, 1.15, calm ? 1 : 1 + Math.sin(s.t * 7) * 0.09);
  if (h.layer === 0 || h.hop > 0) hero();
  if (b.gone) heron(s, w, calm);
  drawFx(s, w);

  const near = new Pen('paper');
  const f3 = calm ? s.cam : s.cam * 1.25;
  near.strip('g', 'grass', 'all', 0, v.h + 10, f3, f3 + v.w);
  return [still.layer('still'), hills.layer('hills', -f1, -s.camY * 0.12), trees.layer('trees', -f2, -s.camY * 0.25), w.layer('world', -s.cam + qx, -s.camY + qy), near.layer('near', -f3, -s.camY * 1.25)];
}

function tab(w: Pen, k: string, x: number, y: number, size: number, beat: number): void {
  w.put(k, 'tab', 'all', 0, x, y + 3, { sx: size * beat, sy: size * beat });
}

function plat(p: Plat, w: Pen): void {
  const id = `p${p.id}`;
  if (p.kind === 'ground') {
    const n = Math.round(p.w / 60);
    for (let i = 0; i < n; i++) w.put(`${id}_${i}`, 'bank', p.layer ? 'far' : 'near', n === 1 ? 5 : i === 0 ? 0 : i === n - 1 ? 4 : 1 + ((p.id + i) % 3), p.x + i * 60, p.y);
    return;
  }
  /* folded flat: only a dotted line where it will stand */
  const k = p.kind === 'popup' ? (p.k ?? 0) : 1;
  if (k <= 0) return w.put(id, 'fold', 'all', 0, p.x, FLOOR - 1, { sx: p.w / 120 });
  const up = spring(k);
  const y = lerp(FLOOR, p.y, up);
  const wide = p.w > 90;
  /* a paper spring holds up the tall ones */
  const deep = FLOOR - y - 20;
  if (!wide && deep > 4) for (let i = 0, n = Math.ceil((FLOOR - p.y - 20) / 8); i < n; i++) w.put(`${id}s${i}`, 'neck', 'all', i, p.x + p.w / 2, y + 22 + (deep / n) * (i + 0.5), { sx: 1.05 });
  w.put(id, wide ? 'pop120' : 'pop60', 'all', p.id, p.x, y, { sx: wide ? p.w / 120 : p.w / 60, sy: Math.max(0.05, up) });
}

/** Red paper teeth along the page he is about to bite. */
function danger(s: Across, w: Pen, layer: Layer, calm: boolean): void {
  const { arena } = s.lv;
  w.put('danger', 'danger', 'all', 0, arena.x + 4, floorOf(layer) + 2, { sx: (s.boss.x - arena.x) / 240, sy: calm ? 1 : 0.9 + Math.sin(s.t * 12) * 0.25, a: 0.95 });
}

function teller(s: Across, w: Pen): void {
  const b = s.boss;
  const { arena } = s.lv;
  const rest = { x: b.x + 2, y: s.hero.layer ? 74 : 88 };
  let { x, y } = rest;
  let anim = 'idle';
  let i = s.t * 6;
  let r = 0;
  let z = 1;
  const bite = floorOf(b.aimLayer) - 34;
  if (b.mode === 'rise') y = lerp(250, rest.y, spring(clamp01(b.t / 1)));
  else if (b.mode === 'look') y += Math.sin(s.t * 3) * 4;
  else if (b.mode === 'aim') {
    const k = ease(clamp01(b.t / 0.4));
    x += 12 * k;
    y = lerp(y, 66, k);
    anim = 'open';
    r = Math.sin(b.t * 34) * 0.03 * k + 0.12 * k;
  } else if (b.mode === 'chomp') {
    const k = b.t / 0.42;
    x = k < 0.5 ? lerp(b.x + 14, arena.x + 40, ease(k * 2)) : lerp(arena.x + 40, b.x - 20, ease(k * 2 - 1));
    y = lerp(66, bite, clamp01(k * 3));
    z = sizeOn(b.aimLayer);
    anim = k < 0.55 ? 'open' : 'stuck';
    r = -0.18;
  } else if (b.mode === 'stuck') {
    x = b.x - 20 + Math.sin(s.t * 26) * 1.6;
    y = bite;
    z = sizeOn(b.aimLayer);
    anim = 'stuck';
    i = s.t * 4;
  } else if (b.mode === 'ouch') {
    const k = ease(clamp01(b.t / 0.6));
    x = lerp(b.x - 20, rest.x, k);
    y = lerp(bite, rest.y, k) - Math.sin(k * Math.PI) * 20;
    r = Math.sin(b.t * 20) * 0.25 * (1 - k * 0.6);
    anim = 'ouch';
  }
  const n = 8;
  for (let j = 0; j < n; j++) {
    const k = (j + 0.5) / n;
    w.put(`neck${j}`, 'neck', 'all', j, lerp(b.x + 10, x, k), lerp(202, y + 30, k), { sx: 0.9 });
  }
  w.put('boss', 'boss', anim, i, x, y, { r, sx: z, sy: z });
}

/** He opens out flat, folds up again as something better, and flies. */
function heron(s: Across, w: Pen, calm: boolean): void {
  const x = s.boss.x - 4;
  const y = 82;
  const t = s.won;
  if (t < 0.35) return w.put('boss', 'boss', 'ouch', 0, x, y, { sx: Math.cos((t / 0.35) * 1.57), r: t });
  if (t < 1.7) {
    const k = clamp01((t - 0.35) / 0.25) * (1 - clamp01((t - 1.5) / 0.2));
    return w.put('boss', 'boss', 'flat', 0, x, y, { sx: Math.max(0.03, Math.sin(k * 1.57)), r: 0.78 + Math.sin(t * 5) * 0.05 });
  }
  const born = spring(clamp01((t - 1.7) / 0.35));
  const k = Math.max(0, t - 2.1);
  const turn = calm ? 0 : k * 0.95;
  const wide = 34;
  w.put('friend', 'friend', 'fly', s.t * (calm ? 3 : 7), x - wide + Math.cos(turn) * wide, y - Math.sin(turn) * 22 - Math.min(k * 8, 14), { sx: (Math.sin(turn) > 0 ? -1 : 1) * Math.max(0.05, born) * 0.94, sy: 0.94, r: Math.sin(s.t * 3) * 0.04 });
  for (let i = 0; i < 4; i++) {
    const q = t - 1.9 - i * 0.16;
    if (q > 0) w.put(`fly${i}`, 'fly', 'all', s.t * 11 + i, x - 18 - i * 26 + Math.sin(q * 2 + i) * 13, y + 22 - Math.min(q, 3) * 15 + Math.sin(q * 3 + i * 2) * 7, { r: Math.sin(q * 2 + i) * 0.4 });
  }
}
