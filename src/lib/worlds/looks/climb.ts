/**
 * The 8-Bit Climb. Three colors per character, big square dots, no soft edges.
 * The tower is dark until all six lamps are lit; then the light runs down it
 * and every window in the city comes on.
 */
import { CLIMB_FLOOR, CLIMB_H, CLIMB_TOP, CLIMB_W, type ClimbState } from '../climb';
import { Pen, speck, type SceneLayer, type View } from '../scene';
import { FX_LIFE } from '../types';

export const CLIMB_BACK = '#000000';
const SLICE = 35;
const TALL = CLIMB_FLOOR + 40;
/** Whole dots only. That is what makes it look right. */
const dot = Math.round;

export function climbScene(s: ClimbState, v: View): SceneLayer[] {
  const cam = dot(s.cam);
  const h = s.hero;
  const crown = CLIMB_FLOOR - CLIMB_TOP;
  const w = new Pen('climb');
  w.put('dark', 'dark', 'all', 0, 0, 0);
  /* the light spreads down the tower, one lamp at a time */
  const reach = s.lampsOn >= 6 ? TALL : s.lampsOn > 0 ? crown - 60 + s.lampsOn * 34 : 0;
  for (let i = Math.max(0, Math.floor(cam / SLICE)); i * SLICE < Math.min(reach, cam + CLIMB_H); i++) w.put(`lit${i}`, 'lit', 'all', i, 0, i * SLICE);
  if (!v.calm) for (let i = 0; i < 7; i++) if (Math.sin(s.t * 3 + i * 2) > 0.6) w.put(`star${i}`, 'star', 'all', 0, dot(speck(i, 9) * CLIMB_W), dot(speck(i, 8) * (CLIMB_FLOOR - 240)));
  const inView = (y: number, pad = 30) => y > cam - pad && y < cam + CLIMB_H + pad;

  /* six lamps on the crown */
  if (inView(crown - 60, 80))
    for (let i = 0; i < 6; i++) {
      const x = dot(34 + i * 21.6);
      const on = i < s.lampsOn;
      if (on) w.put(`glow${i}`, 'glow', 'all', 0, x, crown - 55);
      w.put(`lamp${i}`, 'lamp', on ? 'on' : s.picks[i].got || s.phase === 'rescue' || s.phase === 'won' ? 'got' : 'off', 0, x, crown - 53);
    }
  for (const p of s.P) {
    if (p.kind === 'ground' || p.gone > 0 || !inView(p.y, 12)) continue;
    const x = dot(p.x) + (p.shake ? dot(Math.sin(p.shake * 60)) : 0);
    w.put(`p${p.i}`, 'beam', `${p.kind === 'plank' && p.shake ? 'crack' : p.kind}${p.w}`, 0, x, p.y);
    if (p.kind === 'save') w.put(`s${p.i}`, 'flag', s.save.p === p.i ? 'on' : 'off', 0, x + p.w - 10, p.y);
  }
  s.picks.forEach((l, i) => {
    if (!l.got && inView(l.y)) w.put(`pick${i}`, 'pick', 'all', Math.sin(s.t * 6 + l.x) > 0.5 ? 1 : 0, dot(l.x), l.y + 5 + dot(Math.sin(s.t * 4 + l.x) * 1.5));
  });
  /* the cage on the crown, and the bats when it opens */
  if (inView(crown, 40)) {
    const open = s.won > 3;
    if (!open) for (let i = 0; i < 3; i++) w.put(`in${i}`, 'friend', 'in', Math.floor(s.t * 6 + i), 144 + (i - 1) * 5, crown - 6 - (i % 2) * 6, { sx: i % 2 ? -1 : 1 });
    w.put('cage', 'cage', open ? 'open' : 'shut', 0, 146, crown);
  }
  for (const b of s.bats) {
    const wrap = CLIMB_W + 30;
    const x = 146 - Math.sin(b.t * 1.3 + b.k * 2) * (24 + b.t * 26);
    const y = crown - 14 - b.t * 34 + Math.sin(b.t * 5 + b.i) * 6 + (s.cam > 60 ? s.cam * 0.4 : 0);
    if (inView(y)) w.put(`bat${b.i}`, 'friend', 'fly', Math.floor(s.t * 9 + b.i), dot((((x % wrap) + wrap) % wrap) - 15), dot(y));
  }
  for (const g of s.ghouls) if (g.alive && inView(s.P[g.p].y)) w.put(`foe${g.i}`, 'foe', 'walk', Math.floor(s.t * 5 + g.i), dot(g.x), s.P[g.p].y, { sx: g.dir < 0 ? -1 : 1 });
  const b = s.boss;
  if (b.alive && inView(b.y)) {
    // He squashes down right before each hop, so you can see it coming.
    const flat = b.awake && b.vy === 0 && b.wait < 0.35 && b.hurt <= 0;
    w.put('boss', 'boss', b.hurt > 0 && Math.floor(b.hurt * 4) % 2 ? 'ouch' : 'idle', 0, dot(b.x), dot(b.y), { sx: flat ? 27 / 22 : 1, sy: flat ? 19 / 24 : 1 });
  }
  s.cones.forEach((c, i) => {
    if (c.warn > 0) w.put(`c${i}`, 'cone', 'warn', 0, dot(c.x), cam + 12);
    else w.put(`c${i}`, 'cone', 'all', 0, dot(c.x), dot(c.y));
  });
  /* Dilly. The sides of the screen meet, so near an edge he is drawn on both. */
  const cheer = s.phase === 'rescue' || s.phase === 'won';
  const pose = cheer && h.on >= 0 ? 'cheer' : h.on < 0 ? (h.vy < 0 ? 'jump' : 'fall') : Math.abs(h.vx) > 8 ? 'run' : 'idle';
  const a = h.safe > 0 && !cheer ? 0.72 + 0.28 * Math.sin(s.t * 12) : 1;
  const y = dot(h.y) + (h.land > 0 ? 1 : 0) - (cheer ? Math.abs(dot(Math.sin(s.won * 7) * 5)) : 0);
  for (const off of h.x < 10 ? [0, CLIMB_W + 12] : h.x > CLIMB_W - 10 ? [0, -CLIMB_W - 12] : [0]) w.put(`hero${off}`, 'hero', pose, h.run / 7, dot(h.x) + off, y, { sx: h.face, a });
  for (const f of s.fx) if (w.has('fx', f.kind)) w.put(`${f.kind}${f.n}_${dot(f.x)}`, 'fx', f.kind, Math.min(4, Math.floor((f.t / FX_LIFE) * 5)), dot(f.x), dot(f.y));
  return [w.layer('world', 0, -cam)];
}
