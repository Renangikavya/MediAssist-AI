import test from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ??= 'postgresql://test:test@127.0.0.1:5432/mediassist_test';
const {
  SLOT_BOOKING_CAPACITY,
  generateSlotTimes,
  holdsSlotCapacity,
  initialAppointmentStatus,
  parseDateOnly,
  parseFutureAppointmentDate,
} = await import('../src/services/appointmentService.js');

test('generates slots only when a full duration fits in a schedule block', () => {
  const slots = generateSlotTimes([
    { startTime: '09:00', endTime: '10:00', durationMinutes: 30 },
    { startTime: '11:00', endTime: '12:00', durationMinutes: 60 },
  ]);

  assert.deepEqual(slots, ['09:00', '09:30', '11:00']);
});

test('NORMAL appointments confirm immediately and SPECIAL appointments wait for approval', () => {
  assert.equal(initialAppointmentStatus('NORMAL'), 'CONFIRMED');
  assert.equal(initialAppointmentStatus('SPECIAL'), 'PENDING');
  assert.throws(() => initialAppointmentStatus('UNKNOWN'), { status: 400 });
});

test('only pending and confirmed appointments consume the ten-registration slot capacity', () => {
  assert.equal(SLOT_BOOKING_CAPACITY, 10);
  assert.equal(holdsSlotCapacity('PENDING'), true);
  assert.equal(holdsSlotCapacity('CONFIRMED'), true);
  assert.equal(holdsSlotCapacity('REJECTED'), false);
  assert.equal(holdsSlotCapacity('CANCELLED'), false);
  assert.equal(holdsSlotCapacity('COMPLETED'), false);
  assert.equal(holdsSlotCapacity('NO_SHOW'), false);
});

test('accepts valid date-only values and rejects malformed dates', () => {
  assert.equal(parseDateOnly('2027-01-08').toISOString(), '2027-01-08T00:00:00.000Z');
  assert.throws(() => parseDateOnly('2027-02-30'), { status: 400 });
  assert.throws(() => parseDateOnly('08-01-2027'), { status: 400 });
});

test('rejects appointment dates before the current Asia/Kolkata day', () => {
  assert.throws(() => parseFutureAppointmentDate('2020-01-01'), { status: 400 });
});
