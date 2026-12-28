import test from 'node:test';
import assert from 'node:assert/strict';
import { dateInKolkata, dateKeyInKolkata } from '../src/utils/date.js';

test('Asia/Kolkata date keys cross UTC midnight at the correct local boundary', () => {
  assert.equal(dateKeyInKolkata(new Date('2026-12-27T18:29:59.000Z')), '2026-12-27');
  assert.equal(dateKeyInKolkata(new Date('2026-12-27T18:30:00.000Z')), '2026-12-28');
  assert.equal(dateInKolkata(new Date('2026-12-27T18:30:00.000Z')).toISOString(), '2026-12-28T00:00:00.000Z');
});
