// Made by scripts/worlds/export.py. Do not edit by hand.
// Sizes are in game units. `pad` is the empty border around every picture. `anims` says where each set of pictures starts and how many it has.
export type SheetMeta = { w: number; h: number; ax: number; ay: number; pad: number; cols: number; rows: number; anims: Record<string, readonly [number, number]> };

export const ATLAS: Record<string, Record<string, SheetMeta>> = {
  ink: {
    paper: { w: 220, h: 200, ax: 0, ay: 0, pad: 0, cols: 1, rows: 1, anims: { all: [0, 1] } },
    soak: { w: 120, h: 200, ax: 0, ay: 0, pad: 2, cols: 8, rows: 4, anims: { t0: [0, 8], t1: [8, 8], t2: [16, 8], t3: [24, 8] } },
    lines: { w: 480, h: 200, ax: 0, ay: 0, pad: 0, cols: 1, rows: 1, anims: { all: [0, 1] } },
    ground: { w: 60, h: 62, ax: 0, ay: 12, pad: 1, cols: 6, rows: 5, anims: { pen: [0, 6], q1: [6, 6], q2: [12, 6], q3: [18, 6], paint: [24, 6] } },
    beam: { w: 62, h: 22, ax: 1, ay: 6, pad: 0, cols: 2, rows: 2, anims: { pen: [0, 2], paint: [2, 2] } },
    crack: { w: 44, h: 18, ax: 2, ay: 5, pad: 0, cols: 2, rows: 1, anims: { pen: [0, 2] } },
    ghost: { w: 104, h: 46, ax: 6, ay: 36, pad: 0, cols: 3, rows: 1, anims: { w72: [0, 1], w80: [1, 1], w90: [2, 1] } },
    painted: { w: 104, h: 62, ax: 6, ay: 36, pad: 0, cols: 6, rows: 3, anims: { w72: [0, 6], w80: [6, 6], w90: [12, 6] } },
    front: { w: 480, h: 40, ax: 0, ay: 40, pad: 0, cols: 1, rows: 2, anims: { pen: [0, 1], paint: [1, 1] } },
    hero: { w: 100, h: 86, ax: 46, ay: 78, pad: 0, cols: 5, rows: 4, anims: { idle: [0, 2], run: [2, 6], jump: [8, 1], fall: [9, 1], act: [10, 4], hurt: [14, 1], cheer: [15, 3], brace: [18, 1] } },
    foe: { w: 40, h: 44, ax: 20, ay: 41, pad: 0, cols: 4, rows: 1, anims: { walk: [0, 4] } },
    pick: { w: 18, h: 22, ax: 9, ay: 11, pad: 0, cols: 6, rows: 1, anims: { all: [0, 6] } },
    flag: { w: 34, h: 46, ax: 17, ay: 44, pad: 0, cols: 2, rows: 1, anims: { off: [0, 1], on: [1, 1] } },
    drop: { w: 18, h: 26, ax: 9, ay: 16, pad: 0, cols: 3, rows: 1, anims: { drop: [0, 1], warn: [1, 2] } },
    boss: { w: 214, h: 164, ax: 108, ay: 138, pad: 0, cols: 4, rows: 3, anims: { idle0: [0, 2], idle1: [2, 2], idle2: [4, 2], open0: [6, 1], open1: [7, 1], open2: [8, 1], ouch: [9, 2] } },
    arm: { w: 56, h: 168, ax: 28, ay: 160, pad: 0, cols: 2, rows: 1, anims: { all: [0, 2] } },
    mark: { w: 48, h: 14, ax: 24, ay: 7, pad: 0, cols: 2, rows: 1, anims: { all: [0, 2] } },
    cage: { w: 44, h: 48, ax: 22, ay: 46, pad: 0, cols: 2, rows: 1, anims: { shut: [0, 1], open: [1, 1] } },
    friend: { w: 44, h: 42, ax: 22, ay: 39, pad: 0, cols: 3, rows: 1, anims: { sit: [0, 1], hop: [1, 1], happy: [2, 1] } },
    fx: { w: 44, h: 44, ax: 22, ay: 22, pad: 0, cols: 6, rows: 3, anims: { poof: [0, 4], splash: [4, 6], spark: [10, 1], heart: [11, 1], dust: [12, 1], ring: [13, 1] } },
  },
};
