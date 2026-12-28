import { randomUUID } from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { dateInKolkata, dateKeyInKolkata } from '../utils/date.js';
import { buildDoseSchedules } from './doseSchedules.js';
import {
  nextDeliveryStatus,
  nextDoseStatus,
  nextPrescriptionStatus,
  nextRefillStatus,
  nextReportStatus,
} from './careTransitions.js';

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function dateOnly(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function toDate(value) {
  return new Date(`${value}T00:00:00.000Z`);
}

function todayDate() {
  return dateInKolkata();
}

function lower(value) {
  return typeof value === 'string' ? value.toLowerCase() : value;
}

function serializeRecord(record) {
  return {
    id: record.id,
    patientId: record.patientId,
    date: dateOnly(record.date),
    doctorId: record.doctorId,
    doctorName: record.doctor?.user?.name,
    department: record.department,
    items: record.items,
    notes: record.notes,
    followUpDate: dateOnly(record.followUpDate),
  };
}

function serializeMedicine(medicine) {
  return {
    id: medicine.id,
    medicineStockId: medicine.medicineStockId,
    name: medicine.name,
    dosage: medicine.dosage,
    frequency: medicine.frequency,
    timing: medicine.timing,
    duration: medicine.duration,
    instructions: medicine.instructions,
    refillEligible: medicine.refillEligible,
    hospitalIssued: medicine.hospitalIssued,
    refillStatus: medicine.refillRequests?.find((request) => ['REQUESTED', 'APPROVED'].includes(request.status))?.status.toLowerCase() ?? null,
  };
}

function serializePrescription(prescription) {
  return {
    id: prescription.id,
    prescriptionId: prescription.prescriptionNumber,
    patientId: prescription.patientId,
    patientName: prescription.patient?.user?.name,
    patientNumber: prescription.patient?.patientNumber,
    doctorId: prescription.doctorId,
    doctorName: prescription.doctor?.user?.name,
    department: prescription.doctor?.department?.name,
    date: dateOnly(prescription.date),
    status: lower(prescription.status),
    medicines: prescription.medicines.map(serializeMedicine),
  };
}

function serializeDoseSchedule(schedule) {
  return {
    id: schedule.id,
    patientId: schedule.patientId,
    prescriptionId: schedule.prescriptionId,
    prescriptionMedicineId: schedule.prescriptionMedicineId,
    time: schedule.time,
    timeLabel: schedule.timeLabel,
    medicine: schedule.prescriptionMedicine?.name ?? schedule.medicineStock?.name ?? 'Medicine',
    dosage: schedule.prescriptionMedicine?.dosage,
    instruction: schedule.instruction,
    status: schedule.status === 'SKIPPED' ? 'skipped' : lower(schedule.status),
    scheduleDate: dateOnly(schedule.scheduleDate),
  };
}

function serializeReport(report) {
  return {
    id: report.id,
    reportId: report.reportNumber,
    patientId: report.patientId,
    patientName: report.patient?.user?.name,
    patientNumber: report.patient?.patientNumber,
    doctorId: report.doctorId,
    doctorName: report.doctor?.user?.name,
    type: report.type,
    date: dateOnly(report.date),
    status: lower(report.status),
    summary: report.summary,
    fileName: report.fileName,
    hasFile: Boolean(report.fileStorageKey),
    downloadUrl: report.fileStorageKey ? `/api/files/reports/${encodeURIComponent(report.id)}` : null,
  };
}

function serializeStock(medicine) {
  return { ...medicine, status: lower(medicine.status) };
}

function serializeDelivery(delivery) {
  return {
    id: delivery.id,
    deliveryId: delivery.deliveryNumber,
    patientId: delivery.patientId,
    patientName: delivery.patient?.user?.name,
    patientNumber: delivery.patient?.patientNumber,
    reportId: delivery.reportId,
    refillRequestId: delivery.refillRequestId,
    type: lower(delivery.type),
    item: delivery.item,
    address: delivery.address,
    status: lower(delivery.status),
    date: dateOnly(delivery.date),
    steps: delivery.steps.map(lower),
  };
}

function serializeRefill(refill) {
  return {
    id: refill.id,
    patientId: refill.patientId,
    patientName: refill.patient.user.name,
    patientNumber: refill.patient.patientNumber,
    prescriptionId: refill.prescriptionId,
    prescriptionNumber: refill.prescription.prescriptionNumber,
    prescriptionMedicineId: refill.prescriptionMedicineId,
    medicine: serializeMedicine(refill.prescriptionMedicine),
    status: lower(refill.status),
    requestedAt: refill.requestedAt.toISOString(),
    rejectionReason: refill.rejectionReason,
    deliveryId: refill.delivery?.deliveryNumber,
  };
}

const recordInclude = { doctor: { include: { user: { select: { name: true } } } } };
const prescriptionInclude = {
  patient: { include: { user: { select: { name: true } } } },
  doctor: { include: { user: { select: { name: true } }, department: { select: { name: true } } } },
  medicines: { include: { refillRequests: { where: { status: { in: ['REQUESTED', 'APPROVED'] } }, select: { status: true } } } },
};
const reportInclude = {
  patient: { include: { user: { select: { name: true } } } },
  doctor: { include: { user: { select: { name: true } } } },
};
const deliveryInclude = { patient: { include: { user: { select: { name: true } } } } };
const refillInclude = {
  patient: { include: { user: { select: { name: true } } } },
  prescription: true,
  prescriptionMedicine: { include: { refillRequests: { select: { status: true } } } },
  delivery: { select: { deliveryNumber: true } },
};

function patientScope(user) {
  if (user.role === 'PATIENT' && user.patient) return { patientId: user.patient.id };
  if (user.role === 'DOCTOR' && user.doctor) return { doctorId: user.doctor.id };
  if (user.role === 'ADMIN') return {};
  throw httpError(403, 'A patient, doctor, or admin profile is required');
}

export async function listMedicalRecords(user) {
  const records = await prisma.medicalRecord.findMany({
    where: patientScope(user),
    include: recordInclude,
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
  });
  return records.map(serializeRecord);
}

export async function listPrescriptions(user) {
  const prescriptions = await prisma.prescription.findMany({
    where: patientScope(user),
    include: prescriptionInclude,
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
  });
  return prescriptions.map(serializePrescription);
}

export async function listDoseSchedules(user) {
  if (user.role !== 'PATIENT' || !user.patient) throw httpError(403, 'Patient profile required');
  const activePrescriptions = await prisma.prescription.findMany({
    where: { patientId: user.patient.id, status: 'ACTIVE' },
    include: { medicines: true },
  });
  const generatedSchedules = activePrescriptions.flatMap((prescription) => buildDoseSchedules({
    prescriptionId: prescription.id,
    patientId: prescription.patientId,
    prescriptionDate: prescription.date,
    medicines: prescription.medicines,
  }));
  if (generatedSchedules.length) {
    await prisma.doseSchedule.createMany({ data: generatedSchedules, skipDuplicates: true });
  }
  const schedules = await prisma.doseSchedule.findMany({
    where: { patientId: user.patient.id, scheduleDate: todayDate() },
    include: {
      prescriptionMedicine: true,
      medicineStock: { select: { name: true } },
    },
    orderBy: [{ time: 'asc' }, { id: 'asc' }],
  });
  return schedules.map(serializeDoseSchedule);
}

export async function listReports(user) {
  const reports = await prisma.report.findMany({
    where: patientScope(user),
    include: reportInclude,
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
  });
  return reports.map(serializeReport);
}

export async function listDeliveries(user) {
  let where;
  if (user.role === 'PATIENT' && user.patient) where = { patientId: user.patient.id };
  else if (user.role === 'ADMIN') where = {};
  else throw httpError(403, 'Patient or admin access required');

  const deliveries = await prisma.delivery.findMany({
    where,
    include: deliveryInclude,
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
  });
  return deliveries.map(serializeDelivery);
}

export async function listMedicineStock() {
  const stock = await prisma.medicineStock.findMany({ orderBy: { name: 'asc' } });
  return stock.map(serializeStock);
}

export async function listRefillRequests(user) {
  let where;
  if (user.role === 'PATIENT' && user.patient) where = { patientId: user.patient.id };
  else if (user.role === 'ADMIN') where = {};
  else throw httpError(403, 'Patient or admin access required');

  const refills = await prisma.refillRequest.findMany({
    where,
    include: refillInclude,
    orderBy: [{ requestedAt: 'desc' }, { id: 'desc' }],
  });
  return refills.map(serializeRefill);
}

export async function createMedicalRecord({ user, patientId, input }) {
  if (user.role !== 'DOCTOR' || !user.doctor) throw httpError(403, 'Doctor profile required');
  const record = await prisma.medicalRecord.create({
    data: {
      id: `rec-${randomUUID()}`,
      patientId,
      doctorId: user.doctor.id,
      date: input.date ? toDate(input.date) : todayDate(),
      followUpDate: input.followUpDate ? toDate(input.followUpDate) : null,
      department: user.doctor.department?.name ?? (await prisma.department.findUnique({ where: { id: user.doctor.departmentId } }))?.name ?? 'Hospital',
      items: input.items,
      notes: input.notes,
    },
    include: recordInclude,
  });
  return serializeRecord(record);
}

export async function createPrescription({ user, patientId, input }) {
  if (user.role !== 'DOCTOR' || !user.doctor) throw httpError(403, 'Doctor profile required');
  const year = dateKeyInKolkata().slice(0, 4);
  const prescription = await prisma.$transaction(async (tx) => {
    const medicineEntries = [];
    for (const medicine of input.medicines) {
      const stock = await tx.medicineStock.findUnique({ where: { name: medicine.name }, select: { id: true } });
      medicineEntries.push({
        id: `rxm-${randomUUID()}`,
        medicineStockId: stock?.id ?? null,
        name: medicine.name,
        dosage: medicine.dosage,
        frequency: medicine.frequency,
        timing: medicine.timing,
        duration: medicine.duration,
        instructions: medicine.instructions || null,
        refillEligible: medicine.refillEligible,
        hospitalIssued: medicine.hospitalIssued,
      });
    }

    const created = await tx.prescription.create({
      data: {
        id: `rx-${randomUUID()}`,
        prescriptionNumber: `RX-${year}-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`,
        patientId,
        doctorId: user.doctor.id,
        date: todayDate(),
        status: 'ACTIVE',
        medicines: { create: medicineEntries },
      },
      include: prescriptionInclude,
    });
    const doseSchedules = buildDoseSchedules({
      prescriptionId: created.id,
      patientId: created.patientId,
      prescriptionDate: created.date,
      medicines: created.medicines,
    });
    if (doseSchedules.length) await tx.doseSchedule.createMany({ data: doseSchedules, skipDuplicates: true });
    await notifyUser(
      tx,
      created.patient.userId,
      'Prescription updated',
      `Dr. ${user.name.replace(/^Dr\.\s*/i, '')} added a prescription to your record.`,
    );
    return created;
  });
  return serializePrescription(prescription);
}

export async function createReport({ user, patientId, input }) {
  if (user.role !== 'DOCTOR' || !user.doctor) throw httpError(403, 'Doctor profile required');
  return prisma.$transaction(async (tx) => {
    const patient = await tx.patient.findUnique({
      where: { id: patientId },
      select: { id: true, userId: true },
    });
    if (!patient) throw httpError(404, 'Patient not found');
    const report = await tx.report.create({
      data: {
        id: `rep-${randomUUID()}`,
        reportNumber: `RPT-${dateKeyInKolkata().slice(0, 4)}-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`,
        patientId,
        doctorId: user.doctor.id,
        type: input.type,
        date: input.date ? toDate(input.date) : todayDate(),
        status: 'PROCESSING',
        summary: input.summary,
      },
      include: reportInclude,
    });
    await notifyUser(tx, patient.userId, 'Diagnostic report requested', `A ${report.type} report has been requested and is processing.`);
    return serializeReport(report);
  });
}

export async function completePrescription({ user, prescriptionId }) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Prescription" WHERE "id" = ${prescriptionId} FOR UPDATE`;
    const prescription = await tx.prescription.findUnique({ where: { id: prescriptionId } });
    if (!prescription) throw httpError(404, 'Prescription not found');
    if (user.role !== 'ADMIN' && (user.role !== 'DOCTOR' || user.doctor?.id !== prescription.doctorId)) {
      throw httpError(404, 'Prescription not found');
    }
    let status;
    try {
      status = nextPrescriptionStatus(prescription.status, 'COMPLETED');
    } catch (error) {
      throw httpError(409, error.message);
    }
    const updated = await tx.prescription.update({
      where: { id: prescriptionId },
      data: { status },
      include: prescriptionInclude,
    });
    return serializePrescription(updated);
  });
}

async function notifyUser(tx, userId, title, message) {
  return tx.notification.create({
    data: {
      id: `n-${randomUUID()}`,
      userId,
      title,
      message,
      type: 'care',
      read: false,
      createdAt: new Date(),
    },
  });
}

async function auditAdminAction(tx, user, action, resource) {
  if (user.role !== 'ADMIN') return;
  await tx.auditLog.create({
    data: {
      id: `audit-${randomUUID()}`,
      actorId: user.id,
      actorName: user.name,
      role: 'ADMIN',
      action,
      resource,
      createdAt: new Date(),
    },
  });
}

export async function updateDoseStatus({ user, scheduleId, status }) {
  if (user.role !== 'PATIENT' || !user.patient) throw httpError(403, 'Patient profile required');
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "DoseSchedule" WHERE "id" = ${scheduleId} FOR UPDATE`;
    const schedule = await tx.doseSchedule.findFirst({ where: { id: scheduleId, patientId: user.patient.id } });
    if (!schedule) throw httpError(404, 'Dose schedule not found');
    let nextStatus;
    try {
      nextStatus = nextDoseStatus(schedule.status, status);
    } catch (error) {
      throw httpError(409, error.message);
    }
    const updated = await tx.doseSchedule.update({
      where: { id: schedule.id },
      data: { status: nextStatus },
      include: { prescriptionMedicine: true, medicineStock: { select: { name: true } } },
    });
    return serializeDoseSchedule(updated);
  });
}

export async function createRefillRequests({ user, prescriptionId, prescriptionMedicineId }) {
  if (user.role !== 'PATIENT' || !user.patient) throw httpError(403, 'Patient profile required');

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Prescription" WHERE "id" = ${prescriptionId} FOR UPDATE`;
    const prescription = await tx.prescription.findFirst({
      where: { id: prescriptionId, patientId: user.patient.id, status: 'ACTIVE' },
      include: { medicines: true },
    });
    if (!prescription) throw httpError(404, 'Active prescription not found');

    const eligible = prescription.medicines.filter((medicine) => (
      medicine.refillEligible
      && medicine.hospitalIssued
      && (!prescriptionMedicineId || medicine.id === prescriptionMedicineId)
    ));
    if (!eligible.length) throw httpError(400, 'No eligible hospital-issued medicine was selected for refill');
    if (prescriptionMedicineId && !prescription.medicines.some((medicine) => medicine.id === prescriptionMedicineId)) {
      throw httpError(404, 'Prescription medicine not found');
    }

    for (const medicine of [...eligible].sort((a, b) => a.id.localeCompare(b.id))) {
      await tx.$queryRaw`SELECT "id" FROM "PrescriptionMedicine" WHERE "id" = ${medicine.id} FOR UPDATE`;
    }

    const created = [];
    for (const medicine of eligible) {
      const pending = await tx.refillRequest.findFirst({
        where: {
          prescriptionMedicineId: medicine.id,
          status: { in: ['REQUESTED', 'APPROVED'] },
        },
        select: { id: true },
      });
      if (pending) throw httpError(409, `A refill request for ${medicine.name} is already active`);

      created.push(await tx.refillRequest.create({
        data: {
          id: `refill-${randomUUID()}`,
          patientId: user.patient.id,
          prescriptionId,
          prescriptionMedicineId: medicine.id,
          status: 'REQUESTED',
        },
        include: refillInclude,
      }));
      const admins = await tx.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
      await Promise.all(admins.map((admin) => notifyUser(
        tx,
        admin.id,
        'Medicine refill requested',
        `${user.name} requested a refill for ${medicine.name}.`,
      )));
    }
    return created.map(serializeRefill);
  });
}

export async function transitionRefill({ user, refillId, status, rejectionReason }) {
  if (user.role !== 'ADMIN') throw httpError(403, 'Admin access required');
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "RefillRequest" WHERE "id" = ${refillId} FOR UPDATE`;
    const refill = await tx.refillRequest.findUnique({ where: { id: refillId }, include: refillInclude });
    if (!refill) throw httpError(404, 'Refill request not found');
    let nextStatus;
    try {
      nextStatus = nextRefillStatus(refill.status, status);
    } catch (error) {
      throw httpError(409, error.message);
    }

    let delivery;
    if (nextStatus === 'APPROVED') {
      const deliveryNumber = `DEL-M-${dateKeyInKolkata().slice(0, 4)}-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`;
      delivery = await tx.delivery.create({
        data: {
          id: `del-${randomUUID()}`,
          deliveryNumber,
          patientId: refill.patientId,
          type: 'MEDICINE',
          item: `${refill.prescriptionMedicine.name} (refill)`,
          address: refill.patient.address,
          status: 'APPROVED',
          date: todayDate(),
          steps: ['REQUESTED', 'APPROVED'],
          refillRequestId: refill.id,
        },
      });
    }

    const updated = await tx.refillRequest.update({
      where: { id: refill.id },
      data: {
        status: nextStatus,
        rejectionReason: nextStatus === 'REJECTED' ? rejectionReason?.trim() || 'Refill request could not be approved.' : null,
      },
      include: refillInclude,
    });
    await notifyUser(
      tx,
      refill.patient.userId,
      nextStatus === 'APPROVED' ? 'Medicine refill approved' : 'Medicine refill rejected',
      nextStatus === 'APPROVED'
        ? `Your refill for ${refill.prescriptionMedicine.name} has been approved.`
        : `Your refill for ${refill.prescriptionMedicine.name} was not approved. ${updated.rejectionReason}`,
    );
    await auditAdminAction(tx, user, `Refill ${nextStatus.toLowerCase()}`, refill.id);
    return { refill: serializeRefill(updated), delivery: delivery ? serializeDelivery({ ...delivery, patient: refill.patient }) : null };
  });
}

export async function createReportDelivery({ user, reportId }) {
  if (!['PATIENT', 'ADMIN'].includes(user.role)) throw httpError(403, 'Patient or admin access required');
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Report" WHERE "id" = ${reportId} FOR UPDATE`;
    const report = await tx.report.findUnique({
      where: { id: reportId },
      include: { patient: { include: { user: { select: { name: true } } } } },
    });
    if (!report || (user.role === 'PATIENT' && user.patient?.id !== report.patientId)) {
      throw httpError(404, 'Report not found');
    }
    if (report.status !== 'AVAILABLE') throw httpError(409, 'Only available reports can be requested for delivery');
    const existing = await tx.delivery.findFirst({
      where: { reportId },
      select: { id: true },
    });
    if (existing) throw httpError(409, 'A physical delivery was already requested for this report');

    const delivery = await tx.delivery.create({
      data: {
        id: `del-${randomUUID()}`,
        deliveryNumber: `DEL-R-${dateKeyInKolkata().slice(0, 4)}-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`,
        patientId: report.patientId,
        reportId,
        type: 'REPORT',
        item: `${report.type} report (physical copy)`,
        address: report.patient.address,
        status: 'REQUESTED',
        date: todayDate(),
        steps: ['REQUESTED'],
      },
      include: deliveryInclude,
    });
    await notifyUser(tx, report.patient.userId, 'Report delivery requested', `Physical delivery was requested for your ${report.type} report.`);
    return serializeDelivery(delivery);
  });
}

export async function transitionReport({ user, reportId, status, fileName, fileStorageKey, fileMimeType, fileSize }) {
  if (user.role !== 'ADMIN') throw httpError(403, 'Admin access required');
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Report" WHERE "id" = ${reportId} FOR UPDATE`;
    const report = await tx.report.findUnique({ where: { id: reportId } });
    if (!report) throw httpError(404, 'Report not found');
    let nextStatus;
    try {
      nextStatus = nextReportStatus(report.status, status);
    } catch (error) {
      throw httpError(409, error.message);
    }
    if (nextStatus === 'UPLOADED' && (!fileName?.trim() || !fileStorageKey || !fileMimeType || !fileSize)) {
      throw httpError(400, 'A validated report file upload is required');
    }

    const updated = await tx.report.update({
      where: { id: reportId },
      data: {
        status: nextStatus,
        ...(nextStatus === 'UPLOADED' ? {
          fileName: fileName.trim(),
          ...(fileStorageKey ? { fileStorageKey, fileMimeType, fileSize } : {}),
        } : {}),
      },
      include: reportInclude,
    });
    await notifyUser(
      tx,
      updated.patient.userId,
      nextStatus === 'AVAILABLE' ? 'Report available' : 'Report status updated',
      nextStatus === 'AVAILABLE'
        ? `Your ${updated.type} report is now available to view.`
        : `Your ${updated.type} report is now ${nextStatus.toLowerCase()}.`,
    );
    await auditAdminAction(tx, user, `Report ${nextStatus.toLowerCase()}`, report.id);
    return serializeReport(updated);
  });
}

export async function advanceDelivery({ user, deliveryId }) {
  if (user.role !== 'ADMIN') throw httpError(403, 'Admin access required');
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Delivery" WHERE "id" = ${deliveryId} FOR UPDATE`;
    const delivery = await tx.delivery.findUnique({
      where: { id: deliveryId },
      include: { ...deliveryInclude, refillRequest: true },
    });
    if (!delivery) throw httpError(404, 'Delivery not found');
    let status;
    try {
      status = nextDeliveryStatus(delivery.type, delivery.status);
    } catch (error) {
      throw httpError(409, error.message);
    }
    const updated = await tx.delivery.update({
      where: { id: delivery.id },
      data: { status, steps: [...delivery.steps, status] },
      include: deliveryInclude,
    });
    if (status === 'DELIVERED' && delivery.refillRequestId) {
      await tx.refillRequest.update({
        where: { id: delivery.refillRequestId },
        data: { status: 'FULFILLED' },
      });
    }
    await notifyUser(
      tx,
      delivery.patient.userId,
      'Delivery status updated',
      `Your ${delivery.type.toLowerCase()} delivery ${delivery.deliveryNumber} is now ${status.toLowerCase().replaceAll('_', ' ')}.`,
    );
    await auditAdminAction(tx, user, `Delivery ${status.toLowerCase()}`, delivery.id);
    return serializeDelivery(updated);
  });
}

export async function getCareSummaryForPatient(patientId) {
  const [records, prescriptions, reports, doses, deliveries] = await Promise.all([
    prisma.medicalRecord.findMany({ where: { patientId }, include: recordInclude, orderBy: { date: 'desc' } }),
    prisma.prescription.findMany({ where: { patientId }, include: prescriptionInclude, orderBy: { date: 'desc' } }),
    prisma.report.findMany({ where: { patientId }, include: reportInclude, orderBy: { date: 'desc' } }),
    prisma.doseSchedule.findMany({
      where: { patientId },
      include: { prescriptionMedicine: true, medicineStock: { select: { name: true } } },
      orderBy: [{ scheduleDate: 'desc' }, { time: 'asc' }],
    }),
    prisma.delivery.findMany({ where: { patientId }, include: deliveryInclude, orderBy: { date: 'desc' } }),
  ]);
  return {
    medicalRecords: records.map(serializeRecord),
    prescriptions: prescriptions.map(serializePrescription),
    reports: reports.map(serializeReport),
    doseSchedules: doses.map(serializeDoseSchedule),
    deliveries: deliveries.map(serializeDelivery),
  };
}
