/**
 * Plays a level's tune in the browser. The notes are worked out here when the
 * level opens (a tenth of a second or so), so nothing is downloaded. Phones use
 * music.ts.
 */
import { wakeOnTaps, wakeSound } from '@/components/arcade/wake-sound';
import { renderSong, SONGS, songLength } from '@/lib/worlds/music';
import type { WorldId } from '@/lib/worlds/types';

export type Music = {
  /** Call it from a tap: browsers only allow sound after one. */
  unlock: () => void;
  /** Starts, or carries on, at this moment of the game. */
  play: (seconds: number) => void;
  /** Call it often. In a level that keeps the beat, it puts the tune back in step if the two drifted apart. */
  follow: (seconds: number) => void;
  pause: () => void;
  release: () => void;
};

const LOUD = 0.32;
/** Quality: 22 thousand numbers a second is plenty for these sounds. */
const RATE = 22050;
/** How far apart they may drift, in seconds, and how long to wait between corrections. On a phone too slow to keep up, a tune that starts over all the time is worse than one that is late. */
const SLACK = 0.09;
const LEAST_BETWEEN = 3;

export function createMusic(id: WorldId): Music {
  const length = songLength(SONGS[id]);
  let ctx: AudioContext | null = null;
  let tune: AudioBuffer | null = null;
  let stopWaking = () => {};
  let on: { source: AudioBufferSourceNode; gain: GainNode; /** The clock time at which the tune's first beat was. */ zero: number } | null = null;

  const ready = (): AudioContext | null => {
    if (ctx) return ctx;
    const w = window as unknown as { AudioContext?: new () => AudioContext; webkitAudioContext?: new () => AudioContext };
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      stopWaking = wakeOnTaps(() => ctx);
    } catch {
      ctx = null;
    }
    return ctx;
  };
  let last = 0;
  const stop = (slow = 0.05) => {
    if (!on || !ctx) return;
    const { source, gain } = on;
    gain.gain.setTargetAtTime(0, ctx.currentTime, slow);
    source.stop(ctx.currentTime + slow * 6);
    on = null;
  };
  const play = (seconds: number) => {
    const c = ready();
    if (!c) return;
    if (!tune) {
      const notes = renderSong(id, RATE);
      tune = c.createBuffer(1, notes.length, RATE);
      tune.getChannelData(0).set(notes);
    }
    stop();
    const source = c.createBufferSource();
    source.buffer = tune;
    source.loop = true;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(LOUD, c.currentTime + 0.12);
    source.connect(gain).connect(c.destination);
    const at = seconds % length;
    source.start(c.currentTime + 0.01, at);
    on = { source, gain, zero: c.currentTime + 0.01 - at };
    last = c.currentTime;
  };
  return {
    unlock: () => wakeSound(ready()),
    play,
    follow: (seconds) => {
      if (!SONGS[id].exact || !on || !ctx || ctx.state !== 'running' || ctx.currentTime - last < LEAST_BETWEEN) return;
      const off = (((ctx.currentTime - on.zero - seconds) % length) + length) % length;
      if (Math.min(off, length - off) > SLACK) play(seconds);
    },
    pause: () => stop(),
    release: () => {
      stop();
      stopWaking();
      const c = ctx;
      ctx = null;
      // Let the last note fade before the sound system closes.
      if (c) setTimeout(() => c.close().catch(() => undefined), 400);
    },
  };
}
