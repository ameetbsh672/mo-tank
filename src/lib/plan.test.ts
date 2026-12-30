/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  closeRule,
  DAY,
  emptyState,
  finishedSlots,
  forecast,
  makeBackup,
  parseNumber,
  readBackup,
  rebase,
  recordLevel,
  slotsBetween,
  type SlotRule,
  type State,
} from './plan.ts';

const at = (day: number, h = 0, m = 0) => new Date(2027, 0, day, h, m).getTime();
const near = (a: number | null | undefined, b: number, eps = 0.01) =>
  assert.ok(a != null && Math.abs(a - b) < eps, `${a} is not about ${b}`);

const rule = (over: Partial<SlotRule> = {}): SlotRule => ({
  id: 'r1',
  kind: 'interval',
  weekdays: [],
  everyDays: 2,
  startDate: '2027-01-03',
  start: '04:00',
  end: '06:00',
  activeFrom: at(1),
  activeTo: null,
  ...over,
});
const state = (over: Partial<State> = {}): State => ({
  ...emptyState('en'),
  home: { capacityL: 1000, tankCount: 1, people: 4, litresPerPerson: 100 },
  fillRate: 5,
  rules: [rule()],
  checks: [{ at: at(1, 6), litres: 1000 }],
  ...over,
});
const yes = { status: 'yes', fraction: 1, note: '' } as const;

test('spec example: 1,000 L tank, 4 people, 600 L every second day runs dry on day 5.5', () => {
  const f = forecast(state(), at(1, 6))!;
  near(f.daysLeft, 5.5);
  assert.equal(f.next!.adds, 600);
  near(f.next!.shortBy, 200); // 200 left + 600 = 800
});

test('spec example: levels after each confirmed slot are 800 then 600', () => {
  const s = state({ answers: { 'r1|2027-01-03': yes, 'r1|2027-01-05': yes } });
  near(forecast(s, at(3, 6))!.level, 800);
  near(forecast(s, at(5, 6))!.level, 600);
});

test('failing the next slot brings the dry day forward', () => {
  near(forecast(state(), at(1, 6))!.daysLeftIfNextFails, 2.5);
});

test('unanswered, partly and missed slots', () => {
  const now = at(3, 6);
  const open = forecast(state(), now)!;
  near(open.level, 200);
  assert.equal(open.unanswered.length, 1);
  const half = { status: 'partly', fraction: 0.5, note: '' } as const;
  near(forecast(state({ answers: { 'r1|2027-01-03': half } }), now)!.level, 500);
  const no = { status: 'no', fraction: 0, note: '' } as const;
  const missed = forecast(state({ answers: { 'r1|2027-01-03': no } }), now)!;
  near(missed.level, 200);
  assert.equal(missed.unanswered.length, 0);
});

test('refill never exceeds capacity, and plenty of water reads as no dry day', () => {
  const s = state({ fillRate: 50, answers: { 'r1|2027-01-03': yes } });
  const f = forecast(s, at(3, 6))!;
  assert.equal(f.level, 1000);
  assert.equal(f.daysLeft, null);
  assert.equal(f.next!.shortBy, 0);
});

test('an empty tank has zero days left', () => {
  assert.equal(forecast(state({ checks: [{ at: at(1), litres: 0 }] }), at(1))!.daysLeft, 0);
});

test('only minutes after a mid-slot check are added', () => {
  const s = state({ checks: [{ at: at(3, 5), litres: 100 }], answers: { 'r1|2027-01-03': yes } });
  near(forecast(s, at(3, 6))!.level, 100 - 400 / 24 + 300);
});

test('slots can cross midnight and run twice a day', () => {
  const weekly: Partial<SlotRule> = { kind: 'weekly', weekdays: [1], everyDays: 1 }; // Mondays
  const rules = [
    rule({ ...weekly, id: 'a', start: '23:00', end: '01:00' }),
    rule({ ...weekly, id: 'b', start: '05:00', end: '06:00' }),
  ];
  const slots = slotsBetween(rules, at(4), at(6)); // 4 January 2027 is a Monday
  assert.deepEqual(slots.map((x) => x.key), ['b|2027-01-04', 'a|2027-01-04']);
  assert.equal(slots[1].endAt, at(5, 1));
  assert.equal(slotsBetween(rules, at(5, 0, 30), at(6)).length, 1); // still running
});

test('changing a schedule keeps old slots at their old times', () => {
  const now = at(4);
  const closed = closeRule([rule()], 'r1', now);
  const rules = [...closed.rules, rule({ id: 'r2', start: '20:00', end: '21:00', activeFrom: closed.closedAt })];
  const s = state({ rules });
  assert.deepEqual(finishedSlots(s, at(1), at(6)).map((x) => x.key), ['r1|2027-01-03', 'r2|2027-01-05']);
});

test('closing a rule during a slot lets it finish; one that never ran is dropped', () => {
  assert.equal(closeRule([rule()], 'r1', at(3, 5)).closedAt, at(3, 6));
  assert.equal(closeRule([rule()], 'r1', at(2)).rules.length, 0);
});

test('a real level check teaches the app: 0.7 old + 0.3 observed', () => {
  const s = recordLevel(state(), 500, at(2, 6)); // used 500 in one day, not 400
  near(s.learnedDailyUse, 430);
  near(forecast(s, at(2, 6))!.level, 500);
});

test('it does not learn from short gaps, unanswered slots, full tanks or guesses', () => {
  assert.equal(recordLevel(state(), 500, at(1, 20)).learnedDailyUse, null);
  assert.equal(recordLevel(state(), 500, at(4)).learnedDailyUse, null);
  const full = state({ fillRate: 50, answers: { 'r1|2027-01-03': yes } });
  assert.equal(recordLevel(full, 500, at(4)).learnedDailyUse, null);
  const guess = state({ checks: [{ at: at(1, 6), litres: 1000, estimated: true }] });
  assert.equal(recordLevel(guess, 500, at(2, 6)).learnedDailyUse, null);
});

test('it recovers from a usage guess that is far too high', () => {
  const s = recordLevel(state({ rules: [] }), 500, at(6, 6)); // predicted empty after 2.5 days
  near(s.learnedDailyUse, 0.7 * 400 + 0.3 * 100);
});

test('changing the household does not rewrite the past', () => {
  const s = rebase(state(), at(2, 6));
  const more = { ...s, home: { ...s.home!, people: 8 } };
  near(forecast(more, at(2, 6))!.level, 600);
  near(forecast(more, at(2, 18))!.level, 200);
});

test('numbers', () => {
  assert.equal(parseNumber('7,5'), 7.5);
  assert.equal(parseNumber(' 1000 '), 1000);
  for (const bad of ['', '-1', 'abc', '1.2.3', '1e5']) assert.equal(parseNumber(bad), null);
});

test('backup round trip, and bad files are refused', () => {
  const s = state({ answers: { 'r1|2027-01-03': yes } });
  assert.deepEqual(readBackup(makeBackup(s)), s);
  assert.throws(() => readBackup('hello'));
  assert.throws(() => readBackup('{"app":"other","state":{}}'));
  assert.throws(() => readBackup(makeBackup({ ...s, rules: [rule({ everyDays: 0 })] })));
  assert.throws(() => readBackup(makeBackup({ ...s, rules: [rule({ start: '25:00' })] })));
});

test('30-day horizon', () => {
  const s = state({ rules: [], home: { capacityL: 1000, tankCount: 1, people: 1, litresPerPerson: 30 } });
  assert.equal(forecast(s, at(1, 6))!.daysLeft, null);
  assert.ok(forecast(s, at(1, 6) + 5 * DAY)!.daysLeft! < 30);
});
