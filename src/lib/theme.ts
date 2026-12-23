/**
 * The app's look: Trailhead, in Live oak colors (decision D-UX-03).
 * A painted park sign over a Hill Country view, with big, sturdy buttons.
 *
 * To change the look, change this file, src/components/ui.tsx and
 * src/components/trail.tsx. Screens never choose their own colors.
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
  /** The routed line on the sign, the main button and the chosen tab. */
  accent: string;
  onAccent: string;
  accentEdge: string;
  /** The landscape. Decoration only, never behind text. */
  sky: string;
  sun: string;
  hills: [string, string, string];
  water: string;
  tree: string;
};

export const light: Palette = {
  background: '#F2F3EC',
  surface: '#FFFFFF',
  surfaceStrong: '#E2E6D6',
  border: '#6F7767',
  text: '#20261A',
  textSecondary: '#50584A',
  primary: '#33491F',
  onPrimary: '#FFFFFF',
  primarySoft: '#E3EACF',
  urgent: '#9B1C1C',
  urgentSoft: '#FBE4E4',
  notice: '#704500',
  noticeSoft: '#FCEFD3',
  good: '#2B5A1D',
  goodSoft: '#DFECD0',
  sample: '#3B2A6B',
  onSample: '#FFFFFF',
};

export const dark: Palette = {
  background: '#13170F',
  surface: '#1F251A',
  surfaceStrong: '#2F3727',
  border: '#8B9380',
  text: '#F1F4E9',
  textSecondary: '#C7CEBB',
  primary: '#C3DB95',
  onPrimary: '#1A2A0B',
  primarySoft: '#2E3C1B',
  urgent: '#FFB4AB',
  urgentSoft: '#4A1C1C',
  notice: '#F5CF7A',
  noticeSoft: '#3D2E0C',
  good: '#AED78F',
  goodSoft: '#263A19',
  sample: '#CDBDFF',
  onSample: '#1E1440',
};

export const trailLight: Trail = {
  sign: '#33491F',
  onSign: '#FFFFFF',
  accent: '#F4C542',
  onAccent: '#20261A',
  accentEdge: '#A67C10',
  sky: '#F6E3C4',
  sun: '#F0A04B',
  hills: ['#C9C98F', '#8FA35A', '#5A7836'],
  water: '#8FBDB8',
  tree: '#3C5723',
};

export const trailDark: Trail = {
  sign: '#2C4019',
  onSign: '#FFFFFF',
  accent: '#F4C542',
  onAccent: '#20261A',
  accentEdge: '#A67C10',
  sky: '#1C2738',
  sun: '#F3E3B3',
  hills: ['#2D3B3A', '#2A3E27', '#24361A'],
  water: '#47707A',
  tree: '#15200D',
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
