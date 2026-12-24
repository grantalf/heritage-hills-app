/**
 * The buttons under the game. One touch surface handles every finger, because a
 * player runs with one thumb and jumps with the other, and separate buttons
 * would only notice one finger at a time (same idea as arcade/pad.tsx).
 *
 * Left half: ◀ and ▶. Right half: Jump, and in some levels a second button
 * whose word changes with what it would do right now (Paint, Pull, Hop).
 * Rush Hour runs by itself, so there the whole surface is one Jump button. In
 * Piñata Drop the same buttons turn the spoon, swap and toss.
 */
import { ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUp, BookOpen, Brush, Hand, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View, type GestureResponderEvent, type ViewStyle } from 'react-native';

import { Txt, useUI } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { MAX_CONTENT_WIDTH } from '@/lib/theme';
import type { ButtonSet } from '@/lib/worlds/catalog';
import type { Act } from '@/lib/worlds/tricks';
import { NO_KEYS, type Keys } from '@/lib/worlds/types';

/** Stops the browser from selecting text, scrolling or opening a menu while a thumb is on the buttons. */
const NO_SELECT = { userSelect: 'none', touchAction: 'none', WebkitTouchCallout: 'none' } as ViewStyle;
/** How long one screen-reader or switch action holds its buttons. */
const PULSE_MS = 420;
const PULSES = { right: { x: 1, jump: false, act: false }, left: { x: -1, jump: false, act: false }, jump: { x: 0, jump: true, act: false }, jumpRight: { x: 1, jump: true, act: false }, jumpLeft: { x: -1, jump: true, act: false }, act: { x: 0, jump: false, act: true } } satisfies Record<string, Keys>;
type Pulse = keyof typeof PULSES;
const ACT_ICON: Record<Act, LucideIcon> = { swing: Brush, paint: Brush, pull: Hand, hop: BookOpen };
const same = (a: Keys, b: Keys) => a.x === b.x && a.jump === b.jump && a.act === b.act;

/** What screen readers and switch controls can do in Piñata Drop. Finding a good toss is one of them, because the picture is no help there. */
export type AimAction = 'best' | 'aimLeft' | 'aimRight' | 'toss' | 'swap';
const AIM_ACTIONS: AimAction[] = ['best', 'aimLeft', 'aimRight', 'toss', 'swap'];

/** `act` is the second button's word right now. `idle` is its word when it would do nothing. `aim` is only for Piñata Drop: its named actions, and what is on the spoon. */
export function WorldPad({ onKeys, buttons, act, idle, height, disabled, aim }: { onKeys: (k: Keys) => void; buttons: ButtonSet; act: Act | null; idle: Act; height: number; disabled?: boolean; aim?: { onAction: (name: AimAction) => void; now: string } }) {
  const { t } = useT();
  const { width } = useWindowDimensions();
  const [held, setHeld] = useState<Keys>(NO_KEYS);
  const box = useRef({ x: 0, y: 0, w: 320, h: height });
  const pulse = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(pulse.current), []);

  const send = (k: Keys) => {
    onKeys(k);
    setHeld((was) => (same(was, k) ? was : k));
  };
  // Screen readers and switch controls cannot hold two spots at once, so every useful move is also a named action.
  const say = (name: string) => {
    if (disabled || !(name in PULSES)) return;
    clearTimeout(pulse.current);
    send(PULSES[name as Pulse]);
    pulse.current = setTimeout(() => send(NO_KEYS), PULSE_MS);
  };
  const read = (e: GestureResponderEvent) => {
    const { x, y, w, h } = box.current;
    let run = 0;
    let jump = false;
    let second = false;
    for (const touch of e.nativeEvent.touches ?? []) {
      const lx = touch.pageX - x;
      const ly = touch.pageY - y;
      if (lx < -20 || lx > w + 20 || ly < -48 || ly > h + 60) continue;
      if (!buttons.run) jump = true;
      else if (lx < w / 2) run = lx < w / 4 ? -1 : 1;
      else if (buttons.act && lx < w * 0.73) second = true;
      else jump = true;
    }
    send({ x: run, jump, act: second });
  };
  const word = act ?? idle;
  /** How wide the words may be, so a long word gets smaller instead of losing its end. */
  const count = buttons.run ? (buttons.act ? 4 : 3) : 1;
  const room = (Math.min(width, MAX_CONTENT_WIDTH) - 16 - 8 * count) / count - 10;
  const small = height < 80;
  const run = t(aim ? 'worlds.pad.aim' : 'worlds.pad.run');
  const names: Pulse[] = buttons.run ? ['right', 'left', 'jump', 'jumpRight', 'jumpLeft', ...(buttons.act ? (['act'] as const) : [])] : ['jump'];

  return (
    <View
      accessible
      accessibilityLabel={t('worlds.pad.label')}
      accessibilityHint={t(aim ? 'worlds.pad.aimHint' : 'worlds.pad.hint')}
      accessibilityValue={aim ? { text: aim.now } : undefined}
      accessibilityState={{ disabled: !!disabled }}
      accessibilityActions={aim ? AIM_ACTIONS.map((name) => ({ name, label: t(`worlds.pad.${name}`) })) : names.map((name) => ({ name, label: name === 'act' ? t(`worlds.pad.${word}`) : t(`worlds.pad.${name}`) }))}
      onAccessibilityAction={(e) => (aim ? !disabled && aim.onAction(e.nativeEvent.actionName as AimAction) : say(e.nativeEvent.actionName))}
      onLayout={(e) => {
        box.current.w = e.nativeEvent.layout.width;
        box.current.h = e.nativeEvent.layout.height;
      }}
      onStartShouldSetResponder={() => !disabled}
      onMoveShouldSetResponder={() => !disabled}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        // Nothing inside takes touches, so the first touch says where the surface sits on the screen.
        box.current.x = e.nativeEvent.pageX - e.nativeEvent.locationX;
        box.current.y = e.nativeEvent.pageY - e.nativeEvent.locationY;
        read(e);
      }}
      onResponderStart={read}
      onResponderMove={read}
      onResponderEnd={read}
      onResponderRelease={() => send(NO_KEYS)}
      onResponderTerminate={() => send(NO_KEYS)}
      style={[{ height, flexDirection: 'row', direction: 'ltr', gap: 8, paddingHorizontal: 8, paddingVertical: small ? 3 : 6, opacity: disabled ? 0.4 : 1 }, NO_SELECT]}>
      {buttons.run ? (
        <>
          <Key icon={ArrowLeft} word={run} room={room} down={held.x < 0} small={small} />
          <Key icon={ArrowRight} word={run} room={room} down={held.x > 0} small={small} />
          <View style={{ width: 8 }} />
        </>
      ) : null}
      {aim ? <Key icon={ArrowLeftRight} word={t('worlds.pad.swap')} room={room} down={held.act} small={small} /> : buttons.act ? <Key icon={ACT_ICON[word]} word={t(`worlds.pad.${word}`)} room={room} down={held.act} lit={act !== null && act !== 'swing'} faint={act === null} /> : null}
      <Key icon={ArrowUp} word={t(aim ? 'worlds.pad.toss' : 'worlds.pad.jump')} room={room} down={held.jump} main small={small} />
    </View>
  );
}

function Key({ icon: Icon, word, room, down, main, lit, faint, small }: { icon: LucideIcon; word: string; room: number; /** Little height: a smaller icon, so the word still fits. */ small?: boolean; down: boolean; main?: boolean; /** The button would do something special right now. */ lit?: boolean; faint?: boolean }) {
  const { c, fs, round } = useUI();
  const size = Math.max(11, Math.min(fs('small'), 24, Math.floor(room / (word.length * 0.6))));
  const strong = main || lit;
  const bg = down ? c.primary : strong ? c.primarySoft : c.surface;
  const fg = down ? c.onPrimary : c.primary;
  return (
    <View
      pointerEvents="none"
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: small ? 0 : 2, borderRadius: round(18), borderWidth: strong ? 3 : 2, borderBottomWidth: down ? 2 : small ? 4 : 6, borderStyle: faint ? 'dashed' : 'solid', borderColor: strong ? c.primary : c.border, backgroundColor: bg, transform: [{ translateY: down ? 3 : 0 }] }}>
      <Icon color={fg} size={small ? 22 : 34} strokeWidth={2.6} />
      <Txt variant="label" maxFontSizeMultiplier={1} numberOfLines={1} style={{ color: fg, textAlign: 'center', fontSize: size, lineHeight: size * 1.25 }}>
        {word}
      </Txt>
    </View>
  );
}
