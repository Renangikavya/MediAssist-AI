import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { appointments } from '../../client/src/data/appointments.js';
import { auditLogs } from '../../client/src/data/auditLogs.js';
import { deliveries } from '../../client/src/data/deliveries.js';
import { departments } from '../../client/src/data/departments.js';
import { doctorAvailability } from '../../client/src/data/doctorAvailability.js';
import { doctors } from '../../client/src/data/doctors.js';
import { doctorUsers } from '../../client/src/data/doctorUsers.js';
import { medicalRecords } from '../../client/src/data/medicalRecords.js';
import { medicineStock, todaySchedule } from '../../client/src/data/medicines.js';
import { notifications } from '../../client/src/data/notifications.js';
import { demoAccounts, patients } from '../../client/src/data/patients.js';
import { prescriptions } from '../../client/src/data/prescriptions.js';
import { reports } from '../../client/src/data/reports.js';

const prisma = new PrismaClient();
const ADMIN_USER_ID = 'admin';
const SEED_DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'demo123';
const passwordHashes = new Map();
const recoveryCodeHashes = new Map();
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dateKeyInKolkata(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

const SEED_TODAY = dateKeyInKolkata();

function addDays(dateKey, days) {
  const date = new Date(`${dateKey}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function dateOnly(value) {
  return new Date(`${value}T00:00:00.000Z`);
}

function refreshedDateTime(value, daysAgo) {
  const time = value.match(/T(\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?)/)?.[1] || '12:00:00';
  return new Date(`${addDays(SEED_TODAY, -daysAgo)}T${time}Z`);
}

function seedAppointmentDate(appointment, index) {
  const status = enumValue(appointment.status);
  if (!['PENDING', 'CONFIRMED'].includes(status)) return addDays(SEED_TODAY, -(index + 2));

  const schedule = doctorAvailability[appointment.doctorId]?.schedule || {};
  const start = appointment.time.split(':').reduce((hours, part, index) => hours + Number(part) * (index === 0 ? 60 : 1), 0);
  for (let offset = index + 1; offset <= index + 15; offset += 1) {
    const candidate = addDays(SEED_TODAY, offset);
    const weekday = WEEKDAYS[new Date(`${candidate}T12:00:00.000Z`).getUTCDay()];
    const block = schedule[weekday];
    if (!block) continue;
    const blockStart = block.start.split(':').reduce((hours, part, partIndex) => hours + Number(part) * (partIndex === 0 ? 60 : 1), 0);
    const blockEnd = block.end.split(':').reduce((hours, part, partIndex) => hours + Number(part) * (partIndex === 0 ? 60 : 1), 0);
    if (start >= blockStart && start + doctorAvailability[appointment.doctorId].durationMinutes <= blockEnd) return candidate;
  }
  return addDays(SEED_TODAY, index + 1);
}

function enumValue(value) {
  return value.toUpperCase().replace(/[\s-]+/g, '_');
}

function doctorEmailFromName(name) {
  const slug = name
    .replace(/^Dr\.?\s*/i, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');

  return `${slug}@mediassist.ai`;
}

async function passwordHash(password) {
  if (!passwordHashes.has(password)) {
    passwordHashes.set(password, await bcrypt.hash(password, 12));
  }

  return passwordHashes.get(password);
}

function generateRecoveryCode() {
  const bytes = randomBytes(16);
  return bytes.toString('base64url').toUpperCase();
}

async function recoveryCodeHash() {
  const code = generateRecoveryCode();
  if (!recoveryCodeHashes.has(code)) {
    recoveryCodeHashes.set(code, await bcrypt.hash(code, 12));
  }
  return { code, hash: recoveryCodeHashes.get(code) };
}

function findAuditActorId(log) {
  const role = enumValue(log.role);

  if (role === 'ADMIN') return ADMIN_USER_ID;
  if (role === 'PATIENT') return patients.find((patient) => patient.name === log.user)?.id ?? null;
  if (role === 'DOCTOR') return doctors.find((doctor) => doctor.name === log.user)?.id ?? null;

  return null;
}

async function buildUserSeeds() {
  const patientUsers = await Promise.all(patients.map(async (patient) => {
    const { hash } = await recoveryCodeHash();
    return {
      id: patient.id,
      name: patient.name,
      email: patient.email,
      passwordHash: await passwordHash(SEED_DEMO_PASSWORD),
      recoveryCodeHash: hash,
      role: 'PATIENT',
    };
  }));

  const doctorUsersForSeed = await Promise.all(doctors.map(async (doctor) => {
    const account = doctorUsers.find((candidate) => candidate.doctorId === doctor.id);
    const { hash } = await recoveryCodeHash();

    return {
      id: doctor.id,
      name: doctor.name,
      email: account?.email ?? doctorEmailFromName(doctor.name),
      passwordHash: await passwordHash(SEED_DEMO_PASSWORD),
      recoveryCodeHash: hash,
      role: 'DOCTOR',
    };
  }));

  const { hash: adminHash } = await recoveryCodeHash();
  const adminUser = {
    id: ADMIN_USER_ID,
    name: 'Admin User',
    email: demoAccounts.admin.email,
    passwordHash: await passwordHash(SEED_DEMO_PASSWORD),
    recoveryCodeHash: adminHash,
    role: 'ADMIN',
  };

  return { users: [...patientUsers, ...doctorUsersForSeed, adminUser], doctorUsersForSeed };
}

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo fixture seeding is disabled in production.');
  }
  const { users, doctorUsersForSeed } = await buildUserSeeds();
  const medicineByName = new Map(medicineStock.map((medicine) => [medicine.name, medicine]));
  const prescriptionMedicineIds = new Map();

  await prisma.$transaction(async (tx) => {
    for (const user of users) {
      const { id, ...data } = user;
      await tx.user.upsert({
        where: { id },
        create: { id, ...data },
        update: data,
      });
    }

    for (const department of departments) {
      await tx.department.upsert({
        where: { id: department.id },
        create: department,
        update: {
          name: department.name,
          slug: department.slug,
          icon: department.icon,
          description: department.description,
        },
      });
    }

    for (const [patientIndex, patient] of patients.entries()) {
      const data = {
        userId: patient.id,
        patientNumber: patient.patientId,
        dateOfBirth: dateOnly(patient.dob),
        gender: patient.gender,
        phone: patient.phone,
        address: patient.address,
        emergencyContact: patient.emergencyContact,
        registeredAt: dateOnly(addDays(SEED_TODAY, -(45 + patientIndex * 14))),
        status: enumValue(patient.status),
      };

      await tx.patient.upsert({
        where: { id: patient.id },
        create: { id: patient.id, ...data },
        update: data,
      });
    }

    for (const doctor of doctors) {
      const data = {
        userId: doctor.id,
        departmentId: doctor.departmentId,
        specialization: doctor.specialization,
        experience: doctor.experience,
        education: doctor.education,
        about: doctor.about,
        availableDays: doctor.availableDays,
        availableTime: doctor.availableTime,
        slots: doctor.slots,
        status: enumValue(doctor.status),
        avatar: doctor.avatar,
      };

      await tx.doctor.upsert({
        where: { id: doctor.id },
        create: { id: doctor.id, ...data },
        update: data,
      });
    }

    for (const [doctorId, availability] of Object.entries(doctorAvailability)) {
      for (const [weekday, schedule] of Object.entries(availability.schedule)) {
        const id = `${doctorId}-${weekday.toLowerCase()}`;
        const data = {
          doctorId,
          weekday,
          startTime: schedule.start,
          endTime: schedule.end,
          durationMinutes: availability.durationMinutes,
        };

        await tx.doctorAvailability.upsert({
          where: { id },
          create: { id, ...data },
          update: data,
        });
      }
    }

    for (const medicine of medicineStock) {
      const data = {
        name: medicine.name,
        stock: medicine.stock,
        status: enumValue(medicine.status),
      };

      await tx.medicineStock.upsert({
        where: { id: medicine.id },
        create: { id: medicine.id, ...data },
        update: data,
      });
    }

    for (const [appointmentIndex, appointment] of appointments.entries()) {
      const appointmentDate = seedAppointmentDate(appointment, appointmentIndex);
      const data = {
        appointmentNumber: appointment.appointmentId,
        patientId: appointment.patientId,
        doctorId: appointment.doctorId,
        departmentId: appointment.departmentId,
        date: dateOnly(appointmentDate),
        time: appointment.time,
        timeLabel: appointment.timeLabel,
        type: enumValue(appointment.appointmentType),
        status: enumValue(appointment.status),
        reason: appointment.reason,
        createdAt: dateOnly(addDays(appointmentDate, -3)),
        rejectionReason: appointment.rejectionReason,
      };

      await tx.appointment.upsert({
        where: { id: appointment.id },
        create: { id: appointment.id, ...data },
        update: data,
      });
    }

    for (const [recordIndex, record] of medicalRecords.entries()) {
      const data = {
        patientId: record.patientId,
        doctorId: record.doctorId,
        date: dateOnly(addDays(SEED_TODAY, -((recordIndex + 1) * 7))),
        department: record.department,
        items: record.items,
        notes: record.notes,
      };

      await tx.medicalRecord.upsert({
        where: { id: record.id },
        create: { id: record.id, ...data },
        update: data,
      });
    }

    for (const [prescriptionIndex, prescription] of prescriptions.entries()) {
      const data = {
        prescriptionNumber: prescription.prescriptionId,
        patientId: prescription.patientId,
        doctorId: prescription.doctorId,
        date: dateOnly(addDays(SEED_TODAY, -((prescriptionIndex + 1) * 4))),
        status: enumValue(prescription.status),
      };

      await tx.prescription.upsert({
        where: { id: prescription.id },
        create: { id: prescription.id, ...data },
        update: data,
      });

      for (const [index, medicine] of prescription.medicines.entries()) {
        const id = `${prescription.id}-medicine-${index + 1}`;
        const stockItem = medicineByName.get(medicine.name);
        const medicineData = {
          prescriptionId: prescription.id,
          medicineStockId: stockItem?.id ?? null,
          name: medicine.name,
          dosage: medicine.dosage,
          frequency: medicine.frequency,
          timing: medicine.timing,
          duration: medicine.duration,
          refillEligible: medicine.refillEligible,
          hospitalIssued: medicine.hospitalIssued,
        };

        prescriptionMedicineIds.set(`${prescription.id}:${medicine.name}`, id);
        await tx.prescriptionMedicine.upsert({
          where: { id },
          create: { id, ...medicineData },
          update: medicineData,
        });
      }
    }

    for (const schedule of todaySchedule) {
      const stockItem = medicineByName.get(schedule.medicine);
      const prescriptionMedicineId = prescriptionMedicineIds.get(`${schedule.prescriptionId}:${schedule.medicine}`);
      const data = {
        patientId: schedule.patientId,
        prescriptionId: schedule.prescriptionId,
        prescriptionMedicineId: prescriptionMedicineId ?? null,
        medicineStockId: stockItem?.id ?? null,
        time: schedule.time,
        timeLabel: schedule.timeLabel,
        instruction: schedule.instruction,
        status: enumValue(schedule.status),
        scheduleDate: dateOnly(SEED_TODAY),
      };

      await tx.doseSchedule.upsert({
        where: { id: schedule.id },
        create: { id: schedule.id, ...data },
        update: data,
      });
    }

    for (const [reportIndex, report] of reports.entries()) {
      const data = {
        reportNumber: report.reportId,
        patientId: report.patientId,
        doctorId: report.doctorId,
        type: report.type,
        date: dateOnly(addDays(SEED_TODAY, -(reportIndex + 1))),
        status: enumValue(report.status),
        summary: report.summary,
      };

      await tx.report.upsert({
        where: { id: report.id },
        create: { id: report.id, ...data },
        update: data,
      });
    }

    for (const [deliveryIndex, delivery] of deliveries.entries()) {
      const sourceReport = delivery.type === 'report'
        ? reports.find((report) => (
            report.patientId === delivery.patientId
            && delivery.item.toLowerCase().includes(report.type.toLowerCase())
          ))
        : null;
      const data = {
        deliveryNumber: delivery.deliveryId,
        patientId: delivery.patientId,
        reportId: sourceReport?.id ?? null,
        type: enumValue(delivery.type),
        item: delivery.item,
        address: delivery.address,
        status: enumValue(delivery.status),
        date: dateOnly(enumValue(delivery.status) === 'DELIVERED'
          ? addDays(SEED_TODAY, -(deliveryIndex + 2))
          : addDays(SEED_TODAY, 0)),
        steps: delivery.steps.map(enumValue),
      };

      await tx.delivery.upsert({
        where: { id: delivery.id },
        create: { id: delivery.id, ...data },
        update: data,
      });
    }

    for (const [notificationIndex, notification] of notifications.entries()) {
      const data = {
        userId: notification.userId,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        read: notification.read,
        createdAt: refreshedDateTime(notification.date, notificationIndex + 1),
      };

      await tx.notification.upsert({
        where: { id: notification.id },
        create: { id: notification.id, ...data },
        update: data,
      });
    }

    for (const [auditIndex, log] of auditLogs.entries()) {
      const data = {
        actorId: findAuditActorId(log),
        actorName: log.user,
        role: enumValue(log.role),
        action: log.action,
        resource: log.resource,
        createdAt: refreshedDateTime(log.datetime, auditIndex + 1),
      };

      await tx.auditLog.upsert({
        where: { id: log.id },
        create: { id: log.id, ...data },
        update: data,
      });
    }
  }, { maxWait: 10_000, timeout: 30_000 });

  console.log(`Seeded ${patients.length} patients, ${doctors.length} doctors, and ${departments.length} departments.`);
  console.log('Doctor logins (passwords are hashed in the database):');
  for (const account of doctorUsersForSeed) {
    console.log(`  ${account.name}: ${account.email}`);
  }
  console.log('Demo password is configured by server/.env (SEED_DEMO_PASSWORD).');
  console.log('Recovery codes have been generated for all users.');
  console.log('To view a recovery code, log in and go to Profile > Generate New Recovery Code.');
}

seed()
  .catch((error) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });