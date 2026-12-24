/**
 * The test bench: plays a level's recording in a browser and paints chosen
 * moments side by side, with the app's own rules, looks and painter. Used by
 * shots.py (to look at a level) and cards.py (the picture on each level's card).
 */
import { paintScene } from '../../../src/components/worlds/paint-canvas';
import { ATLAS } from '../../../src/lib/worlds/atlas.generated';
import { sceneOf } from '../../../src/lib/worlds/looks';
import { Pen } from '../../../src/lib/worlds/scene';
import { REPLAYS } from '../../../src/lib/worlds/replays.generated';
import { isClimb, newGame, REPLAY, stepGame, unpackKeys } from '../../../src/lib/worlds/session';
import { NO_KEYS, type WorldId } from '../../../src/lib/worlds/types';

type Options = { scale: number; cols: number; gap: number; es: boolean; calm: boolean; /** Show this many units across instead of the usual 195, and slide the view by `slide` of the extra room. */ wide?: number; slide: number };
type Bench = { bench: { load: (root: string, id: WorldId) => Promise<void>; shoot: (id: WorldId, times: number[], o: Options) => { t: number; phase: string; boss: string; pictures: number }[] } };

Pen.strict = true;
const sheets: Record<string, Record<string, HTMLImageElement>> = {};

(window as unknown as Bench).bench = {
  async load(root, id) {
    sheets[id] = {};
    await Promise.all(
      Object.keys(ATLAS[id]).map(async (n) => {
        const im = new Image();
        im.src = `${root}/assets/worlds/${id}/${n}.webp?${Date.now()}`;
        await im.decode();
        sheets[id][n] = im;
      }),
    );
  },
  shoot(id, times, o) {
    const g = newGame(id, REPLAY);
    const up = isClimb(g);
    const view = { w: up ? 176 : (o.wide ?? REPLAY.viewW), h: up ? 264 : 200, calm: o.calm, es: o.es };
    const page = document.createElement('canvas');
    page.id = 'page';
    page.width = view.w * o.scale * o.cols + o.gap * (o.cols - 1);
    page.height = Math.ceil(times.length / o.cols) * (view.h * o.scale + o.gap) - o.gap;
    document.body.replaceChildren(page);
    const c = page.getContext('2d')!;
    c.fillStyle = '#222';
    c.fillRect(0, 0, page.width, page.height);
    const one = document.createElement('canvas');
    one.width = view.w * o.scale;
    one.height = view.h * o.scale;
    const pen = one.getContext('2d')!;
    const tape = unpackKeys(REPLAYS[id]);
    const out: { t: number; phase: string; boss: string; pictures: number }[] = [];
    const order = [...times].sort((a, b) => a - b);
    for (let i = 0; out.length < order.length && i < 60 * 200; i++) {
      while (out.length < order.length && g.t >= order[out.length] - 1e-6) {
        const n = out.length;
        const was = { cam: g.cam, viewW: up ? 0 : (g as { viewW: number }).viewW };
        if (!up && o.wide) {
          g.cam = Math.max(0, g.cam - (o.wide - was.viewW) * o.slide);
          (g as { viewW: number }).viewW = o.wide;
        }
        const scene = sceneOf(g, view);
        if (!up) {
          g.cam = was.cam;
          (g as { viewW: number }).viewW = was.viewW;
        }
        pen.imageSmoothingEnabled = !(up || id === 'finale');
        paintScene(pen, scene, ATLAS[id], sheets[id], o.scale);
        c.drawImage(one, (n % o.cols) * (view.w * o.scale + o.gap), Math.floor(n / o.cols) * (view.h * o.scale + o.gap));
        out.push({ t: order[n], phase: g.phase, boss: 'mode' in g.boss ? String(g.boss.mode) : '', pictures: scene.layers.reduce((sum, l) => sum + l.items.length, 0) });
      }
      const keys = tape.next();
      stepGame(g, keys.done ? NO_KEYS : keys.value);
      g.events = [];
    }
    return out;
  },
};
