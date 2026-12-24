import { AUSTIN_ZONE, type Day } from './austin';
import type { Language } from './prefs';

// Events, alerts and records are shown in Austin time, whatever time zone the phone is in.

const LOCALE: Record<Language, string> = { en: 'en-US', es: 'es-US' };

function fmt(language: Language, options: Intl.DateTimeFormatOptions, date: Date): string {
  try {
    return new Intl.DateTimeFormat(LOCALE[language], options).format(date);
  } catch {
    return date.toDateString();
  }
}

/** "Thursday, November 19" */
export function longDay(iso: string, language: Language): string {
  return capitalize(fmt(language, { weekday: 'long', month: 'long', day: 'numeric', timeZone: AUSTIN_ZONE }, new Date(iso)));
}

/** The same for the middle of a sentence: Spanish days are lower case. */
export function longDayInText(iso: string, language: Language): string {
  return fmt(language, { weekday: 'long', month: 'long', day: 'numeric', timeZone: AUSTIN_ZONE }, new Date(iso));
}

/** "Thursday", for the middle of a sentence. Spanish days are lower case. */
export function weekday(iso: string, language: Language): string {
  return fmt(language, { weekday: 'long', timeZone: AUSTIN_ZONE }, new Date(iso));
}

/** "Dec 23, 4:10 PM" */
export function dayAndClock(iso: string, language: Language): string {
  return `${shortDay(iso, language)}, ${clock(iso, language)}`;
}

// A picked day or time has no time zone of its own, so these three format it as it is.
/** "Thursday, January 7, 2027" */
export function fullDay(day: Day, language: Language): string {
  return capitalize(fmt(language, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }, new Date(Date.UTC(day.y, day.m - 1, day.d))));
}

/** "January 2027" */
export function monthTitle(y: number, m: number, language: Language): string {
  return capitalize(fmt(language, { month: 'long', year: 'numeric', timeZone: 'UTC' }, new Date(Date.UTC(y, m - 1, 1))));
}

/** "6:30 PM", from minutes after midnight. */
export function clockAt(minutes: number, language: Language): string {
  return fmt(language, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }, new Date(Date.UTC(2026, 0, 1, 0, minutes)));
}

/** "S M T W T F S", Sunday first. January 4, 2026 is a Sunday. */
export function weekLetters(language: Language): string[] {
  return Array.from({ length: 7 }, (_, i) => fmt(language, { weekday: 'narrow', timeZone: 'UTC' }, new Date(Date.UTC(2026, 0, 4 + i))));
}

/** "Nov 19" */
export function shortDay(iso: string, language: Language): string {
  return fmt(language, { month: 'short', day: 'numeric', timeZone: AUSTIN_ZONE }, new Date(iso));
}

/** "6:30 PM" */
export function clock(iso: string, language: Language): string {
  return fmt(language, { hour: 'numeric', minute: '2-digit', timeZone: AUSTIN_ZONE }, new Date(iso));
}

export function monthName(month: number, language: Language): string {
  return fmt(language, { month: 'long' }, new Date(2026, month - 1, 15));
}

/** Accepts YYYY-MM or YYYY-MM-DD. */
export function checkedDate(value: string, language: Language): string {
  const parts = value.split('-').map(Number);
  if (parts.length === 2) return capitalize(fmt(language, { month: 'long', year: 'numeric' }, new Date(parts[0], parts[1] - 1, 15)));
  return fmt(language, { month: 'short', day: 'numeric', year: 'numeric' }, new Date(parts[0], parts[1] - 1, parts[2]));
}

/** The day something was decided, in Austin time, whatever time zone the reader is in (R-06). */
export function austinDate(iso: string, language: Language): string {
  return fmt(language, { month: 'short', day: 'numeric', year: 'numeric', timeZone: AUSTIN_ZONE }, new Date(iso));
}

export function dayParts(iso: string, language: Language): { month: string; day: string; weekday: string } {
  const d = new Date(iso);
  return {
    month: fmt(language, { month: 'short', timeZone: AUSTIN_ZONE }, d).replace('.', '').toUpperCase(),
    day: fmt(language, { day: 'numeric', timeZone: AUSTIN_ZONE }, d),
    weekday: capitalize(fmt(language, { weekday: 'short', timeZone: AUSTIN_ZONE }, d).replace('.', '')),
  };
}

function capitalize(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}
