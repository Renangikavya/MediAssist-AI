import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { dateInKolkata } from '../utils/date.js';

export const SLOT_BOOKING_CAPACITY = 10;
export const HELD_APPOINTMENT_STATUSES = ['PENDING', 'CONFIRMED'];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const appointmentInclude = {
  patient: { include: { user: { select: { name: true, email: true } } } },
  doctor: { include: { user: { select: { name: true } }, department: true } },
  department: true,
};

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function parseDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw httpError(400, 'Date must use YYYY-MM-DD format');
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) {
    throw httpError(400, 'Enter a valid date');
  }
  return date;
}

export function parseFutureAppointmentDate(value) {
  const date = parseDateOnly(value);
  if (date < dateInKolkata()) throw httpError(400, 'Appointment date cannot be in the past');
  return date;
}

function dateKey(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function weekdayFor(date) {
  return WEEKDAYS[new Date(`${date}T12:00:00.000Z`).getUTCDay()];
}

function timeToMinutes(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(value ?? '');
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function minutesToTime(value) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

function timeLabel(value) {
  const minutes = timeToMinutes(value);
  if (minutes === null) return '';
  const hour24 = Math.floor(minutes / 60);
  const hour12 = hour24 % 12 || 12;
  const suffix = hour24 < 12 ? 'AM' : 'PM';
  return `${hour12}:${String(minutes % 60).padStart(2, '0')} ${suffix}`;
}

function timeRangeLabel(value, durationMinutes) {
  const start = timeToMinutes(value);
  if (start === null) return '';
  return `${timeLabel(value)} – ${timeLabel(minutesToTime(start + durationMinutes))}`;
}

export function generateSlotTimes(availabilityRows) {
  const times = new Set();
  for (const availability of availabilityRows) {
    const start = timeToMinutes(availability.startTime);
    const end = timeToMinutes(availability.endTime);
    const duration = availability.durationMinutes;
    if (start === null || end === null || !Number.isInteger(duration) || duration <= 0) continue;
    for (let cursor = start; cursor + duration <= end; cursor += duration) {
      times.add(minutesToTime(cursor));
    }
  }
  return [...times].sort();
}

export function initialAppointmentStatus(type) {
  if (type === 'NORMAL') return 'CONFIRMED';
  if (type === 'SPECIAL') return 'PENDING';
  throw httpError(400, 'Appointment type must be NORMAL or SPECIAL');
}

export function holdsSlotCapacity(status) {
  return HELD_APPOINTMENT_STATUSES.includes(status);
}

export function serializeAppointment(appointment) {
  return {
    id: appointment.id,
    appointmentId: appointment.appointmentNumber,
    patientId: appointment.patientId,
    patientName: appointment.patient.user.name,
    patientNumber: appointment.patient.patientNumber,
    doctorId: appointment.doctorId,
    doctorName: appointment.doctor.user.name,
    departmentId: appointment.departmentId,
    department: appointment.department.name,
    date: dateKey(appointment.date),
    time: appointment.time,
    timeLabel: appointment.timeLabel,
    appointmentType: appointment.type,
    status: appointment.status,
    reason: appointment.reason,
    createdAt: dateKey(appointment.createdAt),
    rejectionReason: appointment.rejectionReason,
  };
}

export function serializeNotification(notification) {
  return {
    id: notification.id,
    userId: notification.userId,
    role: notification.user.role.toLowerCase(),
    title: notification.title,
    message: notification.message,
    type: notification.type,
    read: notification.read,
    date: notification.createdAt.toISOString(),
  };
}

async function lockSlots(tx, slotKeys) {
  const keys = [...new Set(slotKeys)].sort();
  for (const key of keys) {
    await tx.$queryRaw`WITH appointment_lock AS (
      SELECT pg_advisory_xact_lock(hashtextextended(${`mediassist:appointment:${key}`}, 0))
    )
    SELECT 1 AS locked FROM appointment_lock`;
  }
}

async function lockAppointmentRow(tx, id) {
  await tx.$queryRaw`SELECT "id" FROM "Appointment" WHERE "id" = ${id} FOR UPDATE`;
}

async function countHeldAppointments(tx, doctorId, date, time, excludeId) {
  return tx.appointment.count({
    where: {
      doctorId,
      date: parseDateOnly(date),
      time,
      status: { in: HELD_APPOINTMENT_STATUSES },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
}

async function ensureAvailableSlot(tx, doctorId, date, time) {
  const start = timeToMinutes(time);
  if (start === null) throw httpError(400, 'Time must use HH:mm format');

  const availability = await tx.doctorAvailability.findMany({
    where: { doctorId, weekday: weekdayFor(date) },
  });
  const isScheduled = availability.some((block) => {
    const blockStart = timeToMinutes(block.startTime);
    const blockEnd = timeToMinutes(block.endTime);
    return blockStart !== null
      && blockEnd !== null
      && start >= blockStart
      && start + block.durationMinutes <= blockEnd
      && (start - blockStart) % block.durationMinutes === 0;
  });

  if (!isScheduled) throw httpError(400, 'The selected time is not available for this doctor on that date');
}

async function createNotifications(tx, messages) {
  const notifications = [];
  for (const message of messages) {
    notifications.push(await tx.notification.create({
      data: {
        id: `n-${randomUUID()}`,
        userId: message.userId,
        title: message.title,
        message: message.message,
        type: 'appointment',
        read: false,
        createdAt: new Date(),
      },
      include: { user: { select: { role: true } } },
    }));
  }
  return notifications.map(serializeNotification);
}

async function nextAppointmentNumber(tx, year) {
  await lockSlots(tx, [`number-sequence:${year}`]);
  const prefix = `APT-${year}-`;
  const existing = await tx.appointment.findMany({
    where: { appointmentNumber: { startsWith: prefix } },
    select: { appointmentNumber: true },
  });
  const max = existing.reduce((highest, item) => {
    const suffix = Number(item.appointmentNumber.slice(prefix.length));
    return Number.isSafeInteger(suffix) ? Math.max(highest, suffix) : highest;
  }, 0);
  return `${prefix}${String(max + 1).padStart(5, '0')}`;
}

function slotKey(doctorId, date, time) {
  return `${doctorId}|${date}|${time}`;
}

async function notifyAdminUserId(tx) {
  const admin = await tx.user.findFirst({
    where: { role: 'ADMIN' },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });
  if (!admin) throw httpError(500, 'No admin account is available for special appointment notifications');
  return admin.id;
}

export async function listAppointmentsForUser(user) {
  let where;
  if (user.role === 'ADMIN') {
    where = {};
  } else if (user.role === 'PATIENT' && user.patient) {
    where = { patientId: user.patient.id };
  } else if (user.role === 'DOCTOR' && user.doctor) {
    where = { doctorId: user.doctor.id };
  } else {
    throw httpError(403, 'A patient or doctor profile is required');
  }

  const appointments = await prisma.appointment.findMany({
    where,
    include: appointmentInclude,
    orderBy: [{ date: 'asc' }, { time: 'asc' }, { createdAt: 'asc' }],
  });
  return appointments.map(serializeAppointment);
}

export async function getAvailableSlots(doctorId, date) {
  parseFutureAppointmentDate(date);
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { id: true, status: true },
  });
  if (!doctor || doctor.status !== 'ACTIVE') throw httpError(404, 'Doctor not found');

  const availability = await prisma.doctorAvailability.findMany({
    where: { doctorId, weekday: weekdayFor(date) },
  });
  const times = generateSlotTimes(availability);
  if (!times.length) return { capacity: SLOT_BOOKING_CAPACITY, slots: [] };

  const counts = await prisma.appointment.groupBy({
    by: ['time'],
    where: {
      doctorId,
      date: parseFutureAppointmentDate(date),
      time: { in: times },
      status: { in: HELD_APPOINTMENT_STATUSES },
    },
    _count: { _all: true },
  });
  const countByTime = new Map(counts.map((item) => [item.time, item._count._all]));

  return {
    capacity: SLOT_BOOKING_CAPACITY,
    slots: times.map((time) => {
      const start = timeToMinutes(time);
      const block = availability.find((item) => {
        const blockStart = timeToMinutes(item.startTime);
        const blockEnd = timeToMinutes(item.endTime);
        return blockStart !== null
          && blockEnd !== null
          && start >= blockStart
          && start + item.durationMinutes <= blockEnd
          && (start - blockStart) % item.durationMinutes === 0;
      });
      const durationMinutes = block?.durationMinutes ?? 30;
      const bookedCount = countByTime.get(time) ?? 0;
      const remaining = SLOT_BOOKING_CAPACITY - bookedCount;
      return {
        time,
        timeLabel: timeLabel(time),
        timeRangeLabel: timeRangeLabel(time, durationMinutes),
        bookedCount,
        capacity: SLOT_BOOKING_CAPACITY,
        remaining,
        status: bookedCount >= SLOT_BOOKING_CAPACITY ? 'full' : 'available',
      };
    }),
  };
}

export async function bookAppointment({ user, input }) {
  if (!user.patient) throw httpError(403, 'Patient profile required');
  const date = input.date;
  const dateValue = parseFutureAppointmentDate(date);

  return prisma.$transaction(async (tx) => {
    const doctor = await tx.doctor.findUnique({
      where: { id: input.doctorId },
      include: { user: { select: { name: true } }, department: true },
    });
    if (!doctor || doctor.status !== 'ACTIVE') throw httpError(404, 'Doctor not found');
    if (input.departmentId && input.departmentId !== doctor.departmentId) {
      throw httpError(400, 'Selected department does not match the doctor');
    }

    await lockSlots(tx, [slotKey(doctor.id, date, input.time)]);
    await ensureAvailableSlot(tx, doctor.id, date, input.time);
    const bookedCount = await countHeldAppointments(tx, doctor.id, date, input.time);
    if (bookedCount >= SLOT_BOOKING_CAPACITY) {
      throw httpError(409, `This time slot is full. All ${SLOT_BOOKING_CAPACITY} booking registrations are taken. Please select another time.`);
    }

    const appointmentNumber = await nextAppointmentNumber(tx, date.slice(0, 4));
    const status = initialAppointmentStatus(input.appointmentType);
    const isNormal = input.appointmentType === 'NORMAL';
    const created = await tx.appointment.create({
      data: {
        id: `apt-${randomUUID()}`,
        appointmentNumber,
        patientId: user.patient.id,
        doctorId: doctor.id,
        departmentId: doctor.departmentId,
        date: dateValue,
        time: input.time,
        timeLabel: timeLabel(input.time),
        type: input.appointmentType,
        status,
        reason: input.reason?.trim() || 'Consultation request',
        createdAt: dateInKolkata(),
        rejectionReason: null,
      },
      include: appointmentInclude,
    });

    const messages = isNormal
      ? [
          {
            userId: user.id,
            title: 'Appointment confirmed',
            message: `Your appointment with ${doctor.user.name} on ${date} at ${created.timeLabel} has been confirmed.`,
          },
          {
            userId: doctor.userId,
            title: 'New appointment',
            message: `${user.name} booked an appointment on ${date} at ${created.timeLabel}.`,
          },
        ]
      : [
          {
            userId: user.id,
            title: 'Appointment request submitted',
            message: 'Your appointment request has been submitted and is waiting for approval.',
          },
          {
            userId: doctor.userId,
            title: 'Pending appointment request',
            message: `${user.name} submitted a special appointment request for ${date} at ${created.timeLabel}.`,
          },
          {
            userId: await notifyAdminUserId(tx),
            title: 'Pending appointment request',
            message: `Special request ${appointmentNumber} awaiting approval.`,
          },
        ];
    await createNotifications(tx, messages);

    return {
      appointment: serializeAppointment(created),
      message: isNormal
        ? 'Your appointment has been confirmed successfully.'
        : 'Your appointment request has been submitted and is waiting for approval.',
    };
  }, { maxWait: 10_000, timeout: 30_000 });
}

function ensureAppointmentOwner(appointment, user, allowedRoles) {
  if (!allowedRoles.includes(user.role)) throw httpError(403, 'You do not have permission to change this appointment');
  if (user.role === 'ADMIN') return;
  if (user.role === 'PATIENT' && user.patient?.id === appointment.patientId) return;
  if (user.role === 'DOCTOR' && user.doctor?.id === appointment.doctorId) return;
  throw httpError(404, 'Appointment not found');
}

async function findLockedAppointment(tx, id) {
  await lockAppointmentRow(tx, id);
  const appointment = await tx.appointment.findUnique({ where: { id }, include: appointmentInclude });
  if (!appointment) throw httpError(404, 'Appointment not found');
  return appointment;
}

async function setAppointmentStatus({ id, user, allowedRoles, action, rejectionReason }) {
  return prisma.$transaction(async (tx) => {
    const appointment = await findLockedAppointment(tx, id);
    ensureAppointmentOwner(appointment, user, allowedRoles);
    await lockSlots(tx, [slotKey(appointment.doctorId, dateKey(appointment.date), appointment.time)]);

    if (!['PENDING', 'CONFIRMED'].includes(appointment.status)) {
      throw httpError(409, 'Only pending or confirmed appointments can be changed');
    }

    let status;
    let reason = appointment.rejectionReason;
    let messages;
    if (action === 'approve') {
      if (appointment.status !== 'PENDING' || appointment.type !== 'SPECIAL') {
        throw httpError(409, 'Only pending special appointments can be approved');
      }
      const heldCount = await countHeldAppointments(
        tx,
        appointment.doctorId,
        dateKey(appointment.date),
        appointment.time,
        appointment.id,
      );
      if (heldCount >= SLOT_BOOKING_CAPACITY) {
        throw httpError(409, `This time slot is full. All ${SLOT_BOOKING_CAPACITY} booking registrations are taken. Please ask the patient to choose another time.`);
      }
      status = 'CONFIRMED';
      messages = [
        {
          userId: appointment.patient.userId,
          title: 'Special appointment approved',
          message: `Your appointment with ${appointment.doctor.user.name} on ${dateKey(appointment.date)} at ${appointment.timeLabel} has been confirmed.`,
        },
        {
          userId: appointment.doctor.userId,
          title: 'Request approved',
          message: `You approved appointment ${appointment.appointmentNumber}.`,
        },
      ];
    } else if (action === 'reject') {
      if (appointment.status !== 'PENDING' || appointment.type !== 'SPECIAL') {
        throw httpError(409, 'Only pending special appointments can be rejected');
      }
      reason = rejectionReason?.trim() || 'Request could not be accommodated.';
      status = 'REJECTED';
      messages = [{
        userId: appointment.patient.userId,
        title: 'Special appointment rejected',
        message: `Your request ${appointment.appointmentNumber} was not approved. ${reason}`,
      }];
    } else {
      status = 'CANCELLED';
      messages = [
        {
          userId: appointment.patient.userId,
          title: 'Appointment cancelled',
          message: `Appointment ${appointment.appointmentNumber} has been cancelled.`,
        },
        {
          userId: appointment.doctor.userId,
          title: 'Appointment cancelled',
          message: `${appointment.appointmentNumber} with ${appointment.patient.user.name} was cancelled by ${user.role.toLowerCase()}.`,
        },
      ];
    }

    const updated = await tx.appointment.update({
      where: { id: appointment.id },
      data: { status, rejectionReason: reason },
      include: appointmentInclude,
    });
    await createNotifications(tx, messages);
    return { appointment: serializeAppointment(updated) };
  }, { maxWait: 10_000, timeout: 30_000 });
}

export function approveAppointment({ id, user }) {
  return setAppointmentStatus({ id, user, allowedRoles: ['DOCTOR', 'ADMIN'], action: 'approve' });
}

export function rejectAppointment({ id, user, rejectionReason }) {
  return setAppointmentStatus({ id, user, allowedRoles: ['DOCTOR', 'ADMIN'], action: 'reject', rejectionReason });
}

export function cancelAppointment({ id, user }) {
  return setAppointmentStatus({ id, user, allowedRoles: ['PATIENT', 'ADMIN'], action: 'cancel' });
}

export async function rescheduleAppointment({ id, user, date, time }) {
  const newDate = date;
  const newDateValue = parseFutureAppointmentDate(newDate);
  if (timeToMinutes(time) === null) throw httpError(400, 'Time must use HH:mm format');

  return prisma.$transaction(async (tx) => {
    const appointment = await findLockedAppointment(tx, id);
    ensureAppointmentOwner(appointment, user, ['PATIENT', 'ADMIN']);
    if (!['PENDING', 'CONFIRMED'].includes(appointment.status)) {
      throw httpError(409, 'Only pending or confirmed appointments can be rescheduled');
    }

    const oldDate = dateKey(appointment.date);
    await lockSlots(tx, [
      slotKey(appointment.doctorId, oldDate, appointment.time),
      slotKey(appointment.doctorId, newDate, time),
    ]);
    await ensureAvailableSlot(tx, appointment.doctorId, newDate, time);

    const bookedCount = await countHeldAppointments(tx, appointment.doctorId, newDate, time, appointment.id);
    if (bookedCount >= SLOT_BOOKING_CAPACITY) {
      throw httpError(409, `This time slot is full. All ${SLOT_BOOKING_CAPACITY} booking registrations are taken. Please select another time.`);
    }

    const updated = await tx.appointment.update({
      where: { id: appointment.id },
      data: {
        date: newDateValue,
        time,
        timeLabel: timeLabel(time),
      },
      include: appointmentInclude,
    });
    await createNotifications(tx, [
      {
        userId: appointment.patient.userId,
        title: 'Appointment rescheduled',
        message: `Your appointment is now on ${newDate} at ${updated.timeLabel}.`,
      },
      {
        userId: appointment.doctor.userId,
        title: 'Appointment rescheduled',
        message: `${appointment.patient.user.name} rescheduled to ${newDate} at ${updated.timeLabel}.`,
      },
    ]);

    return { appointment: serializeAppointment(updated) };
  }, { maxWait: 10_000, timeout: 30_000 });
}

export async function listNotificationsForUser(userId) {
  const notifications = await prisma.notification.findMany({
    where: { userId },
    include: { user: { select: { role: true } } },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
  return notifications.map(serializeNotification);
}

export async function markNotificationRead({ id, userId, read = true }) {
  const notification = await prisma.notification.findFirst({ where: { id, userId }, select: { id: true } });
  if (!notification) throw httpError(404, 'Notification not found');

  const updated = await prisma.notification.update({
    where: { id },
    data: { read },
    include: { user: { select: { role: true } } },
  });
  return serializeNotification(updated);
}

export async function markAllNotificationsRead(userId) {
  await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
}
