/**
 * The long version of the robot check in tests/worlds.test.ts: forty runs of
 * every level, on Gentle and Classic, careful and clumsy, on narrow and wide
 * screens. Run it after changing a level.   npm run worlds:robots [level ...]
 */
import { pinataRobot, quiltRobot } from '../../src/lib/worlds/board-robots.ts';
import { climbRobot } from '../../src/lib/worlds/climb.ts';
import { robot } from '../../src/lib/worlds/robot.ts';
import { isBoard, isClimb, isQuilt, newGame, stepBoard, stepGame } from '../../src/lib/worlds/session.ts';
import { isWorldId, WORLD_IDS } from '../../src/lib/worlds/types.ts';

const RUNS = 40;
/** Nobody is asked to try for longer than this. The two board levels are longer, and the clumsy robot tosses half of its piñatas anywhere. */
const LIMIT = 60 * 60 * 5;
const BOARD_LIMIT = 60 * 60 * 15;
const wanted = process.argv.slice(2).filter(isWorldId);
let bad = 0;
for (const id of wanted.length ? wanted : WORLD_IDS) {
  const done: { secs: number; falls: number; found: number; gentle: boolean }[] = [];
  const lost: string[] = [];
  for (let run = 0; run < RUNS; run++) {
    const gentle = run % 4 < 2;
    const clumsy = run % 2 ? 0.7 : 0;
    const viewW = [190, 200, 215, 240][Math.floor(run / 4) % 4];
    const g = newGame(id, { viewW, gentle, seed: run + 1 });
    const across = robot(clumsy, run * 7 + 1);
    const up = climbRobot();
    const sews = quiltRobot(clumsy ? 45 : 22, clumsy * 0.6, run + 1);
    const tosses = pinataRobot(clumsy ? 70 : 40, clumsy, run + 1);
    let i = 0;
    for (; i < (isBoard(g) ? BOARD_LIMIT : LIMIT) && g.phase !== 'rescue'; i++) {
      if (isBoard(g)) stepBoard(g, isQuilt(g) ? sews(g) : tosses(g));
      else stepGame(g, isClimb(g) ? up(g) : across(g));
      g.events = [];
    }
    if (g.phase === 'rescue') done.push({ secs: g.t, falls: g.falls, found: g.picks.filter((p) => p.got).length, gentle });
    else lost.push(`run ${run + 1} (${gentle ? 'Gentle' : 'Classic'}, clumsy ${clumsy}, view ${viewW}) stopped at ${g.phase}${'x' in g.hero ? `, x ${g.hero.x.toFixed(0)}` : isQuilt(g) ? `, part ${g.part + 1}` : ''}`);
  }
  const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0).toFixed(1);
  const of = (gentle: boolean) => done.filter((d) => d.gentle === gentle);
  console.log(`${id}: finished ${done.length} of ${RUNS}. Gentle: ${mean(of(true).map((d) => d.secs))} s, ${mean(of(true).map((d) => d.falls))} falls. Classic: ${mean(of(false).map((d) => d.secs))} s, ${mean(of(false).map((d) => d.falls))} falls. Found ${mean(done.map((d) => d.found))} of 6.`);
  for (const l of lost) console.log('   ', l);
  bad += lost.length;
}
process.exit(bad ? 1 : 0);
