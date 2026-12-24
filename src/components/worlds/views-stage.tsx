/**
 * Paints a level with plain views and pictures, no game library (D-057). Phones
 * use this. Browsers use a canvas instead (stage.web.tsx); both read the same
 * list of pictures (lib/worlds/scene.ts), and scripts/e2e_worlds.py compares
 * the two dot by dot.
 *
 * Fast enough because most things stay put inside a layer and only the layer
 * slides: a layer or a picture that did not change is not drawn again.
 */
import { Image, type ImageProps } from 'expo-image';
import { memo, useSyncExternalStore } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';

import { ATLAS, type SheetMeta } from '@/lib/worlds/atlas.generated';
import type { Fit } from '@/lib/worlds/fit';
import { sceneOf } from '@/lib/worlds/looks';
import { isBox, type Item, type SceneLayer } from '@/lib/worlds/scene';
import type { Game, WorldSession } from '@/lib/worlds/session';

type Source = ImageProps['source'];
export type StageProps<S> = { session: WorldSession; /** Show this moment, standing still, in place of the game. */ still?: Game; sheets: Record<string, S>; fit: Fit; calm: boolean; es: boolean; label: string };

const Piece = memo(function Piece({ m, source, f, x, y, sx, sy, r, a, u }: { m: SheetMeta; source: Source; f: number; x: number; y: number; sx: number; sy: number; r: number; a: number; u: number }) {
  const cw = m.w + m.pad * 2;
  const ch = m.h + m.pad * 2;
  return (
    <View style={[styles.piece, { width: m.w * u, height: m.h * u, opacity: a, transformOrigin: [m.ax * u, m.ay * u, 0], transform: [{ translateX: x }, { translateY: y }, { rotate: `${r}rad` }, { scaleX: sx }, { scaleY: sy }] }]}>
      <Image
        source={source}
        contentFit="fill"
        // One unpacked picture for everyone, not a smaller copy for each view.
        allowDownscaling={false}
        accessible={false}
        style={[styles.piece, { width: m.cols * cw * u, height: m.rows * ch * u, transform: [{ translateX: -((f % m.cols) * cw + m.pad) * u }, { translateY: -(Math.floor(f / m.cols) * ch + m.pad) * u }] }]}
      />
    </View>
  );
});
const Block = memo(function Block({ c, x, y, w, h, a }: { c: string; x: number; y: number; w: number; h: number; a: number }) {
  return <View style={[styles.piece, { width: w, height: h, backgroundColor: c, opacity: a, transform: [{ translateX: x }, { translateY: y }] }]} />;
});

type ItemsProps = { items: readonly Item[]; atlas: Record<string, SheetMeta>; sheets: Record<string, Source>; u: number; dots: number };
/** Trees and hills are the same list again and again. Looking through it is much cheaper than drawing it again. */
const sameItems = (a: readonly Item[], b: readonly Item[]): boolean => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const p = a[i];
    const q = b[i];
    if (p.k !== q.k || p.x !== q.x || p.y !== q.y || p.a !== q.a) return false;
    if (isBox(p) ? !isBox(q) || p.c !== q.c || p.w !== q.w || p.h !== q.h : isBox(q) || p.s !== q.s || p.f !== q.f || p.sx !== q.sx || p.sy !== q.sy || p.r !== q.r) return false;
  }
  return true;
};
const Items = memo(
  function Items({ items, atlas, sheets, u, dots }: ItemsProps) {
    const whole = (v: number) => Math.round(v * u * dots) / dots;
    return items.map((i) => {
      if (isBox(i)) return <Block key={i.k} c={i.c} x={whole(i.x)} y={whole(i.y)} w={Math.ceil(i.w * u * dots) / dots} h={Math.ceil(i.h * u * dots) / dots} a={i.a} />;
      const m = atlas[i.s];
      // Whole dots only, so pieces that touch never show a thin line between them.
      const at = i.r ? [i.x * u, i.y * u] : [whole(i.x), whole(i.y)];
      return <Piece key={`${i.k}|${i.s}`} m={m} source={sheets[i.s]} f={i.f} x={at[0] - m.ax * u} y={at[1] - m.ay * u} sx={i.sx} sy={i.sy} r={i.r} a={i.a} u={u} />;
    });
  },
  (a, b) => a.u === b.u && a.dots === b.dots && a.sheets === b.sheets && a.atlas === b.atlas && sameItems(a.items, b.items),
);

function Layer({ layer, atlas, sheets, u, dots }: { layer: SceneLayer } & Omit<ItemsProps, 'items'>) {
  const whole = (v: number) => Math.round(v * u * dots) / dots;
  const top = layer.clip ? layer.clip[0] * u : 0;
  const slid = (
    <View style={[styles.layer, { transform: [{ translateX: whole(layer.x) }, { translateY: whole(layer.y) - top }] }]}>
      <Items items={layer.items} atlas={atlas} sheets={sheets} u={u} dots={dots} />
    </View>
  );
  return layer.clip ? <View style={[styles.band, { top, height: (layer.clip[1] - layer.clip[0]) * u }]}>{slid}</View> : slid;
}

export function ViewsStage({ session, still, sheets, fit, calm, es, label }: StageProps<Source>) {
  useSyncExternalStore(session.subscribe, session.getFrame, session.getFrame);
  const g = still ?? session.game;
  const dots = PixelRatio.get();
  const scene = g ? sceneOf(g, { w: fit.w, h: fit.h, calm, es, hand: still ? undefined : session.hand }) : null;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} pointerEvents="none" style={[styles.stage, { width: fit.w * fit.u, height: fit.h * fit.u, backgroundColor: scene?.back }]}>
      {scene && g ? scene.layers.map((l) => <Layer key={l.k} layer={l} atlas={ATLAS[g.id]} sheets={sheets} u={fit.u} dots={dots} />) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { overflow: 'hidden', direction: 'ltr' },
  /** A layer has no size of its own, so it must never cut off what is in it. */
  layer: { position: 'absolute', left: 0, top: 0 },
  piece: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  band: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
});
