/** What the Home screen asks and how it counts. Kept apart from drawing so it can be tested. */
import { austinParts, daysBetween } from './austin';
import type { InviteAnswer } from './data/types';
import type { RsvpAnswer } from './data/repository';

/** Ask about an event only when it is close. Further out, it is just listed. */
export const ASK_WITHIN_DAYS = 14;

/** The next event worth asking about: the soonest one that has not started and is still on. */
export function eventToAsk<T extends { startsAt: string; canceledAt?: string }>(events: readonly T[], now: Date): T | undefined {
  const limit = now.getTime() + ASK_WITHIN_DAYS * 86_400_000;
  return [...events]
    .filter((e) => {
      const start = new Date(e.startsAt).getTime();
      return !e.canceledAt && start > now.getTime() && start <= limit;
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
}

/** Events someone said yes or maybe to that were canceled or moved since. */
export function newsForGuests<T extends { id: string; canceledAt?: string; oldStartsAt?: string }>(events: readonly T[], answer: (id: string) => RsvpAnswer | undefined): T[] {
  return events.filter((e) => (e.canceledAt || e.oldStartsAt) && ['going', 'maybe'].includes(answer(e.id) ?? 'no'));
}

/** Whole calendar days from now until then, on Austin's calendar. Today is 0. */
export function daysAway(iso: string, now: Date): number {
  return daysBetween(austinParts(now), austinParts(new Date(iso)));
}

/** How many questions on Home still need an answer. */
export function openQuestions(rsvp: RsvpAnswer | undefined, hasEvent: boolean, invite: InviteAnswer | undefined, hasInvite: boolean): number {
  return (hasEvent && !rsvp ? 1 : 0) + (hasInvite && !invite ? 1 : 0);
}
