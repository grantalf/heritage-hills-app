/**
 * The Quilting Bee, drawn: a picnic quilt on Lookout Hill at night. The critters
 * are needle felt, the tangles are yarn, the moon is a button. Everything moves
 * twelve pictures a second, the way puppet films do, while the places they move
 * to are smooth.
 */
import { clamp01, ease, lerp, Pen, spring, type SceneLayer, type View } from '../scene';
import { CARD_Y, cardMiddle, newHand } from '../session';
import { canPay, HAT_AT, HELP, HELPERS, isReady, mostHp, PARTS, patchAt, QUILT_FX, ROWS, SCARF_AT, snarlLife, STRIPS, TANGLES, canDouble, type HelperId, type Patch, type QuiltState, type Tangle } from '../quilt';

export const QUILT_BACK = '#171d45';
/** One square of the quilt, in game units, and where the first one starts. */
const CELL = 36;
const LEFT = 10;
const EDGE = 8;
/** The quilt with its border, and the tray under it. */
export const QUILT_H = 240;
export const TRAY_H = 52;
/** Pictures a second. */
const FPS = 12;
/** Critters are drawn a little smaller than they were made, so one fits on a square. */
const SIZE = 0.92;
/** How big each critter is on its card. */
const ON_CARD: Record<HelperId, number> = { cotton: 0.55, buzz: 0.5, turtle: 0.6, possum: 0.46, ollie: 0.58, dilly: 0.55 };
/** The pocket where buttons go. */
const POCKET = { x: 15.5, y: 262 };

export const quiltX = (x: number): number => LEFT + x * CELL;
/** Where a spot on the quilt is on the screen. `top` is where the quilt starts. */
export const quiltY = (y: number, top: number): number => top + EDGE + y * CELL;
export const quiltTop = (h: number): number => h - QUILT_H - TRAY_H;
/** And back: from the screen to squares. */
export const toQuilt = (x: number, y: number, h: number): [number, number] => [(x - LEFT) / CELL, (y - quiltTop(h) - EDGE) / CELL];

type Drawn = { y: number; draw: () => void };

export function quiltScene(s: QuiltState, v: View): SceneLayer[] {
  const calm = v.calm;
  const top = quiltTop(v.h);
  const hand = v.hand ?? newHand();
  const X = quiltX;
  const Y = (y: number) => quiltY(y, top);
  const feet = (r: number) => Y(r) + 30.5;
  const film = Math.floor(s.t * FPS);
  const over = s.phase === 'rescue' || s.phase === 'won';
  /** 0 at night, 1 in the morning. */
  const day = over ? ease(clamp01((s.won - 0.5) / 2.6)) : 0;
  const jolt = !calm && s.shake && s.shake.t < 0.35 ? (1 - s.shake.t / 0.35) * 3 : 0;

  const sky = new Pen('quilt');
  sky.put('sky', 'sky', 'all', 0, 0, top + 24, { sx: 1.01 });
  sky.put('dawn', 'dawn', 'all', 0, 0, top + 24, { sx: 1.01, a: day });
  // The moon rises on the right and crosses the sky as the night goes by, so you can see how far you are.
  const night = nightOf(s);
  const moonX = lerp(178, 24, night);
  const moonY = Math.max(17, top * (0.5 - Math.sin(night * 3.14) * 0.16)) + day * 80;
  const moon = clamp01((top - 40) / 40) * 0.5 + 1.9;
  sky.put('moonglow', 'halo', 'moon', 0, moonX, moonY, { sx: 0.8, sy: 0.8, a: 1 - day });
  sky.put('moon', 'coin', 'c4', 0, moonX, moonY + 6.5 * moon, { sx: moon, sy: moon });
  if (day > 0.02) {
    const y = top + 26 - spring(clamp01((s.won - 1.1) / 1.8)) * 44;
    sky.put('sunglow', 'halo', 'sun', 0, 174, y, { sx: 1.7 + (calm ? 0 : Math.sin(s.t * 1.6) * 0.05), sy: 1.7, a: day });
    sky.put('sun', 'coin', 'c2', 0, 174, y + 14, { sx: 2.2, sy: 2.2 });
  }
  sky.put('far', 'far', 'all', 0, -16, top + 14);
  sky.put('near', 'near', 'all', 0, -22, top + 27);
  // Fireflies over the hill.
  if (day < 0.9) for (let i = 0; i < 6; i++) {
    const t = calm ? i * 2.1 : s.t * 0.5 + i * 2.1;
    const glow = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.3);
    sky.put(`fly${i}`, 'halo', 'sun', 0, ((i * 37 + 20 + Math.sin(t * 0.7) * 16) % 196) + 2, top - 6 - (i % 3) * 7 + Math.sin(t * 1.1 + i) * 4, { sx: 0.085, sy: 0.085, a: glow * (1 - day) });
  }

  const w = new Pen('quilt');
  w.put('quilt', 'quilt', 'all', 0, 0, top);
  if (s.phase === 'play') tapeMeasure(s, w, top);
  for (const z of s.zips) if (z.run < 0) zipper(s, w, z.c, z.ready, top, calm);

  /* what can be sewn where */
  const card = hand.card;
  if (card && !over) {
    const glow = calm ? 0.8 : 0.66 + Math.sin(s.t * 4) * 0.2;
    const [hc, hr] = [Math.floor(hand.x), Math.floor(hand.y)];
    for (let c = 0; c < STRIPS; c++) for (let r = 0; r < ROWS; r++) {
      const there = patchAt(s, c, r);
      if (there && !canDouble(there, card)) continue;
      const here = c === hc && r === hr;
      w.box(`lit${c}_${r}`, there ? '#ffcf3f' : '#fff4bf', X(c) + 1.6, Y(r) + 0.6, CELL - 3.2, CELL - 1.2, here ? 0.62 : glow * 0.4);
      if (here) w.put('here', 'ring', there ? 'gold' : 'free', 0, X(c + 0.5), Y(r + 0.5), { sx: 1.06, sy: 1.06 });
    }
  }

  const all: Drawn[] = [];
  /** A wave runs through the quilt when Dilly lands. */
  const lift = (x: number, y: number): number => {
    if (!s.shake || calm) return 0;
    const d = Math.hypot(x - s.shake.x, y - s.shake.y) - s.shake.t * 6.5;
    return d > -0.8 && d < 0.8 ? -Math.cos((d / 0.8) * 1.57) * 9 : 0;
  };
  for (const p of s.patches) all.push({ y: feet(p.r), draw: () => patch(s, w, p, X(p.c + 0.5), feet(p.r) + lift(p.c + 0.5, p.r + 0.8), calm, over) });
  for (const g of s.tangles) if (g.y < 90) all.push({ y: Y(g.y) - 4, draw: () => tangle(s, w, g, X(g.c + 0.5), Y(g.y) - 4 + lift(g.c + 0.5, g.y), calm) });
  all.sort((a, b) => a.y - b.y);
  for (const p of s.patches) if (p.lv === 2) w.put(`gold${p.id}`, 'ring', 'gold', 0, X(p.c + 0.5), Y(p.r + 0.5) + 2, { sx: 1.05, sy: 0.98 });
  if (over) curls(s, w, X, Y, true);
  neighbors(s, w, X, Y);
  for (const d of all) d.draw();
  for (const z of s.zips) if (z.run >= 0) running(s, w, z.c, z.run, top);
  for (const f of s.flicks) {
    w.put(`f${f.id}`, 'coin', `c${f.k}`, s.t * 14 + f.id, X(f.c + 0.5), Y(f.y) + 4, { sx: 0.66, sy: 0.66 });
    if (f.cozy) w.put(`fz${f.id}`, 'zed', 'all', 0, X(f.c + 0.5) + 6, Y(f.y) + 5, { sx: 0.4, sy: 0.4 });
  }
  if (s.phase === 'boss' || over) snarl(s, w, X, Y, film, calm);
  if (s.lasso) lasso(s, w, X, Y, feet, film);
  loose(s, w, X, Y, top, calm);
  effects(s, w, X, Y, feet, film);
  if (over) morning(s, w, X, Y, film, calm);

  const shade = new Pen('quilt');
  shade.box('night', '#1b2058', 0, top, v.w, QUILT_H, 0.12 * (1 - day));
  shade.box('warm', '#ffc27a', 0, 0, v.w, v.h, 0.1 * day);

  const table = new Pen('quilt');
  tray(s, table, top, hand.card, hand.held, film, calm, over);

  const front = new Pen('quilt');
  if (hand.held && card) critter(front, 'held', card, X(hand.x), Y(hand.y) + 12, film, 0.95, { a: 0.92 });
  pointer(s, front, v, X, Y, hand, calm);
  const wx = jolt * Math.sin(s.t * 60);
  return [sky.layer('sky'), w.layer('quilt', wx, jolt * Math.cos(s.t * 47)), shade.layer('shade'), table.layer('table'), front.layer('front')];
}

/** How much of the night has gone by: a quarter for each part, and a quarter for the Big Snarl. */
export function nightOf(s: QuiltState): number {
  const done = s.phase === 'play' ? clamp01(s.clock / lastWave(s)) : s.phase === 'boss' ? (s.boss.max - s.boss.hp) / s.boss.max : 1;
  return clamp01((Math.min(3, s.part) + done) / 4);
}
const lastWave = (s: QuiltState): number => {
  const p = PARTS[Math.min(s.part, PARTS.length - 1)];
  return Math.max(...(s.gentle ? p.come : [...p.come, ...p.more]).map((q) => q[0])) + 8;
};

/** A critter at rest, for cards and for the one under your finger. */
function critter(w: Pen, k: string, who: HelperId, x: number, y: number, film: number, size: number, o: { a?: number; r?: number } = {}): void {
  w.put(k, who, who === 'possum' ? 'nap' : who === 'turtle' ? 'idle0' : 'idle', film, x, y, { sx: size, sy: size, ...o });
}

/* ---------- on the quilt ---------- */
function tapeMeasure(s: QuiltState, w: Pen, top: number): void {
  const p = PARTS[s.part];
  const last = lastWave(s);
  const at = (t: number) => 13 + clamp01(t / last) * 174;
  w.put('tape', 'tape', 'all', 0, 100, top + 1);
  w.put('bunch', 'pin', 'all', 0, at(p.bunch), top + 2, { sx: 0.7, sy: 0.7, a: 0.9 });
  w.put('pin', 'star', 'spin', 0, at(Math.max(0, s.clock)), top + 6, { sx: 0.72, sy: 0.72 });
}

function zipper(s: QuiltState, w: Pen, c: number, ready: boolean, top: number, calm: boolean): void {
  const x = quiltX(c + 0.5);
  const y = quiltY(ROWS, top) + 3;
  if (!ready) return w.put(`zip${c}`, 'scar', 'all', 0, x, y + 1);
  // It rattles when somebody comes close.
  const near = s.tangles.some((g) => g.c === c && g.y > ROWS - 1.7 && g.y < 90);
  w.put(`zip${c}`, 'zipper', 'hang', near ? s.t * 16 : calm ? 0 : s.t * 2.4 + c * 1.7, x, y, { sx: 0.86, sy: 0.86 });
}
function running(s: QuiltState, w: Pen, c: number, k: number, top: number): void {
  const x = quiltX(c + 0.5);
  const from = quiltY(ROWS, top) + 4;
  const y = from - k * (ROWS * CELL + 16);
  const a = clamp01((1 - k) / 0.12);
  for (let i = 0; from - i * 12 > y; i++) w.put(`teeth${c}_${i}`, 'teeth', 'all', 0, x, from - i * 12, { sy: 1.05, a });
  w.put(`zip${c}`, 'zipper', 'run', s.t * 14, x, y, { a });
}

/** Everyone moves twelve pictures a second, but not all in the same instant. That looks livelier, and gives a phone less to do at once. */
const filmOf = (s: QuiltState, id: number, fps = FPS): number => Math.floor(s.t * fps + (id % 7) / 7);

function patch(s: QuiltState, w: Pen, p: Patch, x: number, y: number, calm: boolean, over: boolean): void {
  const film = filmOf(s, p.id);
  const id = `p${p.id}`;
  const mid = y - 12.5;
  const born = clamp01(p.t / 0.4);
  if (p.t < 0.9) {
    // The needle runs around once, and the critter is sewn on.
    w.once(`${id}ring`, 'ring', 'sew', born * 6, x, mid, { a: clamp01((0.9 - p.t) / 0.3) });
    if (born < 1) {
      const a = -1.57 + born * 6.28;
      w.put(`${id}needle`, 'needle', 'all', 0, x + Math.cos(a) * 14, mid + Math.sin(a) * 14, { r: Math.sin(a * 2) * 0.3 });
    }
  }
  const pop = born < 1 ? 0.5 + spring(born) * 0.5 : 1;
  // Stitches come loose as somebody pulls, so it leans.
  const worn = 1 - p.hp / mostHp(p);
  const tug = p.hurt > 0 && !calm ? Math.sin(s.t * 38 + p.id) * 1.3 : 0;
  const lean = p.kind === 'turtle' ? 0 : worn * 0.2 * (p.id % 2 ? 1 : -1);
  // Petunia lies down, so she takes up more room than the others.
  const z = SIZE * (p.lv === 2 ? 1.06 : 1) * (p.kind === 'possum' && p.act >= 0.75 ? 0.82 : 1);
  const o = { sx: z * (1 + (1 - pop) * 0.3), sy: z * pop, r: lean };
  const put = (anim: string, i: number, dy = 0) => w.once(id, p.kind, anim, i, x + tug, y - (1 - born) * 22 - dy, o);
  const turn = (anim: string, i = film + p.id * 3) => w.put(id, p.kind, anim, i, x + tug, y - (1 - born) * 22, o);
  if (over) {
    // Everyone hops, each in their own time.
    const hop = calm ? 0 : Math.abs(Math.sin(s.t * 5 + p.id)) * 7 * clamp01((s.won - 0.6) * 2);
    if (p.kind === 'possum') return s.won > 0.8 ? put('boo', 2 + (film % 2), hop) : turn('nap');
    if (p.kind === 'ollie' && film % 14 < 5) return put('hoot', 2, hop);
    return w.put(id, p.kind, p.kind === 'turtle' ? `idle${wear(p)}` : 'idle', film + p.id * 3, x, y - hop, o);
  }
  switch (p.kind) {
    case 'cotton': {
      if (p.act < 0.3) return put('snap', (p.act / 0.3) * 4);
      const seen = s.tangles.some((g) => g.c === p.c && g.y > -0.3 && g.y < p.r + 0.5) || (s.phase === 'boss' && s.boss.mode === 'roll' && Math.abs(s.boss.x - (p.c + 0.5)) < 1.45);
      if (seen && p.wait < 0.6 && p.t > 0.5) return w.once(id, 'cotton', 'load', ((s.ids + 1) % 4) * 3 + Math.min(2, Math.floor((1 - p.wait / 0.6) * 3)), x + tug, y, o);
      return turn('idle');
    }
    case 'buzz':
      return p.act < 0.5 ? put('give', p.act * 10) : turn('idle');
    case 'turtle':
      return p.hurt > 0 && film % 10 > 5 ? put(`duck${wear(p)}`, 1) : turn(`idle${wear(p)}`, Math.floor(film / 2) + p.id);
    case 'possum': {
      if (p.act < 0.75) return put('boo', p.act * 9, Math.sin(clamp01(p.act / 0.5) * 3.14) * 9);
      if (p.wait > 0 && p.t > 0.6) zeds(w, id, s.t, x - 10, y - 16, calm);
      return p.wait <= 0 && film % 40 > 33 ? put('peek', film % 4) : turn('nap');
    }
    case 'ollie':
      return p.act < 0.6 ? put('hoot', p.act * 10) : turn('idle');
    case 'dilly': {
      if (p.act > 1) return turn('idle');
      const k = clamp01(p.act / 0.55);
      return put('jump', k < 0.2 ? 0 : 1, Math.sin(k * 3.14) * 46);
    }
  }
}
const wear = (p: Patch): number => (p.hp > mostHp(p) * 0.66 ? 0 : p.hp > mostHp(p) * 0.33 ? 1 : 2);

/** Sleep, floating up. */
function zeds(w: Pen, id: string, t: number, x: number, y: number, calm: boolean): void {
  for (let i = 0; i < 2; i++) {
    const k = calm ? 0.35 + i * 0.3 : (t * 0.6 + i * 0.5) % 1;
    w.put(`${id}z${i}`, 'zed', 'all', 0, x + k * 9, y - k * 15, { sx: 0.4 + k * 0.4, sy: 0.4 + k * 0.4, a: Math.sin(k * 3.14) });
  }
}

/** Gold thread between two neighbors when one helps the other. */
function neighbors(s: QuiltState, w: Pen, X: (x: number) => number, Y: (y: number) => number): void {
  for (const p of s.patches) for (const [dc, dr] of [[1, 0], [0, 1]]) {
    const q = patchAt(s, p.c + dc, p.r + dr);
    if (!q || !(helps(p.kind, q.kind) || helps(q.kind, p.kind))) continue;
    w.put(`link${p.id}_${q.id}`, 'link', 'all', 0, X(p.c + 0.5 + dc / 2), Y(p.r + 0.5 + dr / 2) + (dr ? 4 : 13), { r: dr ? 1.57 : 0, sx: 0.8, sy: 0.9 });
  }
}
const helps = (from: HelperId, to: HelperId): boolean => (from === 'buzz' && (to === 'cotton' || to === 'ollie' || to === 'possum')) || (from === 'turtle' && to !== 'turtle' && to !== 'dilly') || (from === 'ollie' && to === 'cotton');

function tangle(s: QuiltState, w: Pen, g: Tangle, x: number, y: number, calm: boolean): void {
  const film = filmOf(s, g.id);
  const id = `g${g.id}`;
  const left = clamp01(g.hp / g.most);
  const dress = g.kind !== 'bundle' ? '' : left > HAT_AT ? '2' : left > SCARF_AT ? '1' : '0';
  // More yarn makes a bigger ball, and it gets thinner as the yarn comes off.
  const z = SIZE * (0.78 + 0.22 * clamp01(g.hp / TANGLES[g.kind].hp) + Math.min(0.42, 0.09 * Math.max(0, g.hp / TANGLES[g.kind].hp - 1)));
  const hit = g.hurt > 0.14;
  const o = { sx: z * (hit ? 1.08 : 1), sy: z * (hit ? 0.92 : 1), r: 0 };
  if (g.vault > 0) {
    const k = clamp01(g.vault);
    return w.once(id, 'snag', 'vault', k * 5, x, y - Math.sin(k * 3.14) * 34, { ...o, r: (k - 0.5) * 0.7 });
  }
  if (g.back > 0 || hit) return w.put(id, g.kind, `ouch${dress}`, 0, x + (calm ? 0 : Math.sin(s.t * 44) * 0.8), y, o);
  if (g.sleepy > 0) {
    zeds(w, id, s.t + g.id * 0.3, x + 6, y - 22, calm);
    return w.put(id, g.kind, `doze${dress}`, s.t * 4 + g.id, x, y, o);
  }
  if (g.on >= 0) o.r = calm ? 0 : Math.sin(s.t * 13 + g.id) * 0.1;
  const speed = g.on >= 0 ? FPS * 1.3 : FPS * Math.min(1.5, g.pace / 0.21);
  w.put(id, g.kind, `walk${dress}`, filmOf(s, g.id, speed) + g.id * 3, x, y + (g.on >= 0 && !calm ? Math.abs(Math.sin(s.t * 13)) * 1.5 : 0), o);
  if (g.on >= 0 && film % 5 === g.id % 5) w.put(`${id}t`, 'tuft', 'all', 2, x, y + 6, { sx: 0.5, sy: 0.5, a: 0.8 });
}

/** Buttons and stars: they float down, wait, and hop into the pocket. */
function loose(s: QuiltState, w: Pen, X: (x: number) => number, Y: (y: number) => number, top: number, calm: boolean): void {
  for (const b of s.loose) {
    const id = `b${b.id}`;
    const sheet = b.star ? 'star' : 'coin';
    const anim = b.star ? 'spin' : `c${b.id % 4}`;
    const x = X(b.x);
    const y = Y(b.y) + 6.5;
    if (b.got) {
      const k = clamp01(b.got / 0.45);
      const [tx, ty] = b.star ? [178, 8] : [POCKET.x, top + POCKET.y - 8];
      w.put(id, sheet, anim, s.t * 16, lerp(x, tx, ease(k)), lerp(y, ty, ease(k)) - Math.sin(k * 3.14) * 22, { sx: 1.1 - k * 0.4, sy: 1.1 - k * 0.4 });
      continue;
    }
    const down = b.y >= b.to;
    const beat = calm || !down ? 0 : Math.max(0, Math.sin(b.t * 5)) * 0.1;
    if (down) w.put(`${id}g`, 'halo', 'moon', 0, x, y - 6, { sx: 0.34 + beat, sy: 0.34 + beat, a: 0.95 });
    w.put(id, sheet, anim, down ? 0 : s.t * 9 + b.id, x, y - beat * 26, { sx: 1.02 + beat, sy: 1.02 + beat, r: down ? 0 : Math.sin(b.t * 4) * 0.3 });
    if (down && Math.floor(b.t * 1.4) % 2 === 0) w.once(`${id}s`, 'spark', 'all', ((b.t * 1.4) % 1) * 5, x + 4, y - 10, { sx: 0.8, sy: 0.8 });
  }
}

/* ---------- the Big Snarl ---------- */
function snarl(s: QuiltState, w: Pen, X: (x: number) => number, Y: (y: number) => number, film: number, calm: boolean): void {
  const b = s.boss;
  const x = X(b.x);
  const y = Y(b.y);
  if (b.mode === 'undone') {
    // It spins, comes apart, and gets smaller and smaller.
    if (s.won > 1.5) return;
    const k = clamp01(s.won / 1.5);
    const z = 1.02 * (1 - ease(k) * 0.72);
    w.put('snarl', 'snarl', 'ouch', film, x + (calm ? 0 : Math.sin(s.t * 26) * 3 * (1 - k)), y - 30 * (1 - z), { sx: z * (calm ? 1 : Math.cos(s.won * 9) > 0 ? 1 : -1), sy: z, a: clamp01((1.5 - s.won) / 0.2) });
    return;
  }
  const full = snarlLife(s, b.max - b.hp);
  const z = 0.9 + 0.12 * clamp01(b.life / full);
  if (b.mode === 'dizzy') {
    w.put('snarl', 'snarl', b.t < 0.5 ? 'ouch' : 'dizzy', b.t < 0.5 ? film : film / 2, x, y - Math.sin(clamp01(b.t / 0.5) * 3.14) * 14, { sx: 0.96, sy: 0.96, r: calm ? 0 : Math.sin(s.t * 3) * 0.07 });
    for (let i = 0; i < 3; i++) {
      const a = s.t * (calm ? 0.6 : 3) + i * 2.09;
      w.put(`dizzy${i}`, 'star', 'spin', film / 2 + i, x + Math.cos(a) * 32, y - 78 + Math.sin(a) * 7, { sx: 0.8, sy: 0.8 });
    }
    return;
  }
  const shake = b.hurt > 0 && !calm ? Math.sin(s.t * 46) * 1.4 : 0;
  w.put('snarl', 'snarl', b.cough > 0 ? 'yell' : 'idle', b.cough > 0 ? (0.6 - b.cough) * 7 : film / 1.5, x + shake, y, { sx: z * (b.cough > 0 ? 1.04 : 1), sy: z * (b.cough > 0 ? 0.97 : 1), r: calm ? 0 : Math.sin(s.t * 1.8) * 0.05 });
}
function lasso(s: QuiltState, w: Pen, X: (x: number) => number, Y: (y: number) => number, feet: (r: number) => number, film: number): void {
  const l = s.lasso!;
  const x = X(l.c + 0.5);
  const y = feet(l.r) - 1;
  const late = clamp01(l.t / (s.gentle ? 5.5 : 4));
  const drop = 1 - clamp01(l.t / 0.3);
  // The yarn goes all the way up to the Snarl.
  const [tx, ty] = [X(s.boss.x), Y(s.boss.y) - 24];
  const [fx, fy] = [x, y - 22 - drop * 30];
  const far = Math.hypot(tx - fx, ty - fy);
  const n = Math.max(1, Math.ceil(far / 10));
  const r = Math.atan2(tx - fx, -(ty - fy));
  for (let i = 0; i < n; i++) w.put(`cord${i}`, 'cord', 'all', 0, lerp(fx, tx, (i + 0.5) / n), lerp(fy, ty, (i + 0.5) / n), { r, sy: Math.max(1, far / n / 10) });
  w.put('lasso', 'lasso', `k${Math.max(1, l.knots)}`, film / (late > 0.6 ? 1 : 3), x, y - drop * 30, { sx: 1.02 - late * 0.12, sy: 1.02 });
}

/* ---------- puffs and sparkles ---------- */
function effects(s: QuiltState, w: Pen, X: (x: number) => number, Y: (y: number) => number, feet: (r: number) => number, film: number): void {
  for (const f of s.fx) {
    const k = f.t / QUILT_FX;
    const id = `x${f.id}`;
    const x = X(f.x);
    const y = Y(f.y);
    if (f.kind === 'undone') w.once(id, 'curl', `y${f.n}`, k * 5.4, x, y + 8, { a: clamp01((1 - k) / 0.25), sx: 0.92 + k * 0.1, sy: 0.92 });
    else if (f.kind === 'hit') {
      const side = f.id % 2 ? 1 : -1;
      if (k < 0.5) w.once(id, 'tuft', 'all', k * 8, x, y, { sx: 0.6, sy: 0.6 });
      w.put(`${id}c`, 'coin', `c${f.n}`, f.t * 20, x + side * (4 + k * 22), y - 20 * k + 46 * k * k, { sx: 0.6, sy: 0.6, a: clamp01((1 - k) / 0.4) });
    } else if (f.kind === 'sew') {
      for (let i = 0; i < 4; i++) w.once(`${id}s${i}`, 'spark', 'all', k * 5 - i * 0.5, x + Math.cos(i * 1.57 + 0.8) * 17, y + Math.sin(i * 1.57 + 0.8) * 17, { sx: f.n ? 1.5 : 1, sy: f.n ? 1.5 : 1, a: k * 5 > i * 0.5 ? 1 : 0 });
    } else if (f.kind === 'heart') w.put(id, 'heart', 'all', 0, x + Math.sin(k * 7) * 2, y - k * 24, { sx: 0.7 + k * 0.4, sy: 0.7 + k * 0.4, a: clamp01((1 - k) / 0.4) });
    else if (f.kind === 'hoot') w.put(id, 'halo', 'hoot', 0, x, y + 6, { sx: 0.3 + k * 2, sy: 0.24 + k * 1.6, a: clamp01((1 - k) / 0.7) });
    else if (f.kind === 'puff') w.once(id, 'tuft', 'all', k * 4, x, y, { sx: 1.7, sy: 1.5, a: clamp01((1 - k) / 0.4) });
    else if (f.kind === 'spark') w.once(id, 'spark', 'all', k * 5, x, y, { sx: 1.8, sy: 1.8 });
    else if (f.kind === 'bye') {
      const who = HELPERS[f.n];
      if (who === 'dilly') {
        // He lands flat, then walks off proudly.
        const land = f.t < 0.3;
        w.once(id, 'dilly', land ? 'land' : 'cheer', land ? f.t * 10 : film % 8, x, feet(Math.floor(f.y)), { a: clamp01((1 - k) / 0.4), sx: SIZE, sy: SIZE });
      } else critter(w, id, who, x + Math.sin(k * 5) * 5, feet(Math.floor(f.y)) - k * 40, film, SIZE * (1 - k * 0.4), { a: clamp01((1 - k) / 0.5), r: k * 1.6 * (f.id % 2 ? 1 : -1) });
    }
  }
}

/* ---------- the tray ---------- */
function number(w: Pen, k: string, n: number, x: number, y: number, z: number): void {
  const text = String(n);
  [...text].forEach((d, i) => w.put(`${k}${i}`, 'digit', 'all', Number(d), x + (i - (text.length - 1) / 2) * 7.6 * z, y, { sx: z, sy: z }));
}
function tray(s: QuiltState, w: Pen, top: number, picked: HelperId | null, held: boolean, film: number, calm: boolean, over: boolean): void {
  const y0 = top + QUILT_H;
  w.put('tray', 'tray', 'all', 0, 0, y0);
  const fresh = s.loose.some((b) => !b.star && b.got > 0.3);
  const have = Math.min(6, s.buttons);
  for (let i = 0; i < have; i++) w.put(`in${i}`, 'coin', `c${i % 4}`, 0, POCKET.x + [-6, 6, 0, -3, 4, 0][i], top + POCKET.y + [-6, -6, -8, -9, -10, -5][i], { sx: 0.8, sy: 0.8, r: [0.2, -0.3, 0, -0.2, 0.3, 0][i] });
  w.put('pocket', 'pocket', 'all', 0, POCKET.x, top + POCKET.y + 3, { sx: 0.98, sy: fresh ? 1.05 : 0.98 });
  number(w, 'n', s.buttons, POCKET.x, top + POCKET.y + 9, fresh ? 1.12 : 0.98);
  s.cards.forEach((c, i) => {
    const on = picked === c.id && !over;
    const slide = calm ? 1 : spring(clamp01(c.since / 0.5));
    const x = quiltX(cardMiddle(i));
    const y = quiltY(CARD_Y, top) + (1 - slide) * 60 - (on ? 4 : 0);
    const { cost, rest } = HELP[c.id];
    w.put(`card${c.id}`, on ? 'cardon' : 'card', 'all', 0, x, y, { sx: 0.79, sy: 0.79 });
    if (!(on && held)) critter(w, `on${c.id}`, c.id, x + (c.id === 'possum' ? 1 : 0), y + (c.id === 'cotton' ? 9 : 7.5) - (on && !calm ? Math.abs(Math.sin(s.t * 6)) * 3 : 0), on ? film : 0, ON_CARD[c.id]);
    w.put(`coin${c.id}`, 'coin', 'c1', 0, x - 5, y + 18.6, { sx: 0.56, sy: 0.56 });
    number(w, `cost${c.id}`, cost, x + 4, y + 15, 0.62);
    const wait = clamp01(c.rest / (rest * (s.gentle ? 0.8 : 1)));
    if (over) return;
    if (wait > 0) w.box(`wait${c.id}`, '#2a1226', x - 13.6, y - 22.4, 27.2, 44.8 * wait, 0.62);
    if (!canPay(s, c.id)) w.box(`poor${c.id}`, '#2a1226', x - 13.6, y - 22.4 + (wait > 0 ? 44.8 * wait : 0), 27.2, 44.8 * (1 - wait), 0.42);
    if (c.since < 1.6) for (let j = 0; j < 3; j++) w.once(`new${c.id}${j}`, 'spark', 'all', (c.since * 3 - j * 0.6) * 1.6, x + [-11, 10, 2][j], y + [-14, -4, -20][j], { sx: 1.4, sy: 1.4, a: c.since * 3 > j * 0.6 && c.since * 3 < j * 0.6 + 3 ? 1 : 0 });
  });
}

/** A mitten that shows what to do: in the first moments, and in "Watch it play". */
function pointer(s: QuiltState, w: Pen, v: View, X: (x: number) => number, Y: (y: number) => number, hand: NonNullable<View['hand']>, calm: boolean): void {
  if (hand.show) return w.put('hand', 'hand', 'all', 0, X(hand.x), Y(hand.y), { r: -0.3 });
  if (!v.hand || s.phase !== 'play' || s.part > 0 || s.falls > 0) return;
  const beat = calm ? 0 : Math.abs(Math.sin(s.t * 3.2)) * 5;
  const button = s.loose.find((b) => !b.star && !b.got && b.y >= b.to && b.t > 0.6);
  if (s.patches.length && !s.picked && button) return w.put('hand', 'hand', 'all', 0, X(button.x) + 2, Y(button.y) + 3 + beat, { r: -0.35 });
  if (s.patches.length || s.t < 0.9 || !isReady(s, 'cotton')) return;
  if (!hand.card) return w.put('hand', 'hand', 'all', 0, X(cardMiddle(0)) + 2, Y(CARD_Y) - 4 + beat, { r: -0.35 });
  if (!hand.held) w.put('hand', 'hand', 'all', 0, X(2.5) + 2, Y(4.6) + beat, { r: -0.35 });
}

/* ---------- morning ---------- */
/** The Big Snarl flies apart into nine curls of yarn. They sail over everyone's heads, then lie down on the quilt under their feet. */
function curls(s: QuiltState, w: Pen, X: (x: number) => number, Y: (y: number) => number, down: boolean): void {
  for (let i = 0; i < 9; i++) {
    const at = 0.1 + i * 0.13;
    const k = clamp01((s.won - at) / 0.75);
    if (s.won < at || k >= 1 !== down) continue;
    // Five in the top squares, four between the strips below them.
    const to = i % 2 ? { x: (i + 1) / 2, y: 1.62 } : { x: i / 2 + 0.5, y: 0.6 };
    const x = lerp(X(s.boss.x), X(to.x), ease(k));
    const y = lerp(Y(s.boss.y) - 6, Y(to.y), ease(k)) - Math.sin(k * 3.14) * 30;
    w.once(`curl${i}`, 'curl', `y${[2, 0, 1, 3][i % 4]}`, 1 + k * 4, x, y, { sx: 0.8, sy: 0.8 });
  }
}

/** The cage opens, and the bees fly out over the hills. */
function morning(s: QuiltState, w: Pen, X: (x: number) => number, Y: (y: number) => number, film: number, calm: boolean): void {
  const t = s.won;
  const x = X(s.boss.x);
  const y = Y(s.boss.y) - 6;
  curls(s, w, X, Y, false);
  if (t > 0.7) {
    const open = t >= 1.9;
    const z = spring(clamp01((t - 0.7) / 0.4)) * 1.5;
    const jig = !open && t > 1.3 && !calm ? Math.sin(t * 40) * 1.6 : 0;
    if (!open) for (let i = 0; i < 2; i++) w.put(`caged${i}`, 'buzz', 'idle', film + i * 3, x - 7 + i * 14 + jig, y + 1 - i * 5, { sx: 0.4 * z, sy: 0.4 * z });
    w.put('cage', 'cage', open ? 'open' : 'shut', 0, x + jig, y + 8, { sx: z, sy: z, a: open ? clamp01((3.4 - t) / 0.6) : 1 });
  }
  for (let i = 0; i < 6; i++) {
    const at = 1.95 + i * 0.16;
    if (t < at) continue;
    const k = t - at;
    const turn = i * 1.05 + k * (calm ? 0.35 : 1.5) * (i % 2 ? 1 : -1);
    const wide = Math.min(1, k / 0.9);
    const bx = x + Math.cos(turn) * (26 + i * 9) * ease(wide);
    const by = y - 18 - ease(wide) * 44 + Math.sin(turn * 1.3 + i) * 20 * wide;
    w.put(`bee${i}`, 'buzz', 'idle', film * 2 + i, Math.min(186, Math.max(14, bx)), by, { sx: 0.5 * (Math.sin(turn) * (i % 2 ? 1 : -1) > 0 ? 1 : -1), sy: 0.5 });
    if (k < 0.8) w.put(`beeheart${i}`, 'heart', 'all', 0, x + (i - 2.5) * 13, y - 20 - k * 40, { sx: 0.7, sy: 0.7, a: 1 - k / 0.8 });
  }
  if (t > 2.4) {
    const k = clamp01((t - 2.4) / 0.45);
    const land = Y(4.9) + 20;
    w.put('dilly', 'dilly', k < 1 ? 'jump' : 'cheer', k < 1 ? 1 : film, X(2.5), lerp(Y(6.6) + 30, land, ease(k)) - Math.sin(k * 3.14) * 30, { sx: 1.1, sy: 1.1 });
  }
}
