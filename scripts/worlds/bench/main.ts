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
type Bench = { bench: { flashes: (id: WorldId, calm: boolean, large: number, strobe?: number) => number[]; bridge: (id: WorldId, scale: number) => void; load: (root: string, id: WorldId) => Promise<void>; shoot: (id: WorldId, times: number[], o: Options) => { t: number; phase: string; boss: string; pictures: number }[] } };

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
  /**
   * Looks for flashing, the way WCAG 2.3.1 and the checkers for television do it: a large part
   * of the picture gets a tenth brighter, all together, and then a tenth darker, more than
   * three times in one second. Things that only move past do not count, because the spots they
   * touch do not change together. Gives the time of every such turn.
   */
  flashes(id, calm, large, strobe = 0) {
    const g = newGame(id, REPLAY);
    const up = isClimb(g);
    const view = { w: up ? 176 : REPLAY.viewW, h: up ? 264 : 200, calm, es: false };
    const c = document.createElement('canvas');
    c.width = Math.floor(view.w / 4) * 2;
    c.height = Math.floor(view.h / 4) * 2;
    const pen = c.getContext('2d', { willReadFrequently: true })!;
    const linear = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
    const across = c.width / 2;
    const n = across * (c.height / 2);
    const last = new Float32Array(n);
    const tape = unpackKeys(REPLAYS[id]);
    const turns: number[] = [];
    let sum = 0;
    let told = false;
    for (let i = 0; i < 60 * 100 && g.phase !== 'won'; i++) {
      const keys = tape.next();
      stepGame(g, keys.done ? NO_KEYS : keys.value);
      g.events = [];
      paintScene(pen, sceneOf(g, view), ATLAS[id], sheets[id], 0.5);
      // To test the test: a square over a fifth of the picture that really does flash.
      if (strobe) {
        pen.setTransform(1, 0, 0, 1, 0, 0);
        pen.globalAlpha = 1;
        pen.fillStyle = Math.floor(g.t * strobe * 2) % 2 ? '#fff' : '#000';
        pen.fillRect(0, 0, c.width / 2, c.height * 0.4);
      }
      const d = pen.getImageData(0, 0, c.width, c.height).data;
      const light = (k: number) => 0.2126 * linear[d[k]] + 0.7152 * linear[d[k + 1]] + 0.0722 * linear[d[k + 2]];
      let ups = 0;
      let downs = 0;
      let rise = 0;
      let fall = 0;
      let dark = 0;
      for (let k = 0; k < n; k++) {
        // The average of a spot four units wide: dots smaller than that are a fine pattern, which the rule leaves out.
        const at = (Math.floor(k / across) * 2 * c.width + (k % across) * 2) * 4;
        const v = (light(at) + light(at + 4) + light(at + c.width * 4) + light(at + c.width * 4 + 4)) / 4;
        const by = i ? v - last[k] : 0;
        dark += Math.min(v, last[k]) / n;
        last[k] = v;
        if (by > 0.004) {
          ups++;
          rise += by;
        } else if (by < -0.004) {
          downs++;
          fall += by;
        }
      }
      // When things move past, as many spots get darker as get brighter. Only what is left over is a flash.
      const more = (ups - downs) / n;
      const by = more >= large ? rise / ups : -more >= large ? fall / downs : 0;
      if (!by) continue;
      if (Math.sign(by) !== Math.sign(sum)) {
        sum = 0;
        told = false;
      }
      sum += by;
      if (!told && Math.abs(sum) >= 0.1 && dark < 0.8) {
        told = true;
        turns.push(g.t);
      }
    }
    return turns;
  },
  /** Shows the helping bridge, which only appears after a few falls. */
  bridge(id, scale) {
    const g = newGame(id, REPLAY);
    if (isClimb(g)) return;
    let help = false;
    for (let i = 0; i < 60 * 90 && !help; i++) {
      stepGame(g, { x: 1, jump: false, act: false });
      help = g.events.some((e) => e.kind === 'help');
      g.events = [];
    }
    for (let i = 0; i < 40; i++) stepGame(g, { x: 1, jump: false, act: false });
    const c = document.createElement('canvas');
    c.id = 'page';
    c.width = 195 * scale;
    c.height = 200 * scale;
    document.body.replaceChildren(c);
    paintScene(c.getContext('2d')!, sceneOf(g, { w: 195, h: 200, calm: false, es: false }), ATLAS[id], sheets[id], scale);
  },
};
