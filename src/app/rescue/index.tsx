/** All the rescue levels: the Frontier Trail first, then the seven drawn worlds. */
import { router, useFocusEffect } from 'expo-router';
import { HandHeart, Map } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Notice, RowLink, Screen } from '@/components/ui';
import { FIRST_COLORS, LevelCard } from '@/components/worlds/card';
import { levelById } from '@/lib/arcade/levels';
import { stampsFor } from '@/lib/arcade/progress';
import { useProgress } from '@/lib/arcade/use-progress';
import { DEMO } from '@/lib/demo';
import { useT } from '@/lib/i18n';
import { space } from '@/lib/theme';
import { worldInfo } from '@/lib/worlds/catalog';
import { bestFinds, isRescued } from '@/lib/worlds/progress';
import { visibleWorlds, worldStatus } from '@/lib/worlds/release';

export default function RescueLevelsScreen() {
  const { t, tl } = useT();
  // Coming back from a level: read the stamps again.
  const [visit, setVisit] = useState(0);
  useFocusEffect(useCallback(() => setVisit((n) => n + 1), []));
  const [progress] = useProgress(visit);
  const first = levelById('frontier-trail');
  const now = new Date();
  const worlds = visibleWorlds(now, DEMO).map(worldInfo);
  return (
    <Screen title={t('worlds.title')} subtitle={t('worlds.subtitle')}>
      <View style={{ gap: space.md }}>
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/brawler', params: { level: first.id } })} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
          <LevelCard card="frontier-trail" over={t('worlds.firstLevel')} title={tl(first.title)} place={t('worlds.first')} colors={FIRST_COLORS} done={stampsFor(progress, first) >= first.cage.critters.length} />
        </Pressable>
        {worlds.map((w) => {
          const best = bestFinds(progress, w);
          return (
            <Pressable key={w.id} testID={`level-${w.id}`} accessibilityRole="button" onPress={() => router.push({ pathname: '/rescue/[world]', params: { world: w.id } })} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
              <LevelCard card={w.id} over={t('worlds.level', { n: w.n })} title={tl(w.title)} place={t(`place.${w.place}.name`)} colors={w.colors} preview={worldStatus(w.id, now, DEMO) === 'preview'} done={isRescued(progress, w)} note={best ? t('worlds.best', { n: best }) : undefined} />
            </Pressable>
          );
        })}
      </View>
      <Notice tone="primary" icon={HandHeart} title={t('zone.familyTitle')} body={t('zone.familyBody')} />
      <RowLink icon={Map} title={t('worlds.toMap')} onPress={() => router.navigate('/critters')} />
    </Screen>
  );
}
