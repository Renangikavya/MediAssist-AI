export const APPOINTMENT_STATUS = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
  COMPLETED: 'COMPLETED',
  NO_SHOW: 'NO_SHOW',
};

export const APPOINTMENT_TYPE = {
  NORMAL: 'NORMAL',
  SPECIAL: 'SPECIAL',
};

/** Max patient registrations per doctor + date + 30-minute window */
export const SLOT_BOOKING_CAPACITY = 10;

const STATUS_BADGE = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'danger',
  COMPLETED: 'neutral',
  NO_SHOW: 'neutral',
};

export function normalizeStatus(status) {
  if (!status) return APPOINTMENT_STATUS.PENDING;
  return String(status).toUpperCase().replace(/\s+/g, '_');
}

export function statusBadgeVariant(status) {
  return STATUS_BADGE[normalizeStatus(status)] || 'neutral';
}

export function statusDisplayLabel(status) {
  const s = normalizeStatus(status);
  if (s === 'NO_SHOW') return 'No Show';
  return s.charAt(0) + s.slice(1).toLowerCase();
}

export function appointmentTypeLabel(type) {
  return type === APPOINTMENT_TYPE.SPECIAL ? 'Special Appointment' : 'Normal Appointment';
}

export function slotKey(doctorId, date, time24) {
  return `${doctorId}|${date}|${time24}`;
}

export function time24ToLabel(time24) {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const d = new Date(2000, 0, 1, h, m || 0);
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function time24ToRangeLabel(time24, durationMinutes = 30) {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const start = new Date(2000, 0, 1, h, m || 0);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  const fmt = (d) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  return `${fmt(start)} – ${fmt(end)}`;
}

export function isSlotHeldByAppointment(appointment) {
  const s = normalizeStatus(appointment.status);
  return s === APPOINTMENT_STATUS.CONFIRMED || s === APPOINTMENT_STATUS.PENDING;
}

export function isUpcomingAppointment(appointment, today = '2026-09-18') {
  const s = normalizeStatus(appointment.status);
  if ([APPOINTMENT_STATUS.CANCELLED, APPOINTMENT_STATUS.REJECTED, APPOINTMENT_STATUS.COMPLETED, APPOINTMENT_STATUS.NO_SHOW].includes(s)) {
    return false;
  }
  return appointment.date >= today;
}

export function generateAppointmentId(existingIds = []) {
  let num = 125;
  while (existingIds.includes(`APT-2026-${String(num).padStart(5, '0')}`)) num += 1;
  return `APT-2026-${String(num).padStart(5, '0')}`;
}
