/**
 * The rules for levels that go across: running, jumping, monsters, hearts and
 * safe spots. Each level adds one trick of its own (tricks.ts). The climb has
 * its own rules (climb.ts).
 *
 * Kind on purpose: there is no game over. A fall puts you back on the last
 * safe spot and costs nothing. Losing every heart takes you back to the last
 * flag with all your hearts.
 *
 * The state is plain data with its own dice, so the same keys always give the
 * same game. That is what lets "Watch it play" replay a finished run.
 */
import { clamp, FALL_MAX, FLOOR, floorOf, GLIDE, goBack, GRAVITY, HEARTS, hurt, JUMP, pace, popFoe, puff, RUN, say, VIEW_H, type Across, type AcrossLevel, type Layer, type Plat } from './core';
import { TRICKS } from './tricks';
import { FX_LIFE, STEP, type Keys } from './types';

export function createAcross(lv: AcrossLevel, opt: { viewW: number; gentle: boolean; seed?: number }): Across {
  const plats: Plat[] = lv.plats.map((p, id) => ({ layer: 0, on: p.kind !== 'popup', dir: 1, shake: 0, gone: 0, k: p.kind === 'popup' ? 0 : 1, ...p, id }));
  const under = (x: number, layer: Layer) => plats.filter((p) => p.kind !== 'popup' && p.layer === layer && x >= p.x && x <= p.x + p.w).sort((a, b) => a.y - b.y)[0] ?? plats[0];
  const s: Across = {
    id: lv.id,
    lv,
    gentle: opt.gentle,
    t: 0,
    dice: opt.seed ?? 7,
    phase: 'play',
    viewW: opt.viewW,
    cam: 0,
    camY: 0,
    hero: { x: 40, y: FLOOR, vx: 0, vy: 0, face: 1, on: 0, layer: 0, hop: 0, coyote: 0, want: 0, hold: false, safe: 0, knock: 0, run: 0, land: 0, last: 0, act: 0, glide: false, hearts: HEARTS, jumpWas: false, actWas: false },
    plats,
    foes: lv.foes.map(([x, layer = 0], id) => ({ id, x, plat: under(x, layer).id, dir: id % 2 ? 1 : -1, alive: true, layer, t: id * 0.37 })),
    picks: lv.picks.map(([x, y, layer = 0]) => ({ x, y, got: false, layer })),
    shots: [],
    fx: [],
    events: [],
    save: { x: 40, layer: 0 },
    falls: 0,
    missAt: -1,
    misses: 0,
    boss: { hp: lv.bossHp, max: lv.bossHp, awake: false, mode: 'asleep', t: 0, x: lv.arena.x + lv.arena.w * 0.76, y: FLOOR, face: -1, hurt: 0, gone: false, aimX: 0, aimLayer: 0, n: 0, wound: 0 },
    won: 0,
    actNow: false,
    ghosts: (lv.ghosts ?? []).map(([x0, x1, rise = 20]) => ({ x0, x1, y: FLOOR, rise, k: 0 })),
    tabs: (lv.tabs ?? []).map((t) => ({ x: t.x, layer: t.layer ?? 0, pops: t.pops, k: 0 })),
    drafts: (lv.drafts ?? []).map(([x0, x1, top]) => ({ x0, x1, top, on: true, t: -9 })),
    drips: (lv.drips ?? []).map(([x, every], i) => ({ x, every, wait: 1 + i * 0.7 })),
    soak: 0,
    drain: 0,
    burst: 0,
    beats: 0,
    beatT: 0,
    onBeat: 0,
    wind: 0,
    gust: 0,
    gustIn: 2,
    light: 0,
    built: 0,
    told: '',
  };
  TRICKS[lv.trick].init?.(s);
  s.cam = cameraGoal(s);
  return s;
}

/* ---------- one step ---------- */
export function stepAcross(s: Across, keys: Keys): void {
  s.t += STEP;
  for (const f of s.fx) f.t += STEP;
  if (s.fx.some((f) => f.t > FX_LIFE)) s.fx = s.fx.filter((f) => f.t <= FX_LIFE);
  const trick = TRICKS[s.lv.trick];
  s.actNow = keys.act && !s.hero.actWas;
  s.hero.actWas = keys.act;
  movers(s);
  trick.before?.(s, keys);
  if (s.phase === 'rescue' || s.phase === 'won') rescue(s);
  else {
    heroStep(s, keys);
    things(s);
    s.boss.hurt = Math.max(0, s.boss.hurt - STEP);
    s.boss.t += STEP;
    trick.step(s, keys);
    if (s.phase === 'play' && s.hero.x > s.lv.arena.x + s.lv.arena.wake) {
      s.phase = 'boss';
      s.boss.awake = true;
      s.boss.t = 0;
      s.save = { x: s.lv.speed ? s.hero.x : s.lv.arena.x + 36, layer: 0 };
      s.hero.hearts = HEARTS;
      say(s, 'wake', s.boss.x, s.boss.y);
      trick.wake?.(s);
    }
    if (s.hero.y > VIEW_H + 44) goBack(s, false);
  }
  camera(s);
}

function movers(s: Across): void {
  const h = s.hero;
  for (const p of s.plats) {
    if (p.kind === 'spring' && p.k! < 1) p.k = Math.min(1, p.k! + STEP * 3);
    if (p.kind === 'lift' && p.on) {
      const by = p.dir * (p.speed ?? 26) * pace(s) * STEP;
      if (p.axis === 'y') p.y += by;
      else p.x += by;
      const now = p.axis === 'y' ? p.y : p.x;
      if (now > p.hi! || now < p.lo!) {
        p.dir = p.dir === 1 ? -1 : 1;
        if (p.axis === 'y') p.y = clamp(p.y, p.lo!, p.hi!);
        else p.x = clamp(p.x, p.lo!, p.hi!);
      } else if (h.on === p.id && p.axis !== 'y') h.x += by;
      if (h.on === p.id) h.y = p.y;
    }
    if (p.kind === 'crumble' && p.shake > 0) {
      p.shake += STEP;
      if (p.shake > (s.gentle ? 1 : 0.7) && !p.gone) {
        p.gone = STEP;
        if (h.on === p.id) h.on = -1;
        say(s, 'crack', p.x + p.w / 2, p.y);
        puff(s, 'dust', p.x + 8, p.y);
        puff(s, 'dust', p.x + p.w - 8, p.y);
      }
      if (p.gone) p.gone += STEP;
      if (p.gone > 2.6) {
        p.gone = 0;
        p.shake = 0;
      }
    }
  }
}

function heroStep(s: Across, keys: Keys): void {
  const h = s.hero;
  const trick = TRICKS[s.lv.trick];
  h.safe = Math.max(0, h.safe - STEP);
  h.knock = Math.max(0, h.knock - STEP);
  h.land = Math.max(0, h.land - STEP);
  h.act = Math.max(0, h.act - STEP);
  const fresh = keys.jump && !h.jumpWas;
  h.jumpWas = keys.jump;
  if (h.hop > 0) {
    // Between two pages of the book: nothing can touch him here.
    h.hop += STEP / 0.34;
    h.x += h.vx * 0.6 * STEP;
    if (h.hop >= 1) {
      h.hop = 0;
      h.y = floorOf(h.layer) - 1;
      h.vy = 0;
      h.on = -1;
    }
    return;
  }
  const x = h.knock > 0 ? 0 : s.lv.speed ? 1 : clamp(keys.x, -1, 1);
  if (x) h.face = x > 0 ? 1 : -1;
  const push = trick.push?.(s) ?? 0;
  if (h.knock <= 0) h.vx += (x * (s.lv.speed ? s.lv.speed * (s.gentle ? 0.92 : 1.04) : RUN) + push - h.vx) * Math.min(1, (h.on >= 0 ? 14 : 8) * STEP);
  if (Math.abs(h.vx) < 1.5) h.vx = 0;
  if (h.on >= 0) h.run += Math.abs(h.vx) * STEP;
  if (fresh) h.want = 0.13;
  h.want = Math.max(0, h.want - STEP);
  h.coyote = h.on >= 0 ? (s.gentle ? 0.14 : 0.1) : Math.max(0, h.coyote - STEP);
  if (h.want > 0 && h.coyote > 0) {
    const power = trick.jump?.(s) ?? 1;
    h.vy = -JUMP * power;
    h.on = -1;
    h.coyote = 0;
    h.want = 0;
    h.hold = true;
    say(s, power > 1 ? 'highjump' : 'jump', h.x, h.y);
  }
  if (h.hold && !keys.jump && h.vy < -96) h.vy = -96;
  if (!keys.jump || h.vy >= 0) h.hold = false;
  h.glide = false;
  if (h.on < 0) {
    h.vy = Math.min(FALL_MAX, h.vy + GRAVITY * STEP);
    if (s.lv.glide && keys.jump && h.vy > 0) {
      h.glide = true;
      h.vy = Math.min(h.vy, GLIDE);
    }
    trick.air?.(s, keys);
  }
  const y0 = h.y;
  h.x += h.vx * STEP;
  h.y += h.vy * STEP;
  const lo = s.phase === 'boss' && !s.lv.speed ? s.lv.arena.x + 10 : 8;
  const hi = s.phase === 'boss' && !s.lv.speed ? s.lv.arena.x + s.lv.arena.w - 10 : s.lv.length - 8;
  if (h.x < lo || (h.x > hi && !s.lv.speed)) {
    h.x = clamp(h.x, lo, hi);
    h.vx = 0;
  }
  if (h.on >= 0) {
    const p = s.plats[h.on];
    if (!p.on || p.gone > 0 || p.layer !== h.layer || h.x < p.x - 5 || h.x > p.x + p.w + 5) h.on = -1;
    else h.y = p.y;
  }
  if (h.on < 0 && h.vy >= 0) {
    let best: Plat | null = null;
    for (const p of s.plats) if (p.on && !(p.gone > 0) && p.layer === h.layer && y0 <= p.y + 2 && h.y >= p.y && h.x > p.x - 5 && h.x < p.x + p.w + 5 && (!best || p.y < best.y)) best = p;
    if (best) land(s, best);
  }
}

function land(s: Across, p: Plat): void {
  const h = s.hero;
  if (h.vy > 90) {
    h.land = 0.13;
    say(s, 'land', h.x, p.y);
    puff(s, 'dust', h.x, p.y);
  }
  h.y = p.y;
  h.vy = 0;
  h.on = p.id;
  if (p.kind === 'spring') {
    h.vy = -330;
    h.on = -1;
    p.k = 0;
    say(s, 'spring', h.x, p.y);
    return;
  }
  if (p.kind === 'crumble' && !p.shake) p.shake = STEP;
  if (p.kind === 'ground' || p.kind === 'letter' || p.kind === 'painted' || (p.kind === 'beam' && p.w > 40)) h.last = p.id;
}

/** Monsters, things to pick up, flags and things that fly. */
function things(s: Across): void {
  const h = s.hero;
  for (const f of s.foes) {
    if (!f.alive) continue;
    f.t += STEP;
    const p = s.plats[f.plat];
    if (Math.abs(f.x - h.x) > 420) continue;
    f.x += f.dir * 20 * pace(s) * STEP * (s.lv.trick === 'beat' ? (s.beatT < 0.4 ? 2.4 : 0) : 1);
    if (f.x > p.x + p.w - 9 || f.x < p.x + 9) {
      f.dir = f.dir === 1 ? -1 : 1;
      f.x = clamp(f.x, p.x + 9, p.x + p.w - 9);
    }
    if (h.hop > 0 || f.layer !== h.layer || Math.abs(f.x - h.x) > 15 || h.y < p.y - 34 || h.y > p.y + 12) continue;
    if (h.vy > 20 && h.y < p.y - 8) {
      popFoe(s, f);
      h.vy = h.jumpWas ? -JUMP * 0.95 : -170;
      h.on = -1;
      h.hold = h.jumpWas;
    } else hurt(s, f.x);
  }
  for (const k of s.picks)
    if (!k.got && k.layer === h.layer && Math.abs(k.x - h.x) < 15 && Math.abs(k.y - (h.y - 18)) < 24) {
      k.got = true;
      say(s, 'pick', k.x, k.y, s.picks.filter((q) => q.got).length);
      puff(s, 'spark', k.x, k.y);
    }
  for (const x of s.lv.saves)
    if (h.on >= 0 && h.x > x && s.save.x < x) {
      s.save = { x, layer: h.layer };
      h.hearts = HEARTS;
      say(s, 'save', x, h.y);
      puff(s, 'heart', x, h.y - 30);
    }
  for (const q of s.shots) {
    q.t += STEP;
    if (q.warn > 0) {
      q.warn -= STEP;
      continue;
    }
    q.vy += q.g * STEP;
    q.x += q.vx * STEP;
    q.y += q.vy * STEP;
    q.life -= STEP;
    if (h.hop <= 0 && q.layer === h.layer && q.life > 0 && Math.abs(q.x - h.x) < q.r + 6 && q.y > h.y - 32 - q.r * 0.5 && q.y < h.y + q.r * 0.6) {
      hurt(s, q.x);
      q.life = 0;
      puff(s, 'splash', q.x, q.y);
    } else if (q.life <= 0) puff(s, q.g ? 'splash' : 'dust', q.x, q.y);
  }
  if (s.shots.some((q) => q.life <= 0)) s.shots = s.shots.filter((q) => q.life > 0);
}

/** The monster is gone. The cage opens and the critters say thank you. */
function rescue(s: Across): void {
  const h = s.hero;
  const was = s.won;
  s.won += STEP;
  const at = (n: number) => was < n && s.won >= n;
  h.safe = 0;
  h.act = Math.max(0, h.act - STEP);
  h.hop = 0;
  h.glide = false;
  h.layer = 0;
  h.vy = Math.min(FALL_MAX, h.vy + GRAVITY * STEP);
  h.y += h.vy * STEP;
  const p = s.plats.find((q) => q.on && q.layer === 0 && q.kind !== 'body' && q.kind !== 'belt' && h.y >= q.y && h.y - h.vy * STEP <= q.y + 3 && h.x > q.x - 5 && h.x < q.x + q.w + 5);
  if (p) {
    h.y = p.y;
    h.vy = 0;
    h.on = p.id;
  }
  if (h.y > VIEW_H + 20) {
    h.y = -20;
    h.vy = 0;
    h.x = s.lv.cage - 60;
  }
  /* walk over to the cage */
  const goal = s.lv.cage - 58;
  if (s.lv.speed) h.vx = 0;
  else if (s.won > 0.6 && Math.abs(goal - h.x) > 3) {
    h.vx = Math.sign(goal - h.x) * RUN * 0.8;
    h.face = h.vx > 0 ? 1 : -1;
    h.x += h.vx * STEP;
    h.run += RUN * 0.8 * STEP;
  } else {
    h.vx = 0;
    h.face = 1;
  }
  // Everyone comes out of the cage, or out of the hatch on the statue's back.
  const [ox, oy] = s.lv.trick === 'statue' ? [s.lv.cage + 86, FLOOR - 92] : [s.lv.cage, FLOOR - 24];
  if (at(1.7)) {
    say(s, 'lamp', ox, oy);
    puff(s, 'poof', ox, oy);
  }
  if (at(2.3)) say(s, 'thanks', s.lv.cage, FLOOR - 20);
  if (at(2.4) || at(3) || at(3.6)) puff(s, 'heart', ox - 14 + (s.won % 1) * 40, oy - 16);
  if (at(5.2)) {
    s.phase = 'won';
    say(s, 'win', h.x, h.y);
  }
}

function cameraGoal(s: Across): number {
  const { arena, length } = s.lv;
  if (s.lv.speed) return s.hero.x - s.viewW * 0.27;
  if (s.phase === 'rescue' || s.phase === 'won') return clamp(s.lv.cage - s.viewW * 0.55, 0, Math.max(0, length - s.viewW));
  if (s.phase === 'boss') {
    if (s.viewW >= arena.w) return arena.x + (arena.w - s.viewW) / 2;
    // Small arenas: keep both of them in the picture. Big ones: stay with Dilly, but look toward the monster.
    const toward = clamp((s.boss.x - s.hero.x) / 120, -1, 1);
    const mid = arena.w < 300 ? (s.hero.x + s.boss.x) / 2 - s.viewW / 2 : s.hero.x - s.viewW * (0.5 - 0.33 * toward);
    return clamp(mid, arena.x, arena.x + arena.w - s.viewW);
  }
  return clamp(s.hero.x - s.viewW * (s.hero.face > 0 ? 0.36 : 0.5), 0, Math.max(0, length - s.viewW));
}
function camera(s: Across): void {
  const goal = cameraGoal(s);
  s.cam = s.lv.speed && s.phase !== 'rescue' ? goal : s.cam + (goal - s.cam) * Math.min(1, 4.5 * STEP);
  // Rush Hour looks up a little more, so the traffic light stays in the picture.
  const up = Math.min(0, s.hero.y - (s.lv.speed ? 96 : 74));
  s.camY += (up - s.camY) * Math.min(1, 5 * STEP);
}

/** A full copy, for planning ahead (robot.ts). */
export function copyAcross(s: Across): Across {
  const list = <T extends object>(a: T[]): T[] => a.map((v) => ({ ...v }));
  return { ...s, hero: { ...s.hero }, plats: list(s.plats), foes: list(s.foes), picks: list(s.picks), shots: list(s.shots), fx: [], events: [], save: { ...s.save }, boss: { ...s.boss }, ghosts: list(s.ghosts), tabs: s.tabs.map((t) => ({ ...t, pops: [...t.pops] })), drafts: list(s.drafts), drips: list(s.drips) };
}
