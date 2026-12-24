/**
 * The app's look: Trailhead, in the colors of the season (decisions D-UX-03, D-UX-07).
 * A painted park sign over the downtown Austin skyline, with big, sturdy buttons.
 *
 * To change the look, change this file, src/components/ui.tsx,
 * src/components/trail.tsx (sign) and src/components/skyline.tsx (picture). Screens never choose their own colors.
 * Every text and background pair used below is checked in tests/contrast.test.ts.
 */
export type Palette = {
  background: string;
  surface: string;
  surfaceStrong: string;
  border: string;
  text: string;
  textSecondary: string;
  primary: string;
  onPrimary: string;
  primarySoft: string;
  urgent: string;
  urgentSoft: string;
  notice: string;
  noticeSoft: string;
  good: string;
  goodSoft: string;
  sample: string;
  onSample: string;
};

/** Pieces only the Trailhead look has. The Critter Club game zone does not use them. */
export type Trail = {
  /** The painted sign and the bottom menu bar. */
  sign: string;
  onSign: string;
  /** The routed line on the sign, the main button and the chosen tab. The same gold in every season. */
  accent: string;
  onAccent: string;
  accentEdge: string;
  /** The trees along the lake in the Home picture. Decoration only, never behind text. */
  trees: string;
};

/** Seasons change the colors (D-UX-07). Buttons, layout and lettering never change. */
export type Season = 'spring' | 'summer' | 'fall' | 'winter';
export const SEASONS: Season[] = ['spring', 'summer', 'fall', 'winter'];

type Mode = { c: Palette; trail: Trail };

// The same in every season, so a warning always looks like a warning.
const SHARED_LIGHT = { surface: '#FFFFFF', onPrimary: '#FFFFFF', urgent: '#9B1C1C', urgentSoft: '#FBE4E4', notice: '#704500', noticeSoft: '#FCEFD3', sample: '#3B2A6B', onSample: '#FFFFFF' } as const;
const SHARED_DARK = { urgent: '#FFB4AB', urgentSoft: '#4A1C1C', notice: '#F5CF7A', noticeSoft: '#3D2E0C', sample: '#CDBDFF', onSample: '#1E1440' } as const;
const GOLD = { onSign: '#FFFFFF', accent: '#F7B83E', onAccent: '#22201A', accentEdge: '#B06F12' } as const;

export const THEME: Record<Season, { light: Mode; dark: Mode }> = {
  /** Bluebonnet blue. */
  spring: {
    light: {
      c: { ...SHARED_LIGHT, background: '#F1F2F8', surfaceStrong: '#DFE2F0', border: '#6C718F', text: '#1B1F3A', textSecondary: '#4C5170', primary: '#2D3A86', primarySoft: '#DDE2F6', good: '#2B5A3A', goodSoft: '#DDEEDD' },
      trail: { ...GOLD, sign: '#2D3A86', trees: '#4E9A55' },
    },
    dark: {
      c: { ...SHARED_DARK, background: '#12131C', surface: '#1D1F2C', surfaceStrong: '#2C2F42', border: '#8A8EA8', text: '#F2F3FA', textSecondary: '#C7CADB', primary: '#B4BEFF', onPrimary: '#151D57', primarySoft: '#272E62', good: '#A5D6A4', goodSoft: '#21391F' },
      trail: { ...GOLD, sign: '#2D3A86', trees: '#4E9A55' },
    },
  },
  /** Deep summer green on warm cream, with teal. */
  summer: {
    light: {
      c: { ...SHARED_LIGHT, background: '#FBF4E4', surfaceStrong: '#EFE3C8', border: '#7D6E52', text: '#2E2317', textSecondary: '#5E4F3C', primary: '#0E6266', primarySoft: '#D2EAE6', good: '#1E5F3C', goodSoft: '#DDEFD6' },
      trail: { ...GOLD, sign: '#1B6340', trees: '#2F7A45' },
    },
    dark: {
      c: { ...SHARED_DARK, background: '#101712', surface: '#1B241D', surfaceStrong: '#2A362C', border: '#86947F', text: '#F1F5EE', textSecondary: '#C5D0C3', primary: '#8ED3CB', onPrimary: '#062B2A', primarySoft: '#173A38', good: '#9ED8A6', goodSoft: '#1B3B25' },
      trail: { ...GOLD, sign: '#1B5C3C', trees: '#2F7A45' },
    },
  },
  /** Rust and turning leaves. */
  fall: {
    light: {
      c: { ...SHARED_LIGHT, background: '#FBF1E6', surfaceStrong: '#F0DFCB', border: '#836B55', text: '#2E1D14', textSecondary: '#604838', primary: '#7D3315', primarySoft: '#F6DFCF', good: '#3C5A1F', goodSoft: '#E6ECD2' },
      trail: { ...GOLD, sign: '#7D3315', trees: '#C27A2C' },
    },
    dark: {
      c: { ...SHARED_DARK, background: '#19130F', surface: '#261D17', surfaceStrong: '#382B22', border: '#9A8675', text: '#F8F0E9', textSecondary: '#D5C5B7', primary: '#F3B08C', onPrimary: '#431803', primarySoft: '#4C2815', good: '#BBD48F', goodSoft: '#2C381A' },
      trail: { ...GOLD, sign: '#753013', trees: '#C27A2C' },
    },
  },
  /** Creek teal under a pale sky. */
  winter: {
    light: {
      c: { ...SHARED_LIGHT, background: '#EEF2EF', surfaceStrong: '#DAE5E3', border: '#647778', text: '#16282A', textSecondary: '#43585A', primary: '#0F4A50', primarySoft: '#D3E6E5', good: '#1F5C3F', goodSoft: '#D9ECE0' },
      trail: { ...GOLD, sign: '#0F4A50', trees: '#6E8574' },
    },
    dark: {
      c: { ...SHARED_DARK, background: '#0F1618', surface: '#192326', surfaceStrong: '#27353A', border: '#82939A', text: '#EFF5F6', textSecondary: '#C0CED2', primary: '#8CCFD6', onPrimary: '#062C31', primarySoft: '#15393E', good: '#9BD6B1', goodSoft: '#1A3A2A' },
      trail: { ...GOLD, sign: '#10474D', trees: '#6E8574' },
    },
  },
};

/** Bundled with the app, so no font service is ever contacted. Licenses are in assets/fonts. */
export const HEADING_FONT = 'National Park';
export const BODY_FONT = 'Atkinson Hyperlegible Next';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Minimum touch target on every interactive element. */
export const MIN_TOUCH = 48;

/** Base font sizes before the user's text-size setting is applied. */
export const fontSize = { small: 15, body: 17, lead: 19, title: 22, display: 28 } as const;

export const MAX_CONTENT_WIDTH = 640;
