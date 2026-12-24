/**
 * One tune per level, written as notes (LEVELS.md). There are no recordings to
 * license: every sound is worked out by the little synthesizer below. The tunes
 * are our own.
 *
 * - Browsers work the tune out when the level opens (components/worlds/music.web.ts).
 * - Phones play small WAV files made from the same notes (npm run sounds).
 *
 * How notes are written: each word is one step. "G4" plays, "-" holds it, "."
 * is silence, "C4+E4" is two at once, "|" only helps the eye. All parts of a
 * tune have the same length, checked in tests/worlds.test.ts.
 */
import type { WorldId } from './types';

type Voice = 'whistle' | 'pluck' | 'soft' | 'tuba' | 'piano' | 'horn' | 'pulse' | 'thin' | 'chip' | 'bass' | 'guitar' | 'twang' | 'box' | 'kalimba' | 'pad' | 'strings' | 'harp' | 'brass' | 'squeeze' | 'kick' | 'snare' | 'hat' | 'shaker' | 'wood' | 'tom';
type Part = { voice: Voice; vol: number; /** Steps in one beat. */ steps: number; notes: string };
export type Song = { /** Beats a minute. */ tempo: number; beats: number; /** Late off-beats, as in old jazz: 0 is even, 0.33 is a full swing. */ swing?: number; /** The level itself keeps this beat, so the tune must stay in step with the game. */ exact?: boolean; parts: Part[] };

const times = (n: number, s: string) => Array(n).fill(s).join(' ');

export const SONGS: Record<WorldId, Song> = {
  // A walk along the creek: whistling over a plucked guitar.
  ink: {
    tempo: 112,
    beats: 32,
    parts: [
      { voice: 'whistle', vol: 0.3, steps: 2, notes: 'B4 - D5 - G5 - D5 B4 | E5 - D5 B4 G4 - - . | C5 - E5 - G5 - E5 C5 | D5 - F#5 E5 D5 - - . | B4 - D5 - G5 - A5 B5 | G5 - E5 D5 B4 - - . | C5 D5 E5 C5 D5 C5 B4 A4 | G4 - - - . . D5 D5' },
      { voice: 'pluck', vol: 0.3, steps: 2, notes: 'G3 D4 G4 D4 B4 D4 G4 D4 | E3 B3 G4 B3 E4 B3 G4 B3 | C3 G3 E4 G3 C4 G3 E4 G3 | D3 A3 F#4 A3 D4 A3 F#4 A3 | G3 D4 G4 D4 B4 D4 G4 D4 | E3 B3 G4 B3 E4 B3 G4 B3 | A2 E3 C4 E3 D3 A3 F#4 A3 | G3 D4 G4 D4 B4 G4 D4 .' },
      { voice: 'soft', vol: 0.34, steps: 1, notes: 'G2 - D3 - | E2 - B2 - | C3 - G2 - | D3 - A2 - | G2 - D3 - | E2 - B2 - | A2 - D3 - | G2 - D3 -' },
      { voice: 'shaker', vol: 0.1, steps: 2, notes: times(32, 'x x') },
      { voice: 'wood', vol: 0.1, steps: 1, notes: times(8, '. x . x') },
    ],
  },
  // Late-night stride piano with a muted horn. 120 beats a minute, because the bulbs and the piano keys of the level keep that beat.
  cartoon: {
    tempo: 120,
    beats: 32,
    swing: 0.3,
    exact: true,
    parts: [
      { voice: 'horn', vol: 0.26, steps: 2, notes: 'G4 . G4 Ab4 G4 . Eb4 . | C4 . Eb4 . G4 - - . | Ab4 . Ab4 Bb4 Ab4 . F4 . | C4 . F4 . Ab4 - - . | B4 . B4 C5 B4 . G4 . | F4 . G4 . B4 - D5 . | C5 . G4 Eb4 C4 . Eb4 . | G4 - F#4 - G4 - . .' },
      { voice: 'tuba', vol: 0.34, steps: 1, notes: 'C3 . G2 . | C3 . G2 . | F2 . C3 . | F2 . C3 . | G2 . D3 . | G2 . D3 . | C3 . G2 . | G2 . A2 B2' },
      { voice: 'piano', vol: 0.15, steps: 1, notes: '. Eb4+G4+C5 . Eb4+G4+C5 | . Eb4+G4+C5 . Eb4+G4+C5 | . F4+Ab4+C5 . F4+Ab4+C5 | . F4+Ab4+C5 . F4+Ab4+C5 | . F4+G4+B4 . F4+G4+B4 | . F4+G4+B4 . F4+G4+B4 | . Eb4+G4+C5 . Eb4+G4+C5 | . F4+G4+B4 . F4+G4+B4' },
      { voice: 'hat', vol: 0.08, steps: 2, notes: times(16, 'x . x x') },
      { voice: 'wood', vol: 0.12, steps: 2, notes: `${times(7, '. . . . . . . .')} . . x x x . x .` },
    ],
  },
  // Four voices, like a machine from the 1980s: melody, sparkle, bass and hiss.
  climb: {
    tempo: 150,
    beats: 32,
    parts: [
      { voice: 'pulse', vol: 0.2, steps: 2, notes: 'A4 C5 E5 A5 . G5 E5 . | F5 . E5 D5 C5 . A4 . | G4 C5 E5 G5 . E5 C5 . | D5 . B4 G4 D5 - - . | A4 C5 E5 A5 . B5 C6 . | A5 . F5 . C5 . F5 . | G5 . F5 E5 D5 . B4 . | E5 - G#5 - B5 - - .' },
      { voice: 'thin', vol: 0.08, steps: 4, notes: [times(4, 'A3 C4 E4 A4'), times(4, 'F3 A3 C4 F4'), times(4, 'G3 C4 E4 G4'), times(4, 'G3 B3 D4 G4'), times(4, 'A3 C4 E4 A4'), times(4, 'F3 A3 C4 F4'), times(4, 'G3 B3 D4 G4'), times(4, 'E3 G#3 B3 E4')].join(' | ') },
      { voice: 'chip', vol: 0.34, steps: 2, notes: [times(4, 'A2 A3'), times(4, 'F2 F3'), times(4, 'C3 C4'), times(4, 'G2 G3'), times(4, 'A2 A3'), times(4, 'F2 F3'), times(4, 'G2 G3'), times(4, 'E2 E3')].join(' | ') },
      { voice: 'kick', vol: 0.22, steps: 1, notes: times(16, 'x .') },
      { voice: 'snare', vol: 0.13, steps: 1, notes: times(16, '. x') },
      { voice: 'hat', vol: 0.05, steps: 2, notes: times(32, '. x') },
    ],
  },
  // Surf guitar in heavy traffic. 120 beats a minute, the same as the pulse of the sun in the picture.
  poster: {
    tempo: 120,
    beats: 32,
    parts: [
      { voice: 'twang', vol: 0.27, steps: 2, notes: 'B4 - D5 E5 - D5 B4 - | G4 - A4 B4 - - - . | E5 - G5 A5 - G5 E5 - | D5 - E5 B4 - - - . | C5 - C5 E5 - D5 C5 - | D5 - D5 F#5 - E5 D5 - | E5 - B4 G4 - A4 B4 - | B4 - D#5 F#5 B5 - - .' },
      { voice: 'guitar', vol: 0.13, steps: 2, notes: [times(4, '. E3+B3'), times(4, '. E3+B3'), times(4, '. A3+E4'), times(4, '. E3+B3'), times(4, '. C3+G3'), times(4, '. D3+A3'), times(4, '. E3+B3'), times(4, '. B2+F#3')].join(' | ') },
      { voice: 'bass', vol: 0.34, steps: 2, notes: 'E2 E2 G2 E2 A2 E2 G2 E2 | E2 E2 G2 E2 A2 E2 G2 E2 | A2 A2 C3 A2 D3 A2 C3 A2 | E2 E2 G2 E2 A2 E2 G2 E2 | C3 C3 C3 C3 C3 C3 B2 C3 | D3 D3 D3 D3 D3 D3 C#3 D3 | E2 E2 G2 E2 A2 E2 G2 E2 | B2 B2 B2 B2 A2 A2 G2 F#2' },
      { voice: 'kick', vol: 0.32, steps: 2, notes: times(16, 'x . . .') },
      { voice: 'snare', vol: 0.18, steps: 2, notes: times(8, '. . x x . . x .') },
      { voice: 'hat', vol: 0.06, steps: 2, notes: times(32, 'x x') },
    ],
  },
  // A music box in the middle of a pop-up book, in three.
  paper: {
    tempo: 160,
    beats: 48,
    parts: [
      { voice: 'box', vol: 0.3, steps: 1, notes: 'F#5 - A5 | G5 E5 C#5 | D5 - F#5 | E5 D5 B4 | A4 D5 F#5 | E5 C#5 A4 | B4 D5 C#5 | D5 - . | B5 - G5 | A5 F#5 D5 | G5 E5 B4 | C#5 E5 A5 | F#5 A5 D6 | B5 F#5 D5 | E5 G5 C#5 | D5 - .' },
      { voice: 'kalimba', vol: 0.24, steps: 1, notes: 'D3 F#4+A4 F#4+A4 | A2 C#4+G4 C#4+G4 | B2 D4+F#4 D4+F#4 | G2 B3+D4 B3+D4 | D3 F#4+A4 F#4+A4 | A2 C#4+G4 C#4+G4 | G2 B3+D4 C#4+G4 | D3 F#4+A4 F#4+A4 | G2 B3+D4 B3+D4 | D3 F#4+A4 F#4+A4 | E3 G4+B4 G4+B4 | A2 C#4+G4 C#4+G4 | D3 F#4+A4 F#4+A4 | B2 D4+F#4 D4+F#4 | G2 B3+D4 C#4+G4 | D3 F#4+A4 .' },
      { voice: 'shaker', vol: 0.07, steps: 1, notes: times(16, '. x x') },
    ],
  },
  // Wide open sky, then weather: strings over a harp and slow drums.
  anime: {
    tempo: 108,
    beats: 32,
    parts: [
      { voice: 'strings', vol: 0.24, steps: 2, notes: 'E5 - - - A5 - G5 - | F5 - - - C5 - D5 - | E5 - - - G5 - E5 - | D5 - - - - - B4 - | C5 - - - E5 - A5 - | C6 - - - A5 - F5 - | D5 - F5 - E5 - G#5 - | A5 - - - - - . .' },
      { voice: 'harp', vol: 0.17, steps: 2, notes: 'A3 E4 A4 C5 E5 C5 A4 E4 | F3 C4 F4 A4 C5 A4 F4 C4 | C3 G3 C4 E4 G4 E4 C4 G3 | G3 D4 G4 B4 D5 B4 G4 D4 | A3 E4 A4 C5 E5 C5 A4 E4 | F3 C4 F4 A4 C5 A4 F4 C4 | D3 A3 D4 F4 E3 B3 E4 G#4 | A3 E4 A4 C5 E5 C5 A4 E4' },
      { voice: 'pad', vol: 0.12, steps: 1, notes: 'A3+C4+E4 - - - | A3+C4+F4 - - - | G3+C4+E4 - - - | G3+B3+D4 - - - | A3+C4+E4 - - - | A3+C4+F4 - - - | A3+D4+F4 - G#3+B3+E4 - | A3+C4+E4 - - -' },
      { voice: 'soft', vol: 0.32, steps: 1, notes: 'A2 - - - | F2 - - - | C3 - - - | G2 - - - | A2 - - - | F2 - - - | D3 - E2 - | A2 - - -' },
      { voice: 'tom', vol: 0.24, steps: 2, notes: times(8, 'x . . x x . . .') },
    ],
  },
  // A slow waltz on a front porch: a music box, a whistle, and a plucked guitar.
  quilt: {
    tempo: 132,
    beats: 96,
    parts: [
      { voice: 'box', vol: 0.3, steps: 2, notes: 'D5 - B4 - A4 - | B4 - G4 - D4 - | E4 - G4 - C5 - | B4 - - - . . | G5 - E5 - D5 - | E5 - C5 - A4 - | A4 - B4 - C5 - | D5 - - - . . | D5 - B4 - A4 - | B4 - D5 - G5 - | G5 - E5 - C5 - | F#5 - D#5 - B4 - | E5 - G5 - E5 - | C5 - E5 - A4 - | B4 - C5 - A4 - | G4 - - - . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . .' },
      { voice: 'whistle', vol: 0.24, steps: 2, notes: '. . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | E5 - - F#5 G5 - | G5 - E5 - C5 - | D5 - - E5 D5 - | B4 - - - . . | C5 - - D5 E5 - | F#5 - E5 - D5 - | B4 - D5 - G5 - | G5 - - - . . | E5 - - F#5 G5 - | G5 - Eb5 - C5 - | D5 - B4 - G4 - | G#4 - B4 - E5 - | C5 - E5 - A5 - | F#5 - D5 - C5 - | B4 - A4 - F#4 - | G4 - - - . .' },
      { voice: 'box', vol: 0.11, steps: 2, notes: '. . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . G4 C5 E5 . | . . G4 C5 E5 . | . . G4 B4 D5 . | . . G4 B4 D5 . | . . A4 C5 E5 . | . . F#4 A4 D5 . | . . G4 B4 D5 . | . . G4 B4 D5 . | . . G4 C5 E5 . | . . G4 C5 Eb5 . | . . G4 B4 D5 . | . . G#4 B4 D5 . | . . A4 C5 E5 . | . . F#4 A4 D5 . | . . F#4 A4 D5 . | . . G4 B4 D5 .' },
      { voice: 'pluck', vol: 0.16, steps: 1, notes: '. G3+B3+D4 G3+B3+D4 | . G3+B3+D4 G3+B3+D4 | . G3+C4+E4 G3+C4+E4 | . G3+B3+D4 G3+B3+D4 | . G3+B3+E4 G3+B3+E4 | . G3+C4+E4 G3+C4+E4 | . A3+D4+F#4 A3+D4+F#4 | . A3+D4+F#4 A3+D4+F#4 | . G3+B3+D4 G3+B3+D4 | . G3+B3+D4 G3+B3+D4 | . G3+C4+E4 G3+C4+E4 | . A3+D#4+F#4 A3+D#4+F#4 | . G3+B3+E4 G3+B3+E4 | . A3+C4+E4 A3+C4+E4 | . A3+D4+F#4 A3+D4+F#4 | . G3+B3+D4 G3+B3+D4 | . G3+C4+E4 G3+C4+E4 | . G3+C4+E4 G3+C4+E4 | . G3+B3+D4 G3+B3+D4 | . G3+B3+D4 G3+B3+D4 | . A3+C4+E4 A3+C4+E4 | . A3+D4+F#4 A3+D4+F#4 | . G3+B3+D4 G3+B3+D4 | . G3+B3+D4 G3+B3+D4 | . G3+C4+E4 G3+C4+E4 | . G3+C4+Eb4 G3+C4+Eb4 | . G3+B3+D4 G3+B3+D4 | . G#3+D4+E4 G#3+D4+E4 | . A3+C4+E4 A3+C4+E4 | . A3+D4+F#4 A3+D4+F#4 | . A3+D4+F#4 A3+D4+F#4 | . G3+B3+D4 G3+B3+D4' },
      { voice: 'soft', vol: 0.34, steps: 1, notes: 'G2 - . | G2 - . | C3 - . | G2 - . | E2 - . | C3 - . | D3 - . | D3 - . | G2 - . | G2 - . | C3 - . | B2 - . | E2 - . | A2 - . | D3 - . | G2 - . | C3 - . | C3 - . | G2 - . | G2 - . | A2 - . | D3 - . | G2 - . | G2 - . | C3 - . | C3 - . | G2 - . | E2 - . | A2 - . | D3 - . | D3 - . | G2 - .' },
      { voice: 'shaker', vol: 0.06, steps: 1, notes: times(32, '. x x') },
      { voice: 'wood', vol: 0.05, steps: 1, notes: times(16, '. . . . . x') },
    ],
  },
  // A cumbia for a party that nobody can stop: a squeezebox, a scraper and a cowbell.
  pinata: {
    tempo: 102,
    beats: 64,
    parts: [
      { voice: 'squeeze', vol: 0.24, steps: 2, notes: 'E5 . E5 D5 C5 . A4 . | C5 - B4 A4 - - . . | B4 . B4 C5 D5 . B4 . | G#4 - A4 B4 - - . . | D5 . D5 C5 B4 . G#4 . | E5 - D5 C5 B4 - - . | C5 . B4 . A4 . E4 . | A4 - - - . E4 A4 C5 | F5 . F5 E5 D5 . A4 . | D5 - E5 F5 - - . . | E5 . E5 D5 C5 . A4 . | C5 - D5 E5 - - . . | D5 . C5 . B4 . A4 . | G#4 . B4 . D5 . F5 . | E5 - C5 - A4 - E5 - | A5 - - - . . . .' },
      { voice: 'squeeze', vol: 0.1, steps: 2, notes: '. C4+E4+A4 . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 | . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 | . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 | . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 | . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 | . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 | . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 | . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 | . D4+F4+A4 . D4+F4+A4 . D4+F4+A4 . D4+F4+A4 | . D4+F4+A4 . D4+F4+A4 . D4+F4+A4 . D4+F4+A4 | . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 | . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 | . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 | . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 . B3+D4+G#4 | . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 | . C4+E4+A4 . C4+E4+A4 . C4+E4+A4 . C4+E4+A4' },
      { voice: 'brass', vol: 0.12, steps: 2, notes: '. . . . . . . . | . . . . . A4+C5 . A4+C5 | . . . . . . . . | . . . . . B4+D5 . B4+D5 | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . A4+D5 A4+D5 | . . . . . . . . | . . . . . . A4+C5 A4+C5 | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . A4+E5 . A4+E5 .' },
      { voice: 'bass', vol: 0.34, steps: 2, notes: 'A2 - - - E2 - A2 - | A2 - - - E2 - A2 - | E2 - - - B2 - E3 - | E2 - - - B2 - E3 - | E2 - - - B2 - E3 - | E2 - - - B2 - E3 - | A2 - - - E2 - A2 - | A2 - - - E2 - A2 - | D3 - - - A2 - D3 - | D3 - - - A2 - D3 - | A2 - - - E2 - A2 - | A2 - - - E2 - A2 - | E2 - - - B2 - E3 - | E2 - - - B2 - E3 - | A2 - - - E2 - A2 - | A2 - - - E2 - A2 -' },
      { voice: 'shaker', vol: 0.13, steps: 4, notes: times(64, 'x . x x') },
      { voice: 'wood', vol: 0.1, steps: 1, notes: times(64, 'x') },
      { voice: 'kick', vol: 0.26, steps: 1, notes: times(32, 'x .') },
      { voice: 'tom', vol: 0.14, steps: 4, notes: times(16, '. . . . x . . . . . . . x . x .') },
    ],
  },
  // Something big is coming down the trail: horns over marching drums.
  finale: {
    tempo: 138,
    beats: 32,
    parts: [
      { voice: 'brass', vol: 0.24, steps: 2, notes: 'D5 - - A4 D5 - E5 - | F5 - E5 D5 A4 - - . | Bb4 - - D5 F5 - D5 - | E5 - D5 C5 G4 - - . | D5 - - A4 D5 - F5 - | G5 - F5 E5 D5 - Bb4 - | A4 - C#5 - E5 - G5 - | F5 - E5 - D5 - - .' },
      { voice: 'brass', vol: 0.12, steps: 2, notes: 'A4 - - F4 A4 - C5 - | D5 - C5 A4 F4 - - . | F4 - - Bb4 D5 - Bb4 - | C5 - Bb4 G4 E4 - - . | A4 - - F4 A4 - D5 - | Bb4 - A4 G4 G4 - D4 - | E4 - A4 - C#5 - E5 - | D5 - C#5 - A4 - - .' },
      { voice: 'bass', vol: 0.32, steps: 2, notes: 'D2 D2 D3 D2 C3 D2 A2 C3 | D2 D2 D3 D2 C3 D2 A2 C3 | Bb2 Bb2 F2 Bb2 D3 Bb2 F2 Bb2 | C3 C3 G2 C3 E3 C3 G2 C3 | D2 D2 D3 D2 C3 D2 A2 C3 | G2 G2 D3 G2 Bb2 G2 D3 G2 | A2 A2 E2 A2 C#3 A2 E2 A2 | D2 D2 D3 D2 A2 A2 C3 C#3' },
      { voice: 'thin', vol: 0.05, steps: 4, notes: [times(4, 'D4 F4 A4 D5'), times(4, 'D4 F4 A4 D5'), times(4, 'D4 F4 Bb4 D5'), times(4, 'C4 E4 G4 C5'), times(4, 'D4 F4 A4 D5'), times(4, 'D4 G4 Bb4 D5'), times(4, 'C#4 E4 A4 C#5'), times(4, 'D4 F4 A4 D5')].join(' | ') },
      { voice: 'kick', vol: 0.32, steps: 2, notes: times(16, 'x . . x') },
      { voice: 'snare', vol: 0.15, steps: 4, notes: `${times(7, '. . . . x . . . . . . . x . x x')} . . . . x . . . x . x . x x x x` },
    ],
  },
};

/* ---------- reading the notes ---------- */
const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "F#4" to vibrations a second. */
export function pitch(note: string): number {
  const m = /^([A-G])([#b]?)(\d)$/.exec(note);
  if (!m) throw new Error(`not a note: ${note}`);
  return 440 * 2 ** ((STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12 - 9) / 12);
}
export const songLength = (s: Song): number => (s.beats * 60) / s.tempo;
type Hit = { at: number; dur: number; f: number };
/** Every note of a part, in seconds from the start of the tune. */
export function hitsOf(song: Song, part: Part): Hit[] {
  const step = 60 / song.tempo / part.steps;
  const out: Hit[] = [];
  let open: Hit[] = [];
  part.notes
    .split(/[\s|]+/)
    .filter(Boolean)
    .forEach((word, i) => {
      const at = (i + (song.swing && part.steps === 2 && i % 2 ? song.swing : 0)) * step;
      if (word === '-') return open.forEach((h) => (h.dur += step));
      open = word === '.' ? [] : word.split('+').map((n) => ({ at, dur: step, f: n === 'x' ? 0 : pitch(n) }));
      out.push(...open);
    });
  return out;
}
export const stepsIn = (part: Part): number => part.notes.split(/[\s|]+/).filter(Boolean).length;

/* ---------- the synthesizer ---------- */
type Shape = {
  /** Which overtones it has, and how loud each one is. */
  tones: readonly (readonly [times: number, loud: number])[];
  /** Seconds to get loud, and to fade while held. 0 means it holds its level. */
  rise: number;
  fade: number;
  /** Seconds to die away after the note ends. */
  tail: number;
  /** How much of its step a note fills. */
  hold: number;
  /** High overtones die away this much faster. */
  dull?: number;
  wobble?: number;
};
/** The first `n` overtones of a wave. Built from pure tones, so nothing whistles or buzzes at low quality. */
const over = (n: number, loud: (k: number) => number) => Array.from({ length: n }, (_, i) => [i + 1, loud(i + 1)] as const).filter(([, v]) => v !== 0);
const saw = (n: number, soft = 1) => over(n, (k) => 1 / k ** soft);
const square = (n: number, soft = 1) => over(n, (k) => (k % 2 ? 1 / k ** soft : 0));
const pulse = (n: number, duty: number) => over(n, (k) => Math.sin(Math.PI * k * duty) / k);

const SHAPES: Record<Exclude<Voice, 'kick' | 'snare' | 'hat' | 'shaker' | 'wood' | 'tom'>, Shape> = {
  whistle: { tones: [[1, 1], [2, 0.12], [3, 0.03]], rise: 0.05, fade: 0, tail: 0.12, hold: 0.94, wobble: 0.006 },
  pluck: { tones: saw(7, 1.5), rise: 0.004, fade: 0.55, tail: 0.18, hold: 1, dull: 0.5 },
  soft: { tones: [[1, 1], [2, 0.35], [3, 0.12]], rise: 0.012, fade: 1.2, tail: 0.1, hold: 0.9 },
  tuba: { tones: saw(5, 1.4), rise: 0.018, fade: 0.5, tail: 0.06, hold: 0.7 },
  piano: { tones: saw(6, 1.6), rise: 0.004, fade: 0.28, tail: 0.08, hold: 0.45, dull: 0.4 },
  horn: { tones: over(9, (k) => [0.5, 1, 0.8, 0.9, 0.5, 0.35, 0.3, 0.15, 0.1][k - 1]), rise: 0.03, fade: 0, tail: 0.05, hold: 0.8, wobble: 0.008 },
  pulse: { tones: pulse(9, 0.25), rise: 0.003, fade: 0.6, tail: 0.03, hold: 0.85 },
  thin: { tones: pulse(7, 0.125), rise: 0.003, fade: 0.25, tail: 0.02, hold: 0.8 },
  chip: { tones: square(7, 2), rise: 0.003, fade: 0, tail: 0.015, hold: 0.85 },
  bass: { tones: saw(6, 1.25), rise: 0.006, fade: 0.5, tail: 0.04, hold: 0.86, dull: 0.4 },
  guitar: { tones: square(9, 0.8), rise: 0.004, fade: 0.16, tail: 0.04, hold: 0.7, dull: 0.3 },
  twang: { tones: saw(9, 1.05), rise: 0.004, fade: 0.7, tail: 0.12, hold: 0.95, dull: 0.35, wobble: 0.007 },
  box: { tones: [[1, 1], [2, 0.3], [3.01, 0.22], [5.4, 0.1]], rise: 0.002, fade: 0.9, tail: 0.6, hold: 1, dull: 0.5 },
  kalimba: { tones: [[1, 1], [2, 0.12], [5.9, 0.06]], rise: 0.003, fade: 0.5, tail: 0.25, hold: 1, dull: 0.4 },
  pad: { tones: [[0.997, 0.7], [1.003, 0.7], [2, 0.3], [3, 0.14]], rise: 0.35, fade: 0, tail: 0.4, hold: 1 },
  strings: { tones: [[0.998, 0.6], [1.002, 0.6], [2, 0.45], [3, 0.3], [4, 0.18], [5, 0.1]], rise: 0.09, fade: 0, tail: 0.16, hold: 0.98, wobble: 0.006 },
  harp: { tones: [[1, 1], [2, 0.3], [3, 0.12], [4, 0.05]], rise: 0.003, fade: 0.6, tail: 0.3, hold: 1, dull: 0.45 },
  /** A squeezebox: two reeds for every note, a hair apart. */
  squeeze: { tones: [...over(8, (k) => [1, 0.8, 0.7, 0.35, 0.4, 0.2, 0.2, 0.1][k - 1]).map(([k, v]) => [k * 0.9965, v] as const), ...over(8, (k) => [1, 0.8, 0.7, 0.35, 0.4, 0.2, 0.2, 0.1][k - 1]).map(([k, v]) => [k * 1.0035, v] as const)], rise: 0.014, fade: 0, tail: 0.05, hold: 0.86 },
  brass: { tones: over(8, (k) => [0.9, 1, 0.75, 0.55, 0.4, 0.25, 0.16, 0.1][k - 1]), rise: 0.035, fade: 0, tail: 0.07, hold: 0.88, wobble: 0.004 },
};

/** A long list of sine values, so the synthesizer never has to work one out. */
const SIZE = 4096;
const SINE = Float32Array.from({ length: SIZE + 1 }, (_, i) => Math.sin((i / SIZE) * Math.PI * 2));

function playTone(out: Float32Array, rate: number, h: Hit, shape: Shape, vol: number): void {
  const held = h.dur * shape.hold;
  const n = Math.floor((held + shape.tail) * rate);
  const start = Math.round(h.at * rate);
  const total = shape.tones.reduce((sum, t) => sum + Math.abs(t[1]), 0);
  shape.tones.forEach(([mult, loud], which) => {
    const f = h.f * mult;
    // Anything this recording could not hold would turn into a wrong note.
    if (f > rate * 0.45) return;
    const fade = shape.fade ? shape.fade / (1 + (shape.dull ?? 0) * (mult - 1)) : 0;
    const drop = fade ? Math.exp(-1 / (fade * 0.45 * rate)) : 1;
    const end = Math.exp(-1 / (shape.tail * 0.28 * rate));
    let level = (vol * loud) / Math.sqrt(total);
    let phase = ((h.at * 7 + which * 0.37) % 1) * SIZE;
    const step = (f / rate) * SIZE;
    const rise = Math.max(1, shape.rise * rate);
    for (let i = 0; i < n; i++) {
      const wobble = shape.wobble ? 1 + shape.wobble * SINE[Math.floor(((i / rate) * 5.4 * SIZE) % SIZE)] * Math.min(1, i / rate / 0.25) : 1;
      phase += step * wobble;
      if (phase >= SIZE) phase -= SIZE * Math.floor(phase / SIZE);
      level *= i > held * rate ? end : drop;
      // Notes that ring past the end come back in at the start, so the loop has no seam.
      out[(start + i) % out.length] += SINE[Math.floor(phase)] * level * (i < rise ? i / rise : 1);
    }
  });
}
function playDrum(out: Float32Array, rate: number, h: Hit, voice: Voice, vol: number, count: number): void {
  const [len, from, to, noise, body] = { kick: [0.16, 150, 45, 0.02, 1], tom: [0.34, 130, 62, 0.05, 1], snare: [0.15, 220, 160, 1, 0.35], hat: [0.045, 0, 0, 1, 0], shaker: [0.07, 0, 0, 1, 0], wood: [0.05, 900, 780, 0.05, 1] }[voice as 'kick' | 'tom' | 'snare' | 'hat' | 'shaker' | 'wood'];
  const start = Math.round(h.at * rate);
  const n = Math.floor(len * rate);
  let phase = 0;
  let was = 0;
  let dice = 7919 * (count + 1);
  // Every second shake is softer, like a hand going there and back.
  const loud = voice === 'shaker' && count % 2 ? vol * 0.55 : vol;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    dice = (Math.imul(dice, 1103515245) + 12345) & 0x7fffffff;
    const raw = dice / 0x3fffffff - 1;
    // Only the change from one speck to the next: that takes the rumble out of the hiss.
    const hiss = voice === 'snare' ? raw * 0.7 : (raw - was) * 0.5;
    was = raw;
    phase += (from + (to - from) * Math.sqrt(k)) / rate;
    const swell = voice === 'shaker' ? Math.min(1, k * 4) : 1;
    out[(start + i) % out.length] += (SINE[Math.floor((phase % 1) * SIZE)] * body + hiss * noise) * loud * (1 - k) ** 2 * swell;
  }
}

/** The whole tune, once around, as numbers from -1 to 1. It loops without a seam. */
export function renderSong(id: WorldId, rate: number): Float32Array {
  const song = SONGS[id];
  const out = new Float32Array(Math.round(songLength(song) * rate));
  for (const part of song.parts)
    hitsOf(song, part).forEach((h, i) => {
      const shape = SHAPES[part.voice as keyof typeof SHAPES];
      if (shape) playTone(out, rate, h, shape, part.vol);
      else playDrum(out, rate, h, part.voice, part.vol, i);
    });
  // The same loudness for every tune, with the peaks rounded off.
  let sum = 0;
  for (const v of out) sum += v * v;
  const gain = 0.14 / Math.max(1e-6, Math.sqrt(sum / out.length));
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * gain);
  return out;
}
