// Made by scripts/make_sounds.mts. Do not edit by hand. Run `npm run sounds`.
// Phones only: components/worlds/music.ts loads these. The web plays the notes live.
import type { WorldId } from './types';

export const SONG_FILES: Record<WorldId, number> = {
  ink: require('../../../assets/worlds/songs/ink.wav'),
  cartoon: require('../../../assets/worlds/songs/cartoon.wav'),
  climb: require('../../../assets/worlds/songs/climb.wav'),
  poster: require('../../../assets/worlds/songs/poster.wav'),
  paper: require('../../../assets/worlds/songs/paper.wav'),
  anime: require('../../../assets/worlds/songs/anime.wav'),
  quilt: require('../../../assets/worlds/songs/quilt.wav'),
  pinata: require('../../../assets/worlds/songs/pinata.wav'),
  finale: require('../../../assets/worlds/songs/finale.wav'),
};
