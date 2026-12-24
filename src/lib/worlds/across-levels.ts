/**
 * What is where in the six levels that go across. Ground comes in pieces 60
 * units wide, so the pictures line up. A gap you can jump is 50 units or less;
 * anything wider needs the level's trick. The robot player proves every level
 * can be finished (tests/worlds.test.ts).
 */
import { FLOOR, FLOOR_BACK, type AcrossLevel, type Layer, type Plat } from './core';
import type { WorldId } from './types';

type P = AcrossLevel['plats'][number];
/** A strip of ground, `n` pieces long. */
const ground = (x: number, n: number): P => ({ kind: 'ground', x, y: FLOOR, w: n * 60 });
/** The same on the far page of the book. */
const far = (x: number, n: number): P => ({ kind: 'ground', x, y: FLOOR_BACK, w: n * 60, layer: 1 });
const beam = (x: number, y: number, w = 60, more: Partial<Plat> = {}): P => ({ kind: 'beam', x, y, w, ...more });
const crack = (x: number, y: number, w = 40): P => ({ kind: 'crumble', x, y, w });
const lift = (x: number, y: number, w: number, axis: 'x' | 'y', lo: number, hi: number): P => ({ kind: 'lift', x, y, w, axis, lo, hi });
const spring = (x: number, y = FLOOR - 14): P => ({ kind: 'spring', x, y, w: 34 });
const key = (x: number, y: number, group: 0 | 1): P => ({ kind: 'beat', x, y, w: 46, group });
const popup = (x: number, y: number, w: number, layer: Layer = 0): P => ({ kind: 'popup', x, y, w, layer });

const ink: AcrossLevel = {
  id: 'ink',
  trick: 'paint',
  length: 1830,
  plats: [
    ground(0, 5), ground(372, 3), ground(600, 3), ground(860, 3), ground(1090, 1), ground(1200, 1), ground(1350, 8),
    beam(400, 120), beam(480, 90), beam(640, 116), crack(1156, 128, 40), beam(1400, 118), beam(1484, 90),
  ],
  ghosts: [[300, 372], [780, 860, 22], [1260, 1350, 26]],
  drips: [[930, 2.4], [990, 2.9], [1560, 2.6]],
  foes: [[690], [1000], [1430], [1520]],
  picks: [[336, 104], [510, 62], [670, 88], [820, 100], [1176, 96], [1514, 62]],
  saves: [870, 1560],
  arena: { x: 1600, w: 230, wake: 34 },
  cage: 1772,
  bossHp: 3,
};

const cartoon: AcrossLevel = {
  id: 'cartoon',
  trick: 'beat',
  length: 1890,
  plats: [
    ground(0, 4), ground(286, 3), ground(760, 4), ground(1180, 3), ground(1410, 8),
    spring(390), beam(430, 66), beam(484, 142, 40), key(536, 142, 0), beam(594, 134, 40), key(646, 134, 1), beam(706, 142, 40),
    spring(1024, 150), spring(1100, 150), beam(1210, 112), beam(1290, 82), beam(1440, 116),
  ],
  foes: [[200], [330], [880], [950], [1270], [1500], [1580]],
  picks: [[262, 104], [460, 38], [668, 92], [1078, 60], [1320, 54], [1470, 88]],
  saves: [774, 1600],
  arena: { x: 1640, w: 240, wake: 40 },
  cage: 1822,
  bossHp: 3,
};

const poster: AcrossLevel = {
  id: 'poster',
  trick: 'ride',
  speed: 128,
  length: 99999,
  /** Letters are laid by the trick, word by word. */
  plats: [{ kind: 'ground', x: -400, y: 142, w: 380 }],
  foes: [],
  picks: [],
  saves: [],
  arena: { x: 3300, w: 99999, wake: 30 },
  cage: 0,
  bossHp: 3,
};

const paper: AcrossLevel = {
  id: 'paper',
  trick: 'page',
  length: 1860,
  plats: [
    ground(0, 4), ground(420, 3), ground(900, 4), ground(1320, 9),
    far(180, 5), far(540, 5), far(1080, 5), far(1560, 5),
    popup(780, FLOOR, 120), popup(960, 116, 60), popup(1036, 88, 60), popup(1400, 118, 60), popup(1476, 90, 60),
  ],
  tabs: [{ x: 806, layer: 1, pops: [8] }, { x: 930, pops: [9, 10] }, { x: 1370, pops: [11, 12] }],
  drips: [[1010, 3.2], [1230, 3], [1440, 3]],
  foes: [[540], [700, 1], [1090], [1250, 1], [1520]],
  picks: [[330, 82, 1], [560, 116], [660, 80, 1], [1066, 60], [1200, 80, 1], [1506, 62]],
  saves: [440, 912, 1560],
  arena: { x: 1600, w: 250, wake: 34 },
  cage: 1790,
  bossHp: 3,
};

const anime: AcrossLevel = {
  id: 'anime',
  trick: 'wind',
  glide: true,
  length: 1980,
  plats: [
    ground(0, 4), ground(324, 2), ground(560, 3), ground(980, 3), ground(1290, 2), ground(1560, 7),
    beam(480, 140, 44), beam(822, 84), beam(906, 74), beam(1620, 116), beam(1700, 88, 44),
  ],
  drafts: [[742, 806, 46], [1424, 1484, 44], [1814, 1870, 34]],
  foes: [[380], [660], [1060], [1660]],
  picks: [[282, 96], [502, 108], [774, 60], [936, 44], [1215, 92], [1454, 58]],
  saves: [572, 996, 1580],
  arena: { x: 1730, w: 250, wake: 34 },
  cage: 1900,
  bossHp: 3,
};

const finale: AcrossLevel = {
  id: 'finale',
  trick: 'statue',
  length: 1420,
  plats: [
    ground(0, 6), ground(408, 4), ground(760, 11),
    beam(220, 118), beam(300, 90), beam(480, 116), crack(664, 142, 40), crack(714, 132, 40), lift(560, 104, 44, 'y', 76, 128),
    { kind: 'beam', art: 'stone', x: 850, y: FLOOR - 38, w: 46 },
    { kind: 'beam', art: 'stone', x: 1284, y: FLOOR - 38, w: 46 },
  ],
  foes: [[180], [330], [470], [610]],
  picks: [[250, 90], [330, 62], [384, 104], [510, 88], [582, 56], [736, 100]],
  saves: [420, 776],
  arena: { x: 820, w: 540, wake: 92 },
  cage: 1090,
  bossHp: 3,
};

export const ACROSS: Record<Exclude<WorldId, 'climb'>, AcrossLevel> = { ink, cartoon, poster, paper, anime, finale };
