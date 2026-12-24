/** The game itself: the picture, the buttons, and the line that says what is going on. */
import { useFocusEffect } from 'expo-router';
import { Home, Pause, Play, RotateCcw, Volume2, VolumeX, type LucideIcon } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, AppState, PixelRatio, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, Txt, useUI } from '@/components/ui';
import type { SoundName } from '@/lib/arcade/sound';
import { DEMO } from '@/lib/demo';
import { useT } from '@/lib/i18n';
import type { StringKey } from '@/lib/i18n/en';
import { MAX_CONTENT_WIDTH, MIN_TOUCH, space } from '@/lib/theme';
import { useBackPauses } from '@/lib/use-back-pauses';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import type { WorldInfo } from '@/lib/worlds/catalog';
import { fitStage } from '@/lib/worlds/fit';
import { REST, soundsOf } from '@/lib/worlds/news';
import { canToss, GOLD, LEAN, pathOf } from '@/lib/worlds/pinata';
import { isPinata, type WorldSession } from '@/lib/worlds/session';
import type { Act } from '@/lib/worlds/tricks';
import { NO_KEYS } from '@/lib/worlds/types';

import { BoardTouch } from './board';
import { BossBar, HeartsAndFinds } from './hud';
import type { Music } from './music';
import { WorldPad, type AimAction } from './pad';
import type { Pictures } from './pictures';
import { Stage } from './stage';

/** How long the thank-you moment stays before the rescue card. */
const LINGER = 900;
/** About how tall the draft banner and the row of hearts are. */
const BANNER = 27;
const BAR = 54;

export function WorldPlay({
  world,
  session,
  pictures,
  failed,
  retry,
  sound,
  setSound,
  music,
  playSound,
  onDone,
  onRestart,
  onPlay,
  onQuit,
}: {
  world: WorldInfo;
  session: WorldSession;
  /** Null until the level's pictures are unpacked. */
  pictures: Pictures | null;
  failed: boolean;
  retry: () => void;
  sound: boolean;
  setSound: (on: boolean) => void;
  /** The level's tune, or null when the player turned music off. */
  music: Music | null;
  playSound: (name: SoundName) => void;
  onDone: () => void;
  onRestart: () => void;
  /** From "Watch it play" to playing it yourself. */
  onPlay: () => void;
  onQuit: () => void;
}) {
  const { t, tl, language } = useT();
  const { c, scale: textScale, fs } = useUI();
  const insets = useSafeAreaInsets();
  const { height: tall, width: wide } = useWindowDimensions();
  const calm = useReduceMotion();
  const [paused, setPaused] = useState(false);
  const [room, setRoom] = useState<{ w: number; h: number } | null>(null);
  const { hud, line, picked } = useSyncExternalStore(session.subscribe, session.getAround, session.getAround);
  const { colors, buttons } = world;
  const watching = session.watching;
  /** Room for the longest line at this text size, so the picture never jumps when the words change. */
  const lineSize = Math.min(fs('small'), 24);
  const lineHeight = Math.round(lineSize * 1.3);
  const captionHeight = lineHeight * (textScale > 1.2 ? 3 : 2) + (tall < 700 ? 6 : 12);
  const fit = room ? fitStage(world.id, room.w, room.h - captionHeight, PixelRatio.get(), watching) : null;
  const viewW = fit?.w ?? 0;
  const ready = !!pictures && viewW > 0;
  const running = ready && !paused;

  // The latest values for the game loop, without starting it over.
  const tune = sound ? music : null;
  const live = useRef({ sound, music: tune, onDone, playSound });
  useEffect(() => {
    live.current = { sound, music: tune, onDone, playSound };
  }, [sound, tune, onDone, playSound]);

  useEffect(() => {
    if (!running) return;
    let handle = 0;
    let last = Date.now();
    let since = 0;
    const played = new Map<SoundName, number>();
    const loop = () => {
      const now = Date.now();
      const passed = now - last;
      last = now;
      session.advance(passed / 1000, viewW);
      const events = session.takeEvents();
      if (live.current.sound && events.length)
        for (const name of soundsOf(world.id, events)) {
          if (now - (played.get(name) ?? 0) < (REST[name] ?? 0)) continue;
          played.set(name, now);
          live.current.playSound(name);
        }
      if (session.game) live.current.music?.follow(session.game.t);
      if (session.game?.phase === 'won' || session.lost) {
        since += passed;
        if (since > LINGER) return live.current.onDone();
      }
      handle = requestAnimationFrame(loop);
    };
    handle = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(handle);
  }, [running, viewW, session, world.id]);

  // Pause when the player leaves the screen or the app.
  useFocusEffect(useCallback(() => () => setPaused(true), []));
  useBackPauses(paused, useCallback(() => setPaused(true), []));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state !== 'active' && setPaused(true));
    return () => sub.remove();
  }, []);

  // The tune starts, stops and carries on with the game.
  useEffect(() => {
    if (!running || !tune) return;
    tune.play(session.game?.t ?? 0);
    return () => tune.pause();
  }, [running, tune, session]);

  // Draft builds in a browser let the checks step through a level moment by moment (scripts/e2e_worlds.py).
  useEffect(() => {
    if (DEMO && Platform.OS === 'web') (window as unknown as { rescueSession?: WorldSession }).rescueSession = session;
  }, [session]);

  // A thumb that was down when the game paused is not down any more.
  useEffect(() => {
    if (!running) session.press(NO_KEYS);
  }, [running, session]);

  useKeyboard(session, () => setPaused((p) => !p), () => setSound(!sound));

  const words = line ? t(line.key, line.vars) : '';
  // iPhones have no live regions, so VoiceOver is told each new line directly.
  useEffect(() => {
    if (Platform.OS === 'ios' && words) AccessibilityInfo.announceForAccessibility(words);
  }, [words]);
  // The buttons take whatever height the picture cannot use. Bigger is easier to hit.
  const column = Math.min(wide, MAX_CONTENT_WIDTH);
  const board = buttons.kind;
  const picture = board ? column * 1.7 : world.id === 'climb' ? column * 1.5 : column * 1.06;
  const spare = tall - insets.top - insets.bottom - BANNER - BAR - captionHeight - picture;
  // The quilt has no buttons at all. In Piñata Drop most people use the picture, so its buttons stay small.
  const padHeight = board === 'none' ? (watching ? 76 : 0) : Math.round(Math.min(board ? 132 : 208, Math.max(tall < 700 ? (board ? 66 : 108) : board ? 92 : 124, spare)));
  const idle: Act = world.id === 'paper' ? 'hop' : 'swing';

  const pieceName = (k: number) => t(k === GOLD ? 'worlds.piece.gold' : (`worlds.piece.k${k}` as StringKey));
  /** Piñata Drop by name, for screen readers and switches: every move is followed by what the toss would do. */
  const aimBy = (name: AimAction) => {
    const g = session.game;
    if (!g || !isPinata(g) || !canToss(g)) return;
    if (name === 'toss') return session.send({ do: 'toss', lean: session.hand.lean });
    if (name === 'swap') return session.send({ do: 'swap' });
    if (name === 'best') session.aimWell();
    else session.point({ lean: Math.min(LEAN, Math.max(-LEAN, session.hand.lean + (name === 'aimLeft' ? -0.07 : 0.07))), aiming: true });
    const { group } = pathOf(g, session.hand.lean);
    session.say(group > 2 ? { key: 'worlds.aim.burst', vars: { piece: pieceName(g.now), count: group } } : { key: 'worlds.aim.miss', vars: { piece: pieceName(g.now) } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bar }}>
      <View style={{ backgroundColor: c.sample, paddingTop: insets.top }}>
        <Txt variant="label" maxFontSizeMultiplier={1.2} style={{ color: c.onSample, textAlign: 'center', paddingVertical: 5, fontSize: 13, lineHeight: 17 }}>
          {t('draft.banner')}
        </Txt>
      </View>
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', paddingBottom: insets.bottom }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 }}>
          <BarButton icon={Pause} label={t('rescue.pause')} color={colors.on} disabled={paused} onPress={() => setPaused(true)} />
          <HeartsAndFinds hud={hud} colors={colors} />
          <BarButton icon={sound ? Volume2 : VolumeX} label={t('rescue.soundToggle')} color={colors.on} state={sound} onPress={() => setSound(!sound)} />
        </View>

        <View onLayout={(e) => setRoom({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {ready && fit && session.game ? (
            <View style={{ alignItems: 'center' }}>
              <View>
                <Stage session={session} sheets={pictures.sheets} fit={fit} calm={calm} es={language === 'es'} label={`${tl(world.title)}. ${t('rescue.stageLabel')}`} />
                {board && !watching ? <BoardTouch session={session} fit={fit} hud={hud} picked={picked} disabled={paused} /> : null}
              </View>
              <View pointerEvents="none" style={{ position: 'absolute', top: 6, left: 0, right: 0 }}>
                <BossBar hud={hud} name={tl(world.monster)} colors={colors} />
              </View>
              <View style={{ height: captionHeight, width: column, justifyContent: 'center', paddingHorizontal: space.md }}>
                <Txt accessibilityLiveRegion="polite" aria-live="polite" variant="label" maxFontSizeMultiplier={1.2} style={{ color: colors.on, textAlign: 'center', fontSize: lineSize, lineHeight }}>
                  {words}
                </Txt>
              </View>
            </View>
          ) : (
            <View style={{ padding: space.lg, gap: space.md, alignItems: 'center' }}>
              <Txt variant="lead" accessibilityLiveRegion="polite" style={{ color: colors.on, textAlign: 'center' }}>
                {failed ? t('worlds.loadFailed') : t('worlds.loading')}
              </Txt>
              {failed ? <Btn icon={RotateCcw} label={t('worlds.retry')} onPress={retry} /> : null}
            </View>
          )}
          {paused ? (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,8,20,0.72)', alignItems: 'center', justifyContent: 'center', padding: space.md }}>
              <View accessibilityViewIsModal style={{ backgroundColor: c.background, borderRadius: 16, padding: space.md, gap: space.sm, width: '100%', maxWidth: 320 }}>
                <Txt variant="title" style={{ textAlign: 'center' }}>
                  {t('rescue.paused')}
                </Txt>
                <Btn icon={Play} label={t('rescue.resume')} onPress={() => setPaused(false)} />
                <Btn
                  kind="secondary"
                  icon={RotateCcw}
                  label={t('rescue.restart')}
                  onPress={() => {
                    setPaused(false);
                    onRestart();
                  }}
                />
                <Btn kind="secondary" icon={Home} label={t('rescue.quit')} onPress={onQuit} />
              </View>
            </View>
          ) : null}
        </View>

        {watching ? (
          <View style={{ height: padHeight, justifyContent: 'center', paddingHorizontal: space.md }}>
            <Btn icon={Play} label={t('worlds.playMyself')} onPress={onPlay} />
          </View>
        ) : board === 'none' ? null : (
          <WorldPad onKeys={(k) => session.press(k)} buttons={buttons} act={hud.act} idle={idle} height={padHeight} disabled={paused || !ready} aim={hud.desk?.of === 'pinata' ? { onAction: aimBy, now: t('worlds.aim.now', { now: pieceName(hud.desk.now), next: pieceName(hud.desk.next), n: hud.desk.lights, max: hud.desk.max }) } : undefined} />
        )}
      </View>
    </View>
  );
}

/** Icon over word, so the row fits a small phone with large text. */
function BarButton({ icon: Icon, label, color, state, disabled, onPress }: { icon: LucideIcon; label: string; color: string; state?: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole={state === undefined ? 'button' : 'switch'}
      accessibilityState={state === undefined ? { disabled: !!disabled } : { checked: state }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ minWidth: 64, minHeight: MIN_TOUCH + 4, alignItems: 'center', justifyContent: 'center', gap: 1, opacity: disabled ? 0.35 : pressed ? 0.6 : 1 })}>
      <Icon color={color} size={22} strokeWidth={2.4} />
      <Txt variant="label" maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ color, fontSize: 13, lineHeight: 16 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Arrow keys or A and D, space or W, J or Enter. For browsers and phones with a keyboard case. The quilt adds keys of its own (board.tsx). */
function useKeyboard(session: WorldSession, onPause: () => void, onSound: () => void) {
  const latest = useRef({ onPause, onSound });
  useEffect(() => {
    latest.current = { onPause, onSound };
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const held = new Set<string>();
    const has = (...keys: string[]) => keys.some((k) => held.has(k));
    const apply = () => session.press({ x: (has('ArrowRight', 'd') ? 1 : 0) - (has('ArrowLeft', 'a') ? 1 : 0), jump: has(' ', 'ArrowUp', 'w'), act: has('j', 'Enter', 'ArrowDown', 's') });
    const name = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
    /** Enter and the space bar still press a button that has the focus. */
    const onButton = (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && !!(e.target as HTMLElement | null)?.closest?.('button, a, [role="button"], [role="switch"]');
    const down = (e: KeyboardEvent) => {
      if (onButton(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat) return;
      const k = name(e);
      if (k === 'p' || k === 'Escape') return latest.current.onPause();
      if (k === 'm') return latest.current.onSound();
      held.add(k);
      apply();
    };
    const up = (e: KeyboardEvent) => {
      if (held.delete(name(e))) apply();
    };
    const clear = () => {
      held.clear();
      apply();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, [session]);
}
