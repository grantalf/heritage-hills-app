import type { AlertDraft, DecisionDraft, EventDraft, MinutesDraft } from '../board';
import type { PendingAction } from '../rules';
import type { TakeDownReason } from './types';

/** An urgent alert, or a change to one, waiting for a second officer. */
export type PendingAlert = PendingAction & { draft: AlertDraft; alertId?: string };

/** Everything the board can do. Every method refuses anyone who is not on the board. */
export interface BoardRepository {
  /** Nothing once 72 hours have passed, and nothing for anyone who is not on the board. */
  getPending(): PendingAlert | undefined;
  /** Posts right away, or answers "waiting" when a second officer must confirm. Give an id to correct a posted alert. */
  submitAlert(draft: AlertDraft, alertId?: string): Promise<'posted' | 'waiting'>;
  /** In the draft, "second person" is simulated. False when the same person tries, or when the alert to change is no longer up. */
  approvePending(asSecondPerson: boolean): Promise<boolean>;
  cancelPending(): Promise<void>;
  /** One person can do this, so a false alarm stops fast. It stays in the list of earlier alerts. */
  takeDownAlert(id: string, why: TakeDownReason): Promise<void>;
  /** Answers the event's id. Give an id to change an event. */
  saveEvent(draft: EventDraft, eventId?: string): Promise<string>;
  setEventCanceled(eventId: string, canceled: boolean): Promise<void>;
  saveMinutes(draft: MinutesDraft, minutesId?: string): Promise<void>;
  /** After this the minutes cannot be changed. */
  approveMinutes(minutesId: string): Promise<void>;
  /** Adds to the permanent record and answers the entry's number. There is no way to change or remove an entry. */
  addDecision(draft: DecisionDraft): Promise<number>;
}
