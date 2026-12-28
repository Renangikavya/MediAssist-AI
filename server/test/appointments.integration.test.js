import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dateInKolkata } from '../src/utils/date.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

test('appointment API enforces capacity, transitions, notifications, and ownership', { skip: !testDatabaseUrl }, async () => {
  process.env.DATABASE_URL = testDatabaseUrl;
  process.env.JWT_SECRET ??= 'integration-test-secret-with-at-least-thirty-two-characters';
  process.env.NODE_ENV = 'test';
  const uploadDir = await mkdtemp(join(tmpdir(), 'mediassist-test-uploads-'));
  process.env.UPLOAD_DIR = uploadDir;

  const [{ app }, { prisma }, jwtModule, { AUTH_COOKIE_NAME }] = await Promise.all([
    import('../src/app.js'),
    import('../src/lib/prisma.js'),
    import('jsonwebtoken'),
    import('../src/auth/cookies.js'),
  ]);
  const jwt = jwtModule.default;
  const suffix = randomUUID();
  const departmentId = `test-dept-${suffix}`;
  const doctorUserId = `test-doctor-user-${suffix}`;
  const doctorId = `test-doctor-${suffix}`;
  const adminUserId = `test-admin-${suffix}`;
  const patientRows = Array.from({ length: 14 }, (_, index) => ({
    userId: `test-patient-user-${index}-${suffix}`,
    patientId: `test-patient-${index}-${suffix}`,
    email: `test-patient-${index}-${suffix}@example.test`,
  }));
  const testUserIds = [doctorUserId, adminUserId, ...patientRows.map((patient) => patient.userId)];
  const startedAt = new Date();
  let previousAdminPendingIds = [];
  const server = app.listen(0);
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const signToken = (userId, role) => jwt.sign({ role }, process.env.JWT_SECRET, { subject: userId, expiresIn: '10m' });
  const call = async (path, { userId, role, method = 'GET', body } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(userId ? { cookie: `${AUTH_COOKIE_NAME}=${signToken(userId, role)}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, body: await response.json() };
  };
  const uploadReport = async (reportId, userId, role) => {
    const formData = new FormData();
    formData.append('file', new Blob(['%PDF-1.4\n% Integration test report\n'], { type: 'application/pdf' }), 'test-scan.pdf');
    const response = await fetch(`${baseUrl}/api/files/reports/${reportId}`, {
      method: 'POST',
      headers: { cookie: `${AUTH_COOKIE_NAME}=${signToken(userId, role)}` },
      body: formData,
    });
    return { status: response.status, body: await response.json() };
  };

  try {
    const previousAdminPendingNotifications = await prisma.notification.findMany({
      where: { title: 'Pending appointment request' },
      select: { id: true },
    });
    previousAdminPendingIds = previousAdminPendingNotifications.map((notification) => notification.id);

    await prisma.department.create({
      data: {
        id: departmentId,
        name: `Test department ${suffix}`,
        slug: `test-${suffix}`,
        icon: 'TestTube',
        description: 'Integration-test department',
      },
    });
    await prisma.user.createMany({
      data: [
        { id: doctorUserId, name: 'Test Doctor', email: `test-doctor-${suffix}@example.test`, passwordHash: 'not-used', role: 'DOCTOR' },
        { id: adminUserId, name: 'Test Admin', email: `test-admin-${suffix}@example.test`, passwordHash: 'not-used', role: 'ADMIN' },
        ...patientRows.map((patient, index) => ({
          id: patient.userId,
          name: `Test Patient ${index}`,
          email: patient.email,
          passwordHash: 'not-used',
          role: 'PATIENT',
        })),
      ],
    });
    await prisma.doctor.create({
      data: {
        id: doctorId,
        userId: doctorUserId,
        departmentId,
        specialization: 'Integration Testing',
        experience: '1 year',
        education: 'Test degree',
        about: 'Test doctor profile',
        availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        availableTime: '09:00–11:00',
        slots: ['09:00', '09:30', '10:00', '10:30'],
        status: 'ACTIVE',
        avatar: 'TD',
      },
    });
    await prisma.patient.createMany({
      data: patientRows.map((patient, index) => ({
        id: patient.patientId,
        userId: patient.userId,
        patientNumber: `TEST-P-${suffix}-${index}`,
        dateOfBirth: new Date('1990-01-01T00:00:00.000Z'),
        gender: 'Other',
        phone: `+10000000${index}`,
        address: 'Integration test address',
        registeredAt: new Date('2026-01-01T00:00:00.000Z'),
        status: 'ACTIVE',
      })),
    });

    const future = new Date(Date.now() + (8 * 24 * 60 * 60 * 1000));
    future.setUTCHours(12, 0, 0, 0);
    const date = future.toISOString().slice(0, 10);
    const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][future.getUTCDay()];
    await prisma.doctorAvailability.create({
      data: {
        id: `test-availability-${suffix}`,
        doctorId,
        weekday,
        startTime: '09:00',
        endTime: '11:00',
        durationMinutes: 30,
      },
    });

    const bookingRequests = await Promise.all(patientRows.slice(0, 11).map((patient) => call('/api/appointments', {
      userId: patient.userId,
      role: 'PATIENT',
      method: 'POST',
      body: { doctorId, departmentId, date, time: '09:00', appointmentType: 'NORMAL', reason: 'Concurrency test' },
    })));
    assert.equal(bookingRequests.filter((result) => result.status === 201).length, 10);
    assert.equal(bookingRequests.filter((result) => result.status === 409).length, 1);
    const normalAppointments = bookingRequests.filter((result) => result.status === 201).map((result) => result.body.appointment);
    assert(normalAppointments.every((appointment) => appointment.status === 'CONFIRMED'));

    const slotsAtCapacity = await call(`/api/appointments/slots?doctorId=${doctorId}&date=${date}`, {
      userId: patientRows[0].userId,
      role: 'PATIENT',
    });
    assert.equal(slotsAtCapacity.status, 200);
    assert.equal(slotsAtCapacity.body.slots.find((slot) => slot.time === '09:00').bookedCount, 10);
    assert.equal(slotsAtCapacity.body.slots.find((slot) => slot.time === '09:00').status, 'full');

    const specialBooking = await call('/api/appointments', {
      userId: patientRows[11].userId,
      role: 'PATIENT',
      method: 'POST',
      body: { doctorId, date, time: '09:30', appointmentType: 'SPECIAL', reason: 'Special flow test' },
    });
    assert.equal(specialBooking.status, 201);
    assert.equal(specialBooking.body.appointment.status, 'PENDING');

    const ownAppointments = await call('/api/appointments', { userId: patientRows[0].userId, role: 'PATIENT' });
    assert.equal(ownAppointments.status, 200);
    assert(ownAppointments.body.appointments.every((appointment) => appointment.patientId === patientRows[0].patientId));

    const assignedPatientRecord = await call(`/api/patients/${patientRows[0].patientId}`, {
      userId: doctorUserId,
      role: 'DOCTOR',
    });
    assert.equal(assignedPatientRecord.status, 200);
    const unrelatedPatientRecord = await call(`/api/patients/${patientRows[13].patientId}`, {
      userId: doctorUserId,
      role: 'DOCTOR',
    });
    assert.equal(unrelatedPatientRecord.status, 404);

    const adminAppointments = await call('/api/appointments', { userId: adminUserId, role: 'ADMIN' });
    assert.equal(adminAppointments.status, 200);
    assert(adminAppointments.body.appointments.length >= 10);

    const appointmentAt0930 = await call('/api/appointments', {
      userId: patientRows[13].userId,
      role: 'PATIENT',
      method: 'POST',
      body: { doctorId, date, time: '09:30', appointmentType: 'NORMAL', reason: 'Reschedule capacity test' },
    });
    assert.equal(appointmentAt0930.status, 201);
    const secondAppointment = appointmentAt0930.body.appointment;
    const secondAppointmentOwnerId = patientRows.find((patient) => patient.patientId === secondAppointment.patientId).userId;
    const fullSlotReschedule = await call(`/api/appointments/${secondAppointment.id}/reschedule`, {
      userId: secondAppointmentOwnerId,
      role: 'PATIENT',
      method: 'PATCH',
      body: { date, time: '09:00' },
    });
    assert.equal(fullSlotReschedule.status, 409);

    const unauthorizedApproval = await call(`/api/appointments/${specialBooking.body.appointment.id}/approve`, {
      userId: patientRows[0].userId,
      role: 'PATIENT',
      method: 'POST',
    });
    assert.equal(unauthorizedApproval.status, 403);

    const approved = await call(`/api/appointments/${specialBooking.body.appointment.id}/approve`, {
      userId: doctorUserId,
      role: 'DOCTOR',
      method: 'POST',
    });
    assert.equal(approved.status, 200);
    assert.equal(approved.body.appointment.status, 'CONFIRMED');

    const rejectedBooking = await call('/api/appointments', {
      userId: patientRows[12].userId,
      role: 'PATIENT',
      method: 'POST',
      body: { doctorId, date, time: '10:00', appointmentType: 'SPECIAL', reason: 'Reject flow test' },
    });
    const rejected = await call(`/api/appointments/${rejectedBooking.body.appointment.id}/reject`, {
      userId: doctorUserId,
      role: 'DOCTOR',
      method: 'POST',
      body: { rejectionReason: 'Please choose another time' },
    });
    assert.equal(rejected.status, 200);
    assert.equal(rejected.body.appointment.status, 'REJECTED');
    assert.equal(rejected.body.appointment.rejectionReason, 'Please choose another time');

    const firstAppointment = normalAppointments[0];
    const otherPatientCancel = await call(`/api/appointments/${firstAppointment.id}/cancel`, {
      userId: patientRows[1].userId,
      role: 'PATIENT',
      method: 'POST',
    });
    assert.equal(otherPatientCancel.status, 404);

    const cancelled = await call(`/api/appointments/${firstAppointment.id}/cancel`, {
      userId: patientRows.find((patient) => patient.patientId === firstAppointment.patientId).userId,
      role: 'PATIENT',
      method: 'POST',
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.appointment.status, 'CANCELLED');

    const replacementBooking = await call('/api/appointments', {
      userId: patientRows[10].userId,
      role: 'PATIENT',
      method: 'POST',
      body: { doctorId, departmentId, date, time: '09:00', appointmentType: 'NORMAL', reason: 'Capacity released' },
    });
    assert.equal(replacementBooking.status, 201);

    const adminCancelled = await call(`/api/appointments/${normalAppointments[2].id}/cancel`, {
      userId: adminUserId,
      role: 'ADMIN',
      method: 'POST',
    });
    assert.equal(adminCancelled.status, 200);
    assert.equal(adminCancelled.body.appointment.status, 'CANCELLED');

    const rescheduled = await call(`/api/appointments/${secondAppointment.id}/reschedule`, {
      userId: secondAppointmentOwnerId,
      role: 'PATIENT',
      method: 'PATCH',
      body: { date, time: '10:30' },
    });
    assert.equal(rescheduled.status, 200);
    assert.equal(rescheduled.body.appointment.status, 'CONFIRMED');
    assert.equal(rescheduled.body.appointment.time, '10:30');

    const notifications = await call('/api/notifications', { userId: patientRows[11].userId, role: 'PATIENT' });
    assert(notifications.body.notifications.some((notification) => notification.title === 'Appointment request submitted'));
    assert.equal(
      await prisma.notification.count({
        where: {
          title: 'Pending appointment request',
          createdAt: { gte: startedAt },
          id: { notIn: previousAdminPendingIds },
          user: { role: 'ADMIN' },
        },
      }),
      2,
    );

    const patientMedicalRecords = await call('/api/medical-records', {
      userId: patientRows[0].userId,
      role: 'PATIENT',
    });
    assert.equal(patientMedicalRecords.status, 200);
    assert(patientMedicalRecords.body.records.every((record) => record.patientId === patientRows[0].patientId));

    const createdRecord = await call(`/api/patients/${patientRows[0].patientId}/medical-records`, {
      userId: doctorUserId,
      role: 'DOCTOR',
      method: 'POST',
      body: { items: ['Consultation'], notes: 'Integration test consultation' },
    });
    assert.equal(createdRecord.status, 201);
    assert.equal(createdRecord.body.record.doctorId, doctorId);

    const doctorRecords = await call('/api/medical-records', { userId: doctorUserId, role: 'DOCTOR' });
    assert(doctorRecords.body.records.some((record) => record.id === createdRecord.body.record.id));

    const createdPrescription = await call(`/api/patients/${patientRows[0].patientId}/prescriptions`, {
      userId: doctorUserId,
      role: 'DOCTOR',
      method: 'POST',
      body: {
        medicines: [
          { name: 'Test refill medicine', dosage: '10 mg', frequency: '1 time/day', timing: 'Morning', duration: '5 days', refillEligible: true, hospitalIssued: true },
          { name: 'Test non-refill medicine', dosage: '5 mg', frequency: 'As needed', timing: 'After meals', duration: '2 days', refillEligible: false, hospitalIssued: true },
        ],
      },
    });
    assert.equal(createdPrescription.status, 201);
    assert.equal(createdPrescription.body.prescription.medicines.length, 2);

    const patientPrescriptions = await call('/api/prescriptions', { userId: patientRows[0].userId, role: 'PATIENT' });
    assert(patientPrescriptions.body.prescriptions.every((prescription) => prescription.patientId === patientRows[0].patientId));
    const prescriptionMedicineId = createdPrescription.body.prescription.medicines[0].id;

    const refillRequest = await call(`/api/prescriptions/${createdPrescription.body.prescription.id}/refills`, {
      userId: patientRows[0].userId,
      role: 'PATIENT',
      method: 'POST',
      body: { prescriptionMedicineId },
    });
    assert.equal(refillRequest.status, 201);
    assert.equal(refillRequest.body.refills[0].status, 'requested');

    const adminRefills = await call('/api/refills', { userId: adminUserId, role: 'ADMIN' });
    assert(adminRefills.body.refills.some((refill) => refill.id === refillRequest.body.refills[0].id));
    const approvedRefill = await call(`/api/admin/refills/${refillRequest.body.refills[0].id}/status`, {
      userId: adminUserId,
      role: 'ADMIN',
      method: 'PATCH',
      body: { status: 'APPROVED' },
    });
    assert.equal(approvedRefill.status, 200);
    assert.equal(approvedRefill.body.refill.status, 'approved');
    assert.equal(approvedRefill.body.delivery.status, 'approved');
    const repeatRefillApproval = await call(`/api/admin/refills/${refillRequest.body.refills[0].id}/status`, {
      userId: adminUserId,
      role: 'ADMIN',
      method: 'PATCH',
      body: { status: 'REJECTED' },
    });
    assert.equal(repeatRefillApproval.status, 409);

    const doseScheduleId = `test-dose-${suffix}`;
    await prisma.doseSchedule.create({
      data: {
        id: doseScheduleId,
        patientId: patientRows[0].patientId,
        prescriptionId: createdPrescription.body.prescription.id,
        prescriptionMedicineId,
        time: '08:00',
        timeLabel: '08:00 AM',
        instruction: 'After breakfast',
        status: 'PENDING',
        scheduleDate: dateInKolkata(),
      },
    });
    const doseSchedules = await call('/api/dose-schedules', { userId: patientRows[0].userId, role: 'PATIENT' });
    assert(doseSchedules.body.schedules.some((schedule) => schedule.id === doseScheduleId));
    const markedDose = await call(`/api/dose-schedules/${doseScheduleId}/status`, {
      userId: patientRows[0].userId,
      role: 'PATIENT',
      method: 'PATCH',
      body: { status: 'TAKEN' },
    });
    assert.equal(markedDose.status, 200);
    const invalidDoseTransition = await call(`/api/dose-schedules/${doseScheduleId}/status`, {
      userId: patientRows[0].userId,
      role: 'PATIENT',
      method: 'PATCH',
      body: { status: 'SKIPPED' },
    });
    assert.equal(invalidDoseTransition.status, 409);

    const diagnosticReport = await call(`/api/patients/${patientRows[0].patientId}/reports`, {
      userId: doctorUserId,
      role: 'DOCTOR',
      method: 'POST',
      body: { type: 'Test scan', summary: 'Diagnostic test processing' },
    });
    assert.equal(diagnosticReport.status, 201);
    assert.equal(diagnosticReport.body.report.status, 'processing');
    const invalidReportTransition = await call(`/api/admin/reports/${diagnosticReport.body.report.id}/status`, {
      userId: adminUserId,
      role: 'ADMIN',
      method: 'PATCH',
      body: { status: 'AVAILABLE' },
    });
    assert.equal(invalidReportTransition.status, 409);

    let reportTransition = await uploadReport(diagnosticReport.body.report.id, adminUserId, 'ADMIN');
    assert.equal(reportTransition.status, 200);
    assert.equal(reportTransition.body.report.status, 'uploaded');
    assert.equal(reportTransition.body.report.hasFile, true);
    reportTransition = await call(`/api/admin/reports/${diagnosticReport.body.report.id}/status`, {
      userId: adminUserId,
      role: 'ADMIN',
      method: 'PATCH',
      body: { status: 'VERIFIED' },
    });
    assert.equal(reportTransition.body.report.status, 'verified');
    reportTransition = await call(`/api/admin/reports/${diagnosticReport.body.report.id}/status`, {
      userId: adminUserId,
      role: 'ADMIN',
      method: 'PATCH',
      body: { status: 'AVAILABLE' },
    });
    assert.equal(reportTransition.body.report.status, 'available');

    const reportDelivery = await call(`/api/reports/${diagnosticReport.body.report.id}/delivery`, {
      userId: patientRows[0].userId,
      role: 'PATIENT',
      method: 'POST',
    });
    assert.equal(reportDelivery.status, 201);
    assert.equal(reportDelivery.body.delivery.status, 'requested');
    const advanceReportDelivery = await call(`/api/admin/deliveries/${reportDelivery.body.delivery.id}/advance`, {
      userId: adminUserId,
      role: 'ADMIN',
      method: 'POST',
    });
    assert.equal(advanceReportDelivery.body.delivery.status, 'verified');
    const invalidReportDeliveryAdvance = await call(`/api/admin/deliveries/${reportDelivery.body.delivery.id}/advance`, {
      userId: adminUserId,
      role: 'ADMIN',
      method: 'POST',
    });
    assert.equal(invalidReportDeliveryAdvance.body.delivery.status, 'dispatched');

    let medicineDelivery = approvedRefill.body.delivery;
    for (const expected of ['preparing', 'out_for_delivery', 'delivered']) {
      const advance = await call(`/api/admin/deliveries/${medicineDelivery.id}/advance`, {
        userId: adminUserId,
        role: 'ADMIN',
        method: 'POST',
      });
      assert.equal(advance.status, 200);
      medicineDelivery = advance.body.delivery;
      assert.equal(medicineDelivery.status, expected);
    }
    const fulfilledRefills = await call('/api/refills', { userId: patientRows[0].userId, role: 'PATIENT' });
    assert.equal(fulfilledRefills.body.refills.find((refill) => refill.id === refillRequest.body.refills[0].id).status, 'fulfilled');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await prisma.notification.deleteMany({
      where: {
        userId: { in: testUserIds },
      },
    });
    await prisma.notification.deleteMany({
      where: {
        title: 'Pending appointment request',
        createdAt: { gte: startedAt },
        id: { notIn: previousAdminPendingIds },
      },
    });
    await prisma.appointment.deleteMany({ where: { doctorId } });
    await prisma.delivery.deleteMany({ where: { patientId: { in: patientRows.map((patient) => patient.patientId) } } });
    await prisma.refillRequest.deleteMany({ where: { patientId: { in: patientRows.map((patient) => patient.patientId) } } });
    await prisma.doseSchedule.deleteMany({ where: { patientId: { in: patientRows.map((patient) => patient.patientId) } } });
    await prisma.medicalRecord.deleteMany({ where: { patientId: { in: patientRows.map((patient) => patient.patientId) } } });
    await prisma.prescription.deleteMany({ where: { patientId: { in: patientRows.map((patient) => patient.patientId) } } });
    await prisma.report.deleteMany({ where: { patientId: { in: patientRows.map((patient) => patient.patientId) } } });
    await prisma.doctorAvailability.deleteMany({ where: { doctorId } });
    await prisma.patient.deleteMany({ where: { id: { in: patientRows.map((patient) => patient.patientId) } } });
    await prisma.doctor.deleteMany({ where: { id: doctorId } });
    await prisma.user.deleteMany({ where: { id: { in: testUserIds } } });
    await prisma.department.deleteMany({ where: { id: departmentId } });
    await prisma.$disconnect();
    await rm(uploadDir, { recursive: true, force: true });
  }
});
