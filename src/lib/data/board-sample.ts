/**
 * Sample-data store for the board's tools. Used by SampleRepository.
 * Everything stays on the device. Nothing is sent anywhere.
 * What the board posts belongs to the association, not to the person, so it is
 * not part of "Show my information" or "Delete my information".
 */
import { alertEnd, alertProblems, KEEP_ALERT_DAYS, decisionProblems, eventProblems, filled, minutesProblems, needsSecond, onlyIn, OUTCOME, type AlertDraft, type DecisionDraft, type EventDraft, type MinutesDraft } from '../board';
import { canApprove, PENDING_HOURS } from '../rules';
import type { BoardRepository, PendingAlert } from './board-repository';
import type { Alert, Capital, CommunityEvent, DecisionContent, DemoRole, EventCategory, Minutes, TakeDownReason } from './types';

const ME = 'me';

export type BoardState = {
  pending?: PendingAlert;
  alerts: Alert[];
  alertEdits: Record<string, Partial<Alert>>;
  events: CommunityEvent[];
  eventEdits: Record<string, Partial<CommunityEvent>>;
  minutes: Minutes[];
  minutesEdits: Record<string, Partial<Minutes>>;
  decisions: { content: DecisionContent; at: string }[];
};

export const emptyBoard = (): BoardState => ({ alerts: [], alertEdits: {}, events: [], eventEdits: {}, minutes: [], minutesEdits: {}, decisions: [] });

type Host = {
  read: () => BoardState;
  write: (next: BoardState) => Promise<void>;
  role: () => DemoRole;
  baseAlerts: () => Alert[];
  baseEvents: () => CommunityEvent[];
  baseMinutes: () => Minutes[];
  record: () => { count: number; code: string };
};

const BUILDS: Record<EventCategory, Capital[]> = { meeting: ['civic', 'social'], community: ['social', 'cultural'], nature: ['natural', 'social'], garden: ['natural', 'social'], family: ['social', 'human'] };

const merged = <T extends { id: string }>(list: T[], edits: Record<string, Partial<T>>): T[] => list.map((item) => (edits[item.id] ? { ...item, ...edits[item.id] } : item));

export class BoardStore implements BoardRepository {
  private made = 0;
  constructor(private readonly host: Host) {}

  private newId(kind: string) {
    this.made += 1;
    return `${kind}-${Date.now().toString(36)}-${this.made}`;
  }

  /** The form hides these tools from others, and so does the store. The real server must too. */
  private mustBeBoard() {
    if (this.host.role() !== 'board') throw new Error('board only');
  }

  // ---- What everyone reads ----
  private allAlerts(): Alert[] {
    const s = this.host.read();
    return merged([...s.alerts, ...this.host.baseAlerts()], s.alertEdits);
  }
  currentAlerts(now = Date.now()): Alert[] {
    return this.allAlerts()
      .filter((a) => !a.takenDown && Date.parse(a.expiresAt) > now)
      .sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  }
  /** Alerts that are over. The words of a mistake are never handed out again. */
  pastAlerts(now = Date.now()): Alert[] {
    const ended = (a: Alert) => a.takenDown?.at ?? a.expiresAt;
    return this.allAlerts()
      .filter((a) => (a.takenDown || Date.parse(a.expiresAt) <= now) && now - Date.parse(ended(a)) < KEEP_ALERT_DAYS * 86_400_000)
      .map((a) => (a.takenDown?.why === 'mistake' ? { ...a, title: { en: '', es: '' }, body: { en: '', es: '' }, onlyIn: undefined } : a))
      .sort((a, b) => ended(b).localeCompare(ended(a)));
  }
  allEvents(): CommunityEvent[] {
    const s = this.host.read();
    return merged([...s.events, ...this.host.baseEvents()], s.eventEdits).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }
  allMinutes(): Minutes[] {
    const s = this.host.read();
    return merged([...s.minutes, ...this.host.baseMinutes()], s.minutesEdits).sort((a, b) => b.meetingAt.localeCompare(a.meetingAt));
  }

  // ---- Alerts ----
  getPending() {
    const p = this.host.role() === 'board' ? this.host.read().pending : undefined;
    return p && Date.now() - Date.parse(p.requestedAt) <= PENDING_HOURS * 3_600_000 ? p : undefined;
  }
  async submitAlert(draft: AlertDraft, alertId?: string) {
    this.mustBeBoard();
    if (alertProblems(draft, !!alertId).length) throw new Error('alert not ready');
    const before = alertId ? this.currentAlerts().find((a) => a.id === alertId) : undefined;
    if (alertId && !before) throw new Error('no such alert');
    if (!needsSecond(draft.kind, before?.kind)) {
      await this.publish(draft, alertId);
      return 'posted' as const;
    }
    if (this.getPending()) throw new Error('one is already waiting');
    const pending: PendingAlert = { id: this.newId('pending'), kind: 'send-alert', requestedBy: ME, requestedAt: new Date().toISOString(), draft, alertId };
    await this.host.write({ ...this.host.read(), pending });
    return 'waiting' as const;
  }
  async approvePending(asSecondPerson: boolean) {
    this.mustBeBoard();
    const p = this.getPending();
    if (!p || !canApprove(p, asSecondPerson ? 'second-officer' : ME, true, new Date())) return false;
    // The alert being changed may have been taken down while this waited. Do not bring it back.
    if (p.alertId && !this.currentAlerts().some((a) => a.id === p.alertId)) {
      await this.cancelPending();
      return false;
    }
    await this.publish(p.draft, p.alertId, true);
    return true;
  }
  cancelPending() {
    this.mustBeBoard();
    return this.host.write({ ...this.host.read(), pending: undefined });
  }
  private publish(draft: AlertDraft, alertId?: string, clearsPending = false) {
    const now = new Date();
    const s = this.host.read();
    const words = {
      kind: draft.kind,
      title: filled(draft.title),
      body: filled(draft.body),
      onlyIn: onlyIn(draft.title, draft.body),
    };
    // Alerts end at 6 in the evening, Austin time. A fix can leave the end day alone.
    const expiresAt = alertEnd(now, draft.days);
    const pending = clearsPending ? undefined : s.pending;
    if (alertId) return this.host.write({ ...s, pending, alertEdits: { ...s.alertEdits, [alertId]: { ...s.alertEdits[alertId], ...words, ...(draft.days ? { expiresAt } : {}), correctedAt: now.toISOString() } } });
    return this.host.write({ ...s, pending, alerts: [{ id: this.newId('alert'), ...words, expiresAt, postedAt: now.toISOString(), sample: true }, ...s.alerts] });
  }
  async takeDownAlert(id: string, why: TakeDownReason) {
    this.mustBeBoard();
    if (!this.currentAlerts().some((a) => a.id === id)) throw new Error('no such alert');
    const s = this.host.read();
    // A change to it that still waits for a second officer goes with it.
    const pending = s.pending?.alertId === id ? undefined : s.pending;
    await this.host.write({ ...s, pending, alertEdits: { ...s.alertEdits, [id]: { ...s.alertEdits[id], takenDown: { at: new Date().toISOString(), why } } } });
  }

  // ---- Events ----
  async saveEvent(draft: EventDraft, eventId?: string) {
    this.mustBeBoard();
    const before = eventId ? this.allEvents().find((e) => e.id === eventId) : undefined;
    if (eventId && !before) throw new Error('no such event');
    const now = new Date();
    if (eventProblems(draft, now, before?.startsAt === draft.startsAt).length) throw new Error('event not ready');
    const words = {
      category: draft.category,
      title: filled(draft.title),
      summary: { en: '', es: '' },
      details: filled(draft.details),
      place: filled(draft.place),
      // A place is often one name in both languages, so an empty one is not a missing translation.
      onlyIn: onlyIn(draft.title, draft.details),
      startsAt: draft.startsAt,
      endsAt: draft.endsAt,
      onlineLink: draft.onlineLink.trim() || undefined,
      phone: draft.phone.trim() || undefined,
      openToAll: draft.openToAll,
      capital: BUILDS[draft.category],
    };
    const s = this.host.read();
    if (eventId && before) {
      // An event's short line is kept when only other things change.
      const oldStartsAt = before.startsAt === draft.startsAt ? before.oldStartsAt : before.startsAt;
      const edit = { ...s.eventEdits[eventId], ...words, summary: before.summary, changedAt: now.toISOString(), oldStartsAt };
      await this.host.write({ ...s, eventEdits: { ...s.eventEdits, [eventId]: edit } });
      return eventId;
    }
    const id = this.newId('event');
    await this.host.write({ ...s, events: [...s.events, { id, ...words, goingCount: 0, sample: true }] });
    return id;
  }
  async setEventCanceled(eventId: string, canceled: boolean) {
    this.mustBeBoard();
    if (!this.allEvents().some((e) => e.id === eventId)) throw new Error('no such event');
    const s = this.host.read();
    await this.host.write({ ...s, eventEdits: { ...s.eventEdits, [eventId]: { ...s.eventEdits[eventId], canceledAt: canceled ? new Date().toISOString() : undefined } } });
  }

  // ---- Minutes ----
  async saveMinutes(draft: MinutesDraft, minutesId?: string) {
    this.mustBeBoard();
    const now = new Date();
    if (minutesProblems(draft, now).length) throw new Error('minutes not ready');
    const before = minutesId ? this.allMinutes().find((m) => m.id === minutesId) : undefined;
    if (minutesId && !before) throw new Error('no such minutes');
    if (before?.status === 'approved') throw new Error('approved minutes cannot change');
    const hasNext = !!(draft.next.en.trim() || draft.next.es.trim());
    const words = { meetingAt: draft.meetingAt, summary: filled(draft.summary), next: hasNext ? filled(draft.next) : undefined, onlyIn: onlyIn(draft.summary, draft.next), record: this.host.record() };
    const s = this.host.read();
    if (minutesId) await this.host.write({ ...s, minutesEdits: { ...s.minutesEdits, [minutesId]: { ...s.minutesEdits[minutesId], ...words } } });
    else await this.host.write({ ...s, minutes: [{ id: this.newId('minutes'), ...words, status: 'draft', postedAt: now.toISOString(), sample: true }, ...s.minutes] });
  }
  async approveMinutes(minutesId: string) {
    this.mustBeBoard();
    if (!this.allMinutes().some((m) => m.id === minutesId && m.status === 'draft')) throw new Error('no such minutes');
    const s = this.host.read();
    await this.host.write({ ...s, minutesEdits: { ...s.minutesEdits, [minutesId]: { ...s.minutesEdits[minutesId], status: 'approved' } } });
  }

  // ---- Decisions ----
  async addDecision(draft: DecisionDraft) {
    this.mustBeBoard();
    if (decisionProblems(draft, this.host.record().count).length) throw new Error('decision not ready');
    const content: DecisionContent = { summary: filled(draft.summary), outcome: OUTCOME[draft.outcome], corrects: draft.corrects, onlyIn: onlyIn(draft.summary) };
    const s = this.host.read();
    await this.host.write({ ...s, decisions: [...s.decisions, { content, at: new Date().toISOString() }] });
    return this.host.record().count;
  }
}
