import {
  APPOINTMENT_STATUS,
  APPOINTMENT_TYPE,
  generateAppointmentId,
  isSlotHeldByAppointment,
  slotKey,
  time24ToLabel,
  time24ToRangeLabel,
  SLOT_BOOKING_CAPACITY,
} from '../utils/appointmentUtils';
import { WEEKDAYS } from '../data/doctorAvailability';

function parseTime(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

function formatMinutes(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function generateSlotsForDay(availability, dateStr) {
  if (!availability?.schedule) return [];
  const date = new Date(`${dateStr}T12:00:00`);
  const day = WEEKDAYS[date.getDay()];
  const block = availability.schedule[day];
  if (!block) return [];
  const duration = availability.durationMinutes || 30;
  const start = parseTime(block.start);
  const end = parseTime(block.end);
  const slots = [];
  for (let t = start; t + duration <= end; t += duration) {
    slots.push(formatMinutes(t));
  }
  return slots;
}

export function getSlotBookingCount(appointments, doctorId, date, time) {
  const key = slotKey(doctorId, date, time);
  return appointments.filter(
    (a) => slotKey(a.doctorId, a.date, a.time) === key && isSlotHeldByAppointment(a),
  ).length;
}

export function getSlotStates({ doctorId, date, appointments, availability }) {
  const duration = availability?.durationMinutes || 30;
  const allSlots = generateSlotsForDay(availability, date);
  return allSlots.map((time) => {
    const bookedCount = getSlotBookingCount(appointments, doctorId, date, time);
    const remaining = SLOT_BOOKING_CAPACITY - bookedCount;
    const isFull = bookedCount >= SLOT_BOOKING_CAPACITY;
    return {
      time,
      timeLabel: time24ToLabel(time),
      timeRangeLabel: time24ToRangeLabel(time, duration),
      bookedCount,
      capacity: SLOT_BOOKING_CAPACITY,
      remaining,
      status: isFull ? 'full' : 'available',
    };
  });
}

export function isSlotAvailable(appointments, doctorId, date, time) {
  return getSlotBookingCount(appointments, doctorId, date, time) < SLOT_BOOKING_CAPACITY;
}

function buildNotification({ userId, role, title, message, type = 'appointment' }) {
  return {
    id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    role,
    title,
    message,
    type,
    read: false,
    date: new Date().toISOString(),
  };
}

export function createAppointmentPayload({
  form,
  patient,
  doctor,
  department,
  appointments,
}) {
  const appointmentId = generateAppointmentId(appointments.map((a) => a.appointmentId));
  const isNormal = form.appointmentType === APPOINTMENT_TYPE.NORMAL;
  return {
    id: `apt-${Date.now()}`,
    appointmentId,
    patientId: patient.id,
    patientName: patient.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    departmentId: department.id,
    department: department.name,
    date: form.date,
    time: form.time,
    timeLabel: time24ToLabel(form.time),
    appointmentType: form.appointmentType,
    status: isNormal ? APPOINTMENT_STATUS.CONFIRMED : APPOINTMENT_STATUS.PENDING,
    reason: form.reason || 'Consultation request',
    createdAt: new Date().toISOString().slice(0, 10),
    rejectionReason: null,
  };
}

export function bookAppointment({ form, patient, doctor, department, appointments }) {
  if (!isSlotAvailable(appointments, doctor.id, form.date, form.time)) {
    return {
      ok: false,
      error: `This time slot is full. All ${SLOT_BOOKING_CAPACITY} booking registrations are taken. Please select another time.`,
    };
  }

  const appointment = createAppointmentPayload({ form, patient, doctor, department, appointments });
  const notifications = [];

  if (form.appointmentType === APPOINTMENT_TYPE.NORMAL) {
    notifications.push(
      buildNotification({
        userId: patient.id,
        role: 'patient',
        title: 'Appointment confirmed',
        message: `Your appointment with ${doctor.name} on ${form.date} at ${appointment.timeLabel} has been confirmed.`,
      }),
      buildNotification({
        userId: doctor.id,
        role: 'doctor',
        title: 'New appointment',
        message: `${patient.name} booked an appointment on ${form.date} at ${appointment.timeLabel}.`,
      }),
    );
    return { ok: true, appointment, notifications, message: 'Your appointment has been confirmed successfully.' };
  }

  notifications.push(
    buildNotification({
      userId: patient.id,
      role: 'patient',
      title: 'Appointment request submitted',
      message: 'Your appointment request has been submitted and is waiting for approval.',
    }),
    buildNotification({
      userId: doctor.id,
      role: 'doctor',
      title: 'Pending appointment request',
      message: `${patient.name} submitted a special appointment request for ${form.date} at ${appointment.timeLabel}.`,
    }),
    buildNotification({
      userId: 'admin',
      role: 'admin',
      title: 'Pending appointment request',
      message: `Special request ${appointment.appointmentId} awaiting approval.`,
    }),
  );
  return {
    ok: true,
    appointment,
    notifications,
    message: 'Your appointment request has been submitted and is waiting for approval.',
  };
}

export function approveAppointment(appointment, patient, doctor, appointments) {
  if (
    appointments &&
    !isSlotAvailable(
      appointments.filter((a) => a.id !== appointment.id),
      appointment.doctorId,
      appointment.date,
      appointment.time,
    )
  ) {
    return {
      ok: false,
      error: `This time slot is full. All ${SLOT_BOOKING_CAPACITY} booking registrations are taken. Please ask the patient to choose another time.`,
    };
  }
  const updated = { ...appointment, status: APPOINTMENT_STATUS.CONFIRMED };
  const notifications = [
    buildNotification({
      userId: patient.id,
      role: 'patient',
      title: 'Special appointment approved',
      message: `Your appointment with ${doctor.name} on ${appointment.date} at ${appointment.timeLabel} has been confirmed.`,
    }),
    buildNotification({
      userId: doctor.id,
      role: 'doctor',
      title: 'Request approved',
      message: `You approved appointment ${appointment.appointmentId}.`,
    }),
  ];
  return { ok: true, appointment: updated, notifications };
}

export function rejectAppointment(appointment, patient, doctor, rejectionReason) {
  const updated = {
    ...appointment,
    status: APPOINTMENT_STATUS.REJECTED,
    rejectionReason: rejectionReason || 'Request could not be accommodated.',
  };
  const notifications = [
    buildNotification({
      userId: patient.id,
      role: 'patient',
      title: 'Special appointment rejected',
      message: `Your request ${appointment.appointmentId} was not approved. ${updated.rejectionReason}`,
    }),
  ];
  return { appointment: updated, notifications };
}

export function cancelAppointment(appointment, patient, doctor, cancelledBy) {
  const updated = { ...appointment, status: APPOINTMENT_STATUS.CANCELLED };
  const notifications = [
    buildNotification({
      userId: patient.id,
      role: 'patient',
      title: 'Appointment cancelled',
      message: `Appointment ${appointment.appointmentId} has been cancelled.`,
    }),
    buildNotification({
      userId: doctor.id,
      role: 'doctor',
      title: 'Appointment cancelled',
      message: `${appointment.appointmentId} with ${patient.name} was cancelled by ${cancelledBy}.`,
    }),
  ];
  return { appointment: updated, notifications };
}

export function rescheduleAppointment({
  appointment,
  newDate,
  newTime,
  appointments,
  patient,
  doctor,
}) {
  if (!isSlotAvailable(
    appointments.filter((a) => a.id !== appointment.id),
    appointment.doctorId,
    newDate,
    newTime,
  )) {
    return {
      ok: false,
      error: `This time slot is full. All ${SLOT_BOOKING_CAPACITY} booking registrations are taken. Please select another time.`,
    };
  }

  let status = appointment.status;
  if (appointment.appointmentType === APPOINTMENT_TYPE.SPECIAL && status === APPOINTMENT_STATUS.CONFIRMED) {
    status = APPOINTMENT_STATUS.CONFIRMED;
  } else if (appointment.appointmentType === APPOINTMENT_TYPE.SPECIAL && status === APPOINTMENT_STATUS.PENDING) {
    status = APPOINTMENT_STATUS.PENDING;
  }

  const updated = {
    ...appointment,
    date: newDate,
    time: newTime,
    timeLabel: time24ToLabel(newTime),
    status,
  };

  const notifications = [
    buildNotification({
      userId: patient.id,
      role: 'patient',
      title: 'Appointment rescheduled',
      message: `Your appointment is now on ${newDate} at ${updated.timeLabel}.`,
    }),
    buildNotification({
      userId: doctor.id,
      role: 'doctor',
      title: 'Appointment rescheduled',
      message: `${patient.name} rescheduled to ${newDate} at ${updated.timeLabel}.`,
    }),
  ];

  return { ok: true, appointment: updated, notifications };
}
