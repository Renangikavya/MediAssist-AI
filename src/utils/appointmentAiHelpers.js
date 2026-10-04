import { normalizeStatus, APPOINTMENT_STATUS } from './appointmentUtils';

export function getPatientAppointmentSummary(patientId, appointments) {
  const mine = appointments.filter((a) => a.patientId === patientId);
  const active = mine.filter((a) => {
    const s = normalizeStatus(a.status);
    return [APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.PENDING].includes(s);
  });
  const sorted = [...active].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const next = sorted[0];
  const pending = mine.filter((a) => normalizeStatus(a.status) === APPOINTMENT_STATUS.PENDING);

  return { mine, next, pending, upcoming: sorted };
}

export function answerAppointmentQuestion(question, patientId, appointments) {
  const q = question.toLowerCase();
  const { next, pending, upcoming } = getPatientAppointmentSummary(patientId, appointments);

  if (q.includes('pending') || q.includes('waiting for approval')) {
    if (pending.length) {
      return `Your special appointment request ${pending[0].appointmentId} is currently pending approval.`;
    }
    return 'You do not have any pending appointment requests.';
  }

  if (q.includes('confirmed') || q.includes('has my appointment')) {
    if (next && normalizeStatus(next.status) === APPOINTMENT_STATUS.CONFIRMED) {
      return `Yes. Your appointment with ${next.doctorName} is confirmed for ${next.date} at ${next.timeLabel}.`;
    }
    if (next && normalizeStatus(next.status) === APPOINTMENT_STATUS.PENDING) {
      return 'Your special appointment request is currently pending approval.';
    }
    return 'I do not see a confirmed upcoming appointment in your records.';
  }

  if (q.includes('next appointment') || q.includes('when is my')) {
    if (!next) return 'You do not have an upcoming appointment scheduled.';
    return `Your next appointment is with ${next.doctorName} (${next.department}) on ${next.date} at ${next.timeLabel}. Status: ${normalizeStatus(next.status)}.`;
  }

  if (q.includes('who is my doctor')) {
    if (!next) return 'You do not have an upcoming appointment with an assigned doctor.';
    return `Your upcoming appointment is with ${next.doctorName}, ${next.department}.`;
  }

  if (q.includes('what time')) {
    if (!next) return 'You do not have a scheduled appointment time on record.';
    return `Your appointment time is ${next.timeLabel} on ${next.date} with ${next.doctorName}.`;
  }

  if (q.includes('upcoming') || q.includes('show my appointment')) {
    if (!upcoming.length) return 'You have no upcoming appointments.';
    return upcoming
      .map(
        (a) =>
          `${a.appointmentId}: ${a.doctorName}, ${a.date} at ${a.timeLabel} (${normalizeStatus(a.status)})`,
      )
      .join('; ');
  }

  return null;
}
