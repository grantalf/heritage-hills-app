/**
 * The rules of The Quilting Bee and Piñata Drop, played by hand and by robots,
 * and what a finger on the picture turns into.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pinataRobot, quiltRobot } from '../src/lib/worlds/board-robots';
import { BOARD, fitStage } from '../src/lib/worlds/fit';
import { sceneOf } from '../src/lib/worlds/looks';
import { lookAhead } from '../src/lib/worlds/looks/pinata';
import { quiltTop, quiltX, quiltY, toQuilt } from '../src/lib/worlds/looks/quilt';
import { MoveTape, neat, packMoves, type BoardMove } from '../src/lib/worlds/moves';
import * as P from '../src/lib/worlds/pinata';
import * as Q from '../src/lib/worlds/quilt';
import { emptyProgress, parseProgress } from '../src/lib/arcade/progress';
import { worldInfo } from '../src/lib/worlds/catalog';
import { bestFinds, bestTally, recordRescue } from '../src/lib/worlds/progress';
import { REPLAYS } from '../src/lib/worlds/replays.generated';
import { Pen } from '../src/lib/worlds/scene';
import { newHand, REPLAY, tallyOf, WorldSession } from '../src/lib/worlds/session';
import { NO_KEYS, STEP, type WorldEvent } from '../src/lib/worlds/types';

Pen.strict = true;

// ---------- The Quilting Bee ----------

const quilt = (o: Partial<Q.QuiltState> = {}, gentle = true): Q.QuiltState => {
  const s = Q.createQuilt({ gentle, seed: 3 });
  for (const id of Q.HELPERS) s.cards.push({ id, rest: 0, since: 9 });
  // Far from any wave, so nobody comes unless the test asks.
  return Object.assign(s, { clock: 0.5, buttons: 50, sky: 999 }, o);
};
/** Plays `secs` seconds and gives back everything that happened. */
function sewFor(s: Q.QuiltState, secs: number, moves: Q.QuiltMove[] = []): WorldEvent[] {
  const all: WorldEvent[] = [];
  for (let i = 0; i < secs * 60; i++) {
    Q.stepQuilt(s, i ? [] : moves);
    all.push(...s.events);
    s.events = [];
  }
  return all;
}
const sew = (s: Q.QuiltState, who: Q.HelperId, c: number, r: number): void => {
  Q.cardOf(s, who)!.rest = 0;
  Q.moveQuilt(s, { do: 'sew', who, c, r });
};
const yarn = (s: Q.QuiltState, kind: Q.TangleKind, c: number, y: number, o: Partial<Q.Tangle> = {}): Q.Tangle => {
  const g: Q.Tangle = { id: (s.ids += 1), kind, c, y, hp: Q.TANGLES[kind].hp, most: Q.TANGLES[kind].hp, pace: Q.TANGLES[kind].pace, sleepy: 0, on: -1, hurt: 0, vault: 0, from: 0, to: 0, vaulted: false, back: 0, pulls: 0, t: 0, ...o };
  s.tangles.push(g);
  return g;
};
const did = (all: WorldEvent[], kind: string): number => all.filter((e) => e.kind === kind).length;

test('sewing costs buttons, rests the card, and never lands on somebody else', () => {
  const s = quilt({ buttons: 5 });
  Q.moveQuilt(s, { do: 'sew', who: 'cotton', c: 1, r: 4 });
  assert.equal(s.buttons, 1);
  assert.equal(s.patches.length, 1);
  assert.ok(Q.cardOf(s, 'cotton')!.rest > 0);
  s.events = [];
  Q.moveQuilt(s, { do: 'sew', who: 'possum', c: 1, r: 4 });
  Q.moveQuilt(s, { do: 'sew', who: 'cotton', c: 2, r: 4 });
  Q.moveQuilt(s, { do: 'sew', who: 'possum', c: 9, r: 4 });
  assert.equal(s.patches.length, 1);
  assert.equal(s.buttons, 1);
  assert.deepEqual(s.events.map((e) => [e.kind, e.n]), [['nope', 2], ['nope', 0]]);
});

test('the same critter on its own square again is stitched with gold and flicks two at a time', () => {
  const s = quilt();
  sew(s, 'cotton', 2, 4);
  sew(s, 'cotton', 2, 4);
  assert.equal(s.patches.length, 1);
  assert.equal(s.patches[0].lv, 2);
  assert.equal(Q.canDouble(s.patches[0], 'cotton'), false);
  yarn(s, 'bundle', 2, 0);
  s.patches[0].t = 1;
  s.patches[0].wait = 0;
  Q.stepQuilt(s);
  assert.equal(s.flicks.length, 2);
});

test('neighbors help each other: quicker beside Buzz, tougher beside Thimble, sleepy buttons beside Ollie', () => {
  const flicks = (friend: Q.HelperId | null) => {
    const s = quilt();
    sew(s, 'cotton', 2, 4);
    if (friend) sew(s, friend, 2, 5);
    yarn(s, 'bundle', 2, 0, { hp: 999, pace: 0 });
    return did(sewFor(s, 12), 'flick');
  };
  assert.ok(flicks('buzz') > flicks(null));
  const left = (friend: Q.HelperId | null) => {
    const s = quilt();
    sew(s, 'ollie', 2, 4);
    if (friend) sew(s, friend, 2, 5);
    sewFor(s, 0.5);
    yarn(s, 'tangle', 2, 4.1, { hp: 999 });
    sewFor(s, 4);
    return s.patches.find((p) => p.kind === 'ollie')?.hp ?? 0;
  };
  assert.ok(left('turtle') > left(null) + 0.5);
  const s = quilt();
  sew(s, 'cotton', 2, 4);
  sew(s, 'ollie', 1, 4);
  sewFor(s, 0.6);
  s.patches.find((p) => p.kind === 'cotton')!.wait = 0;
  const g = yarn(s, 'bundle', 2, 1, { hp: 999 });
  // Ollie himself is out of reach here, so only the button can have done it.
  s.patches.find((p) => p.kind === 'ollie')!.wait = 99;
  sewFor(s, 1);
  assert.ok(g.sleepy > 0);
});

test('the zipper saves a strip once; the next one costs a heart; no hearts means the part starts over with more buttons', () => {
  const s = quilt();
  const run = (n: number) => {
    yarn(s, 'tangle', 3, 6.1);
    return sewFor(s, n);
  };
  const first = run(2);
  assert.equal(did(first, 'zip'), 1);
  assert.equal(s.hero.hearts, 3);
  assert.equal(s.zips[3].ready, false);
  assert.equal(did(run(1), 'hurt'), 1);
  assert.equal(s.hero.hearts, 2);
  run(1);
  const last = run(1);
  assert.equal(did(last, 'back'), 1);
  assert.equal(s.falls, 1);
  assert.equal(s.hero.hearts, 3);
  // One zipped up and three that got through. A fresh try does not wipe the count.
  assert.equal(tallyOf(s)?.score, 4);
  assert.ok(s.zips.every((z) => z.ready));
  assert.ok(s.buttons >= 8, `${s.buttons} buttons for another try`);
});

test('a snag swings over the first critter in its way, and Petunia frightens whoever bumps into her', () => {
  const s = quilt();
  sew(s, 'turtle', 0, 3);
  sewFor(s, 0.6);
  const g = yarn(s, 'snag', 0, 3.1);
  const all = sewFor(s, 1.5);
  assert.equal(did(all, 'hop'), 1);
  assert.ok(g.y > 4 && g.vaulted);
  const q = quilt();
  sew(q, 'possum', 1, 3);
  sewFor(q, 2.6);
  yarn(q, 'tangle', 1, 2.9);
  assert.equal(did(sewFor(q, 0.3), 'boo'), 1);
  assert.equal(q.tangles.length, 0);
});

test('buttons come over by themselves, and sliding over them never pulls at a knot', () => {
  const s = quilt({ buttons: 0 });
  s.loose.push({ id: 900, x: 2, y: 3, to: 3, t: 0, star: false, got: 0 });
  sewFor(s, 4);
  assert.equal(s.buttons, 1);
  assert.equal(s.picked, 0);
  s.loose.push({ id: 901, x: 2, y: 3, to: 3, t: 0, star: false, got: 0 });
  Q.moveQuilt(s, { do: 'sweep', x: 2.2, y: 3.1 });
  assert.equal(s.picked, 1);
  s.lasso = { c: 2, r: 3, t: 0, knots: 3 };
  Q.moveQuilt(s, { do: 'sweep', x: 2.5, y: 3.4 });
  assert.equal(s.lasso.knots, 3);
  for (let i = 0; i < 3; i++) Q.moveQuilt(s, { do: 'tap', x: 2.5, y: 3.4 });
  assert.equal(s.lasso, null);
});

test('nobody can lose at the quilt: a player who does nothing is offered the same part again and again', () => {
  const s = Q.createQuilt({ gentle: false, seed: 2 });
  for (let i = 0; i < 60 * 60 * 4; i++) {
    Q.stepQuilt(s);
    s.events = [];
    assert.ok(s.hero.hearts > 0 && s.part < 3);
  }
  assert.ok(s.falls > 0);
});

test('a robot that sews on the wrong squares a third of the time still reaches the morning', () => {
  for (const gentle of [true, false]) {
    const s = Q.createQuilt({ gentle, seed: 7 });
    const bot = quiltRobot(45, 0.33, 7);
    let i = 0;
    for (; i < 60 * 60 * 12 && s.phase !== 'rescue'; i++) {
      Q.stepQuilt(s, bot(s));
      s.events = [];
    }
    assert.equal(s.phase, 'rescue', `${gentle ? 'Gentle' : 'Classic'}: part ${s.part + 1} after ${s.t.toFixed(0)} s`);
  }
});

test('the rare moments of the quilt have all their pictures', () => {
  const states: Q.QuiltState[] = [];
  const s = quilt({ part: 3, phase: 'boss' });
  Object.assign(s.boss, { awake: true, mode: 'roll', y: 1.1, x: 2.2 });
  for (const [who, c, r] of [['cotton', 3, 4], ['turtle', 3, 3], ['ollie', 2, 3], ['possum', 1, 3], ['buzz', 0, 5]] as const) sew(s, who, c, r);
  sew(s, 'cotton', 3, 4);
  sewFor(s, 0.8);
  s.lasso = { c: 3, r: 4, t: 1, knots: 3 };
  for (const kind of ['tangle', 'slip', 'bundle', 'snag'] as const) {
    for (const o of [{}, { sleepy: 2 }, { hurt: 0.28 }, { back: 1 }, { on: 1 }, { hp: 3 }, { hp: 10 }]) yarn(s, kind, 2, 1.5, o);
  }
  yarn(s, 'snag', 0, 2, { vault: 0.5, from: 2, to: 3 });
  s.zips[1].ready = false;
  s.zips[1].run = 0.4;
  s.zips[2].ready = false;
  for (const kind of ['undone', 'hit', 'sew', 'heart', 'hoot', 'puff', 'spark', 'bye'] as const) for (let n = 0; n < (kind === 'bye' ? 6 : kind === 'undone' || kind === 'hit' ? 4 : 1); n++) s.fx.push({ id: (s.ids += 1), kind, x: 2, y: 2, t: 0.1 + n * 0.12, n });
  states.push(s, { ...s, boss: { ...s.boss, mode: 'dizzy', t: 1 } }, { ...s, boss: { ...s.boss, cough: 0.4 } }, { ...s, shake: { x: 2.5, y: 3, t: 0.2 } });
  for (const p of [0.1, 0.4, 0.7, 1]) states.push({ ...s, patches: s.patches.map((q) => ({ ...q, act: p, hurt: 0.2, hp: q.hp * p * 0.5 })) });
  for (const won of [0.2, 0.9, 1.6, 2.1, 2.6, 3.4, 5]) states.push({ ...s, phase: 'rescue', won, boss: { ...s.boss, mode: 'undone' } });
  for (const g of states)
    for (const calm of [false, true])
      for (const hand of [undefined, { ...newHand(), card: 'cotton' as const }, { ...newHand(), card: 'ollie' as const, held: true, x: 1.5, y: 4 }, { ...newHand(), show: true }]) {
        const scene = sceneOf(g, { w: 200, h: calm ? BOARD.least.quilt : BOARD.most, calm, es: false, hand });
        for (const l of scene.layers) {
          const names = l.items.map((i) => ('s' in i ? `${i.k}|${i.s}` : i.k));
          assert.equal(new Set(names).size, names.length, `${l.k}: ${names.find((n, i) => names.indexOf(n) !== i)}`);
          assert.ok(l.items.every((i) => Number.isFinite(i.x) && Number.isFinite(i.y) && Number.isFinite(i.a)), l.k);
        }
      }
});

// ---------- Piñata Drop ----------

/** A small board of our own. Dots are empty spots. */
function party(rows: string[], hand: [number, number], gentle = true): P.PinataState {
  const s = P.createPinata({ gentle, seed: 5 });
  const codes: Record<string, number> = { w: P.WET, e: P.EGG, c: P.CAGE, b: P.BOSS };
  s.grid = rows.map((row, r) => Array.from({ length: P.wideOf(r) }, (_, c) => (!row[c] || row[c] === '.' ? null : { id: (s.ids += 1), k: codes[row[c]] ?? Number(row[c]), star: false, t: 0, ox: 0, oy: 0, vx: 0, vy: 0 })));
  s.cages = rows.join('').split('c').length - 1;
  Object.assign(s, { now: hand[0], next: hand[1], clock: 1, slide: 0 });
  s.events = [];
  return s;
}
function tossFor(s: P.PinataState, secs: number, moves: P.PinataMove[] = []): WorldEvent[] {
  const all: WorldEvent[] = [];
  for (let i = 0; i < secs * 60; i++) {
    P.stepPinata(s, i ? [] : moves);
    all.push(...s.events);
    s.events = [];
  }
  return all;
}
const kindsOf = (s: P.PinataState): string => s.grid.map((row) => row.map((q) => (q ? 'x' : '.')).join('')).join('/');

test('two alike stay up, three burst, and whatever hung from them falls', () => {
  const s = party(['...0c....', '...1....', '..1......'], [0, 0]);
  // Straight up lands beside the star, and two are not enough.
  const one = tossFor(s, 1.2, [{ do: 'toss', lean: -0.32 }]);
  assert.equal(did(one, 'stick'), 1);
  assert.equal(did(one, 'pop'), 0);
  const t = party(['..00c....', '..11....', '...2.....'], [0, 0]);
  const lean = P.bestToss(t).lean;
  const all = tossFor(t, 3, [{ do: 'toss', lean }]);
  assert.ok(did(all, 'pop') >= 3);
  assert.ok(all.some((e) => e.kind === 'drop' && e.n! >= 2));
  // One toss, and four came down: three stars and the moon that hung from them, or more.
  assert.equal(t.tossed, 1);
  assert.ok(t.most >= 4, `${t.most}`);
});

test('the dots never lie: every toss lands exactly where the path said', () => {
  let checked = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const s = P.createPinata({ gentle: true, seed });
    const bot = pinataRobot(20, 0.8, seed);
    for (let i = 0; i < 60 * 90 && s.phase !== 'rescue'; i++) {
      const [m] = bot(s);
      if (m?.do === 'toss' && P.canToss(s)) {
        const path = P.pathOf(s, m.lean);
        const kind = s.now;
        const then = P.copyPinata(s);
        P.stepPinata(then, [m]);
        while (then.fly) P.stepPinata(then);
        // When everything hung too low, the lowest ones have fallen by now.
        if (then.events.some((e) => e.kind === 'hurt' || e.kind === 'back')) continue;
        const here = P.at(then, path.r, path.c);
        // It either hangs in that spot or has just burst there.
        assert.ok(here?.k === kind || then.pops.some((p) => Math.hypot(p.x - P.spotX(path.r, path.c), p.y - P.spotY(path.r, s.low)) < 0.01), `seed ${seed}, toss ${s.tossed}`);
        checked += 1;
      }
      P.stepPinata(s, m ? [m] : []);
      s.events = [];
    }
  }
  assert.ok(checked > 60, `${checked} tosses`);
});

test('a painted egg sets off its neighbors, a wet piñata dries, and a cage opens', () => {
  const s = party(['..00e2c..', '..w.....'], [0, 0]);
  const all = tossFor(s, 2.5, [{ do: 'toss', lean: P.bestToss(s).lean }]);
  assert.ok(did(all, 'egg') === 1 && did(all, 'pop') >= 4, 'the egg took the moon beside it along');
  assert.equal(did(all, 'dry'), 1);
  const t = party(['...00c1..'], [0, 0]);
  const freed = tossFor(t, 2, [{ do: 'toss', lean: P.bestToss(t).lean }]);
  assert.equal(did(freed, 'free'), 1);
  assert.equal(t.birds.length, 1);
});

test('a big drop earns a golden egg, which bursts two rings around it', () => {
  const s = party(['..00..c..', '..12....', '..3412...', '..5611..'], [0, 5]);
  const all = tossFor(s, 1.5, [{ do: 'toss', lean: P.bestToss(s).lean }]);
  assert.equal(did(all, 'golden'), 1);
  assert.equal(s.now, P.GOLD);
  const t = party(['012345012', '12345012', '01234501c'], [P.GOLD, 0]);
  const before = kindsOf(t).split('x').length;
  tossFor(t, 1, [{ do: 'toss', lean: 0 }]);
  assert.ok(before - kindsOf(t).split('x').length >= 7);
});

test('misses put the lights out; then the beam comes down one row and the lights come back', () => {
  const s = party(['c0123456.'], [0, 1], false);
  const all: WorldEvent[] = [];
  for (let i = 0; i < 6; i++) {
    s.now = i % 7;
    // Always beside something else, so nothing bursts.
    const miss = Array.from({ length: 60 }, (_, j) => -1.2 + j * 0.04).find((lean) => P.pathOf(s, lean).group < 3)!;
    all.push(...tossFor(s, 2, [{ do: 'toss', lean: miss }]));
  }
  assert.equal(did(all, 'crank'), 1);
  assert.equal(s.low, 1);
  assert.equal(s.lights, s.lightsMax);
});

test('nobody can lose at the party: too low costs a heart, no hearts hangs the same board again', () => {
  const s = P.createPinata({ gentle: false, seed: 4 });
  let worst = 0;
  let again = 0;
  for (let i = 0; i < 60 * 60 * 6; i++) {
    // Somebody who only ever tosses straight up.
    P.stepPinata(s, P.canToss(s) ? [{ do: 'toss', lean: 0 }] : []);
    again += did(s.events, 'back');
    s.events = [];
    assert.ok(s.hero.hearts > 0);
    worst = Math.max(worst, s.grid.length + s.low);
  }
  assert.ok(worst <= P.DEEP, `${worst} rows`);
  assert.ok(again > 0 || s.board > 0 || s.phase !== 'play');
});

test('the next piñata is always one that still hangs there', () => {
  const s = P.createPinata({ gentle: true, seed: 9 });
  const bot = pinataRobot(10, 0.3, 9);
  for (let i = 0; i < 60 * 60 && s.phase !== 'rescue'; i++) {
    const was = s.tossed;
    const up = new Set(s.grid.flat().map((q) => q?.k));
    P.stepPinata(s, bot(s));
    s.events = [];
    if (s.tossed > was) assert.ok(up.has(s.next), `kind ${s.next}`);
  }
});

test('when nothing holds him any more, the Wet Blanket falls into the candy, and three falls make him happy', () => {
  const s = P.createPinata({ gentle: true, seed: 3 });
  const bot = pinataRobot(20, 0, 3);
  const all: WorldEvent[] = [];
  for (let i = 0; i < 60 * 400 && s.phase !== 'won'; i++) {
    P.stepPinata(s, bot(s));
    all.push(...s.events);
    s.events = [];
  }
  assert.equal(s.phase, 'won');
  assert.equal(did(all, 'splat'), 3);
  assert.deepEqual(all.filter((e) => e.kind === 'bosshit').map((e) => e.n), [2, 1, 0]);
  assert.equal(did(all, 'bosspoof'), 1);
});

test('every board is the right shape, and nothing on it hangs in the air', () => {
  let stars = 0;
  P.BOARDS.forEach((b, n) => {
    assert.ok(b.rows.length < P.DEEP - 1, `board ${n + 1}`);
    b.rows.forEach((row, r) => assert.equal(row.length, P.wideOf(r), `board ${n + 1}, row ${r + 1}`));
    stars += b.rows.join('').replace(/[^A-G]/g, '').length;
    assert.equal(b.rows.join('').includes('b'), n >= P.BOARDS.length - P.HIS);
    // Everything is tied to the beam, one way or another.
    const held = new Set<string>();
    const edge: [number, number][] = [...b.rows[0]].flatMap((ch, c) => (ch === '.' ? [] : [[0, c] as [number, number]]));
    edge.forEach(([r, c]) => held.add(`${r},${c}`));
    for (let i = 0; i < edge.length; i++) for (const [r, c] of P.around(edge[i][0], edge[i][1])) if ((b.rows[r]?.[c] ?? '.') !== '.' && !held.has(`${r},${c}`)) {
      held.add(`${r},${c}`);
      edge.push([r, c]);
    }
    assert.equal(held.size, b.rows.join('').replace(/\./g, '').length, `board ${n + 1}`);
  });
  assert.equal(stars, 6);
});

test('looking ahead names exactly the ones that will burst and fall', () => {
  const s = party(['..00c....', '..11....', '...2.....'], [0, 0]);
  const lean = P.bestToss(s).lean;
  const { pop, fall } = lookAhead(s, lean);
  P.stepPinata(s, [{ do: 'toss', lean }]);
  while (s.fly) P.stepPinata(s);
  assert.deepEqual([...pop].sort(), s.pops.map((p) => p.id).sort());
  assert.deepEqual([...fall].sort(), s.falls_.map((p) => p.id).sort());
});

// ---------- moves and the session ----------

test('moves survive being written down as text', () => {
  const all: BoardMove[][] = [[], [{ do: 'sew', who: 'ollie', c: 3, r: 5 }], [], [], [{ do: 'tap', x: 2.51, y: -0.42 }, { do: 'toss', lean: -0.345 }], [{ do: 'swap' }]];
  const tape = new MoveTape(packMoves(all));
  assert.deepEqual(all.map(() => tape.take()), all);
  assert.ok(tape.done);
  assert.deepEqual(neat({ do: 'toss', lean: 0.12345 }), { do: 'toss', lean: 0.123 });
  for (const id of ['quilt', 'pinata'] as const) {
    const again = new MoveTape(REPLAYS[id]);
    const steps: BoardMove[][] = [];
    while (!again.done) steps.push(again.take());
    assert.equal(packMoves(steps), REPLAYS[id], id);
  }
});

test('the same moves always give the same game', () => {
  const play = () => {
    const s = P.createPinata({ gentle: false, seed: 11 });
    const bot = pinataRobot(30, 0.5, 11);
    for (let i = 0; i < 60 * 40; i++) P.stepPinata(s, bot(s));
    return JSON.stringify(s);
  };
  assert.equal(play(), play());
});

test('a toss let go a moment too soon waits its turn; it is not lost', () => {
  const w = new WorldSession();
  w.start('pinata', { viewW: 200, gentle: true, seed: 1 });
  const s = () => w.game as P.PinataState;
  const secs = (n: number) => {
    for (let i = 0; i < n * 60; i++) w.advance(STEP + 1e-9, 200);
  };
  secs(1.5);
  w.send({ do: 'toss', lean: 0.9 });
  secs(0.1);
  assert.equal(s().tossed, 1);
  w.send({ do: 'toss', lean: -0.9 });
  secs(0.1);
  assert.equal(s().tossed, 1);
  secs(2);
  assert.equal(s().tossed, 2);
});

test('the buttons aim, swap and toss, and a hint comes after a while on Gentle only', () => {
  for (const gentle of [true, false]) {
    const w = new WorldSession();
    w.start('pinata', { viewW: 200, gentle, seed: 1 });
    const s = w.game as P.PinataState;
    const secs = (n: number) => {
      for (let i = 0; i < n * 60; i++) w.advance(STEP + 1e-9, 200);
    };
    secs(9);
    assert.equal(w.hand.tip !== null, gentle);
    w.press({ ...NO_KEYS, x: 1 });
    secs(0.5);
    w.press(NO_KEYS);
    assert.ok(w.hand.lean > 0.1 && w.hand.lean < 0.4 && w.hand.aiming, `${w.hand.lean}`);
    const [now, next] = [s.now, s.next];
    w.press({ ...NO_KEYS, act: true });
    secs(0.1);
    assert.deepEqual([s.now, s.next], [next, now]);
    w.press({ ...NO_KEYS, jump: true });
    secs(0.1);
    // Holding the button is still one toss.
    secs(2);
    assert.equal(s.tossed, 1);
  }
});

test('while "Watch it play" runs, fingers change nothing', () => {
  for (const id of ['quilt', 'pinata'] as const) {
    const w = new WorldSession();
    w.start(id, { ...REPLAY, watch: true });
    assert.ok(w.watching);
    w.send({ do: 'swap' });
    w.point({ lean: 1, card: 'dilly' });
    w.press({ x: 1, jump: true, act: true });
    assert.equal(w.hand.lean, 0);
    assert.equal(w.hand.card, null);
  }
});

test('a finger finds the square it is on, on short and tall screens, and squares are big enough to hit', () => {
  for (const h of [BOARD.least.quilt, 350, BOARD.most]) {
    const top = quiltTop(h);
    for (let c = 0; c < Q.STRIPS; c++) for (let r = 0; r < Q.ROWS; r++) {
      const [x, y] = toQuilt(quiltX(c + 0.5), quiltY(r + 0.5, top), h);
      assert.deepEqual([Math.floor(x), Math.floor(y)], [c, r]);
    }
  }
  // The room that is left on a small Android phone and on a common iPhone, after the bars and the line of words.
  for (const [w, h] of [[360, 487], [390, 634]]) {
    const f = fitStage('quilt', w, h, 3, false);
    assert.ok(36 * f.u >= 48, `a square is ${(36 * f.u).toFixed(0)} points`);
    assert.ok(27.4 * f.u >= 40, `a card is ${(27.4 * f.u).toFixed(0)} points wide`);
  }
});

test('both levels remember your best, less is better, and Gentle and Classic are kept apart', () => {
  const w = worldInfo('pinata');
  const g = P.createPinata({ gentle: true, seed: 1 });
  Object.assign(g, { tossed: 42, most: 14 });
  const tally = tallyOf(g)!;
  assert.deepEqual(tally, { id: 'pinata', gentle: true, score: 42, proud: 14 });
  const first = recordRescue(emptyProgress(), w, 6, tally);
  assert.equal(first.before, null);
  const worse = recordRescue(first.progress, w, 3, { ...tally, score: 50 });
  assert.equal(worse.before, 42);
  assert.equal(bestTally(worse.progress, 'pinata', true), 42);
  const better = recordRescue(worse.progress, w, 3, { ...tally, score: 38 });
  assert.equal(bestTally(better.progress, 'pinata', true), 38);
  assert.equal(bestTally(better.progress, 'pinata', false), null);
  assert.equal(bestTally(better.progress, 'quilt', true), null);
  // It does not touch the stars, and it survives being saved.
  const saved = parseProgress(JSON.stringify(better.progress));
  assert.equal(bestFinds(saved, w), 6);
  assert.equal(bestTally(saved, 'pinata', true), 38);
  // Not one tangle at the edge is the best there is.
  const clean = recordRescue(saved, worldInfo('quilt'), 6, { id: 'quilt', gentle: false, score: 0, proud: 70 });
  assert.equal(bestTally(clean.progress, 'quilt', false), 0);
  // The other levels keep no score.
  assert.equal(recordRescue(clean.progress, worldInfo('ink'), 6).before, null);
});
