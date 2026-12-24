/**
 * What season it is, whether the sun is up in Austin, and whether a weather report
 * can be trusted. All of it is worked out on the phone. Nothing here uses the
 * internet or the phone's location: it is always Austin's sky (D-UX-07, D-UX-08).
 */
import type { Season } from './theme';

export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'storm' | 'ice';
export const WEATHER_KINDS: WeatherKind[] = ['clear', 'cloudy', 'rain', 'storm', 'ice'];

/** One report for the whole neighborhood. `at` is when it was measured. */
export type WeatherReport = { kind: WeatherKind; at: string };

const AUSTIN = { latitude: 30.267, longitude: -97.743 };
const MINUTE = 60_000;
const DAY = 86_400_000;
const rad = Math.PI / 180;

/** Seasons start on March 1, June 1, September 1 and December 1, Austin time. */
export function seasonOf(now: Date): Season {
  let month = now.getMonth() + 1;
  try {
    month = Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'America/Chicago' }).format(now));
  } catch {
    // An old phone without time zones uses its own calendar.
  }
  return month >= 3 && month <= 5 ? 'spring' : month >= 6 && month <= 8 ? 'summer' : month >= 9 && month <= 11 ? 'fall' : 'winter';
}

/** Sunrise and sunset in Austin for the solar day nearest to `now`. Good to a few minutes. */
export function sunTimes(now: Date): { rise: Date; set: Date } {
  // The standard sunrise equation, counted in days since noon UTC on January 1, 2000.
  const days = (now.getTime() - Date.UTC(2000, 0, 1, 12)) / DAY;
  const noon = Math.round(days + AUSTIN.longitude / 360) - AUSTIN.longitude / 360;
  const anomaly = (357.5291 + 0.98560028 * noon) % 360;
  const center = 1.9148 * Math.sin(anomaly * rad) + 0.02 * Math.sin(2 * anomaly * rad) + 0.0003 * Math.sin(3 * anomaly * rad);
  const sun = (anomaly + center + 180 + 102.9372) % 360;
  const transit = noon + 0.0053 * Math.sin(anomaly * rad) - 0.0069 * Math.sin(2 * sun * rad);
  const tilt = Math.asin(Math.sin(sun * rad) * Math.sin(23.44 * rad));
  const hour = Math.acos((Math.sin(-0.833 * rad) - Math.sin(AUSTIN.latitude * rad) * Math.sin(tilt)) / (Math.cos(AUSTIN.latitude * rad) * Math.cos(tilt)));
  const half = hour / (2 * Math.PI);
  const at = (d: number) => new Date(Date.UTC(2000, 0, 1, 12) + d * DAY);
  return { rise: at(transit - half), set: at(transit + half) };
}

export function isDaytime(now: Date): boolean {
  const { rise, set } = sunTimes(now);
  return now >= rise && now < set;
}

/** A report older than this is not shown. The picture goes back to the plain skyline. */
export const WEATHER_GOOD_FOR = 2 * 60 * MINUTE;

/** The weather to draw, or nothing when the feed is down, late or makes no sense. */
export function weatherToShow(report: WeatherReport | undefined, now: Date): WeatherKind | undefined {
  if (!report || !WEATHER_KINDS.includes(report.kind)) return undefined;
  const age = now.getTime() - Date.parse(report.at);
  return age >= -10 * MINUTE && age <= WEATHER_GOOD_FOR ? report.kind : undefined;
}
