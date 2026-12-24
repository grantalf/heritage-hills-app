/** The picture and name of a level, on the list and at the top of its own page. */
import { Image, View } from 'react-native';

import { Tag, Txt, useUI } from '@/components/ui';
import { useT } from '@/lib/i18n';
import type { WorldInfo } from '@/lib/worlds/catalog';
import type { WorldId } from '@/lib/worlds/types';
import { space } from '@/lib/theme';

const CARDS: Record<WorldId | 'poster-es' | 'frontier-trail', number> = {
  ink: require('../../../assets/worlds/cards/ink.webp'),
  cartoon: require('../../../assets/worlds/cards/cartoon.webp'),
  climb: require('../../../assets/worlds/cards/climb.webp'),
  poster: require('../../../assets/worlds/cards/poster.webp'),
  'poster-es': require('../../../assets/worlds/cards/poster-es.webp'),
  paper: require('../../../assets/worlds/cards/paper.webp'),
  anime: require('../../../assets/worlds/cards/anime.webp'),
  quilt: require('../../../assets/worlds/cards/quilt.webp'),
  pinata: require('../../../assets/worlds/cards/pinata.webp'),
  finale: require('../../../assets/worlds/cards/finale.webp'),
  'frontier-trail': require('../../../assets/worlds/cards/frontier-trail.webp'),
};

/** The first level, from block 2, wears the colors of its dusk. */
export const FIRST_COLORS = { bar: '#4f2f18', on: '#f3e2b8', accent: '#e6b84f' };

export function LevelCard({ card, over, title, place, colors, preview, done, note }: { card: WorldId | 'frontier-trail'; over: string; title: string; place: string; colors: WorldInfo['colors']; preview?: boolean; done?: boolean; note?: string }) {
  const { t, language } = useT();
  const { round } = useUI();
  return (
    <View style={{ borderRadius: round(14), overflow: 'hidden', backgroundColor: colors.bar }}>
      <View style={{ width: '100%', aspectRatio: 16 / 9 }}>
        <Image accessibilityIgnoresInvertColors accessible={false} source={CARDS[card === 'poster' && language === 'es' ? 'poster-es' : card]} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
      </View>
      <View style={{ padding: space.md, gap: 2 }}>
        <Txt variant="label" style={{ color: colors.accent }}>
          {over}
        </Txt>
        <Txt variant="title" accessibilityRole="none" style={{ color: colors.on }}>
          {title}
        </Txt>
        <Txt variant="small" style={{ color: colors.on }}>
          {place}
        </Txt>
        {preview || done || note ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, paddingTop: 6 }}>
            {preview ? <Tag tone="draft" label={t('worlds.notOut')} /> : null}
            {done ? <Tag tone="good" label={'✓ ' + t('worlds.done')} /> : null}
            {note ? (
              <Txt variant="small" style={{ color: colors.on }}>
                {note}
              </Txt>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}
