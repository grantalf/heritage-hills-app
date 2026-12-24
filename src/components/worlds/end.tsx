/** The rescue card: a last picture of everyone together, what was found, and a fact about each critter. */
import { router } from 'expo-router';
import { ArrowRight, BookOpen, List, Play, RotateCcw, Star } from 'lucide-react-native';
import { useState } from 'react';
import { PixelRatio, View } from 'react-native';

import { CritterPic } from '@/components/game';
import { Btn, Card, Notice, Screen, Tag, Txt, useUI } from '@/components/ui';
import { stampId } from '@/lib/arcade/progress';
import { useT } from '@/lib/i18n';
import { space } from '@/lib/theme';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { FINDS, worldInfo, type WorldInfo } from '@/lib/worlds/catalog';
import { fitStage } from '@/lib/worlds/fit';
import { worldCritters, type RescueResult } from '@/lib/worlds/progress';
import type { WorldSession } from '@/lib/worlds/session';
import type { WorldId } from '@/lib/worlds/types';

import type { Pictures } from './pictures';
import { Stage } from './stage';

export type Ending = { found: number; /** Null after "Watch it play": watching earns no stamps. */ result: RescueResult | null };

export function WorldEnd({ world, ending, next, session, pictures, onAgain, onPlay }: { world: WorldInfo; ending: Ending; next: WorldId | null; session: WorldSession; pictures: Pictures | null; onAgain: () => void; onPlay: () => void }) {
  const { t, tl } = useT();
  const { c } = useUI();
  const { result, found } = ending;
  const after = next ? worldInfo(next) : null;
  return (
    <Screen
      title={result ? t('rescue.wonTitle') : t('worlds.levelDone')}
      subtitle={tl(world.title)}
      footer={
        !result ? (
          <Btn icon={Play} label={t('worlds.playMyself')} onPress={onPlay} />
        ) : after ? (
          <Btn icon={ArrowRight} label={t('worlds.next', { title: tl(after.title) })} onPress={() => router.replace({ pathname: '/rescue/[world]', params: { world: after.id } })} />
        ) : (
          <Btn icon={List} label={t('worlds.all')} onPress={() => router.navigate('/rescue')} />
        )
      }>
      {pictures && session.game ? <Photo world={world} session={session} pictures={pictures} /> : null}
      {result ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Star size={24} color={c.primary} fill={found >= FINDS ? c.primary : 'none'} />
            <Txt variant="lead" style={{ flex: 1 }}>
              {found >= FINDS ? t('worlds.wonFoundAll') : t('worlds.wonFound', { n: found })}
            </Txt>
          </View>
        </Card>
      ) : (
        <Notice icon={Play} tone="primary" title={t('worlds.watched')} />
      )}
      {worldCritters(world).map((critter) => {
        const fresh = result?.newStamps.includes(stampId(world.id, critter.id));
        return (
          <Card key={critter.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <CritterPic id={critter.id} emoji={critter.emoji} size={56} />
              <View style={{ flex: 1, gap: 4 }}>
                <Txt variant="title">{tl(critter.name)}</Txt>
                {result ? <Tag tone={fresh ? 'good' : 'neutral'} label={fresh ? '★ ' + t('rescue.newStamp') : '✓ ' + t('rescue.hadStamp')} /> : null}
              </View>
            </View>
            <Txt variant="label">{t('rescue.factLabel')}</Txt>
            <Txt>{tl(critter.fact)}</Txt>
            <Txt variant="label">{t('rescue.lookLabel')}</Txt>
            <Txt>{tl(critter.look)}</Txt>
            {critter.caution ? <Txt tone="notice">{'⚠ ' + tl(critter.caution)}</Txt> : null}
            <Btn kind="quiet" icon={BookOpen} label={t('rescue.learnMore')} onPress={() => router.push({ pathname: '/critters/[id]', params: { id: critter.id } })} />
          </Card>
        );
      })}
      <Txt variant="small" tone="secondary">
        {t('rescue.stampsNote')}
      </Txt>
      {result ? <Btn kind="secondary" icon={RotateCcw} label={t('rescue.playAgain')} onPress={onAgain} /> : null}
      {after || !result ? <Btn kind="quiet" icon={List} label={t('worlds.all')} onPress={() => router.navigate('/rescue')} /> : null}
    </Screen>
  );
}

/** Which part of the picture the photo shows, in game units from the top. */
const CROP: Record<WorldId, [top: number, height: number]> = { ink: [62, 116], cartoon: [40, 132], climb: [38, 104], poster: [72, 128], paper: [2, 156], anime: [34, 136], quilt: [22, 150], pinata: [186, 142], finale: [14, 150] };

/** A happy moment of the rescue, standing still. */
function Photo({ world, session, pictures }: { world: WorldInfo; session: WorldSession; pictures: Pictures }) {
  const { t, language } = useT();
  const { round } = useUI();
  const calm = useReduceMotion();
  const [width, setWidth] = useState(0);
  const [top, height] = CROP[world.id];
  const fit = width ? fitStage(world.id, width, 9999, PixelRatio.get(), session.watching) : null;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ borderRadius: round(14), overflow: 'hidden', backgroundColor: world.colors.bar, alignItems: 'center', height: fit ? Math.round(height * fit.u) : 180 }}>
      {fit ? (
        <View style={{ marginTop: -Math.round(top * fit.u) }}>
          <Stage session={session} still={session.photo ?? undefined} sheets={pictures.sheets} fit={fit} calm={calm} es={language === 'es'} label={t('worlds.picture')} />
        </View>
      ) : null}
    </View>
  );
}
