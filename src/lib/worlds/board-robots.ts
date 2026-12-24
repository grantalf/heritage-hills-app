/**
 * Robots that play the two board levels the way a person might: they look, wait
 * a moment, and make one move at a time. For tests and for recording "Watch it
 * play" (scripts/worlds). Phones replay a recording instead.
 */
import { bestToss, canToss, GOLD, movePinata, copyPinata, LEAN, type PinataMove, type PinataState } from './pinata';
import { HELPERS, isReady, patchAt, ROWS, STRIPS, type HelperId, type QuiltMove, type QuiltState } from './quilt';

const dice = (seed: number) => {
  let n = seed >>> 0;
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
};

/**
 * Plays The Quilting Bee. `slow` is how long it thinks before each move, in
 * steps. `muddle` (0 to 1) is how often it does something that makes no sense.
 */
export function quiltRobot(slow = 22, muddle = 0, seed = 1): (s: QuiltState) => QuiltMove[] {
  const roll = dice(seed * 77 + 5);
  let wait = slow;
  const free = (s: QuiltState, c: number, rows: readonly number[]) => rows.find((r) => !patchAt(s, c, r));
  return (s) => {
    if (s.phase === 'rescue' || s.phase === 'won') return [];
    wait -= 1;
    if (wait > 0) return [];
    wait = Math.round(slow * (0.7 + roll() * 0.6));
    if (s.lasso) {
      wait = Math.round(slow * 0.5);
      return [{ do: 'tap', x: s.lasso.c + 0.5, y: s.lasso.r + 0.45 }];
    }
    const sew = (who: HelperId, c: number, r: number | undefined): QuiltMove[] | null => (r !== undefined && isReady(s, who) ? [{ do: 'sew', who, c, r }] : null);
    if (muddle && roll() < muddle) {
      const who = HELPERS[Math.floor(roll() * HELPERS.length)];
      const m = sew(who, Math.floor(roll() * STRIPS), Math.floor(roll() * ROWS));
      if (m) return m;
    }
    const strips = Array.from({ length: STRIPS }, (_, c) => {
      const here = s.tangles.filter((g) => g.c === c);
      return { c, here, front: Math.max(-1, ...here.map((g) => g.y)), hits: here.reduce((n, g) => n + g.hp, 0), guns: s.patches.filter((p) => p.c === c && p.kind === 'cotton').length, wall: s.patches.some((p) => p.c === c && p.kind === 'turtle') };
    });
    const danger = strips.reduce((n, q) => n + (q.front > 4 && !s.patches.some((p) => p.c === q.c && p.kind === 'possum') ? 1 : 0), 0);
    let m: QuiltMove[] | null = null;
    if (danger || s.tangles.length > 5) for (const q of [2, 1, 3, 0, 4]) m ??= sew('dilly', q, free(s, q, [4, 3, 5, 2, 1, 0]));
    if (m) return m;
    for (const q of [...strips].sort((a, b) => b.front - a.front)) if (q.here.length && !q.guns) m ??= sew('cotton', q.c, free(s, q.c, q.front > 3.2 ? [5, 4] : [4, 3, 5]));
    for (const q of strips) if (q.here.length && q.front > 1.6 && (q.hits > 6 || !q.guns) && !s.patches.some((p) => p.c === q.c && p.kind === 'possum')) m ??= sew('possum', q.c, free(s, q.c, [Math.min(5, Math.ceil(q.front + 0.8))]));
    if (m) return m;
    const star = s.loose.find((b) => b.star && !b.got && b.y >= b.to);
    const button = s.loose.find((b) => !b.star && !b.got && b.y >= b.to);
    if (star) return [{ do: 'tap', x: star.x, y: star.y }];
    if (button) return [{ do: 'tap', x: button.x, y: button.y }];
    const bees = s.patches.filter((p) => p.kind === 'buzz').length;
    const calm = !strips.some((q) => q.here.length && !q.guns);
    if (calm && bees < [2, 4, 5, 5][s.part]) for (const c of [1, 3, 2, 0, 4]) m ??= sew('buzz', c, free(s, c, [5]));
    if (m) return m;
    if (calm && s.part >= 2) for (const c of [1, 3]) if (!s.patches.some((p) => p.kind === 'ollie' && p.c === c)) m ??= sew('ollie', c, free(s, c, [3]));
    if (calm) for (const q of strips) if (!q.guns && (s.part > 0 || (q.c > 0 && q.c < 4))) m ??= sew('cotton', q.c, free(s, q.c, [4]));
    if (calm && s.part > 0) for (const q of strips) if (!q.wall && q.front < 1.4) m ??= sew('turtle', q.c, free(s, q.c, [2]));
    // Then gold thread: stitch the ones who are already there a second time.
    const again = (who: HelperId, c: number) => s.patches.find((p) => p.kind === who && p.c === c && p.lv === 1 && p.t > 1)?.r;
    if (calm) for (const q of [...strips].sort((a, b) => b.hits - a.hits)) m ??= sew('cotton', q.c, again('cotton', q.c));
    if (calm) for (const q of [...strips].sort((a, b) => a.guns - b.guns)) if (q.guns < 3 && q.guns > 0) m ??= sew('cotton', q.c, free(s, q.c, [3, 1, 0]));
    return m ?? [];
  };
}

/**
 * Plays Piñata Drop. It tries every toss on a copy and keeps the best one.
 * `slow` is how long it aims, in steps. `shaky` (0 to 1) is how far off it aims,
 * and how often it just tosses somewhere.
 */
export function pinataRobot(slow = 40, shaky = 0, seed = 1): (s: PinataState) => PinataMove[] {
  const roll = dice(seed * 91 + 3);
  let wait = slow;
  let swapped = false;
  return (s) => {
    if (!canToss(s)) return [];
    wait -= 1;
    if (wait > 0) return [];
    wait = Math.round(slow * (0.7 + roll() * 0.6));
    if (shaky && roll() < shaky * 0.5) return [{ do: 'toss', lean: (roll() * 2 - 1) * LEAN * 0.8 }];
    const here = bestToss(s);
    if (!swapped && s.now !== GOLD && s.next !== s.now) {
      const c = copyPinata(s);
      movePinata(c, { do: 'swap' });
      if (bestToss(c).worth > here.worth + 14) {
        swapped = true;
        return [{ do: 'swap' }];
      }
    }
    swapped = false;
    return [{ do: 'toss', lean: Math.round((here.lean + (roll() - 0.5) * 0.12 * shaky) * 1000) / 1000 }];
  };
}
