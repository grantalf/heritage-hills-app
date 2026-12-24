/**
 * Plays a level's tune on phones with expo-audio, from a small WAV file made
 * from the notes in lib/worlds/music.ts (npm run sounds). Browsers use
 * music.web.ts. It stays quiet when the ringer switch is on silent, and stops
 * when the app goes to the background.
 *
 * Not yet tried on a real phone.
 */
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

import { SONGS, songLength } from '@/lib/worlds/music';
import { SONG_FILES } from '@/lib/worlds/songs.generated';
import type { WorldId } from '@/lib/worlds/types';

export type Music = {
  unlock: () => void;
  play: (seconds: number) => void;
  follow: (seconds: number) => void;
  pause: () => void;
  release: () => void;
};

const LOUD = 0.42;
const SLACK = 0.12;
/** Phones take a moment to jump inside a file, so only do it now and then. */
const LEAST_BETWEEN = 4;

export function createMusic(id: WorldId): Music {
  const length = songLength(SONGS[id]);
  let player: AudioPlayer | null = null;
  let playing = false;
  let last = 0;
  const quietly = (work: () => void) => {
    try {
      work();
    } catch {
      // A tune that fails to play is not worth stopping the game for.
    }
  };
  const go = (seconds: number) =>
    quietly(() => {
      if (!player) {
        player = createAudioPlayer(SONG_FILES[id]);
        player.loop = true;
        player.volume = LOUD;
      }
      last = seconds;
      playing = true;
      const p = player;
      p.seekTo(seconds % length)
        .catch(() => undefined)
        .finally(() => {
          if (playing && player === p) quietly(() => p.play());
        });
    });
  return {
    unlock: () => undefined,
    play: go,
    follow: (seconds) => {
      if (!SONGS[id].exact || !player || !playing || Math.abs(seconds - last) < LEAST_BETWEEN) return;
      const off = (((player.currentTime - seconds) % length) + length) % length;
      if (Math.min(off, length - off) > SLACK) go(seconds);
      else last = seconds;
    },
    pause: () => {
      playing = false;
      quietly(() => player?.pause());
    },
    release: () => {
      playing = false;
      const p = player;
      player = null;
      quietly(() => p?.release());
    },
  };
}
