/** The board's side: alerts, events, minutes and decisions (D-WAVE-01; review findings R-02 to R-04, S-14). */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { stillHolds } from '../src/lib/audit';
import { addDays, austinIso, austinParts, dayKey, daysBetween, monthGrid, type Day } from '../src/lib/austin';
import { ALERT_DAYS, alertEnd, alertProblems, blank, decisionProblems, eventProblems, filled, LIMITS, minutesProblems, needsSecond, onlyIn, unfilled, type AlertDraft, type EventDraft } from '../src/lib/board';
import { SampleRepository } from '../src/lib/data/sample';
import { clockAt, fullDay, monthTitle, weekLetters } from '../src/lib/dates';
import { eventToAsk, newsForGuests } from '../src/lib/today';

const w = (en: string, es = '') => ({ en, es });
const both = w('Park cleanup is Sunday', 'La limpieza del parque es el domingo');
const alert = (over: Partial<AlertDraft> = {}): AlertDraft => ({ kind: 'notice', title: both, body: w('Rain is expected Saturday. Meet Sunday at 9.', 'Va a llover el sábado. Nos vemos el domingo a las 9.'), days: 3, ...over });
const soon = (days: number, minutes = 18 * 60 + 30) => austinIso(addDays(austinParts(new Date()), days), minutes);
const event = (over: Partial<EventDraft> = {}): EventDraft => ({ category: 'meeting', title: w('Winter meeting', 'Reunión de invierno'), details: blank(), place: w('School cafeteria'), startsAt: soon(9), endsAt: soon(9, 20 * 60), onlineLink: '', phone: '', openToAll: true, ...over });

async function board() {
  const repo = new SampleRepository();
  await repo.setRole('board');
  return repo;
}
const alertBy = async (repo: SampleRepository, title: string) => (await repo.listAlerts()).find((a) => a.title.en === title);

// ---------- Austin time ----------

test('a picked day and time is Austin time, in winter, in summer and on the days the clocks change', () => {
  const at = (y: number, m: number, d: number, minutes: number) => austinIso({ y, m, d }, minutes);
  assert.equal(at(2027, 1, 14, 18 * 60 + 30), '2027-01-15T00:30:00.000Z');
  assert.equal(at(2027, 7, 14, 18 * 60 + 30), '2027-07-14T23:30:00.000Z');
  // Clocks go forward on March 14 and back on November 7, 2027, at 2 in the morning.
  assert.equal(at(2027, 3, 13, 12 * 60), '2027-03-13T18:00:00.000Z');
  assert.equal(at(2027, 3, 14, 12 * 60), '2027-03-14T17:00:00.000Z');
  assert.equal(at(2027, 11, 6, 12 * 60), '2027-11-06T17:00:00.000Z');
  assert.equal(at(2027, 11, 7, 12 * 60), '2027-11-07T18:00:00.000Z');
  for (let i = 0; i < 400; i += 7) {
    const day = addDays({ y: 2026, m: 12, d: 23 }, i);
    for (const minutes of [0, 9 * 60, 18 * 60 + 45, 23 * 60 + 45]) assert.deepEqual(austinParts(new Date(austinIso(day, minutes))), { ...day, minutes });
  }
});

test('the calendar has every day once, in the right column', () => {
  assert.equal(dayKey(addDays({ y: 2026, m: 12, d: 31 }, 1)), '2027-01-01');
  assert.equal(daysBetween({ y: 2027, m: 3, d: 13 }, { y: 2027, m: 3, d: 15 }), 2);
  const march = monthGrid(2027, 3);
  assert.equal(march.flat().filter(Boolean).length, 31);
  assert.ok(march.every((week) => week.length === 7));
  assert.deepEqual(march[0][1], { y: 2027, m: 3, d: 1 }, 'March 1, 2027 is a Monday');
  assert.equal(monthGrid(2028, 2).flat().filter(Boolean).length, 29);
});

test('days and times read naturally in both languages', () => {
  const day: Day = { y: 2027, m: 1, d: 7 };
  assert.equal(fullDay(day, 'en'), 'Thursday, January 7, 2027');
  assert.match(fullDay(day, 'es'), /^Jueves, 7 de enero de 2027$/);
  assert.equal(monthTitle(2027, 1, 'en'), 'January 2027');
  assert.match(clockAt(18 * 60 + 30, 'en'), /^6:30\sPM$/);
  assert.match(clockAt(9 * 60, 'es'), /^9:00/);
  assert.deepEqual(weekLetters('en'), ['S', 'M', 'T', 'W', 'T', 'F', 'S']);
  assert.equal(weekLetters('es').length, 7);
});

// ---------- Two languages ----------

test('a missing language is noticed, filled in for readers, and empty again when edited (R-04)', () => {
  assert.equal(onlyIn(both), undefined);
  assert.equal(onlyIn(w('Only English')), 'en');
  assert.equal(onlyIn(w('', 'Solo español')), 'es');
  assert.equal(onlyIn(both, w('Body in English')), 'en', 'one missing piece is enough');
  assert.equal(onlyIn(both, blank()), undefined, 'a piece left empty in both languages is optional');
  assert.deepEqual(filled(w(' Hello ')), { en: 'Hello', es: 'Hello' });
  assert.deepEqual(unfilled({ en: 'Hello', es: 'Hello' }, 'en'), { en: 'Hello', es: '' });
  assert.deepEqual(unfilled({ en: 'Hola', es: 'Hola' }, 'es'), { en: '', es: 'Hola' });
  assert.deepEqual(unfilled({ en: 'Hello', es: 'Hola' }, 'en'), { en: 'Hello', es: 'Hola' }, 'a real translation is never thrown away');
});

test('one language is enough to post, and it must be complete by itself', () => {
  assert.deepEqual(alertProblems(alert({ title: w('Creek is high'), body: w('Stay off the trail today.') })), []);
  assert.deepEqual(alertProblems(alert({ title: w('Creek is high'), body: w('', 'No use el sendero hoy.') })), ['words']);
  assert.deepEqual(alertProblems(alert({ days: 30 })), ['days']);
  assert.deepEqual(alertProblems(alert({ days: 0 })), ['days'], 'a new alert needs an end day');
  assert.deepEqual(alertProblems(alert({ days: 0 }), true), [], 'a fix can keep the old one');
  assert.deepEqual(alertProblems(alert({ body: w('x'.repeat(LIMITS.alertBody + 1)) })), ['long']);
});

test('events need a real time, and only safe links and phone numbers', () => {
  const now = new Date();
  assert.deepEqual(eventProblems(event(), now), []);
  assert.deepEqual(eventProblems(event({ startsAt: '', endsAt: '' }), now), ['time']);
  assert.deepEqual(eventProblems(event({ startsAt: soon(-2), endsAt: soon(-2, 20 * 60) }), now), ['time']);
  assert.deepEqual(eventProblems(event({ startsAt: soon(-2), endsAt: soon(-2, 20 * 60) }), now, true), [], 'the words of a past event can still be fixed');
  for (const bad of ['http://example.org', 'javascript:alert(1)', 'example.org/meet', 'mailto:a@example.org']) assert.deepEqual(eventProblems(event({ onlineLink: bad }), now), ['link'], bad);
  assert.deepEqual(eventProblems(event({ onlineLink: 'https://example.org/meet', phone: '(512) 555-0100' }), now), []);
  assert.deepEqual(eventProblems(event({ phone: 'call me' }), now), ['phone']);
});

test('minutes cannot be for a future meeting, and a decision can only fix a real entry', () => {
  const now = new Date();
  const summary = w('We planned the creek cleanup and voted on the budget.');
  assert.deepEqual(minutesProblems({ meetingAt: soon(0, 12 * 60), summary, next: blank() }, now), [], 'today is fine');
  assert.deepEqual(minutesProblems({ meetingAt: soon(3, 12 * 60), summary, next: blank() }, now), ['time']);
  assert.deepEqual(minutesProblems({ meetingAt: '', summary, next: blank() }, now), ['time']);
  const decision = { summary: w('Buy a new sign for the park.'), outcome: 'approved' as const };
  assert.deepEqual(decisionProblems(decision, 3), []);
  assert.deepEqual(decisionProblems({ ...decision, corrects: 3 }, 3), []);
  for (const bad of [0, 4, 1.5, NaN]) assert.deepEqual(decisionProblems({ ...decision, corrects: bad }, 3), ['corrects'], String(bad));
});

// ---------- Who may do what ----------

test('nobody but the board can post, change or take down anything', async () => {
  for (const role of ['visitor', 'neighbor'] as const) {
    const repo = new SampleRepository();
    await repo.setRole(role);
    const refused = async (work: () => unknown) => assert.rejects(async () => void (await work()), /board only/, role);
    await refused(() => repo.board.submitAlert(alert()));
    await refused(() => repo.board.takeDownAlert('a-bulk', 'over'));
    await refused(() => repo.board.approvePending(true));
    await refused(() => repo.board.cancelPending());
    await refused(() => repo.board.saveEvent(event()));
    await refused(() => repo.board.setEventCanceled('e-creek', true));
    await refused(() => repo.board.saveMinutes({ meetingAt: soon(-1), summary: w('A long enough summary of it.'), next: blank() }));
    await refused(() => repo.board.approveMinutes('m-fall'));
    await refused(() => repo.board.addDecision({ summary: w('Buy a new sign for the park.'), outcome: 'approved' }));
  }
});

test('the store checks the words again, not only the form', async () => {
  const repo = await board();
  await assert.rejects(repo.board.submitAlert(alert({ title: w('Hi') })), /not ready/);
  await assert.rejects(repo.board.saveEvent(event({ onlineLink: 'javascript:alert(1)' })), /not ready/);
  await assert.rejects(repo.board.saveMinutes({ meetingAt: soon(-1), summary: w('Short'), next: blank() }), /not ready/);
  await assert.rejects(repo.board.addDecision({ summary: w('Buy a new sign for the park.'), outcome: 'approved', corrects: 9 }), /not ready/);
});

// ---------- Alerts ----------

test('a notice goes up at once and comes down on its day, at 6 in the evening in Austin', async () => {
  const repo = await board();
  assert.equal(await repo.board.submitAlert(alert({ days: 7 })), 'posted');
  const posted = await alertBy(repo, both.en);
  assert.ok(posted);
  const today = austinParts(new Date());
  const end = austinParts(new Date(posted.expiresAt));
  assert.equal(daysBetween(today, end), 7);
  assert.equal(end.minutes, 18 * 60);
  assert.equal(posted.onlyIn, undefined);
  for (const days of ALERT_DAYS) assert.ok(Date.parse(alertEnd(new Date(), days)) > Date.now(), 'even a one-day alert lasts into tomorrow');
});

test('an urgent alert waits for a different officer (D-037)', async () => {
  const repo = await board();
  assert.equal(await repo.board.submitAlert(alert({ kind: 'urgent' })), 'waiting');
  assert.equal(await alertBy(repo, both.en), undefined, 'not up yet');
  await repo.setRole('neighbor');
  assert.equal(repo.board.getPending(), undefined, 'only the board can see that one is waiting');
  await repo.setRole('board');
  assert.equal(await repo.board.approvePending(false), false, 'not by the same person');
  await assert.rejects(repo.board.submitAlert(alert({ kind: 'urgent' })), /already waiting/);
  assert.equal(await repo.board.submitAlert(alert({ title: w('Lost keys found') })), 'posted', 'a notice does not have to wait for it');
  assert.equal(await repo.board.approvePending(true), true);
  assert.ok(await alertBy(repo, both.en));
  assert.equal(repo.board.getPending(), undefined);
});

test('turning an urgent alert into a notice, or a notice into an urgent alert, also needs two people', async () => {
  assert.equal(needsSecond('urgent'), true);
  assert.equal(needsSecond('notice', 'urgent'), true);
  assert.equal(needsSecond('urgent', 'good'), true);
  assert.equal(needsSecond('notice', 'good'), false);
  const repo = await board();
  assert.equal(await repo.board.submitAlert(alert({ kind: 'notice', days: 0 }), 'a-trail'), 'waiting');
  assert.equal((await repo.listAlerts()).find((a) => a.id === 'a-trail')?.kind, 'urgent', 'the old words stay up meanwhile');
  assert.equal(await repo.board.approvePending(true), true);
  const now = (await repo.listAlerts()).find((a) => a.id === 'a-trail');
  assert.equal(now?.kind, 'notice');
  assert.ok(now?.correctedAt);
});

test('a posted alert can be fixed, and keeps its end day unless the board changes it (R-03)', async () => {
  const repo = await board();
  const before = (await repo.listAlerts()).find((a) => a.id === 'a-bulk')!;
  await repo.board.submitAlert(alert({ title: w('Bulk pickup is in two weeks'), body: w('Set large items out by 6:30.'), days: 0 }), 'a-bulk');
  const fixed = (await repo.listAlerts()).find((a) => a.id === 'a-bulk')!;
  assert.equal(fixed.title.en, 'Bulk pickup is in two weeks');
  assert.equal(fixed.expiresAt, before.expiresAt);
  assert.equal(fixed.postedAt, before.postedAt);
  assert.equal(fixed.onlyIn, 'en');
  await repo.board.submitAlert(alert({ days: 1 }), 'a-bulk');
  const again = (await repo.listAlerts()).find((a) => a.id === 'a-bulk')!;
  assert.equal(again.expiresAt, alertEnd(new Date(), 1));
  assert.equal(again.onlyIn, undefined, 'the Spanish was added');
});

test('one person can take an alert down, and the words of a mistake are gone for everyone', async () => {
  const repo = await board();
  await repo.board.takeDownAlert('a-trail', 'mistake');
  await repo.board.takeDownAlert('a-garden', 'over');
  assert.deepEqual((await repo.listAlerts()).map((a) => a.id), ['a-bulk']);
  const past = await repo.listPastAlerts();
  assert.deepEqual(past.find((a) => a.id === 'a-trail')?.title, { en: '', es: '' });
  assert.deepEqual(past.find((a) => a.id === 'a-trail')?.body, { en: '', es: '' });
  assert.match(past.find((a) => a.id === 'a-garden')?.title.en ?? '', /garden meeting/);
  await assert.rejects(repo.board.takeDownAlert('a-trail', 'over'), /no such alert/);
});

test('earlier alerts leave the public list after a year', async () => {
  const repo = await board();
  assert.ok((await repo.listPastAlerts()).some((a) => a.id === 'a-water'));
  assert.deepEqual(repo.board.pastAlerts(Date.now() + 400 * 86_400_000), []);
});

test('confirming a change does not bring back an alert that was taken down while it waited', async () => {
  const repo = await board();
  assert.equal(await repo.board.submitAlert(alert({ kind: 'urgent', days: 0 }), 'a-trail'), 'waiting');
  await repo.board.takeDownAlert('a-trail', 'mistake');
  assert.equal(repo.board.getPending(), undefined, 'the waiting change goes with it');
  assert.equal(await repo.board.approvePending(true), false);
  assert.ok(!(await repo.listAlerts()).some((a) => a.id === 'a-trail'));
});

// ---------- Events ----------

test('a new event shows in order, and a moved one remembers the old time', async () => {
  const repo = await board();
  const id = await repo.board.saveEvent(event({ startsAt: soon(4), endsAt: soon(4, 20 * 60) }));
  const list = await repo.listEvents();
  assert.deepEqual(list.map((e) => e.startsAt), list.map((e) => e.startsAt).sort());
  const made = list.find((e) => e.id === id)!;
  assert.equal(made.place.es, 'School cafeteria');
  assert.equal(made.onlyIn, undefined, 'a place with one name is not a missing translation');
  assert.equal(made.changedAt, undefined);

  await repo.board.saveEvent(event({ title: w('Winter social', 'Convivencia'), startsAt: soon(4), endsAt: soon(4, 20 * 60) }), id);
  let now = (await repo.getEvent(id))!;
  assert.ok(now.changedAt);
  assert.equal(now.oldStartsAt, undefined, 'only the words changed');
  await repo.board.saveEvent(event({ startsAt: soon(6), endsAt: soon(6, 20 * 60) }), id);
  now = (await repo.getEvent(id))!;
  assert.equal(now.oldStartsAt, soon(4));
  await repo.board.saveEvent(event({ title: w('Winter fair', 'Feria'), startsAt: soon(6), endsAt: soon(6, 20 * 60) }), id);
  assert.equal((await repo.getEvent(id))!.oldStartsAt, soon(4), 'a later typo fix does not hide the move');
});

test('changing a sample event keeps its short line, its guests and its links', async () => {
  const repo = await board();
  const before = (await repo.getEvent('e-meeting'))!;
  await repo.board.saveEvent(event({ startsAt: before.startsAt, endsAt: before.endsAt, onlineLink: before.onlineLink, phone: before.phone }), 'e-meeting');
  const after = (await repo.getEvent('e-meeting'))!;
  assert.deepEqual(after.summary, before.summary);
  assert.equal(after.goingCount, before.goingCount);
  assert.equal(after.onlineLink, before.onlineLink);
});

test('a canceled event stays on the list, is not asked about, and tells the people who said yes', async () => {
  const repo = await board();
  await repo.setRsvp('e-meeting', 'going');
  await repo.setRsvp('e-creek', 'no');
  await repo.board.setEventCanceled('e-meeting', true);
  await repo.board.setEventCanceled('e-creek', true);
  const events = await repo.listEvents();
  assert.ok(events.find((e) => e.id === 'e-meeting')?.canceledAt);
  assert.notEqual(eventToAsk(events, new Date())?.id, 'e-meeting');
  assert.deepEqual(newsForGuests(events, (id) => repo.getRsvp(id)).map((e) => e.id), ['e-meeting'], 'not someone who said no');
  await repo.board.setEventCanceled('e-meeting', false);
  assert.deepEqual(newsForGuests(await repo.listEvents(), (id) => repo.getRsvp(id)), []);
});

// ---------- Minutes and decisions ----------

test('minutes can be fixed until they are approved, then never again', async () => {
  const repo = await board();
  const draft = { meetingAt: soon(-1, 12 * 60), summary: w('We planned the creek cleanup and voted on the budget.'), next: blank() };
  await repo.board.saveMinutes(draft);
  const [newest] = await repo.listMinutes();
  assert.equal(newest.status, 'draft');
  assert.equal(newest.onlyIn, 'en');
  assert.equal(newest.next, undefined);
  await repo.board.saveMinutes({ ...draft, next: w('Ask the City about trees.', 'Preguntar a la Ciudad sobre árboles.') }, newest.id);
  assert.equal((await repo.listMinutes())[0].next?.es, 'Preguntar a la Ciudad sobre árboles.');
  await repo.board.approveMinutes(newest.id);
  await assert.rejects(repo.board.saveMinutes(draft, newest.id), /cannot change/);
  await assert.rejects(repo.board.approveMinutes(newest.id));
  await assert.rejects(repo.board.saveMinutes(draft, 'm-fall'), /cannot change/);
});

test('a decision joins the permanent record, and minutes notice when the record is cut short (S-14)', async () => {
  const repo = await board();
  assert.equal(await repo.board.addDecision({ summary: w('Buy a new sign for the park.', 'Comprar un letrero nuevo para el parque.'), outcome: 'approved' }), 4);
  assert.equal(await repo.board.addDecision({ summary: w('The sign costs $200, not $100.'), outcome: 'approved', corrects: 4 }), 5);
  const chain = await repo.listDecisions();
  assert.equal((await repo.verifyDecisions()).ok, true);
  assert.equal(chain[4].content.corrects, 4);
  assert.equal(chain[4].content.onlyIn, 'en');

  await repo.board.saveMinutes({ meetingAt: soon(-1, 12 * 60), summary: w('We voted to buy a sign for the park.'), next: blank() });
  const [minutes, older] = await repo.listMinutes();
  assert.equal(minutes.record.count, 5);
  assert.ok(stillHolds(chain, minutes.record));
  assert.ok(stillHolds(chain, older.record), 'older minutes still match their part of the record');
  assert.ok(!stillHolds(chain.slice(0, 4), minutes.record), 'one entry cut off the end');
  assert.ok(!stillHolds([...chain.slice(0, 4), { ...chain[4], hash: 'different' }], minutes.record));
  assert.ok(stillHolds([], { count: 0, code: '' }));
});

test('what the board posts is not personal data, so deleting my information keeps it', async () => {
  const repo = await board();
  await repo.board.submitAlert(alert());
  assert.ok(!JSON.stringify(await repo.exportMyData()).includes('Park cleanup'));
  await repo.deleteMyData();
  assert.equal(repo.getRole(), 'visitor');
  assert.ok(await alertBy(repo, both.en));
});
