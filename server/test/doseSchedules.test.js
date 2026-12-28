import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDoseSchedules } from '../src/services/doseSchedules.js';

const prescription = {
  prescriptionId: 'rx-test',
  patientId: 'patient-test',
  prescriptionDate: '2026-12-29',
};

test('creates every dose for each day using explicit times and duration', () => {
  const schedules = buildDoseSchedules({
    ...prescription,
    medicines: [{
      id: 'rxm-test',
      medicineStockId: null,
      frequency: '2 times/day',
      timing: '08:00 AM and 20:00',
      duration: '2 days',
      instructions: 'Take with food',
    }],
  });

  assert.deepEqual(schedules.map(({ scheduleDate, time, timeLabel }) => [scheduleDate.toISOString().slice(0, 10), time, timeLabel]), [
    ['2026-12-29', '08:00', '08:00 AM'],
    ['2026-12-29', '20:00', '08:00 PM'],
    ['2026-12-30', '08:00', '08:00 AM'],
    ['2026-12-30', '20:00', '08:00 PM'],
  ]);
  assert(schedules.every((schedule) => schedule.instruction === 'Take with food' && schedule.status === 'PENDING'));
});

test('does not infer times or schedules from unclear frequency, timing, or duration', () => {
  const schedules = buildDoseSchedules({
    ...prescription,
    medicines: [
      { id: 'unclear-time', frequency: '1 time/day', timing: 'Morning', duration: '5 days' },
      { id: 'unclear-frequency', frequency: 'As needed', timing: '08:00', duration: '5 days' },
      { id: 'unclear-duration', frequency: '1 time/day', timing: '08:00', duration: 'about a week' },
      { id: 'mismatched-times', frequency: '2 times/day', timing: '08:00', duration: '5 days' },
    ],
  });

  assert.deepEqual(schedules, []);
});

test('rejects duplicate timing entries rather than creating duplicate doses', () => {
  const schedules = buildDoseSchedules({
    ...prescription,
    medicines: [{ id: 'duplicate-time', frequency: '2 times/day', timing: '08:00 and 08:00', duration: '1 day' }],
  });

  assert.deepEqual(schedules, []);
});