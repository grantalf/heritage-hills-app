/** Hearts, things found and the monster's bar. Each has words for screen readers. */
import { Heart, Star } from 'lucide-react-native';
import { View } from 'react-native';

import { Txt } from '@/components/ui';
import { useT } from '@/lib/i18n';
import type { WorldInfo } from '@/lib/worlds/catalog';
import { FINDS } from '@/lib/worlds/catalog';
import type { Hud } from '@/lib/worlds/session';

const HEARTS = [0, 1, 2];

export function HeartsAndFinds({ hud, colors }: { hud: Hud; colors: WorldInfo['colors'] }) {
  const { t } = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <View accessible accessibilityRole="image" accessibilityLabel={t('worlds.hud.hearts', { now: hud.hearts })} style={{ flexDirection: 'row', gap: 3 }}>
        {HEARTS.map((i) => (
          // A lost heart is an outline, so the count never depends on color alone.
          <Heart key={i} size={22} strokeWidth={2.4} color={colors.on} fill={i < hud.hearts ? colors.accent : 'none'} />
        ))}
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={t('worlds.hud.found', { n: hud.found })} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Star size={20} strokeWidth={2.4} color={colors.on} fill={hud.found ? colors.accent : 'none'} />
        <Txt variant="label" maxFontSizeMultiplier={1.3} style={{ color: colors.on, fontVariant: ['tabular-nums'] }}>
          {hud.found}/{FINDS}
        </Txt>
      </View>
    </View>
  );
}

export function BossBar({ hud, name, colors }: { hud: Hud; name: string; colors: WorldInfo['colors'] }) {
  const { t } = useT();
  if (!hud.boss) return null;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('worlds.hud.boss', { name, count: hud.boss })}
      accessibilityValue={{ min: 0, max: hud.bossMax, now: hud.boss }}
      pointerEvents="none"
      style={{ flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 8, backgroundColor: colors.bar, borderColor: colors.on, borderWidth: 2, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, maxWidth: '94%' }}>
      <Txt variant="label" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: colors.on, flexShrink: 1 }}>
        {name}
      </Txt>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {Array.from({ length: hud.bossMax }, (_, i) => (
          <View key={i} style={{ width: 16, height: 12, borderRadius: 3, borderWidth: 2, borderColor: colors.on, backgroundColor: i < hud.boss ? colors.accent : 'transparent' }} />
        ))}
      </View>
    </View>
  );
}
