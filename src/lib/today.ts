/** What the Home screen asks and how it counts. Kept apart from drawing so it can be tested. */
import type { InviteAnswer } from './data/types';
import type { RsvpAnswer } from './data/repository';

/** Ask about an event only when it is close. Further out, it is just listed. */
export const ASK_WITHIN_DAYS = 14;

/** The next event worth asking about: the soonest one that has not started yet. */
export function eventToAsk<T extends { startsAt: string }>(events: readonly T[], now: Date): T | undefined {
  const limit = now.getTime() + ASK_WITHIN_DAYS * 86_400_000;
  return [...events]
    .filter((e) => {
      const start = new Date(e.startsAt).getTime();
      return start > now.getTime() && start <= limit;
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
}

/** Whole calendar days from now until then, on this phone's clock. Today is 0. */
export function daysAway(iso: string, now: Date): number {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((day(new Date(iso)) - day(now)) / 86_400_000);
}

/** How many questions on Home still need an answer. */
export function openQuestions(rsvp: RsvpAnswer | undefined, hasEvent: boolean, invite: InviteAnswer | undefined, hasInvite: boolean): number {
  return (hasEvent && !rsvp ? 1 : 0) + (hasInvite && !invite ? 1 : 0);
}
