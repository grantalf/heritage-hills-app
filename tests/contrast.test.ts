import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SEASONS, THEME, type Palette } from '../src/lib/theme';

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Every pair of text color and background the components actually use. */
const TEXT_PAIRS: [keyof Palette, keyof Palette][] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'surfaceStrong'],
  ['text', 'primarySoft'],
  ['text', 'urgentSoft'],
  ['text', 'noticeSoft'],
  ['text', 'goodSoft'],
  ['textSecondary', 'background'],
  ['textSecondary', 'surface'],
  ['textSecondary', 'primarySoft'],
  ['textSecondary', 'urgentSoft'],
  ['textSecondary', 'noticeSoft'],
  ['textSecondary', 'goodSoft'],
  ['primary', 'background'],
  ['primary', 'surface'],
  ['primary', 'primarySoft'],
  ['onPrimary', 'primary'],
  ['urgent', 'background'],
  ['urgent', 'urgentSoft'],
  ['notice', 'noticeSoft'],
  ['good', 'goodSoft'],
  ['good', 'surface'],
  ['onSample', 'sample'],
];

/** Outlines of controls need 3:1 against what is around them (WCAG 1.4.11). */
const UI_PAIRS: [keyof Palette, keyof Palette][] = [
  ['border', 'background'],
  ['border', 'surface'],
];

for (const mode of SEASONS.flatMap((season) => [`${season} light`, `${season} dark`])) {
  const [season, side] = mode.split(' ') as [(typeof SEASONS)[number], 'light' | 'dark'];
  const { c: p, trail } = THEME[season][side];
  test(`${mode}: text contrast is at least 4.5 to 1`, () => {
    for (const [fg, bg] of TEXT_PAIRS) {
      const ratio = contrast(p[fg], p[bg]);
      assert.ok(ratio >= 4.5, `${mode}: ${fg} on ${bg} is ${ratio.toFixed(2)}`);
    }
  });
  test(`${mode}: control outlines are at least 3 to 1`, () => {
    for (const [fg, bg] of UI_PAIRS) {
      const ratio = contrast(p[fg], p[bg]);
      assert.ok(ratio >= 3, `${mode}: ${fg} on ${bg} is ${ratio.toFixed(2)}`);
    }
  });
  test(`${mode}: the sign, main button and menu bar are readable`, () => {
    assert.ok(contrast(trail.onSign, trail.sign) >= 7, 'words on the sign');
    assert.ok(contrast(trail.onAccent, trail.accent) >= 7, 'words on the main button and chosen tab');
    assert.ok(contrast(trail.accent, trail.sign) >= 3, 'the chosen tab and the sign line');
    assert.ok(contrast(trail.accentEdge, p.surface) >= 3, 'the lower edge of the main button on a card');
    assert.ok(contrast(trail.accentEdge, p.background) >= 3, 'the lower edge of the main button on the page');
  });
}
