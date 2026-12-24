/**
 * Playing with a finger on the picture: The Quilting Bee and Piñata Drop.
 *
 * One clear surface lies over the picture and turns touches into game units.
 * Sewing: tap a card and then a square, or drag the card there. Sliding over
 * buttons picks them up. Tossing: slide to aim, let go to toss, slide down onto
 * the counter to change your mind.
 *
 * Screen readers and keyboards get real buttons in the same places: every card
 * and every square of the quilt has a name and can be pressed.
 */
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, View, type GestureResponderEvent, type ViewStyle } from 'react-native';

import { useT } from '@/lib/i18n';
import type { StringKey } from '@/lib/i18n/en';
import type { Fit } from '@/lib/worlds/fit';
import { beamY, NEXT } from '@/lib/worlds/looks/pinata';
import { quiltTop, QUILT_H, quiltX, quiltY, toQuilt } from '@/lib/worlds/looks/quilt';
import { COUNTER, HAND, LEAN } from '@/lib/worlds/pinata';
import { canDouble, HELP, isReady, canPay, patchAt, ROWS, STRIPS, type HelperId } from '@/lib/worlds/quilt';
import { cardMiddle, CARD_Y, isQuilt, type Hud, type WorldSession } from '@/lib/worlds/session';

/** Stops the browser from selecting text, scrolling or opening a menu while a finger is on the picture. */
const NO_SELECT = { userSelect: 'none', touchAction: 'none', WebkitTouchCallout: 'none' } as ViewStyle;
/** While a card is dragged, the critter shows above the finger, so the thumb never hides where it will go. In squares. */
const ABOVE = 0.5;

type Spot = { x: number; y: number };
type Props = { session: WorldSession; fit: Fit; hud: Hud; picked: HelperId | null; disabled: boolean };

export function BoardTouch(props: Props) {
  return props.hud.desk?.of === 'pinata' ? <AimTouch {...props} /> : <SewTouch {...props} />;
}

/** The surface itself. Gives the finger's spot in game units, even when it slides off the picture. */
function Surface({ fit, disabled, onDown, onMove, onUp, children }: { fit: Fit; disabled: boolean; onDown: (p: Spot) => void; onMove: (p: Spot) => void; onUp: (p: Spot | null) => void; children?: React.ReactNode }) {
  const origin = useRef({ x: 0, y: 0 });
  const read = (e: GestureResponderEvent): Spot => ({ x: (e.nativeEvent.pageX - origin.current.x) / fit.u, y: (e.nativeEvent.pageY - origin.current.y) / fit.u });
  return (
    <View
      testID="board"
      onStartShouldSetResponder={() => !disabled}
      onMoveShouldSetResponder={() => !disabled}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        // Nothing inside takes touches, so the first touch says where the surface sits on the screen.
        origin.current = { x: e.nativeEvent.pageX - e.nativeEvent.locationX, y: e.nativeEvent.pageY - e.nativeEvent.locationY };
        onDown(read(e));
      }}
      onResponderMove={(e) => onMove(read(e))}
      onResponderRelease={(e) => onUp(read(e))}
      onResponderTerminate={() => onUp(null)}
      style={[{ position: 'absolute', left: 0, top: 0, width: fit.w * fit.u, height: fit.h * fit.u }, NO_SELECT]}>
      {children}
    </View>
  );
}

/* ---------- Piñata Drop ---------- */
function AimTouch({ session, fit, disabled }: Props) {
  const beam = beamY(fit.h);
  const hold = { x: HAND.x, y: beam + HAND.y };
  /** What this touch is about: the plate with the next piñata, or aiming. `sling` means it began on the spoon, so pulling down works too. */
  const about = useRef<{ plate: boolean; sling: boolean }>({ plate: false, sling: false });
  const aim = ({ x, y }: Spot) => {
    const dx = x - hold.x;
    const dy = hold.y - y;
    // Pull back like a slingshot, or point at the spot you want. Both feel right to somebody.
    const back = about.current.sling && dy < -9;
    if (!back && dy < 9) return session.point({ aiming: false });
    const lean = back ? Math.atan2(-dx, -dy) : Math.atan2(dx, dy);
    session.point({ lean: Math.min(LEAN, Math.max(-LEAN, lean)), aiming: true });
  };
  return (
    <Surface
      fit={fit}
      disabled={disabled}
      onDown={(p) => {
        about.current = { plate: p.y > beam + COUNTER - 6 && Math.abs(p.x - NEXT.x) < 27, sling: Math.hypot(p.x - hold.x, p.y - hold.y) < 24 };
        if (!about.current.plate) aim(p);
      }}
      onMove={(p) => {
        if (about.current.plate && p.y < beam + COUNTER - 16) about.current.plate = false;
        if (!about.current.plate) aim(p);
      }}
      onUp={(p) => {
        if (about.current.plate) return p ? session.send({ do: 'swap' }) : undefined;
        if (p && session.hand.aiming) session.send({ do: 'toss', lean: session.hand.lean });
        else session.point({ aiming: false });
      }}
    />
  );
}

/* ---------- The Quilting Bee ---------- */
const nameKey = (who: string): StringKey => `worlds.name.${who.replace('2', '')}` as StringKey;

function SewTouch({ session, fit, hud, picked, disabled }: Props) {
  const { t } = useT();
  const reader = useScreenReader();
  const top = quiltTop(fit.h);
  /** Where this touch began, whether it began on a card, and whether it picked the card up or would put it back. */
  const touch = useRef<{ from: Spot; card: HelperId | null; back: boolean; /** It is picking up a button or untying a knot, so it must not sew too. */ busy: boolean; moved: boolean; last: Spot }>({ from: { x: 0, y: 0 }, card: null, back: false, busy: false, moved: false, last: { x: 0, y: 0 } });
  const desk = hud.desk?.of === 'quilt' ? hud.desk : null;

  const game = () => (session.game && isQuilt(session.game) ? session.game : null);
  /** Picks a card, or says why not. */
  const pick = (who: HelperId): boolean => {
    const g = game();
    if (!g) return false;
    if (isReady(g, who)) {
      session.point({ card: who, held: false, x: -9, y: -9 });
      return true;
    }
    session.point({ card: null, held: false });
    const poor = !canPay(g, who);
    session.say({ key: poor ? 'world.quilt.poor' : 'world.quilt.resting' }, { kind: 'nope', x: 0, y: 0 });
    return false;
  };
  const sew = (who: HelperId, c: number, r: number) => {
    const g = game();
    if (!g || c < 0 || r < 0 || c >= STRIPS || r >= ROWS) return;
    const there = patchAt(g, c, r);
    session.send({ do: 'sew', who, c, r });
    // A square that is taken keeps the card in your hand, so you can try the next one.
    if (!there || canDouble(there, who)) session.point({ card: null, held: false });
    else session.point({ held: false, x: -9, y: -9 });
  };
  const cardAt = ({ x, y }: Spot): HelperId | null => {
    const g = game();
    if (!g || y < top + QUILT_H - 1) return null;
    return g.cards.find((_, i) => Math.abs(quiltX(cardMiddle(i)) - x) < 14.5)?.id ?? null;
  };
  const spot = (p: Spot, up = 0): Spot => {
    const [x, y] = toQuilt(p.x, p.y, fit.h);
    return { x, y: y - up };
  };
  const inside = (s: Spot) => s.x >= 0 && s.x < STRIPS && s.y >= -0.2 && s.y < ROWS + 0.15;

  useSewingKeys(session, pick, sew, disabled);

  return (
    <Surface
      fit={fit}
      disabled={disabled || session.watching}
      onDown={(p) => {
        const card = cardAt(p);
        const had = session.hand.card;
        const s = spot(p);
        const g = game();
        const busy = !card && !!g && (g.loose.some((b) => !b.got && Math.hypot(b.x - s.x, b.y - s.y) < 0.45) || (!!g.lasso && g.lasso.c === Math.floor(s.x) && g.lasso.r === Math.floor(s.y)));
        touch.current = { from: p, card, back: !!card && card === had, busy, moved: false, last: s };
        if (card) return void (card === had ? null : pick(card));
        session.send({ do: 'tap', x: s.x, y: s.y });
        // With a card in hand, the square under the finger lights up until you let go.
        if (had && !busy && inside(s)) session.point({ held: false, x: s.x, y: Math.max(0, Math.min(ROWS - 0.01, s.y)) });
      }}
      onMove={(p) => {
        const w = touch.current;
        if (Math.hypot(p.x - w.from.x, p.y - w.from.y) > 7) w.moved = true;
        if (!w.moved) return;
        const { card } = session.hand;
        if (card && !w.busy) {
          const s = spot(p, w.card ? ABOVE : 0);
          session.point({ held: !!w.card, x: s.x, y: Math.min(s.y, ROWS + 1.4) });
          return;
        }
        // Sliding over buttons picks them up.
        const s = spot(p);
        if (Math.hypot(s.x - w.last.x, s.y - w.last.y) < 0.16) return;
        w.last = s;
        session.send({ do: 'sweep', x: s.x, y: s.y });
      }}
      onUp={(p) => {
        const w = touch.current;
        const { card } = session.hand;
        if (!p || !card || w.busy) return session.point({ held: false, x: -9, y: -9 });
        const s = spot(p, w.card && w.moved ? ABOVE : 0);
        if (w.card && !w.moved) return w.back ? session.point({ card: null, held: false }) : undefined;
        if (inside(s)) return sew(card, Math.floor(s.x), Math.max(0, Math.min(ROWS - 1, Math.floor(s.y))));
        // Dropped somewhere else: the card goes back to its place.
        if (w.card) session.point({ card: null, held: false });
      }}>
      {desk && !session.watching ? (
        <View pointerEvents={reader ? 'box-none' : 'none'} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
          <View accessible accessibilityRole="text" accessibilityLabel={t('worlds.desk.buttons', { count: desk.buttons })} style={{ position: 'absolute', left: 0, top: (top + QUILT_H) * fit.u, width: 29 * fit.u, height: 50 * fit.u }} />
          {desk.cards.map(({ id, now }, i) => (
            <Pressable
              key={id}
              testID={`card-${id}`}
              accessibilityRole="button"
              accessibilityState={{ selected: picked === id, disabled: now !== 'ready' }}
              accessibilityLabel={t('worlds.desk.card', { name: t(nameKey(id)), count: HELP[id].cost, state: t(`worlds.desk.${now}`) })}
              onPress={() => {
                if (picked === id) return session.point({ card: null });
                if (pick(id)) session.say({ key: 'worlds.desk.picked', vars: { name: t(nameKey(id)) } });
              }}
              style={{ position: 'absolute', left: (quiltX(cardMiddle(i)) - 13.7) * fit.u, top: (quiltY(CARD_Y, top) - 22) * fit.u, width: 27.4 * fit.u, height: 45 * fit.u }}
            />
          ))}
          {desk.squares.map((who, i) => {
            const [r, c] = [Math.floor(i / STRIPS), i % STRIPS];
            const name = who ? t(who.endsWith('2') ? 'worlds.desk.gold' : nameKey(who), { name: t(nameKey(who)) }) : t('worlds.desk.empty');
            return (
              <Pressable
                key={i}
                testID={`square-${c}-${r}`}
                accessibilityRole="button"
                accessibilityLabel={t('worlds.desk.square', { c: c + 1, r: r + 1, who: name })}
                accessibilityHint={picked ? t('worlds.desk.sewHere', { name: t(nameKey(picked)) }) : undefined}
                onPress={() => (session.hand.card ? sew(session.hand.card, c, r) : session.send({ do: 'tap', x: c + 0.5, y: r + 0.6 }))}
                style={{ position: 'absolute', left: quiltX(c) * fit.u, top: quiltY(r, top) * fit.u, width: 36 * fit.u, height: 36 * fit.u }}
              />
            );
          })}
        </View>
      ) : null}
    </Surface>
  );
}

/** Is a screen reader on? Then the named buttons take the touches; otherwise the finger does. */
function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // Browsers cannot tell, and do not need to: a screen reader there presses buttons without touching them.
    if (Platform.OS === 'web') return;
    let live = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((v) => live && setOn(v));
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return on;
}

/** 1 to 6 pick a card, the arrows choose a square, Enter or the space bar sews there or picks up what lies there. */
function useSewingKeys(session: WorldSession, pick: (who: HelperId) => boolean, sew: (who: HelperId, c: number, r: number) => void, disabled: boolean) {
  const latest = useRef({ pick, sew, disabled });
  useEffect(() => {
    latest.current = { pick, sew, disabled };
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const at = { c: 2, r: 3 };
    const down = (e: KeyboardEvent) => {
      const g = session.game;
      if (!g || !isQuilt(g) || latest.current.disabled || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest?.('[role="button"], button, a') && (e.key === 'Enter' || e.key === ' ')) return;
      const card = g.cards[Number(e.key) - 1];
      const show = () => session.point({ held: false, x: at.c + 0.5, y: at.r + 0.5 });
      if (card) {
        if (session.hand.card === card.id) session.point({ card: null });
        else if (latest.current.pick(card.id)) show();
      } else if (e.key === 'ArrowLeft') at.c = Math.max(0, at.c - 1);
      else if (e.key === 'ArrowRight') at.c = Math.min(STRIPS - 1, at.c + 1);
      else if (e.key === 'ArrowUp') at.r = Math.max(0, at.r - 1);
      else if (e.key === 'ArrowDown') at.r = Math.min(ROWS - 1, at.r + 1);
      else if (e.key === 'Enter' || e.key === ' ') {
        if (session.hand.card) latest.current.sew(session.hand.card, at.c, at.r);
        else session.send({ do: 'tap', x: at.c + 0.5, y: at.r + 0.6 });
        return e.preventDefault();
      } else return;
      if (e.key.startsWith('Arrow') && session.hand.card) show();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [session]);
}
