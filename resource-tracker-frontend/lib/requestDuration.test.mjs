import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRequestedDurationDays, requestedDurationDaysError } from './requestDuration.ts';

test('accepts positive whole number durations', () => {
  assert.equal(requestedDurationDaysError('12'), undefined);
  assert.equal(parseRequestedDurationDays('12'), 12);
});

test('rejects missing, non-positive, and fractional durations', () => {
  for (const value of ['', '0', '-2', '1.5', 'abc']) {
    assert.match(requestedDurationDaysError(value), /whole number of days greater than zero/);
    assert.equal(parseRequestedDurationDays(value), undefined);
  }
});
