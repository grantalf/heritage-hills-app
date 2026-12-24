/**
 * A robot that plays the levels that go across. It copies the game, tries a
 * handful of moves a second into the future, and keeps the best one.
 *
 * It is a tool for tests and for recording "Watch it play" (scripts/worlds).
 * It is too slow to run on a phone, so phones replay a recording instead.
 */
import { copyAcross, stepAcross } from './across';
import type { Across } from './core';
import { TRICKS } from './tricks';
import type { Keys } from './types';

type Move = { x: number; /** Steps to keep walking before standing still. */ go: number; jumpAt: number; jumpFor: number; act: boolean };
const LOOK = 78;
const THINK = 5;
const MOVES: Move[] = [];
for (const x of [1, 0, -1]) {
  for (const go of x ? [999, 34, 12, 5] : [999]) MOVES.push({ x, go, jumpAt: -1, jumpFor: 0, act: false });
  for (const at of [0, 7, 15, 26]) for (const long of [4, 24, 90]) for (const go of x ? [999, at + 26] : [999]) MOVES.push({ x, go, jumpAt: at, jumpFor: long, act: false });
}
for (const x of [0, 1, -1]) MOVES.push({ x, go: 999, jumpAt: -1, jumpFor: 0, act: true });

const keysAt = (m: Move, i: number): Keys => ({ x: i < m.go ? m.x : 0, jump: m.jumpAt >= 0 && i >= m.jumpAt && i < m.jumpAt + m.jumpFor, act: m.act && i < 3 });

function worth(s: Across, was: Across): number {
  const h = s.hero;
  const g = TRICKS[s.lv.trick].goal(was);
  let v = (h.hearts - was.hero.hearts) * 260 - (s.falls - was.falls) * 520;
  v += (was.boss.hp - s.boss.hp) * 1500 + s.boss.wound * 500;
  v += (s.picks.filter((p) => p.got).length - was.picks.filter((p) => p.got).length) * 55;
  v += (s.foes.filter((f) => !f.alive).length - was.foes.filter((f) => !f.alive).length) * 6;
  if (s.phase === 'rescue') return v + 4000;
  v += (s.ghosts.filter((q) => q.k > 0).length - was.ghosts.filter((q) => q.k > 0).length) * 240 + (s.tabs.filter((q) => q.k > 0).length - was.tabs.filter((q) => q.k > 0).length) * 240;
  if (s.phase === 'boss' && was.phase === 'play') v += 60;
  if (was.phase === 'play' && g.x > was.hero.x + 100) v += h.x - was.hero.x;
  else v -= Math.abs(h.x - g.x) + (g.y === undefined ? 0 : Math.abs(h.y - g.y) * 0.9);
  if (g.layer !== undefined && h.layer !== g.layer) v -= 130;
  if (h.on < 0 && h.y > 170) v -= 300;
  if (h.hop > 0 && g.layer === undefined) v -= 4;
  return v;
}

/** Makes a robot. Ask it for keys once per step. `clumsy` (0 to 1) makes it hesitate and pick second best, like a person. */
export function robot(clumsy = 0, seed = 1): (s: Across) => Keys {
  let plan: Move = MOVES[0];
  let i = THINK;
  let dice = seed;
  const roll = () => (dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0) / 4294967296;
  return (s) => {
    if (s.phase === 'rescue' || s.phase === 'won') return { x: 0, jump: false, act: false };
    if (i >= THINK) {
      const wantAct = TRICKS[s.lv.trick].goal(s).act;
      let best = -Infinity;
      let pick = plan;
      for (const m of MOVES) {
        if (s.lv.speed && (m.x !== 1 || m.go < 999)) continue;
        if (m.act && !wantAct && s.lv.trick !== 'paint' && s.lv.trick !== 'page') continue;
        const c = copyAcross(s);
        for (let k = 0; k < LOOK; k++) stepAcross(c, keysAt(m, k));
        const v = worth(c, s) - (m.jumpAt >= 0 ? 2 : 0) - (m.act && !wantAct ? 14 : 0) + (clumsy ? (roll() - 0.5) * 50 * clumsy : 0);
        if (v > best) {
          best = v;
          pick = m;
        }
      }
      // Keep holding a jump that is still going up; otherwise start the new plan from now.
      plan = pick;
      i = 0;
      if (clumsy && roll() < 0.12 * clumsy) plan = { ...plan, jumpAt: plan.jumpAt < 0 ? -1 : plan.jumpAt + 6 };
    }
    const keys = keysAt(plan, i);
    i += 1;
    // A held button must be let go before it counts again.
    if (keys.act && s.hero.actWas && i === 1) keys.act = false;
    return keys;
  };
}
