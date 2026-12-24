/**
 * One trick per level, with the monster that goes with it (LEVELS.md).
 *
 *  paint  Wet Ink: paint the missing bridge. The Big Smudge's arm gets stuck; paint it.
 *  beat   Midnight Matinee: jump on the beat. Run on the Gramoghoul's record.
 *  ride   Rush Hour: the street runs by itself. Climb the shouting, hit the light.
 *  page   Paper Creek: hop between two pages, pull paper tabs.
 *  wind   The Blue Norther: hold Jump to glide. Ride the updraft into the storm.
 *  statue The Iron Triceratops: stand on the stone, let it crash, run up its back.
 *
 * `goal` says where it is smart to go next. The robot player uses it, and so do
 * the hints for people.
 */
import { addPlat, clamp, floorOf, FLOOR, hitBoss, hurt, lob, mode, pace, popFoe, puff, roll, say, type Across, type Layer, type Plat, type Trick } from './core';
import { STEP, type Keys } from './types';

export type Act = 'swing' | 'paint' | 'pull' | 'hop';
export type Goal = { x: number; y?: number; layer?: Layer; act?: boolean };
export type TrickRules = {
  init?: (s: Across) => void;
  before?: (s: Across, keys: Keys) => void;
  /** Extra push on the hero, in units a second. */
  push?: (s: Across) => number;
  /** How strong the next jump is. 1 is ordinary. */
  jump?: (s: Across) => number;
  air?: (s: Across, keys: Keys) => void;
  step: (s: Across, keys: Keys) => void;
  wake?: (s: Across) => void;
  goal: (s: Across) => Goal;
  /** What the action button would do right now, or null if nothing. */
  canAct?: (s: Across) => Act | null;
};
const passed = (s: Across, n: number) => s.boss.t >= n && s.boss.t - STEP < n;
const tell = (s: Across, what: string, x: number, kind: 'gap' | 'tab') => {
  if (s.told === what) return;
  s.told = what;
  say(s, kind, x, FLOOR);
};
/** The next place to pick something up, or just onward. */
const onward = (s: Across): Goal => ({ x: s.hero.x + 160 });

/* ---------- Wet Ink ---------- */
const PAINT_REACH = 56;
const ghostNear = (s: Across) => s.ghosts.find((g) => g.k === 0 && ((s.hero.x > g.x0 - PAINT_REACH && s.hero.x < g.x0 + 10) || (s.hero.x < g.x1 + PAINT_REACH && s.hero.x > g.x1 - 10)));
const paint: TrickRules = {
  step(s) {
    const h = s.hero;
    const b = s.boss;
    s.soak = Math.max(s.soak, h.x + 44);
    const g = h.on >= 0 ? ghostNear(s) : undefined;
    if (g) tell(s, `g${g.x0}`, g.x0, 'gap');
    if (s.actNow && h.act <= 0.05) {
      h.act = 0.34;
      say(s, 'swing', h.x + h.face * 18, h.y - 20);
      if (g) {
        g.k = STEP;
        say(s, 'paint', (g.x0 + g.x1) / 2, g.y - g.rise);
      }
      for (const f of s.foes) if (f.alive && (f.x - h.x) * h.face > -8 && (f.x - h.x) * h.face < 38 && Math.abs(s.plats[f.plat].y - h.y) < 34) popFoe(s, f);
      for (const q of s.shots)
        if (q.warn <= 0 && (q.x - h.x) * h.face > -8 && (q.x - h.x) * h.face < 34 && Math.abs(q.y - (h.y - 18)) < 34) {
          q.life = 0;
          puff(s, 'splash', q.x, q.y);
        }
    }
    for (const q of s.ghosts) {
      if (q.k <= 0 || q.k >= 1) continue;
      q.k = Math.min(1, q.k + STEP / 0.42);
      if (q.k < 1) continue;
      const n = 6;
      for (let i = 0; i < n; i++) addPlat(s, { kind: 'painted', x: q.x0 + ((q.x1 - q.x0) * i) / n, w: (q.x1 - q.x0) / n, y: q.y - Math.sin(((i + 0.5) / n) * Math.PI) * q.rise });
    }
    for (const d of s.drips) {
      if (Math.abs(d.x - h.x) > 170 || s.phase !== 'play') continue;
      d.wait -= STEP * pace(s);
      if (d.wait > 0) continue;
      d.wait = d.every;
      s.shots.push({ kind: 'drip', x: d.x, y: 14, vx: 0, vy: 0, g: 260, r: 6, warn: 0.8, t: 0, life: 1.04, layer: 0 });
    }
    if (s.phase !== 'boss') return;
    /* The Big Smudge */
    s.drain = Math.min(1, s.drain + STEP / 1.2);
    if (h.x > b.x - 52) {
      h.x = b.x - 52;
      h.vx = Math.min(0, h.vx);
    }
    const left = s.lv.arena.x + 26;
    const right = b.x - 62;
    if (b.mode === 'rise' && b.t > 1.3) mode(s, 'idle');
    else if (b.mode === 'idle' && b.t > 0.9) mode(s, b.n++ % 2 ? 'spit' : 'aim');
    else if (b.mode === 'spit') {
      for (let i = 0; i < 3; i++) if (passed(s, 0.15 + i * 0.42)) lob(s, 'drop', [b.x - 30, FLOOR - 84], [clamp(h.x + (i - 1) * 34, left - 10, right), FLOOR], 1 / pace(s), { r: 6 });
      if (b.t > 2) mode(s, 'aim');
    } else if (b.mode === 'aim') {
      if (b.t < 0.62) b.aimX = clamp(h.x, left, right);
      if (passed(s, 0.05)) say(s, 'aim', b.aimX, FLOOR);
      if (b.t > 1.05 / pace(s)) {
        mode(s, 'stuck');
        say(s, 'slam', b.aimX, FLOOR);
        puff(s, 'splash', b.aimX - 12, FLOOR - 4);
        puff(s, 'splash', b.aimX + 12, FLOOR - 4);
        if (Math.abs(h.x - b.aimX) < 18 && h.y > FLOOR - 46) hurt(s, b.aimX);
      }
    } else if (b.mode === 'stuck') {
      if (passed(s, 0.2)) say(s, 'stuck', b.aimX, FLOOR);
      const near = Math.abs(h.x - b.aimX);
      const swung = h.act > 0.1 && near < 40;
      const stomped = near < 17 && h.vy > 30 && h.y > FLOOR - 44 && h.y < FLOOR - 12 && h.on < 0;
      if (swung || stomped) {
        if (stomped) h.vy = -190;
        hitBoss(s, b.aimX, FLOOR - 24);
        mode(s, 'ouch');
      } else if (b.t > (s.gentle ? 3 : 2.2)) mode(s, 'idle');
    } else if (b.mode === 'ouch' && b.t > 1.1) mode(s, 'idle');
  },
  before(s) {
    if (s.phase === 'rescue' || s.phase === 'won') s.burst = Math.min(1, s.burst + STEP / 1.4);
  },
  wake: (s) => mode(s, 'rise'),
  goal(s) {
    const b = s.boss;
    if (s.phase !== 'boss') {
      const g = ghostNear(s);
      return g && s.hero.on >= 0 ? { x: s.hero.x + 4, act: true } : onward(s);
    }
    const mid = s.lv.arena.x + 74;
    if (b.mode === 'stuck') return { x: b.aimX + (s.hero.x < b.aimX ? -24 : 24), act: Math.abs(s.hero.x - b.aimX) < 36 };
    if (b.mode === 'aim' && b.t > 0.5) return { x: b.aimX > mid ? b.aimX - 44 : b.aimX + 44 };
    return { x: mid };
  },
  canAct: (s) => (s.hero.on >= 0 && ghostNear(s) ? 'paint' : 'swing'),
};

/* ---------- Midnight Matinee ---------- */
export const BEAT = 0.5;
const nearBeat = (s: Across) => s.beatT < 0.27 || s.beatT > 0.73;
const beat: TrickRules = {
  before(s) {
    const was = s.beats;
    s.beats = Math.floor(s.t / BEAT);
    s.beatT = (s.t % BEAT) / BEAT;
    if (s.beats === was) return;
    const turn = Math.floor(s.beats / 4) % 2;
    for (const p of s.plats)
      if (p.kind === 'beat' && p.art !== 'help') {
        p.on = p.group === turn;
        p.k = p.on ? 1 : s.beats % 4 === 3 ? 0.5 : 0;
      }
  },
  jump(s) {
    if (!nearBeat(s)) return 1;
    s.onBeat = s.t;
    puff(s, 'ring', s.hero.x, s.hero.y - 4);
    return 1.22;
  },
  step(s, keys) {
    const h = s.hero;
    const b = s.boss;
    if (s.phase !== 'boss') return;
    const belt = s.plats.find((p) => p.kind === 'belt')!;
    if (h.y > belt.y + 3 && h.x > b.x - 74) {
      h.x = b.x - 74;
      h.vx = Math.min(0, h.vx);
    }
    belt.on = b.mode === 'tired';
    if (b.mode === 'rise' && b.t > 1.2) mode(s, 'idle');
    else if (b.mode === 'idle' && b.t > 0.7) {
      mode(s, 'suck');
      say(s, 'aim', b.x, b.y - 60);
    } else if (b.mode === 'suck' && b.t > 0.8) {
      mode(s, 'blow');
      say(s, 'roar', b.x - 40, b.y - 70);
    } else if (b.mode === 'blow') {
      const gap = 0.75 / pace(s);
      for (let i = 0; i < 3; i++) if (passed(s, 0.1 + i * gap)) s.shots.push({ kind: 'note', x: b.x - 66, y: FLOOR - 9, vx: -118 * pace(s), vy: 0, g: 0, r: 7, warn: 0, t: 0, life: 2.6, layer: 0 });
      if (b.t > 0.1 + gap * 3 + 0.2) {
        mode(s, 'tired');
        say(s, 'tired', b.x, b.y - 40);
      }
    } else if (b.mode === 'tired') {
      if (h.on === belt.id) {
        // The horn is in the way on the right, so he cannot run off that side.
        h.x = Math.min(h.x - 70 * STEP, belt.x + belt.w - 12);
        if (keys.x > 0) b.wound = Math.min(1, b.wound + STEP / 1.25);
        if (b.wound >= 1) {
          b.wound = 0;
          h.on = -1;
          h.vy = -250;
          h.vx = -150;
          h.knock = 0.5;
          h.safe = 1.2;
          hitBoss(s, b.x - 10, belt.y - 20);
          mode(s, 'ouch');
        }
      }
      if (b.t > (s.gentle ? 6 : 4.6)) mode(s, 'idle');
    } else if (b.mode === 'ouch' && b.t > 1.2) mode(s, 'idle');
  },
  wake(s) {
    mode(s, 'rise');
    addPlat(s, { kind: 'belt', x: s.boss.x - 62, y: FLOOR - 40, w: 86, on: false });
  },
  goal(s) {
    const b = s.boss;
    if (s.phase !== 'boss') return onward(s);
    if (b.mode === 'tired') {
      const belt = s.plats.find((p) => p.kind === 'belt')!;
      return { x: s.hero.on === belt.id ? belt.x + 120 : belt.x + 30, y: belt.y };
    }
    return { x: s.lv.arena.x + 64 };
  },
};

/* ---------- Rush Hour ---------- */
const LETTER = 46;
const WORDS = ['HONK', 'BEEP', 'VROOM', 'HONK', 'TOOT', 'BEEP', 'VROOM', 'HONK', 'BEEP', 'SCREECH', 'TOOT', 'VROOM', 'BEEP', 'HONK'];
/** How each word's letters step up and down. */
const SHAPES = [[0, 0, 0, 0, 0, 0, 0], [0, -14, 0, -14, 0, -14, 0], [0, -12, -24, -12, 0, 0, 0], [0, 0, -18, -18, 0, 0, 0], [0, -10, -20, -30, -20, -10, 0]];
export const STREET = 142;
/** Each letter knows its word and its place in it ("HONK0"), so the picture can say it in any language. */
function street(s: Across, word: string, gap: number, shape: number[], foe: number, picks: boolean): void {
  const x0 = s.built + gap;
  for (let i = 0; i < word.length; i++) {
    const p = addPlat(s, { kind: 'letter', x: x0 + i * LETTER, w: LETTER - 2, y: STREET + shape[i % shape.length], art: `${word}${i}`, group: i === 0 ? 1 : 0 });
    if (i === foe) s.foes.push({ id: s.foes.length, x: p.x + p.w / 2, plat: p.id, dir: -1, alive: true, layer: 0, t: 0 });
    if (picks && i === Math.floor(word.length / 2)) s.picks.push({ x: p.x + p.w / 2, y: p.y - 52, got: false, layer: 0 });
  }
  s.built = x0 + word.length * LETTER;
}
const LIGHT_UP = 52;
/** The top step of the shouted stairs. The light hangs over it. */
const LAST = 'BLAT3';
/** The traffic light that comes next, right after a word that climbs. */
export const nextLight = (s: Across): { x: number; y: number } | null => {
  const last = s.plats.filter((p) => p.art === LAST && p.x + p.w > s.hero.x - 6).sort((a, b) => a.x - b.x)[0];
  return last ? { x: last.x + last.w - 10, y: last.y - LIGHT_UP } : null;
};
const ride: TrickRules = {
  init(s) {
    s.built = -10;
    street(s, 'HONK', 0, SHAPES[0], -1, false);
    for (let i = 1; i < WORDS.length; i++) street(s, WORDS[i], 38 + (i % 4) * 6, SHAPES[i % SHAPES.length], i > 2 && i % 2 ? WORDS[i].length - 2 : -1, i % 2 === 0 && s.picks.length < 6);
    s.save = { x: 30, layer: 0 };
  },
  step(s) {
    const h = s.hero;
    const b = s.boss;
    if (h.on >= 0 && s.plats[h.on].group === 1 && s.save.x < s.plats[h.on].x) {
      s.save.x = s.plats[h.on].x + 12;
      if (h.hearts < 3 && s.phase === 'play' && s.plats[h.on].id % 3 === 0) {
        h.hearts = 3;
        say(s, 'save', h.x, h.y);
      }
    }
    if (s.phase !== 'boss') return;
    b.x = s.cam + s.viewW - 34;
    b.y = FLOOR;
    if (b.mode === 'rise' && b.t > 1) mode(s, 'idle');
    if (b.mode === 'ouch' && b.t > 1.1) mode(s, 'idle');
    /* keep building: a flat word, then BLAT! as stairs, with a light at the top */
    while (s.built < h.x + 640) {
      const n = b.n++;
      street(s, WORDS[(n * 5 + 1) % WORDS.length], 44, SHAPES[n % 2], n > 0 ? 2 : -1, false);
      const x0 = s.built + 40;
      for (let i = 0; i < 4; i++) addPlat(s, { kind: 'letter', x: x0 + i * (LETTER + 4), w: LETTER + 2, y: STREET - 4 - i * 25, art: `BLAT${i}`, group: i === 0 ? 1 : 0 });
      s.built = x0 + 4 * (LETTER + 4);
    }
    const light = nextLight(s);
    if (light && Math.abs(light.x - h.x) < 300) tell(s, `l${light.x}`, light.x, 'gap');
    if (light && b.hurt <= 0 && Math.abs(h.x + 6 - light.x) < 17 && Math.abs(h.y - 22 - light.y) < 22) {
      hitBoss(s, light.x, light.y);
      if (s.boss.hp > 0) mode(s, 'ouch');
      else {
        // Every other word falls away, and he lands on one big GO.
        for (const p of s.plats) p.on = false;
        addPlat(s, { kind: 'letter', art: 'GO', x: h.x - 60, w: 520, y: STREET });
        s.lv.cage = h.x + 84;
        s.lv.length = h.x + 900;
      }
    }
  },
  wake: (s) => mode(s, 'rise'),
  goal: onward,
};

/* ---------- Paper Creek ---------- */
const tabNear = (s: Across) => s.tabs.find((t) => t.k === 0 && t.layer === s.hero.layer && Math.abs(t.x - s.hero.x) < 26);
const otherPage = (s: Across): boolean => {
  const to = s.hero.layer ? 0 : 1;
  return s.plats.some((p) => p.on && p.layer === to && p.kind !== 'beam' && s.hero.x > p.x - 2 && s.hero.x < p.x + p.w + 2);
};
/** Where the monster's own tab sticks out. */
export const TELLER_TAB = 70;
const page: TrickRules = {
  step(s) {
    const h = s.hero;
    const b = s.boss;
    const tab = h.on >= 0 ? tabNear(s) : undefined;
    if (tab) tell(s, `t${tab.x}`, tab.x, 'tab');
    const bossTab = b.mode === 'stuck' && h.layer === 0 && Math.abs(h.x - (b.x - TELLER_TAB)) < 28;
    if (s.actNow && h.on >= 0 && h.hop <= 0) {
      if (bossTab) {
        h.act = 0.4;
        say(s, 'pull', h.x, h.y);
        hitBoss(s, b.x, b.y - 60);
        mode(s, 'ouch');
      } else if (tab) {
        tab.k = STEP;
        h.act = 0.4;
        say(s, 'pull', tab.x, h.y);
      } else if (otherPage(s)) {
        h.layer = h.layer ? 0 : 1;
        h.hop = STEP;
        h.on = -1;
        say(s, 'hop', h.x, h.y, h.layer);
      } else {
        say(s, 'nope', h.x, h.y);
        h.vy = -70;
        h.on = -1;
      }
    }
    for (const t of s.tabs) {
      if (t.k <= 0 || t.k >= 1) continue;
      t.k = Math.min(1, t.k + STEP / 0.5);
      for (const id of t.pops) {
        s.plats[id].k = t.k;
        if (t.k >= 1) s.plats[id].on = true;
      }
    }
    for (const d of s.drips) {
      if (d.x < h.x - 40 || d.x > h.x + 200 || s.phase !== 'play') continue;
      d.wait -= STEP * pace(s);
      if (d.wait > 0) continue;
      d.wait = d.every;
      s.shots.push({ kind: 'plane', x: s.cam + s.viewW + 14, y: floorOf(h.layer) - 14, vx: -104 * pace(s), vy: 0, g: 0, r: 7, warn: 0.6, t: 0, life: 3.4, layer: h.layer });
      say(s, 'warn', h.x + 80, h.y);
    }
    if (s.phase !== 'boss') return;
    if (h.x > b.x - 56) h.x = b.x - 56;
    if (b.mode === 'rise' && b.t > 1.2) mode(s, 'look');
    else if (b.mode === 'look') {
      b.aimLayer = h.layer;
      if (b.t > 1.1 / pace(s)) {
        mode(s, 'aim');
        say(s, 'aim', b.x - 80, floorOf(b.aimLayer), b.aimLayer);
      }
    } else if (b.mode === 'aim' && b.t > 0.95 / pace(s)) {
      mode(s, 'chomp');
      say(s, 'slam', b.x - 80, floorOf(b.aimLayer));
    } else if (b.mode === 'chomp') {
      if (b.t > 0.06 && b.t < 0.3 && h.layer === b.aimLayer && h.hop <= 0 && h.y > floorOf(h.layer) - 60) hurt(s, b.x);
      if (b.t > 0.42) {
        mode(s, 'stuck');
        say(s, 'stuck', b.x - TELLER_TAB, FLOOR);
      }
    } else if (b.mode === 'stuck' && b.t > (s.gentle ? 4.4 : 3.2)) mode(s, 'look');
    else if (b.mode === 'ouch' && b.t > 1.1) mode(s, 'look');
  },
  wake: (s) => mode(s, 'rise'),
  goal(s) {
    const h = s.hero;
    const b = s.boss;
    if (s.phase === 'boss') {
      if (b.mode === 'aim' || b.mode === 'chomp') return { x: b.x - 110, layer: b.aimLayer ? 0 : 1 };
      if (b.mode === 'stuck') return { x: b.x - TELLER_TAB, layer: 0, act: h.layer === 0 && Math.abs(h.x - (b.x - TELLER_TAB)) < 24 };
      return { x: b.x - 110 };
    }
    const tab = s.tabs.find((t) => t.k === 0 && t.x > h.x - 60 && t.x < h.x + 130);
    if (tab) return { x: tab.x, layer: tab.layer, act: tab.layer === h.layer && Math.abs(tab.x - h.x) < 22 };
    return onward(s);
  },
  canAct: (s) => (s.hero.on < 0 ? null : (s.boss.mode === 'stuck' && s.hero.layer === 0 && Math.abs(s.hero.x - (s.boss.x - TELLER_TAB)) < 28) || tabNear(s) ? 'pull' : otherPage(s) ? 'hop' : null),
};

/* ---------- The Blue Norther ---------- */
const GUST = { calm: 1.5, warn: 0.8, blow: 1.9, rest: 1 };
const GUST_ALL = GUST.calm + GUST.warn + GUST.blow + GUST.rest;
const wind: TrickRules = {
  before(s) {
    let to = 0;
    if (s.phase === 'play') {
      const n = Math.floor(s.t / GUST_ALL);
      const t = s.t % GUST_ALL;
      const dir = n % 2 ? -1 : 1;
      s.gust = t > GUST.calm && t < GUST.calm + GUST.warn + GUST.blow ? dir : 0;
      if (t >= GUST.calm && t - STEP < GUST.calm) say(s, 'warn', s.hero.x, s.hero.y, dir);
      if (t > GUST.calm + GUST.warn && t < GUST.calm + GUST.warn + GUST.blow) to = dir;
      if (t >= GUST.calm + GUST.warn && t - STEP < GUST.calm + GUST.warn) say(s, 'gust', s.hero.x, s.hero.y, dir);
    } else if (s.phase === 'boss' && s.boss.mode === 'gust' && s.boss.t > 0.7) to = -1;
    s.wind += (to - s.wind) * Math.min(1, 4 * STEP);
  },
  push: (s) => s.wind * (s.hero.on >= 0 ? 24 : 62),
  air(s, keys) {
    const h = s.hero;
    for (const d of s.drafts) {
      // On Gentle the updraft carries you by itself. On Classic you hold Jump to catch it.
      if (!d.on || h.x < d.x0 - 4 || h.x > d.x1 + 4 || h.y < d.top || !(keys.jump || s.gentle)) continue;
      if (s.t - d.t > 0.8) say(s, 'updraft', h.x, h.y);
      d.t = s.t;
      h.vy += (-150 - h.vy) * Math.min(1, 7 * STEP);
      h.glide = true;
      h.hold = false;
    }
  },
  step(s) {
    const h = s.hero;
    const b = s.boss;
    if (s.phase === 'play') {
      s.gustIn -= STEP * pace(s);
      if (s.gustIn <= 0 && s.wind < -0.5) {
        s.gustIn = 1.6;
        s.shots.push({ kind: 'weed', x: s.cam + s.viewW + 16, y: FLOOR - 9, vx: -120 * pace(s), vy: 0, g: 0, r: 8, warn: 0, t: 0, life: 3.4, layer: 0 });
      }
      return;
    }
    if (s.phase !== 'boss') return;
    const draft = s.drafts[s.drafts.length - 1];
    draft.on = b.mode === 'draft';
    if (b.mode === 'rise' && b.t > 1.4) mode(s, 'zap');
    else if (b.mode === 'zap') {
      const gap = 0.95 / pace(s);
      for (let i = 0; i < 3; i++)
        if (passed(s, 0.2 + i * gap)) {
          const x = clamp(h.x + (i === 1 ? (roll(s) - 0.5) * 50 : 0), s.lv.arena.x + 14, s.lv.arena.x + s.lv.arena.w - 14);
          s.shots.push({ kind: 'zap', x, y: FLOOR - 4, vx: 0, vy: 0, g: 0, r: 9, warn: 0.9 / pace(s), t: 0, life: 0.2, layer: 0 });
          say(s, 'warn', x, FLOOR, 0);
        }
      if (b.t > 0.2 + gap * 3 + 0.7) {
        mode(s, 'gust');
        say(s, 'warn', h.x, h.y, -1);
      }
    } else if (b.mode === 'gust') {
      if (passed(s, 0.7)) say(s, 'gust', h.x, h.y, -1);
      if (passed(s, 0.8) || passed(s, 1.7)) s.shots.push({ kind: 'weed', x: s.lv.arena.x + s.lv.arena.w + 10, y: FLOOR - 9, vx: -124 * pace(s), vy: 0, g: 0, r: 8, warn: 0, t: 0, life: 3, layer: 0 });
      if (b.t > 3) {
        mode(s, 'draft');
        say(s, 'updraft', (draft.x0 + draft.x1) / 2, FLOOR);
      }
    } else if (b.mode === 'draft') {
      if (h.y < draft.top + 22 && h.x > draft.x0 - 24 && h.x < draft.x1 + 24) {
        hitBoss(s, h.x, h.y - 30);
        mode(s, 'ouch');
        h.vy = -60;
      } else if (b.t > (s.gentle ? 7 : 5)) mode(s, 'zap');
    } else if (b.mode === 'ouch' && b.t > 1.4) mode(s, 'zap');
  },
  wake: (s) => mode(s, 'rise'),
  goal(s) {
    const b = s.boss;
    if (s.phase !== 'boss') return onward(s);
    const d = s.drafts[s.drafts.length - 1];
    if (b.mode === 'draft') return { x: (d.x0 + d.x1) / 2, y: d.top };
    return { x: (d.x0 + d.x1) / 2 - 20 };
  },
};

/* ---------- The Iron Triceratops ---------- */
/** Sizes of the statue, measured from its middle. */
export const STATUE = { front: 118, head: [52, 108, 62], back: [-60, 38, 86], hatch: 8, stone: 38 } as const;
const bodies = (s: Across) => s.plats.filter((p) => p.kind === 'body');
function poseBodies(s: Across, on: boolean): void {
  const b = s.boss;
  const f = b.face;
  const [head, back] = bodies(s);
  if (!head || !back) return;
  const span = (p: Plat, a: number, z: number) => {
    p.x = b.x + (f > 0 ? a : -z);
    p.w = z - a;
  };
  span(head, STATUE.head[0], STATUE.head[1]);
  head.y = FLOOR - STATUE.head[2];
  span(back, STATUE.back[0], STATUE.back[1]);
  back.y = FLOOR - STATUE.back[2];
  head.on = on;
  back.on = on;
}
/** The two stones, left and right. */
export const stones = (s: Across): Plat[] => s.plats.filter((p) => p.art === 'stone').sort((a, b) => a.x - b.x);
const statue: TrickRules = {
  init(s) {
    s.boss.x = s.lv.arena.x + s.lv.arena.w / 2 + 10;
    addPlat(s, { kind: 'body', x: 0, y: 0, w: 1, on: false });
    addPlat(s, { kind: 'body', x: 0, y: 0, w: 1, on: false });
  },
  step(s) {
    const h = s.hero;
    const b = s.boss;
    if (s.phase === 'play') return;
    const [left, right] = stones(s);
    s.light = Math.min(1, s.light + STEP / 2.2);
    poseBodies(s, b.mode === 'dizzy');
    /* the stones are solid: climb on top, there is no hiding behind them */
    for (const st of [left, right])
      if (h.y > st.y + 6 && h.x > st.x - 7 && h.x < st.x + st.w + 7) {
        h.x = st === left ? st.x + st.w + 7 : st.x - 7;
        h.vx = 0;
      }
    const front = b.x + b.face * STATUE.front;
    if (b.mode === 'wake' && b.t > 2.2) {
      b.face = h.x < b.x ? -1 : 1;
      mode(s, 'aim');
    } else if (b.mode === 'aim') {
      if (passed(s, 0.05)) say(s, 'aim', front, FLOOR - 40, b.face);
      if (b.t > 1.5 / pace(s)) {
        mode(s, 'charge');
        say(s, 'charge', front, FLOOR);
      }
    } else if (b.mode === 'charge') {
      b.x += b.face * 172 * pace(s) * Math.min(1, b.t * 2.5) * STEP;
      if (Math.floor(b.t * 9) !== Math.floor((b.t - STEP) * 9)) puff(s, 'dust', b.x - b.face * 60, FLOOR);
      const wall = b.face < 0 ? left.x + left.w + 2 : right.x - 2;
      const nose = b.x + b.face * STATUE.front;
      if (h.y > FLOOR - 34 && Math.abs(h.x - (nose - b.face * 30)) < 38) hurt(s, nose - b.face * 60);
      if ((b.face < 0 && nose <= wall) || (b.face > 0 && nose >= wall)) {
        b.x = wall - b.face * STATUE.front;
        mode(s, 'dizzy');
        // Each crash cracks that stone a little more. It never breaks: he needs it.
        const hit = b.face < 0 ? left : right;
        hit.group = (hit.group ?? 0) + 1;
        say(s, 'crash', wall, FLOOR - 30);
        puff(s, 'poof', wall, FLOOR - 30);
        puff(s, 'dust', wall, FLOOR);
      }
    } else if (b.mode === 'dizzy') {
      if (passed(s, 0.3)) say(s, 'stuck', b.x, FLOOR - 90);
      const back = bodies(s)[1];
      const hatch = b.x - b.face * STATUE.hatch;
      if (h.on === back.id && Math.abs(h.x - hatch) < 11) {
        h.on = -1;
        h.vy = -240;
        h.vx = -b.face * 120;
        h.knock = 0.55;
        h.safe = 1.4;
        hitBoss(s, hatch, back.y - 8);
        mode(s, 'ouch');
      } else if (b.t > (s.gentle ? 6.5 : 5)) {
        mode(s, 'turn');
        say(s, 'roar', b.x, FLOOR - 70);
      }
    } else if ((b.mode === 'ouch' && b.t > 1.3) || (b.mode === 'turn' && b.t > 0.7)) {
      b.face = h.x < b.x ? -1 : 1;
      mode(s, 'aim');
    }
  },
  before(s) {
    if (s.phase !== 'rescue' && s.phase !== 'won') return;
    /* free at last: it walks over, and the sun comes up */
    s.light = Math.min(2, s.light + STEP / 2.6);
    const b = s.boss;
    const go = s.lv.cage + 78 - b.x;
    b.face = -1;
    b.x += Math.sign(go) * Math.min(Math.abs(go), 120 * STEP);
  },
  wake: (s) => mode(s, 'wake'),
  goal(s) {
    const b = s.boss;
    const h = s.hero;
    if (s.phase !== 'boss') return onward(s);
    const [left, right] = stones(s);
    if (b.mode === 'dizzy') {
      const [head] = bodies(s);
      const hatch = b.x - b.face * STATUE.hatch;
      return h.y <= head.y + 4 ? { x: hatch, y: FLOOR - STATUE.back[2] } : h.y <= FLOOR - STATUE.stone + 4 ? { x: b.x + b.face * 84, y: head.y } : { x: b.face < 0 ? left.x + 16 : right.x + right.w - 16, y: left.y };
    }
    const mine = h.x < b.x ? left : right;
    return { x: mine.x + mine.w / 2, y: mine.y };
  },
};

export const TRICKS: Record<Trick, TrickRules> = { paint, beat, ride, page, wind, statue };
