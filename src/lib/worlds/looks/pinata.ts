/**
 * Piñata Drop, drawn: a party shop after dark. The piñatas are crepe paper and
 * watch every move you make. The Wet Blanket is exactly that, until the end.
 */
import { afterToss, BOARDS, BOSS, CAGE, canToss, COUNTER, DEEP, EGG, FIRST, GOLD, HAND, hangs, HIS, KINDS, pathOf, PINATA_FX, POP_LAST, ROW, spotX, spotY, WET, type Path, type PinataState } from '../pinata';
import { clamp01, ease, lerp, Pen, speck, spring, type SceneLayer, type View } from '../scene';
import { newHand } from '../session';

export const PINATA_BACK = '#251238';
/** Where the pieces start, measured up from the bottom of the picture. */
const FROM_FOOT = 286;
export const beamY = (h: number): number => h - FROM_FOOT;
/** The next piñata waits on its plate here, measured from the beam. */
export const NEXT = { x: 161, y: 259 };
const BIRDS = 12;

/* ---------- looking ahead ---------- */
type Ahead = { path: Path; pop: Set<number>; fall: Set<number> };
let known: { key: string; spot: string; ahead: Ahead } | null = null;
/** Where this toss would go, what would burst and what would fall. Worked out again only when something changed. */
export function lookAhead(s: PinataState, lean: number): Ahead {
  const key = `${s.board} ${s.falls} ${s.tossed} ${s.now} ${s.low} ${lean}`;
  if (known?.key === key) return known.ahead;
  const path = pathOf(s, lean);
  const spot = `${s.board} ${s.falls} ${s.tossed} ${s.now} ${s.low} ${path.r},${path.c}`;
  let ahead: Ahead = { path, pop: new Set(), fall: new Set() };
  if (known?.spot === spot) ahead = { ...known.ahead, path };
  else if (path.group > 2) {
    const then = afterToss(s, lean);
    ahead = { path, pop: new Set(then.pops.map((p) => p.id)), fall: new Set(then.falls_.map((p) => p.id)) };
  }
  known = { key, spot, ahead };
  return ahead;
}
/** Which way a face looks: straight at what moves. */
const gaze = (dx: number, dy: number): number => 1 + ((Math.round(Math.atan2(dx, dy) / 0.7854) + 8) % 8);

export function pinataScene(s: PinataState, v: View): SceneLayer[] {
  const calm = v.calm;
  const hand = v.hand ?? newHand();
  const beam = beamY(v.h);
  const film = Math.floor(s.t * 12);
  const over = s.phase === 'rescue' || s.phase === 'won';
  const drop = s.slide * ROW;
  /** 0 in the dark shop, 1 once the party is on. */
  const party = over ? ease(clamp01((s.won - 0.7) / 1.6)) : 0;
  const sway = (speed: number, by: number, off = 0) => (calm ? 0 : Math.sin(s.t * speed + off) * by);
  const dark = over ? 0 : 1 - s.lights / s.lightsMax;
  /** Everything flutters when a lot comes down at once. */
  const breeze = over ? party : Math.min(1, s.falls_.length / 8);

  const back = new Pen('pinata');
  back.put('back', 'back', 'all', 0, 0, v.h, { sx: 1.01 });
  back.box('dim', '#0d0518', 0, 0, v.w, v.h, 0.34 * dark);
  back.put('lit', 'lit', 'all', 0, 0, v.h, { sx: 1.01, a: party });
  back.put('warm', 'warm', 'all', 0, 100, v.h * 0.36, { sx: 1.7, sy: 2.3, a: 0.25 });
  for (let i = 0; i < 6; i++) back.put(`flag${i}`, 'flag', 'all', i, 14 + i * 34.4, 3 + Math.sin(i * 1.1) * 2.5, { r: sway(1.3, 0.05, i * 1.3) + sway(5.2, 0.09 * breeze, i * 0.9), sx: 0.94, sy: 0.94 });

  const lamps = new Pen('pinata');
  const most = s.lightsMax;
  for (let i = 0; i < most; i++) {
    const x = 13 + (i * 174) / (most - 1);
    const y = Math.max(26, beam - 19) + Math.sin(i * 0.9 + 0.4) * 2.6;
    const on = i < s.lights;
    const beat = over && !calm ? 0.8 + 0.2 * Math.sin(s.t * 3 + i * 1.6) : 1;
    if (on) lamps.put(`shine${i}`, 'glow', 'all', i % 5, x, y, { a: beat });
    lamps.put(`bulb${i}`, 'bulb', on ? 'on' : 'off', on ? i % 5 : 0, x, y);
  }

  /* the beam, its ropes, and whoever turns the wheel */
  const w = new Pen('pinata');
  const by = beam - 4 + drop;
  for (const x of [22, 178]) for (let i = 0; by - 9 - i * 19 > 0; i++) w.put(`rope${x}_${i}`, 'rope', 'all', 0, x, by - 29 - i * 19);
  const his = s.board >= BOARDS.length - HIS;
  const cranking = s.crank < 1;
  const focus = s.fly ?? { x: hand.aiming ? 100 + Math.sin(hand.lean) * 90 : HAND.x, y: hand.aiming ? HAND.y - Math.cos(hand.lean) * 90 : HAND.y };
  if (!his && !over) {
    w.put('wheel', 'crank', 'all', 0, 63, by - 14, { r: cranking && !calm ? ease(s.crank) * 6.28 : 0 });
    const gasp = s.pops.length + s.falls_.length > 6;
    const side = focus.x < 78 ? 'left' : focus.x > 122 ? 'right' : 'down';
    w.put('blanket', 'blanket', cranking ? 'crank' : gasp ? 'shock' : side, cranking ? s.crank * 8 : film / 3, 86, by - 5, { sx: 0.6 * (cranking ? 1.04 : 1), sy: 0.6 * (gasp ? 1.06 : 1) });
  }
  w.put('beam', 'beam', 'all', 0, 0, by);

  const toward = (x: number, y: number) => gaze(focus.x - x, focus.y - y);
  const aim = hand.aiming || hand.tip !== null;
  const lean = hand.aiming ? hand.lean : (hand.tip ?? hand.lean);
  const ahead = v.hand && aim && canToss(s) && !(hand.tip !== null && !hand.aiming && film % 24 > 15) ? lookAhead(s, lean) : null;
  if (ahead && s.now !== GOLD) for (const row of s.grid) for (const q of row) if (q && ahead.pop.has(q.id) && s.gentle) {
    const at = place(s, q.id)!;
    w.put(`glad${q.id}`, 'spot', 'glad', 0, at[0], beam + at[1], { sx: 1.02, sy: 1.02, a: 0.7 });
  }

  /* the piñatas */
  s.grid.forEach((row, r) => row.forEach((q, c) => {
    if (!q || q.k === BOSS) return;
    const x = spotX(r, c) + q.ox;
    const y = spotY(r, s.slide) + q.oy;
    if (beam + y < -20) return;
    const pops = ahead?.pop.has(q.id);
    const falls = ahead?.fall.has(q.id);
    const hop = calm || !(pops || falls) ? 0 : Math.abs(Math.sin(s.t * 9 + q.id)) * (pops ? 1.6 : 0.8);
    piece(s, w, `q${q.id}`, q.k, x, beam + y - hop, { film: film + q.id * 5, look: toward(x, y), mood: pops ? 'glad' : falls ? 'yell' : 'calm', r: q.ox * 0.03 + (q.k === CAGE ? sway(1.8, 0.05, q.id) : 0), z: q.t > 0 ? 1 + Math.sin((q.t / 0.5) * 3.14) * 0.16 : pops ? 1.06 : 1, side: focus.x - x });
    if (q.star) w.put(`star${q.id}`, 'star', 'all', film / 3, x + 7, beam + y + 6.5 - hop, { sx: 0.9, sy: 0.9 });
  }));
  if (his && s.boss.down < 0 && !over) grump(s, w, beam, focus.x, film, calm);

  /* pieces on their way out */
  for (const p of s.pops) {
    const y = beam + p.y;
    if (p.t < 0) piece(s, w, `q${p.id}`, p.k, p.x, y, { film, look: 1, mood: 'yell', r: calm ? 0 : Math.sin(s.t * 50 + p.id) * 0.08, z: 1.1, side: 0 });
    else {
      const k = p.t / POP_LAST;
      const kind = p.k === EGG ? 7 : p.k === GOLD ? 8 : p.k === WET ? 2 : p.k;
      if (p.k === CAGE) w.put(`q${p.id}`, 'cage', 'open', 0, p.x, y + k * k * 30, { r: k * 0.8, a: clamp01((1 - k) / 0.4) });
      const z = p.k === EGG || p.k === GOLD ? 1.7 : 1;
      if (p.k !== CAGE) w.once(`x${p.id}`, 'burst', `k${kind}`, k * 6, p.x, y, { sx: z, sy: z });
    }
  }
  for (const f of s.falls_) piece(s, w, `q${f.id}`, f.k, f.x, beam + f.y, { film: film * 2 + f.id, look: 1, mood: 'yell', r: f.r + (f.t < 0 && !calm ? Math.sin(s.t * 46 + f.id) * 0.07 : 0), z: 1, side: 0 });

  /* the line nobody should cross */
  const deep = s.grid.length + s.low;
  if (!over && deep >= DEEP - 2 && s.boss.down < 0) {
    const a = (deep >= DEEP - 1 ? 0.75 : 0.4) * (calm ? 1 : 0.75 + 0.25 * Math.sin(s.t * 4));
    for (let i = 0; i < 13; i++) w.box(`line${i}`, '#fff3d6', 4 + i * 15.2, beam + FIRST + (DEEP - 0.4) * ROW, 9, 1.4, a);
  }

  /* where the toss will go */
  if (ahead && ahead.path.r >= 0) {
    const flow = calm ? 0 : (s.t * 22) % 11;
    const far = s.gentle || hand.tip !== null ? 999 : 105;
    let gone = 0;
    let at = 17 + flow;
    let n = 0;
    const pts = ahead.path.points;
    for (let i = 1; i < pts.length && n < 26; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const long = Math.hypot(x1 - x0, y1 - y0);
      if (Math.abs(x1 - x0) > 0.01 && long > 60) break;
      while (at <= gone + long && at < far && n < 26) {
        const k = (at - gone) / long;
        w.put(`dot${n}`, 'dot', 'all', n, lerp(x0, x1, k), beam + lerp(y0, y1, k), { sx: 0.8, sy: 0.8, a: far < 900 ? clamp01((far - at) / 40) : 1 });
        at += 11;
        n += 1;
      }
      gone += long;
    }
    if (s.gentle && !s.fly) {
      const { r, c } = ahead.path;
      const [x, y] = [spotX(r, c), beam + spotY(r, s.low)];
      piece(s, w, 'ghost', s.now, x, y, { film: 0, look: 1, mood: 'calm', r: 0, z: 0.94, side: 0, a: 0.5 });
      w.put('land', 'spot', 'land', 0, x, y, { r: calm ? 0 : s.t * 0.7 });
    }
  }
  if (s.fly) piece(s, w, 'fly', s.fly.k, s.fly.x, beam + s.fly.y, { film, look: s.fly.vx > 0 ? 4 : 6, mood: 'glad', r: s.fly.vx * 0.0011, z: 1.02, side: 0 });

  const front = new Pen('pinata');
  counter(s, front, beam, hand, lean, film, calm, over, aim);
  if (s.boss.down >= 0 && !over) {
    const b = s.boss;
    const wet = b.y >= COUNTER - 7;
    front.put('blanket', 'blanket', 'shock', film, b.x, beam + b.y + (wet ? 8 : 12), { sx: 0.86 * (wet ? 1.12 : 1), sy: 0.86 * (wet ? 0.82 + Math.min(0.12, (b.down - 0.6) * 0.1) : 1.08), r: wet || calm ? 0 : Math.sin(b.down * 9) * 0.3 });
  }
  birds(s, front, beam, film, over);
  for (const f of s.fx) {
    const k = f.t / PINATA_FX;
    if (f.kind === 'burst') front.once(`f${f.id}`, 'burst', `k${f.n % 9}`, k * 7, f.x, beam + f.y, { sx: 0.8, sy: 0.8, a: k < 0.85 ? 1 : 0 });
    else if (f.kind === 'drip') front.once(`f${f.id}`, 'splash', 'all', k * 6, f.x, beam + f.y, { a: k < 0.8 ? 1 : 0 });
    else if (f.kind === 'heart') for (let i = 0; i < 3; i++) front.once(`f${f.id}_${i}`, 'spark', 'all', k * 6 - i, f.x + Math.cos(i * 2.1) * 12, beam + f.y + Math.sin(i * 2.1) * 12, { sx: 1.7, sy: 1.7, a: k * 6 > i ? 1 : 0 });
  }
  if (over) finale(s, front, v, beam, by, film, calm, party);
  const big = !calm && (s.crank < 0.35 ? 1 - s.crank / 0.35 : s.boss.down >= 0 && s.boss.y >= COUNTER - 7 && s.boss.down < 1.1 ? 1.1 - s.boss.down : 0);
  const [qx, qy] = big ? [Math.sin(s.t * 62) * 2 * big, Math.cos(s.t * 49) * 2.4 * big] : [0, 0];
  return [back.layer('back'), lamps.layer('lamps'), w.layer('hang', qx, qy), front.layer('front', qx * 0.5, qy * 0.5)];
}

function place(s: PinataState, id: number): [number, number] | null {
  for (let r = 0; r < s.grid.length; r++) for (let c = 0; c < s.grid[r].length; c++) if (s.grid[r][c]?.id === id) return [spotX(r, c), spotY(r, s.slide)];
  return null;
}

type Pose = { film: number; look: number; mood: 'calm' | 'glad' | 'yell'; r: number; z: number; /** How far left or right the thing it looks at is. */ side: number; a?: number };
function piece(s: PinataState, w: Pen, k: string, kind: number, x: number, y: number, o: Pose): void {
  const at = { r: o.r, sx: o.z, sy: o.z, ...(o.a === undefined ? null : { a: o.a }) };
  if (kind === WET) return w.put(k, 'soggy', 'all', 0, x, y, at);
  if (kind === EGG) return w.put(k, 'egg', o.mood === 'calm' ? 'plain' : 'crack', o.film / 3, x, y, at);
  if (kind === GOLD) return w.put(k, 'egg', 'gold', o.film / 3, x, y, at);
  if (kind === CAGE) return w.put(k, 'cage', o.mood !== 'calm' || o.film % 53 < 7 ? 'cheep' : 'shut', 0, x, y, at);
  if (kind < 0 || kind >= KINDS) return;
  if (o.mood === 'glad') return w.put(k, 'piece', `glad${kind}`, o.side < -14 ? 0 : o.side > 14 ? 2 : 1, x, y, at);
  if (o.mood === 'yell') return w.put(k, 'piece', `yell${kind}`, o.film / 2, x, y, at);
  if (o.film % 61 < 2) return w.put(k, 'piece', `blink${kind}`, 0, x, y, at);
  w.put(k, 'piece', `calm${kind}`, o.look, x, y, at);
}

/** The Wet Blanket, hanging on among the piñatas and making them damp. */
function grump(s: PinataState, w: Pen, beam: number, lookX: number, film: number, calm: boolean): void {
  const at = hangs(s);
  if (!at) return;
  const y = beam + at.y + s.slide * ROW + 27;
  const soaking = s.soak < 0.7;
  const shake = soaking && !calm ? Math.sin(s.t * 44) * 2.6 * (1 - s.soak / 0.7) : 0;
  const anim = soaking ? 'crank' : s.pops.length + s.falls_.length > 4 ? 'shock' : lookX < at.x - 22 ? 'left' : lookX > at.x + 22 ? 'right' : 'down';
  w.put('blanket', 'blanket', anim, film / (soaking ? 1 : 3), at.x + shake, y, { sx: 0.92, sy: 0.92, r: shake * 0.02 });
  if (soaking) for (let i = 0; i < 2; i++) w.once(`shake${i}`, 'splash', 'all', (s.soak / 0.7) * 5, at.x + (i ? 26 : -26), y - 30, { sx: 1.3, sy: 1.3 });
}

/** The counter with the candy, Dilly and his spoon, and the piñata that comes next. */
function counter(s: PinataState, w: Pen, beam: number, hand: ReturnType<typeof newHand>, lean: number, film: number, calm: boolean, over: boolean, aim: boolean): void {
  const top = beam + COUNTER - 7;
  w.put('counter', 'counter', 'all', 0, 0, top, { sx: 1.01 });
  const pile = Math.min(34, s.candy);
  for (let i = 0; i < pile; i++) {
    // It fills up from both ends, so the middle stays clear for the spoon.
    const side = i % 2 ? 1 : -1;
    const n = Math.floor(i / 2);
    const row = Math.floor(n / 6);
    w.put(`c${i}`, 'candy', 'all', Math.floor(speck(i, 7) * 6), 100 + side * (94 - (n % 6) * 7.4 - speck(i, 2) * 3 - row * 2), top + 10 - row * 4.6 + speck(i, 5) * 2.4, { r: speck(i, 9) * 6.28, sx: 0.9, sy: 0.9 });
  }
  if (over) return;
  const low = s.grid.length + s.low >= DEEP - 1 || s.lights <= 2;
  const happy = s.streak > 0 && s.threw > 0.3 && (s.pops.length > 0 || s.falls_.length > 2);
  const [anim, i] = s.threw < 0.42 ? ['toss', 0.5 + (s.threw / 0.42) * 3.4] : happy ? ['cheer', film] : low ? ['worry', film / 5] : ['idle', film / 3];
  w.put('dilly', 'dilly', anim, i, 33, beam + 279, { sy: 1 + (calm ? 0 : Math.sin(s.t * 2.4) * 0.012) });
  const nx = NEXT.x;
  const ny = beam + NEXT.y;
  w.put('plate', 'plate', 'all', 0, nx, ny + 10);
  const come = calm ? 1 : spring(clamp01(s.threw / 0.35));
  if (s.next >= 0) piece(s, w, 'next', s.next, nx, ny + (1 - come) * 20, { film, look: 8, mood: 'calm', r: 0, z: 0.82 * come, side: -40 });

  /* The bowl of the spoon is where a toss starts, whichever way it leans. */
  const pull = s.threw < 0.12 ? -9 * (s.threw / 0.12) : s.threw < 0.4 ? -9 + 9 * ease((s.threw - 0.12) / 0.28) : aim ? 4 : 0;
  const [sx, sy] = [Math.sin(lean), -Math.cos(lean)];
  const x = HAND.x - sx * pull;
  const y = beam + HAND.y - sy * pull;
  w.put('spoon', 'spoon', 'all', 0, x - sx * 34, y - sy * 34, { r: lean });
  const load = clamp01((s.threw - 0.12) / 0.2);
  const ready = canToss(s);
  if (load > 0 && !s.fly) piece(s, w, 'now', s.now, lerp(nx, x, ease(load)), lerp(ny, y, ease(load)) - Math.sin(load * 3.14) * 16, { film: film + 31, look: gaze(sx, sy), mood: aim && ready ? 'glad' : 'calm', r: lean * 0.35, z: 1, side: sx * 40 });
  if (s.board === 0 && s.tossed === 0 && s.clock > 0.6 && !hand.aiming && hand.tip === null) {
    // A paper hand shows the very first move: pull to aim, let go to toss.
    const k = calm ? 0.6 : (s.t * 0.5) % 1;
    w.put('hand', 'hand', 'all', 0, lerp(100, 104, ease(k)), beam + lerp(HAND.y + 4, HAND.y - 72, ease(k)), { a: calm ? 1 : Math.min(1, k * 6, (1 - k) * 5) });
  }
}

/** Free birds fly up and sit along the lights. */
function birds(s: PinataState, w: Pen, beam: number, film: number, over: boolean): void {
  for (const b of s.birds) {
    const i = b.to % BIRDS;
    const tx = 196 - 8 - i * 15.2 - (b.to % 2) * 2;
    const ty = Math.max(17, beam - 27) + Math.sin(i * 1.3) * 2;
    const k = clamp01((b.t - 0.1) / 1.3);
    if (k >= 1) {
      const sing = over || (film + i * 11) % 70 < 12;
      w.put(`bird${b.id}`, 'grackle', sing && (film + i) % 6 < 3 ? 'sing' : 'sit', 0, tx, ty - (over ? Math.abs(Math.sin(s.t * 5 + i)) * 3 : 0), { sx: i % 3 ? 0.56 : -0.56, sy: 0.56 });
      continue;
    }
    const e = ease(k);
    const x = lerp(b.x, tx, e) + Math.sin(k * 6.28) * 16;
    const y = lerp(beam + b.y, ty, e) - Math.sin(k * 3.14) * 12;
    w.put(`bird${b.id}`, 'grackle', 'fly', b.t * 16, x, y, { sx: (tx < b.x ? 1 : -1) * 0.66, sy: 0.66 });
  }
}

/** He tastes the candy. It is very good candy. */
function finale(s: PinataState, w: Pen, v: View, beam: number, by: number, film: number, calm: boolean, party: number): void {
  const t = s.won;
  const y0 = beam + COUNTER + 14;
  // One of each comes back to dance on a string.
  for (let i = 0; i < KINDS; i++) {
    const at = 1.7 + ((i * 3) % KINDS) * 0.12;
    if (t < at) continue;
    const down = calm ? 1 : spring(clamp01((t - at) / 0.8));
    const long = (62 + [30, 82, 16, 104, 26, 70, 44][i]) * Math.max(0.05, down);
    const swing = calm ? 0 : Math.sin(t * 2.6 + i * 0.5) * 0.14;
    const x = 19 + i * 27;
    w.put(`string${i}`, 'rope', 'all', 0, x, by + 6, { sx: 0.3, sy: long / 20, r: swing });
    piece(s, w, `dance${i}`, i, x - Math.sin(swing) * (long + 8), by + 6 + Math.cos(swing) * (long + 8), { film: film + i * 7, look: 1, mood: (film + i * 3) % 24 < 12 ? 'glad' : 'yell', r: swing * 1.6 + (calm ? 0 : Math.sin(t * 9 + i) * 0.12), z: 1.12, side: 0 });
  }
  if (!calm) for (let i = 0; i < 44; i++) {
    const at = 0.9 + speck(i, 1) * 2.2;
    const k = t - at;
    if (k < 0) continue;
    const y = ((k * (34 + speck(i, 2) * 30)) % (v.h + 20)) - 10;
    w.put(`bit${i}`, 'bit', 'all', (i % 7) * 3 + (Math.floor(k * 9 + i) % 3), (speck(i, 3) * 200 + Math.sin(k * 2 + i) * 9 + 200) % 200, y, { r: k * (2 + speck(i, 4) * 3), sx: 1.1, sy: 1.1 });
  }
  const turn = clamp01((t - 0.75) / 0.5);
  const x = lerp(s.boss.x, 104, ease(clamp01((t - 0.9) / 0.9)));
  if (turn < 1) w.put('blanket', 'blanket', 'shock', film, x, y0 - 6, { sx: 0.9 + turn * 0.2 * Math.sin(t * 30), sy: 0.8 + turn * 0.1 });
  else {
    const hop = calm ? 0 : Math.abs(Math.sin((t - 1.25) * 5)) * 9;
    const z = spring(clamp01((t - 1.25) / 0.5));
    w.put('blanket', 'blanket', 'happy', film, x, y0 + 2 - hop, { sx: 0.7 + z * 0.35, sy: 0.7 + z * 0.35 });
    if (t < 2.1) for (let i = 0; i < 5; i++) w.once(`spark${i}`, 'spark', 'all', (t - 1.25) * 7 - i * 0.7, x + Math.cos(i * 1.26) * 34, y0 - 32 + Math.sin(i * 1.26) * 28, { sx: 2, sy: 2, a: (t - 1.25) * 7 > i * 0.7 && (t - 1.25) * 7 < i * 0.7 + 4 ? 1 : 0 });
  }
  w.put('dilly', 'dilly', 'cheer', film, 40, beam + 280 - (calm ? 0 : Math.abs(Math.sin(t * 5 + 1)) * 6 * party));
}
