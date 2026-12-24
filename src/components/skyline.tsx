/**
 * The picture on Home: downtown Austin across Lady Bird Lake, by day or by night.
 * A stand-in for the painted art (ART_DIRECTION.md in the Project). Simple shapes,
 * drawn here, no logos. It is decoration, so screen readers skip it.
 *
 * With a weather report, weather is drawn on top: the sun or the moon and stars,
 * clouds, rain, a storm or ice. With no report there is only the plain skyline.
 * That is how a broken weather feed looks. There is no error message (D-UX-08).
 */
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useUI } from '@/components/ui';
import type { WeatherKind } from '@/lib/sky';
import { useSky } from '@/lib/sky-provider';

/** The water line. Everything above it is city, everything below is lake. */
const SHORE = 107;

type Tones = { sky: [string, string]; back: string; mid: string; front: string; window: string; stone: string; water: string; shine: string; bridge: string };

const DAY: Tones = { sky: ['#8CCBEA', '#DDF1F8'], back: '#A9C6D6', mid: '#7FA6BC', front: '#5B869F', window: '#CFE4EE', stone: '#E3B9A0', water: '#5FA8C0', shine: '#A5D3E0', bridge: '#D9D3C4' };
const NIGHT: Tones = { sky: ['#0A1226', '#33487A'], back: '#4A5F93', mid: '#3A4E80', front: '#2C3D69', window: '#FFD98A', stone: '#F0CDA8', water: '#1B2C50', shine: '#C9A765', bridge: '#55607C' };

const DAY_SKY: Partial<Record<WeatherKind, [string, string]>> = { cloudy: ['#A9BAC4', '#DCE4E8'], rain: ['#7F929F', '#B9C6CE'], storm: ['#3E485C', '#7C889C'], ice: ['#B9CBD8', '#EDF3F7'] };
const NIGHT_SKY: Partial<Record<WeatherKind, [string, string]>> = { cloudy: ['#1A2338', '#3D4A66'], rain: ['#151D2E', '#343F55'], storm: ['#0C111D', '#2C3448'], ice: ['#1C2842', '#50648C'] };

/** The same "random" numbers every time, so the picture never flickers. */
function scatter(count: number, seed: number): [number, number, number][] {
  let n = seed;
  const next = () => (n = (n * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => [next(), next(), next()]);
}

/** The same color at night. */
function darker(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const night = [16, 26, 52];
  return '#' + [16, 8, 0].map((shift, i) => Math.round(((n >> shift) & 255) * 0.45 + night[i] * 0.55).toString(16).padStart(2, '0')).join('');
}

/** Little windows in rows, as one path. At night some are dark. */
function windows(x: number, top: number, w: number, bottom: number, seed: number, lit: number): string {
  const cols = Math.max(1, Math.floor((w - 3) / 4.6));
  const gap = (w - cols * 2.4) / (cols + 1);
  const rows = Math.floor((bottom - top - 5) / 6);
  const on = scatter(cols * rows, seed);
  let d = '';
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < cols; k++)
      if (on[r * cols + k][0] < lit) d += `M${(x + gap + k * (2.4 + gap)).toFixed(1)} ${top + 4 + r * 6}h2.4v3h-2.4z`;
  return d;
}

/** Buildings with straight sides: x, top, width. Heights are for looks, not to scale. */
const BACK: [number, number, number][] = [[-4, 74, 26], [58, 66, 16], [98, 60, 15], [128, 78, 18], [178, 70, 14], [212, 62, 20], [262, 72, 22], [306, 78, 20], [346, 74, 22], [374, 82, 20]];
const FRONT: [number, number, number][] = [[14, 82, 20], [84, 80, 16], [116, 88, 16], [196, 84, 12], [226, 80, 13], [256, 88, 20], [290, 82, 16], [322, 88, 22], [360, 86, 18]];

const BACK_WINDOWS = (lit: number) => BACK.map(([x, y, w], i) => windows(x, y, w, SHORE - 4, 11 + i, lit)).join('');
const FRONT_WINDOWS = (lit: number) => FRONT.map(([x, y, w], i) => windows(x, y, w, SHORE - 4, 71 + i, lit)).join('');
const TOWER_WINDOWS = (lit: number) =>
  windows(36, 60, 20, SHORE - 4, 131, lit) + windows(34, 42, 18, 58, 132, lit) + windows(38, 28, 17, 40, 133, lit) + windows(74, 44, 17, SHORE - 4, 134, lit) + windows(106, 40, 13, SHORE - 4, 135, lit) + windows(186, 58, 24, SHORE - 4, 136, lit) + windows(236, 30, 17, SHORE - 4, 137, lit);
const LIGHTS = { day: { back: BACK_WINDOWS(1), front: FRONT_WINDOWS(1), towers: TOWER_WINDOWS(1) }, night: { back: BACK_WINDOWS(0.4), front: FRONT_WINDOWS(0.6), towers: TOWER_WINDOWS(0.62) } };

const box = ([x, y, w]: [number, number, number]) => `M${x} ${y}h${w}V${SHORE}h${-w}z`;
const BACK_PATH = BACK.map(box).join('');
const FRONT_PATH = FRONT.map(box).join('');

/** A row of round trees along the shore. */
const TREES = scatter(46, 5).map(([a, b], i) => ({ x: i * 8.8 - 2, r: 4.2 + a * 3.2, y: SHORE - 1 - b * 1.6 }));
const STARS = scatter(46, 21).map(([a, b, k]) => ({ x: a * 390, y: 3 + b * 58, r: 0.6 + k * 0.7 }));
const DROPS = scatter(95, 9).map(([a, b]) => `M${(a * 400).toFixed(0)} ${(20 + b * 112).toFixed(0)}l-3.5 9`).join('');
const FLAKES = scatter(70, 33).map(([a, b, k]) => ({ x: a * 390, y: 4 + b * 116, r: 1 + k * 1.4 }));
const RIPPLES = scatter(30, 14).map(([a, b, k]) => `M${(a * 390).toFixed(0)} ${(SHORE + 5 + b * 62).toFixed(0)}h${(6 + k * 14).toFixed(0)}`).join('');
const BATS = scatter(15, 47).map(([a, b, k], i) => ({ x: 300 - i * 9.5 - a * 8, y: 98 - i * 2.6 - b * 12, s: 0.5 + k * 0.45 }));

function Cloud({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Ellipse cx={0} cy={0} rx={34} ry={12} fill={color} />
      <Circle cx={-12} cy={-9} r={12} fill={color} />
      <Circle cx={8} cy={-13} r={16} fill={color} />
      <Circle cx={25} cy={-4} r={9} fill={color} />
    </G>
  );
}

export function Skyline({ height }: { height: number }) {
  const { trail } = useUI();
  const { day, weather, season } = useSky();
  const p = day ? DAY : NIGHT;
  const sky = (weather && (day ? DAY_SKY : NIGHT_SKY)[weather]) || p.sky;
  const lights = day ? LIGHTS.day : LIGHTS.night;
  const wet = weather === 'rain' || weather === 'storm';
  const icy = weather === 'ice';
  const roof = icy ? (day ? '#FFFFFF' : '#C9D6EA') : undefined;
  return (
    <View
      testID={`skyline-${season}-${day ? 'day' : 'night'}-${weather ?? 'plain'}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height }}>
      <Svg width="100%" height={height} viewBox="0 0 390 178" preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id="hh-sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={sky[0]} />
            <Stop offset="1" stopColor={sky[1]} />
          </LinearGradient>
        </Defs>
        <Rect width={390} height={SHORE + 1} fill="url(#hh-sky)" />

        {weather === 'clear' && day ? (
          <>
            <Circle cx={151} cy={30} r={22} fill="#FFE9A8" opacity={0.6} />
            <Circle cx={151} cy={30} r={15} fill="#FFC93C" />
          </>
        ) : null}
        {weather === 'clear' && !day ? (
          <>
            {STARS.map((s, i) => (
              <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" />
            ))}
            {/* A crescent moon, as one shape */}
            <Path d="M156 18a13 13 0 1 0 8 17a11 11 0 0 1-8-17z" fill="#F6EFD2" />
          </>
        ) : null}

        {/* City, far to near */}
        <Path d={BACK_PATH} fill={p.back} />
        <Path d={lights.back} fill={p.window} opacity={day ? 0.55 : 0.8} />

        {/* A tower of stacked, shifted boxes */}
        <Path d={`M36 60h20V${SHORE}h-20zM34 42h18v18h-18zM38 28h17v14h-17zM41 22h10v6h-10z`} fill={p.mid} />
        {/* A tapered tower */}
        <Path d={`M74 ${SHORE}V44l5-14h8l4 14V${SHORE}z`} fill={p.front} />
        {/* A slim tower with a rounded crown */}
        <Path d={`M106 ${SHORE}V40q0-11 6.500-11t6.500 11V${SHORE}z`} fill={p.mid} />
        {/* A tower with a folded glass crown */}
        <Path d={`M186 ${SHORE}V58l4-13 5 5 3-13 3 13 5-5 4 13V${SHORE}z`} fill={p.mid} />
        <Path d="M186 58l4-13 5 5 3-13 3 13 5-5 4 13z" fill={day ? '#BFDDEA' : '#FFE3A3'} />
        {/* The tallest tower, in three steps */}
        <Path d={`M236 ${SHORE}V30h4V18h9v12h4V${SHORE}z`} fill={p.front} />
        <Path d={lights.towers} fill={p.window} opacity={day ? 0.7 : 0.95} />

        {/* The Capitol */}
        <G fill={p.stone}>
          <Path d={`M130 ${SHORE}V94h42V${SHORE}zM139 94v-6h24v6z`} />
          <Rect x={143.5} y={79} width={15} height={9} />
          <Path d="M142 79q0-14 9-15q9 1 9 15z" />
          <Path d="M149.200 65v-5h3.600v5zM150.400 60v-5h1.200v5z" />
        </G>
        <Path d={`M146 79v9M149.300 79v9M152.700 79v9M156 79v9M134 98v7M139 98v7M144 98v7M158 98v7M163 98v7M168 98v7`} stroke={day ? '#B98A70' : '#8A6A55'} strokeWidth={1.1} />

        <Path d={FRONT_PATH} fill={p.front} />
        <Path d={lights.front} fill={p.window} opacity={day ? 0.6 : 0.95} />
        {roof ? <Path d={[...BACK, ...FRONT, [36, 60, 20], [38, 28, 17], [130, 94, 42]].map(([x, y, w]) => `M${x} ${y - 1.5}h${w}v3h${-w}z`).join('')} fill={roof} /> : null}

        {weather === 'cloudy' ? (
          <>
            <Cloud x={120} y={36} s={1} color={day ? '#F7FAFB' : '#55627E'} />
            <Cloud x={222} y={26} s={0.9} color={day ? '#EAF0F3' : '#4A5672'} />
            <Cloud x={26} y={24} s={0.85} color={day ? '#EAF0F3' : '#4A5672'} />
          </>
        ) : null}
        {wet ? (
          <>
            <Cloud x={52} y={24} s={1.35} color={weather === 'storm' ? (day ? '#667187' : '#3A4358') : day ? '#D3DCE1' : '#465069'} />
            <Cloud x={166} y={20} s={1.5} color={weather === 'storm' ? (day ? '#59647A' : '#333C50') : day ? '#C3CED5' : '#3E485F'} />
            <Cloud x={280} y={22} s={1.3} color={weather === 'storm' ? (day ? '#667187' : '#3A4358') : day ? '#D3DCE1' : '#465069'} />
          </>
        ) : null}
        {weather === 'storm' ? <Path d="M104 36 L88 62 H99 L90 88 L117 54 H105 L114 36 Z" fill="#FFD84D" /> : null}

        {/* Lake, trees and the bridge */}
        <Rect y={SHORE} width={390} height={178 - SHORE} fill={day && weather === 'rain' ? '#557F92' : day && weather === 'storm' ? '#40596E' : day && icy ? '#7FAABC' : p.water} />
        <Path d={RIPPLES} stroke={p.shine} strokeWidth={1.6} strokeLinecap="round" opacity={0.75} />
        <G fill={day ? trail.trees : darker(trail.trees)}>
          {TREES.map((tree, i) => (
            <Circle key={i} cx={tree.x} cy={tree.y} r={tree.r} />
          ))}
        </G>
        {roof ? (
          <G fill={roof}>
            {TREES.map((tree, i) => (
              <Ellipse key={i} cx={tree.x} cy={tree.y - tree.r * 0.75} rx={tree.r * 0.7} ry={1.5} />
            ))}
          </G>
        ) : null}
        <Path d="M262 101H390v5h-4q-14 0-15 15h-5q-1-15-15-15t-15 15h-5q-1-15-15-15t-15 15h-5q-1-15-15-15h-19z" fill={p.bridge} />

        {/* The bridge's bats fly on warm nights */}
        {!day && season !== 'winter' && !wet && !icy ? (
          <G fill="#0A1020">
            {BATS.map((bat, i) => (
              <Path key={i} transform={`translate(${bat.x} ${bat.y}) scale(${bat.s})`} d="M0 0q-3-4-9-3q3 1 3 4q3-1 6 2q3-3 6-2q0-3 3-4q-6-1-9 3z" />
            ))}
          </G>
        ) : null}

        {wet ? <Path d={DROPS} stroke={day ? '#EAF2F6' : '#9FB1CC'} strokeWidth={1.5} strokeLinecap="round" opacity={0.8} /> : null}
        {icy ? FLAKES.map((f, i) => <Circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#FFFFFF" />) : null}
      </Svg>
    </View>
  );
}
