/** Mock weekly schedules: working hours split into 30-minute booking windows (see appointmentService). */
export const doctorAvailability = {
  'doc-1': {
    durationMinutes: 30,
    schedule: {
      Mon: { start: '09:00', end: '13:00' },
      Wed: { start: '09:00', end: '13:00' },
      Fri: { start: '09:00', end: '13:00' },
    },
  },
  'doc-2': {
    durationMinutes: 30,
    schedule: {
      Tue: { start: '10:00', end: '14:00' },
      Thu: { start: '10:00', end: '14:00' },
      Sat: { start: '10:00', end: '13:00' },
    },
  },
  'doc-3': {
    durationMinutes: 30,
    schedule: {
      Mon: { start: '14:00', end: '18:00' },
      Tue: { start: '14:00', end: '18:00' },
      Thu: { start: '14:00', end: '18:00' },
    },
  },
  'doc-4': {
    durationMinutes: 30,
    schedule: {
      Wed: { start: '09:00', end: '12:00' },
      Fri: { start: '09:00', end: '12:00' },
      Sat: { start: '09:00', end: '12:00' },
    },
  },
  'doc-5': {
    durationMinutes: 30,
    schedule: {
      Mon: { start: '11:00', end: '15:00' },
      Wed: { start: '11:00', end: '15:00' },
      Sat: { start: '11:00', end: '15:00' },
    },
  },
};

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
