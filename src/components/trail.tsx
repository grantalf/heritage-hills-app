/** The pieces that make the Trailhead look: the painted sign and the warning diamond. The Home picture is in skyline.tsx. */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { useUI } from '@/components/ui';
import { radius, space } from '@/lib/theme';

/** A painted board with a routed line, like a park sign. */
export function SignPanel({ children }: { children: ReactNode }) {
  const { trail } = useUI();
  return (
    <View style={{ backgroundColor: trail.sign, borderRadius: radius.lg, padding: 5 }}>
      <View style={{ borderWidth: 2, borderColor: trail.accent, borderRadius: radius.md, paddingVertical: space.md, paddingHorizontal: space.lg, gap: 2 }}>{children}</View>
    </View>
  );
}

/** The road-sign diamond on urgent alerts. The words beside it always say what is wrong. */
export function WarnDiamond({ size = 46 }: { size?: number }) {
  const { trail } = useUI();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 46 46">
        <Rect x={8} y={8} width={30} height={30} rx={4} transform="rotate(45 23 23)" fill={trail.accent} stroke={trail.onAccent} strokeWidth={2.5} />
        <Path d="M23 13v12M23 31v1" stroke={trail.onAccent} strokeWidth={4} strokeLinecap="round" />
      </Svg>
    </View>
  );
}
