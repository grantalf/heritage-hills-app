/**
 * Neighborhood time. Everything the board schedules happens in Austin, so dates are
 * picked, stored and shown in Austin time, whatever the phone's own time zone is.
 */
export const AUSTIN_ZONE = 'America/Chicago';

/** A calendar day in Austin. Months count from 1. */
export type Day = { y: number; m: number; d: number };

const pad = (n: number) => String(n).padStart(2, '0');

/** The day and the minutes since midnight, in Austin. */
export function austinParts(date: Date): Day & { minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: AUSTIN_ZONE, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(date);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    const out = { y: get('year'), m: get('month'), d: get('day'), minutes: (get('hour') % 24) * 60 + get('minute') };
    if (Object.values(out).every(Number.isFinite)) return out;
  } catch {
    // A very old phone without time zones: use its own clock.
  }
  return { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate(), minutes: date.getHours() * 60 + date.getMinutes() };
}

/** The moment it is `minutes` past midnight on that day in Austin, as an ISO date-time. */
export function austinIso(day: Day, minutes: number): string {
  const wall = Date.UTC(day.y, day.m - 1, day.d, 0, minutes);
  let guess = wall;
  // Two rounds settle it, also on the days the clocks change.
  for (let i = 0; i < 2; i++) {
    const p = austinParts(new Date(guess));
    guess += wall - Date.UTC(p.y, p.m - 1, p.d, 0, p.minutes);
  }
  return new Date(guess).toISOString();
}

export function addDays(day: Day, n: number): Day {
  const d = new Date(Date.UTC(day.y, day.m - 1, day.d + n));
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}

/** Whole days from a to b. */
export function daysBetween(a: Day, b: Day): number {
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000);
}

export const dayKey = (day: Day) => `${day.y}-${pad(day.m)}-${pad(day.d)}`;

/** The weeks of a month for a calendar, Sunday first. Empty spots are undefined. */
export function monthGrid(y: number, m: number): (Day | undefined)[][] {
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (Day | undefined)[] = [...Array.from({ length: first }, () => undefined), ...Array.from({ length: count }, (_, i) => ({ y, m, d: i + 1 }))];
  while (cells.length % 7) cells.push(undefined);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}
