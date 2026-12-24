/** The rescue card: a last picture of everyone together, what was found, and a fact about each critter. */
import { router } from 'expo-router';
import { ArrowDownToLine, ArrowRight, ArrowUp, BookOpen, List, Play, RotateCcw, Scissors, ShieldCheck, Star, type LucideIcon } from 'lucide-react-native';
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
import { worldCritters, type RescueResult, type Tally } from '@/lib/worlds/progress';
import type { WorldSession } from '@/lib/worlds/session';
import type { WorldId } from '@/lib/worlds/types';

import type { Pictures } from './pictures';
import { Stage } from './stage';

export type Ending = { found: number; /** Null after "Watch it play": watching earns no stamps. */ result: RescueResult | null; /** How well it went, in the two levels that keep a score. */ tally: Tally | null };

export function WorldEnd({ world, ending, next, session, pictures, onAgain, onPlay }: { world: WorldInfo; ending: Ending; next: WorldId | null; session: WorldSession; pictures: Pictures | null; onAgain: () => void; onPlay: () => void }) {
  const { t, tl } = useT();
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
          <Line icon={Star} full={found >= FINDS} text={found >= FINDS ? t('worlds.wonFoundAll') : t('worlds.wonFound', { n: found })} />
          {ending.tally ? <Marks tally={ending.tally} before={result.before} /> : null}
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

function Line({ icon: Icon, text, more, full }: { icon: LucideIcon; text: string; more?: string; full?: boolean }) {
  const { c } = useUI();
  return (
    <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Icon size={24} color={c.primary} fill={full ? c.primary : 'none'} />
      <View style={{ flex: 1 }}>
        <Txt variant="lead">{text}</Txt>
        {more ? <Txt tone="secondary">{more}</Txt> : null}
      </View>
    </View>
  );
}

/** How it went, next to your best. In both levels less is better. */
function Marks({ tally, before }: { tally: Tally; before: number | null }) {
  const { t } = useT();
  const { score, proud } = tally;
  const clean = tally.id === 'quilt' && score === 0;
  const more = clean ? undefined : before === null ? t('worlds.tally.first') : score < before ? t('worlds.tally.newBest') : score === before ? t('worlds.tally.same') : t('worlds.tally.best', { n: before });
  return tally.id === 'quilt' ? (
    <>
      <Line icon={ShieldCheck} text={clean ? t('worlds.tally.clean') : t('worlds.tally.slips', { count: score })} more={more} />
      <Line icon={Scissors} text={t('worlds.tally.undone', { n: proud })} />
    </>
  ) : (
    <>
      <Line icon={ArrowUp} text={t('worlds.tally.tosses', { count: score })} more={more} />
      <Line icon={ArrowDownToLine} text={t('worlds.tally.drop', { n: proud })} />
    </>
  );
}

/** Which part of the picture the photo shows, in game units from the top. */
const CROP: Record<WorldId, [top: number, height: number]> = { ink: [62, 116], cartoon: [40, 132], climb: [38, 104], poster: [72, 128], paper: [2, 156], anime: [34, 136], quilt: [26, 158], pinata: [196, 184], finale: [14, 150] };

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
