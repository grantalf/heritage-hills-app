/**
 * The pieces that make the Trailhead look: the painted sign, the Hill Country
 * view and the warning diamond. The view is a stand-in for the painted art
 * (docs in the Project: ART_DIRECTION.md). It is decoration, so screen readers skip it.
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { useUI } from '@/components/ui';
import { radius, space } from '@/lib/theme';

function Oak({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-3 0 L-2 -16 L-12 -24 M2 0 L2 -16 L13 -25" stroke={color} strokeWidth={5} strokeLinecap="round" fill="none" />
      <Ellipse cx={0} cy={-32} rx={27} ry={13} fill={color} />
      <Ellipse cx={-15} cy={-26} rx={14} ry={9} fill={color} />
      <Ellipse cx={16} cy={-27} rx={15} ry={9} fill={color} />
    </G>
  );
}

export function Landscape({ height }: { height: number }) {
  const { trail } = useUI();
  const [far, middle, near] = trail.hills;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height }}>
      <Svg width="100%" height={height} viewBox="0 0 390 178" preserveAspectRatio="xMidYMax slice">
        <Rect width={390} height={178} fill={trail.sky} />
        <Circle cx={96} cy={50} r={25} fill={trail.sun} />
        <Path d="M0 104 C50 76 96 84 150 98 S262 70 310 82 S370 96 390 88 V178 H0 Z" fill={far} />
        <Path d="M0 132 C70 100 120 118 182 124 S300 98 390 124 V178 H0 Z" fill={middle} />
        <Path d="M250 178 C238 160 300 154 270 141 C252 133 262 126 282 121 L296 122 C280 129 276 134 296 141 C330 154 280 162 306 178 Z" fill={trail.water} />
        <Path d="M0 150 C60 128 130 138 190 152 S250 172 262 178 H0 Z" fill={near} />
        <Path d="M390 142 C350 146 316 158 300 178 H390 Z" fill={near} />
        <Oak x={172} y={113} s={0.95} color={trail.tree} />
        <Oak x={226} y={106} s={0.42} color={trail.tree} />
        <Oak x={300} y={110} s={0.7} color={trail.tree} />
      </Svg>
    </View>
  );
}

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
