/**
 * Records "Watch it play" for every level: the robot plays, and its button
 * presses are saved as short text.   npm run worlds:record
 * Writes src/lib/worlds/replays.generated.ts. Run it again after any change to
 * the rules or the levels (tests/worlds.test.ts fails if a recording is stale).
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createAcross, stepAcross } from '../../src/lib/worlds/across.ts';
import { ACROSS } from '../../src/lib/worlds/across-levels.ts';
import { climbRobot, createClimb, stepClimb } from '../../src/lib/worlds/climb.ts';
import { robot } from '../../src/lib/worlds/robot.ts';
import { WORLD_IDS, type Keys, type WorldId } from '../../src/lib/worlds/types.ts';

const pack = (keys: Keys[]): string => {
  let out = '';
  let last = '';
  let n = 0;
  for (const k of [...keys, null]) {
    const code = k ? String.fromCharCode(97 + (Math.sign(k.x) + 1) * 4 + (k.jump ? 2 : 0) + (k.act ? 1 : 0)) : '';
    if (code !== last && last) out += last + n;
    n = code === last ? n + 1 : 1;
    last = code;
  }
  return out;
};
/** Phones replay whole left, stop or right, so record exactly that. */
const whole = (k: Keys): Keys => ({ x: Math.sign(Math.abs(k.x) > 0.34 ? k.x : 0), jump: k.jump, act: k.act });
const lines: string[] = [];
for (const id of WORLD_IDS) {
  const tape: Keys[] = [];
  let done = false;
  let secs = 0;
  if (id === 'climb') {
    const s = createClimb({ gentle: true, seed: 1 });
    const bot = climbRobot();
    for (let i = 0; i < 60 * 200 && !done; i++) {
      const k = whole(bot(s));
      tape.push(k);
      stepClimb(s, k);
      s.events = [];
      done = s.phase === 'rescue';
    }
    secs = s.t;
  } else {
    const s = createAcross(ACROSS[id as Exclude<WorldId, 'climb'>], { viewW: 195, gentle: true, seed: 1 });
    const bot = robot(0);
    for (let i = 0; i < 60 * 200 && !done; i++) {
      const k = whole(bot(s));
      tape.push(k);
      stepAcross(s, k);
      s.events = [];
      done = s.phase === 'rescue';
    }
    secs = s.t;
  }
  if (!done) throw new Error(`the robot could not finish ${id}`);
  console.log(id, secs.toFixed(0) + 's', pack(tape).length, 'characters');
  lines.push(`  ${id}: '${pack(tape)}',`);
}
const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
writeFileSync(join(root, 'src/lib/worlds/replays.generated.ts'), `// Made by scripts/worlds/record.mts. Do not edit by hand. Run \`npm run worlds:record\`.\nimport type { WorldId } from './types';\n\nexport const REPLAYS: Record<WorldId, string> = {\n${lines.join('\n')}\n};\n`);
