/**
 * For browsers only. A phone call, another app or the lock screen can put a
 * page's sound to sleep, and a browser only lets a tap wake it. So while a game
 * is open, every tap checks. Without this, a player who leaves in the middle of
 * a level and comes back would play on in silence.
 */
const TAPS = ['pointerup', 'touchend', 'click', 'keydown'] as const;

export function wakeSound(ctx: AudioContext | null): void {
  // "Interrupted" is an iPhone state that is not in every list of names, so ask what it is not.
  if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => undefined);
}

/** Starts checking. Call what it returns to stop. */
export function wakeOnTaps(current: () => AudioContext | null): () => void {
  const wake = () => wakeSound(current());
  for (const type of TAPS) window.addEventListener(type, wake, { capture: true, passive: true });
  return () => {
    for (const type of TAPS) window.removeEventListener(type, wake, { capture: true });
  };
}
