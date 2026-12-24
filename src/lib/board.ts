/**
 * What the board may post, and the checks on it. Used by the forms and again by the
 * data store. The real server must check the same things (HANDOVER.md, T-10).
 */
import { addDays, austinIso, austinParts } from './austin';
import type { AlertKind, EventCategory, L, Lang } from './data/types';
import { isSafeLink } from './links';

/** One piece of writing in both languages. Either side may be empty while typing. */
export type Words = { en: string; es: string };

/** `days` is one of ALERT_DAYS, or 0 to keep the end day of an alert that is being fixed. */
export type AlertDraft = { kind: AlertKind; title: Words; body: Words; days: number };
export type EventDraft = {
  category: EventCategory;
  title: Words;
  details: Words;
  place: Words;
  startsAt: string;
  endsAt: string;
  onlineLink: string;
  phone: string;
  openToAll: boolean;
};
export type MinutesDraft = { meetingAt: string; summary: Words; next: Words };
export type Outcome = 'approved' | 'declined' | 'postponed';
export type DecisionDraft = { summary: Words; outcome: Outcome; corrects?: number };

/** How long an alert stays up. */
export const ALERT_DAYS = [1, 3, 7, 14] as const;
/** "Earlier alerts" goes back one year. */
export const KEEP_ALERT_DAYS = 365;
/** Alerts come down by themselves at 6 in the evening, Austin time. */
export const alertEnd = (now: Date, days: number) => austinIso(addDays(austinParts(now), days), 18 * 60);
export const LIMITS = { alertTitle: 70, alertBody: 280, eventTitle: 70, place: 80, details: 600, minutes: 2000, next: 600, decision: 300 } as const;

export const OUTCOME: Record<Outcome, L> = {
  approved: { en: 'Approved', es: 'Aprobado' },
  declined: { en: 'Not approved', es: 'No aprobado' },
  postponed: { en: 'Put off', es: 'Aplazado' },
};

export const blank = (): Words => ({ en: '', es: '' });
const full = (text: string, least: number) => text.trim().length >= least;

/**
 * Which language is missing. Posting with one language is allowed, so an urgent
 * alert never waits for a translation, but the form warns and readers are told (R-04).
 * A piece left empty in both languages is optional, and does not count.
 */
export function onlyIn(...pieces: Words[]): Lang | undefined {
  const used = pieces.filter((p) => p.en.trim() || p.es.trim());
  if (used.length === 0) return undefined;
  if (used.some((p) => !p.es.trim())) return 'en';
  if (used.some((p) => !p.en.trim())) return 'es';
  return undefined;
}

/** Fills an empty side with the other language, so nobody sees a blank. */
export function filled(words: Words): L {
  const en = words.en.trim();
  const es = words.es.trim();
  return { en: en || es, es: es || en };
}

/** The opposite, for changing something later: a side that was only filled in for readers is empty again. */
export function unfilled(words: L, only?: Lang): Words {
  if (!only || words.en !== words.es) return { ...words };
  return only === 'en' ? { en: words.en, es: '' } : { en: '', es: words.es };
}

/** At least one language must be complete by itself. */
function oneComplete(pieces: [Words, number][]): boolean {
  return (['en', 'es'] as const).some((lang) => pieces.every(([p, least]) => full(p[lang], least)));
}

const within = (words: Words, most: number) => words.en.trim().length <= most && words.es.trim().length <= most;

export type Problem = 'words' | 'long' | 'days' | 'time' | 'link' | 'phone' | 'corrects';

/** `fixing` is for an alert that is already up. */
export function alertProblems(d: AlertDraft, fixing = false): Problem[] {
  const out: Problem[] = [];
  if (!oneComplete([[d.title, 4], [d.body, 10]])) out.push('words');
  if (!within(d.title, LIMITS.alertTitle) || !within(d.body, LIMITS.alertBody)) out.push('long');
  if (!(ALERT_DAYS as readonly number[]).includes(d.days) && !(fixing && d.days === 0)) out.push('days');
  return out;
}

/** `keepsTime` is for fixing the words of an event that has already started. */
export function eventProblems(d: EventDraft, now: Date, keepsTime = false): Problem[] {
  const out: Problem[] = [];
  if (!oneComplete([[d.title, 4], [d.place, 3]])) out.push('words');
  if (!within(d.title, LIMITS.eventTitle) || !within(d.place, LIMITS.place) || !within(d.details, LIMITS.details)) out.push('long');
  const start = Date.parse(d.startsAt);
  const end = Date.parse(d.endsAt);
  if (!(end > start) || (!keepsTime && !(start > now.getTime()))) out.push('time');
  const link = d.onlineLink.trim();
  if (link && !(link.startsWith('https://') && isSafeLink(link))) out.push('link');
  const phone = d.phone.trim();
  if (phone && !/^[+()\d][\d\s().-]{6,24}$/.test(phone)) out.push('phone');
  return out;
}

export function minutesProblems(d: MinutesDraft, now: Date): Problem[] {
  const out: Problem[] = [];
  if (!oneComplete([[d.summary, 20]])) out.push('words');
  if (!within(d.summary, LIMITS.minutes) || !within(d.next, LIMITS.next)) out.push('long');
  // The meeting day is stored at noon, so today is fine from midnight on.
  if (!(Date.parse(d.meetingAt) <= now.getTime() + 24 * 3_600_000)) out.push('time');
  return out;
}

export function decisionProblems(d: DecisionDraft, entries: number): Problem[] {
  const out: Problem[] = [];
  if (!oneComplete([[d.summary, 10]])) out.push('words');
  if (!within(d.summary, LIMITS.decision)) out.push('long');
  if (!(d.outcome in OUTCOME)) out.push('words');
  if (d.corrects !== undefined && !(Number.isInteger(d.corrects) && d.corrects >= 1 && d.corrects <= entries)) out.push('corrects');
  return out;
}

/**
 * Urgent alerts always need a second person, for a new one and for changing one (D-037).
 * That covers turning a notice into an urgent alert, and an urgent alert into a notice.
 * Taking an alert down needs only one person, so a false alarm stops fast.
 */
export function needsSecond(next: AlertKind, before?: AlertKind): boolean {
  return next === 'urgent' || before === 'urgent';
}
