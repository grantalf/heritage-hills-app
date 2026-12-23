import type { FontFamilyDefinition } from 'expo-font';

import { BODY_FONT, HEADING_FONT } from './theme';

/** One file per weight: phones pick the right file by its weight. */
export const FONTS: FontFamilyDefinition[] = [
  { fontFamily: HEADING_FONT, fontDefinitions: [{ path: require('../../assets/fonts/NationalPark-Bold.ttf'), weight: 700 }] },
  {
    fontFamily: BODY_FONT,
    fontDefinitions: [
      { path: require('../../assets/fonts/AtkinsonHyperlegibleNext-Regular.ttf'), weight: 400 },
      { path: require('../../assets/fonts/AtkinsonHyperlegibleNext-SemiBold.ttf'), weight: 600 },
      { path: require('../../assets/fonts/AtkinsonHyperlegibleNext-Bold.ttf'), weight: 700 },
    ],
  },
];
