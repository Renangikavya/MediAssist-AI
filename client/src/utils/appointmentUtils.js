import { dateKeyInKolkata } from './date.js';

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

export function isUpcomingAppointment(appointment, today = dateKeyInKolkata()) {
  const s = normalizeStatus(appointment.status);
  if ([APPOINTMENT_STATUS.CANCELLED, APPOINTMENT_STATUS.REJECTED, APPOINTMENT_STATUS.COMPLETED, APPOINTMENT_STATUS.NO_SHOW].includes(s)) {
    return false;
  }
  return appointment.date >= today;
}

