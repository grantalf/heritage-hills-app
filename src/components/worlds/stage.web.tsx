/**
 * The picture of a level in the browser: one canvas, painted once per frame.
 * Phones use stage.tsx.
 */
import { useEffect, useRef } from 'react';
import { PixelRatio } from 'react-native';

import { DEMO } from '@/lib/demo';
import { ATLAS } from '@/lib/worlds/atlas.generated';
import { DOTTY } from '@/lib/worlds/fit';
import { sceneOf } from '@/lib/worlds/looks';

import { paintScene } from './paint-canvas';
import { addressOf, type Sheet } from './pictures.web';
import { ViewsStage, type StageProps } from './views-stage';

/** A draft can be opened with ?painter=views to try the phones' painter in a browser. */
const PHONE_PAINTER = DEMO && typeof window !== 'undefined' && /[?&]painter=views\b/.test(window.location?.search ?? '');

export function Stage(props: StageProps<Sheet>) {
  const id = props.session.game?.id;
  if (PHONE_PAINTER && id) return <ViewsStage {...props} sheets={Object.fromEntries(Object.keys(props.sheets).map((n) => [n, { uri: addressOf(id, n) }]))} />;
  return <CanvasStage {...props} />;
}

function CanvasStage({ session, still, sheets, fit, calm, es, label }: StageProps<Sheet>) {
  const ref = useRef<HTMLCanvasElement>(null);
  const s = fit.u * PixelRatio.get();
  const { w, h, u } = fit;
  useEffect(() => {
    const c = ref.current?.getContext('2d', { alpha: false });
    if (!c) return;
    const paint = () => {
      const g = still ?? session.game;
      if (!g) return;
      c.imageSmoothingEnabled = !DOTTY.has(g.id);
      paintScene(c, sceneOf(g, { w, h, calm, es, hand: still ? undefined : session.hand }), ATLAS[g.id], sheets, s);
    };
    paint();
    return still ? undefined : session.subscribe(paint);
  }, [session, still, sheets, w, h, s, calm, es]);
  return <canvas ref={ref} role="img" aria-label={label} width={Math.round(w * s)} height={Math.round(h * s)} style={{ width: w * u, height: h * u, display: 'block' }} />;
}
