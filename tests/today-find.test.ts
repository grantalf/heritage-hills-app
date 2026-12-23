/** Home's questions and the plain search (D-UX-02). */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { find, plain, searchWords, type FindItem } from '../src/lib/find';
import { ASK_WITHIN_DAYS, daysAway, eventToAsk, openQuestions } from '../src/lib/today';
import { translate } from '../src/lib/i18n/translate';

const now = new Date(2027, 0, 12, 15, 0);
const at = (days: number, hour = 18) => new Date(2027, 0, 12 + days, hour).toISOString();

test('Home asks about the soonest event that has not started', () => {
  const events = [{ id: 'later', startsAt: at(5) }, { id: 'started', startsAt: at(0, 14) }, { id: 'next', startsAt: at(2) }];
  assert.equal(eventToAsk(events, now)?.id, 'next');
  assert.equal(eventToAsk([{ id: 'far', startsAt: at(ASK_WITHIN_DAYS + 1) }], now), undefined);
  assert.equal(eventToAsk([], now), undefined);
});

test('days away counts calendar days, not hours', () => {
  assert.equal(daysAway(at(0, 23), now), 0);
  assert.equal(daysAway(at(1, 1), now), 1);
  assert.equal(daysAway(new Date(2027, 2, 20, 9).toISOString(), now), 67);
});

test('only unanswered questions are counted, and "no" is an answer', () => {
  assert.equal(openQuestions(undefined, true, undefined, true), 2);
  assert.equal(openQuestions('no', true, undefined, true), 1);
  assert.equal(openQuestions('going', true, 'no', true), 0);
  assert.equal(openQuestions(undefined, false, undefined, false), 0);
});

test('the headline is right for one and for many, in both languages', () => {
  assert.equal(translate('en', 'today.know', { count: 1 }), 'One thing to know');
  assert.equal(translate('en', 'today.know', { count: 3 }), '3 things to know');
  assert.equal(translate('es', 'today.know', { count: 1 }), 'Una cosa que saber');
});

const items: FindItem[] = [
  { id: 'share', title: { en: 'Share shelf', es: 'Estante para compartir' }, words: 'borrow tool ladder prestado escalera' },
  { id: 'ladder', title: { en: 'Six-foot step ladder', es: 'Escalera de tijera' } },
  { id: 'trees', title: { en: 'Trees and shade', es: 'Árboles y sombra' } },
];

test('search ignores filler words, accents and plurals, in either language', () => {
  assert.equal(plain('¿Árboles?'), 'arboles');
  assert.deepEqual(searchWords('I need a ladder'), ['ladder']);
  assert.deepEqual(find('I need a ladder', items).map((i) => i.id), ['ladder', 'share']);
  assert.deepEqual(find('necesito una escalera', items).map((i) => i.id), ['ladder', 'share']);
  assert.deepEqual(find('arbol', items).map((i) => i.id), ['trees']);
  assert.deepEqual(find('tree', items).map((i) => i.id), ['trees']);
});

test('search shows nothing for nothing', () => {
  assert.deepEqual(find('', items), []);
  assert.deepEqual(find('I need the', items), []);
  assert.deepEqual(find('zzzz', items), []);
});
