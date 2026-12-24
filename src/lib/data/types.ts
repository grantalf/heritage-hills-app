/** Text in every supported language. Adding Arabic later means adding one key here. */
export type L = { en: string; es: string };
export type Lang = keyof L;

export type Capital = 'natural' | 'social' | 'human' | 'cultural' | 'built' | 'financial' | 'civic';

export type AlertKind = 'urgent' | 'notice' | 'good';
export type Alert = {
  id: string;
  kind: AlertKind;
  title: L;
  body: L;
  postedAt: string;
  expiresAt: string;
  /** Written in one language so far. Readers of the other one are told. */
  onlyIn?: Lang;
  correctedAt?: string;
  /** Taken down by the board. A mistake is kept without its words. */
  takenDown?: { at: string; why: TakeDownReason };
  sample: boolean;
};
export type TakeDownReason = 'over' | 'mistake';

export type EventCategory = 'community' | 'meeting' | 'nature' | 'garden' | 'family';
export type CommunityEvent = {
  id: string;
  title: L;
  summary: L;
  details: L;
  startsAt: string;
  endsAt: string;
  place: L;
  category: EventCategory;
  onlineLink?: string;
  phone?: string;
  openToAll: boolean;
  capital: Capital[];
  goingCount: number;
  onlyIn?: Lang;
  changedAt?: string;
  /** The start before the last move, so people who remember the old time are told. */
  oldStartsAt?: string;
  /** Stays on the list, marked, so people who planned to come find out. */
  canceledAt?: string;
  sample: boolean;
};

/** What happened at a meeting. Can be fixed until the members approve it. */
export type Minutes = {
  id: string;
  meetingAt: string;
  summary: L;
  next?: L;
  onlyIn?: Lang;
  status: 'draft' | 'approved';
  postedAt: string;
  /** The decision record's check code when the minutes were saved, so a cut-off record can be noticed (S-14). */
  record: { count: number; code: string };
  sample: boolean;
};

export type EcoSection = 'creek' | 'plants' | 'trees' | 'wildlife' | 'water' | 'soil' | 'yard';
export type Article = {
  id: string;
  section: EcoSection;
  title: L;
  summary: L;
  body: L[];
  action: L;
  sourceName?: string;
  sourceUrl?: string;
  /** YYYY-MM or YYYY-MM-DD */
  verifiedOn?: string;
  status: 'draft' | 'verified';
};

export type MonthTip = { month: number; text: L };

export type ResourceKind = 'rebate' | 'free' | 'grant' | 'program';
export type Resource = {
  id: string;
  kind: ResourceKind;
  title: L;
  provider: string;
  summary: L;
  who: L;
  url: string;
  verifiedOn: string;
  capital: Capital;
};

export type HelpIdea = { id: string; time: 'minutes' | 'hour' | 'ongoing'; text: L };

export type ShareCategory = 'tool' | 'book' | 'toy';
export type ShareItem = {
  id: string;
  category: ShareCategory;
  title: L;
  condition: L;
  status: 'available' | 'lent';
  mine: boolean;
  sample: boolean;
};
export type ShareRequestState = 'none' | 'sent' | 'accepted';

export type Opportunity = {
  id: string;
  title: L;
  summary: L;
  when: L;
  duration: L;
  capital: Capital;
  sample: boolean;
};

export type InviteAnswer = 'yes' | 'no' | 'maybe';
export type Invite = {
  id: string;
  title: L;
  host: L;
  startsAt: string;
  place: L;
  note: L;
  sample: boolean;
};

/** `corrects` is the number of an earlier entry this one fixes. Entries themselves never change. */
export type DecisionContent = { summary: L; outcome: L; corrects?: number; onlyIn?: Lang };

export type Poll = {
  id: string;
  question: L;
  options: L[];
  counts: number[];
  closesAt: string;
  sample: boolean;
};

export type StatMeasure = { id: string; label: L; why: L; action: L };

export type CapitalMeasure = {
  id: string;
  capital: Capital;
  label: L;
  value: number;
  unit: L;
  how: L;
  sample: boolean;
};

export type GardenStepState = 'done' | 'now' | 'next';
export type GardenStep = { id: string; title: L; note: L; state: GardenStepState };
export type GardenFact = { id: string; text: L };

export type Office = { id: string; title: L; holder?: string };
export type AssociationDoc = { id: string; title: L; available: boolean };

export type GardenInterest = {
  plot: boolean;
  build: boolean;
  lead: boolean;
  flowers: boolean;
  materials: boolean;
};

export type DemoRole = 'visitor' | 'neighbor' | 'board';
