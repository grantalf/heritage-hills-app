import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isDaytime, seasonOf, sunTimes, weatherToShow } from '../src/lib/sky';
import { SEASONS, THEME } from '../src/lib/theme';

test('seasons change on Austin time, not on the phone’s time', () => {
  assert.equal(seasonOf(new Date('2026-12-23T18:00:00Z')), 'winter');
  assert.equal(seasonOf(new Date('2027-03-01T05:30:00Z')), 'winter'); // still February 28 in Austin
  assert.equal(seasonOf(new Date('2027-03-01T06:30:00Z')), 'spring');
  assert.equal(seasonOf(new Date('2027-06-15T18:00:00Z')), 'summer');
  assert.equal(seasonOf(new Date('2027-11-30T18:00:00Z')), 'fall');
});

test('sunrise and sunset in Austin are right to within five minutes', () => {
  const near = (got: Date, want: string) => assert.ok(Math.abs(got.getTime() - Date.parse(want)) <= 5 * 60_000, `${got.toISOString()} is not near ${want}`);
  const winter = sunTimes(new Date('2026-12-23T18:00:00Z'));
  near(winter.rise, '2026-12-23T07:24:00-06:00');
  near(winter.set, '2026-12-23T17:36:00-06:00');
  const summer = sunTimes(new Date('2027-06-21T18:00:00Z'));
  near(summer.rise, '2027-06-21T06:30:00-05:00');
  near(summer.set, '2027-06-21T20:36:00-05:00');
});

test('day and night are right at every hour, all year, including around midnight', () => {
  for (let d = 0; d < 366; d++) {
    for (let h = 0; h < 24; h++) {
      const now = new Date(Date.UTC(2027, 0, 1 + d, h, 30));
      const hour = (h + 24 - 6) % 24; // Austin standard time
      if (hour >= 8 && hour < 17) assert.equal(isDaytime(now), true, now.toISOString());
      if (hour >= 20 || hour < 5) assert.equal(isDaytime(now), false, now.toISOString());
    }
  }
});

test('with the feed down, late or broken, no weather is drawn', () => {
  const now = new Date('2026-12-23T18:00:00Z');
  assert.equal(weatherToShow(undefined, now), undefined);
  assert.equal(weatherToShow({ kind: 'rain', at: '2026-12-23T17:30:00Z' }, now), 'rain');
  assert.equal(weatherToShow({ kind: 'rain', at: '2026-12-23T15:30:00Z' }, now), undefined);
  assert.equal(weatherToShow({ kind: 'rain', at: '2026-12-24T18:00:00Z' }, now), undefined);
  assert.equal(weatherToShow({ kind: 'rain', at: 'soon' }, now), undefined);
  assert.equal(weatherToShow({ kind: 'frogs' as 'rain', at: now.toISOString() }, now), undefined);
});

test('buttons and warnings look the same in every season', () => {
  for (const side of ['light', 'dark'] as const) {
    const first = THEME.spring[side];
    for (const season of SEASONS) {
      const { c, trail } = THEME[season][side];
      assert.equal(trail.accent, first.trail.accent);
      for (const key of ['urgent', 'urgentSoft', 'notice', 'noticeSoft', 'sample'] as const) assert.equal(c[key], first.c[key]);
    }
  }
});
