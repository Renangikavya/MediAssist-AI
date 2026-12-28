import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { validate } from '../middleware/validate.js';
import { adminCareRouter } from './adminCare.js';
import { dateInKolkata, dateKeyInKolkata } from '../utils/date.js';

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole('ADMIN'));

const id = z.string().trim().min(1).max(200);
const patientStatusSchema = z.object({ body: z.object({ status: z.enum(['ACTIVE', 'INACTIVE']) }) });
const doctorStatusSchema = patientStatusSchema;
const departmentSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120),
    icon: z.string().trim().min(1).max(80),
    description: z.string().trim().max(1000).default(''),
  }),
});
const stockSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(160),
    stock: z.number().int().min(0).max(2_000_000_000),
  }),
});
const doctorCreateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().transform((value) => value.toLowerCase()),
    password: z.string().min(12).max(72),
    departmentId: id,
    specialization: z.string().trim().min(2).max(160),
    experience: z.string().trim().max(120).default(''),
    education: z.string().trim().max(500).default(''),
    about: z.string().trim().max(2000).default(''),
    availableDays: z.array(z.string().trim().min(2).max(12)).max(7).default([]),
    availableTime: z.string().trim().max(120).default(''),
    slots: z.array(z.string().trim().min(1).max(30)).max(48).default([]),
  }),
});
const doctorUpdateSchema = z.object({
  body: z.object({
    departmentId: id.optional(),
    specialization: z.string().trim().min(2).max(160).optional(),
    experience: z.string().trim().max(120).optional(),
    education: z.string().trim().max(500).optional(),
    about: z.string().trim().max(2000).optional(),
    availableDays: z.array(z.string().trim().min(2).max(12)).max(7).optional(),
    availableTime: z.string().trim().max(120).optional(),
    slots: z.array(z.string().trim().min(1).max(30)).max(48).optional(),
  }).refine((value) => Object.keys(value).length > 0, 'At least one field is required'),
});
const notificationSchema = z.object({
  body: z.object({
    userId: id.optional(),
    role: z.enum(['PATIENT', 'DOCTOR', 'ADMIN']).optional(),
    title: z.string().trim().min(1).max(160),
    message: z.string().trim().min(1).max(3000),
    type: z.string().trim().min(1).max(40).default('admin'),
  }).refine((value) => Boolean(value.userId || value.role), 'A userId or role target is required'),
});

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function stockStatus(stock) {
  if (stock === 0) return 'OUT_OF_STOCK';
  if (stock <= 10) return 'LOW_STOCK';
  return 'AVAILABLE';
}

function auditData(user, action, resource) {
  return {
    id: `audit-${randomUUID()}`,
    actorId: user.id,
    actorName: user.name,
    role: 'ADMIN',
    action,
    resource,
    createdAt: new Date(),
  };
}

async function writeAudit(tx, user, action, resource) {
  await tx.auditLog.create({ data: auditData(user, action, resource) });
}

function patientResponse(patient) {
  return {
    id: patient.id,
    patientId: patient.patientNumber,
    name: patient.user.name,
    email: patient.user.email,
    dateOfBirth: patient.dateOfBirth.toISOString().slice(0, 10),
    gender: patient.gender,
    phone: patient.phone,
    address: patient.address,
    emergencyContact: patient.emergencyContact,
    registeredAt: patient.registeredAt.toISOString().slice(0, 10),
    status: patient.status.toLowerCase(),
  };
}

function doctorResponse(doctor) {
  return {
    id: doctor.id,
    name: doctor.user.name,
    email: doctor.user.email,
    profilePhotoUrl: doctor.user.profilePhotoKey ? `/api/files/profile-photos/${encodeURIComponent(doctor.userId)}` : null,
    departmentId: doctor.departmentId,
    department: doctor.department.name,
    specialization: doctor.specialization,
    experience: doctor.experience,
    education: doctor.education,
    about: doctor.about,
    availableDays: doctor.availableDays,
    availableTime: doctor.availableTime,
    slots: doctor.slots,
    status: doctor.status.toLowerCase(),
    avatar: doctor.avatar,
  };
}

const patientInclude = { user: { select: { name: true, email: true } } };
const doctorInclude = {
  user: { select: { name: true, email: true, profilePhotoKey: true } },
  department: { select: { id: true, name: true } },
};

adminRouter.get('/dashboard', async (req, res, next) => {
  try {
    const today = dateInKolkata();
    const [patients, doctors, appointments, pendingReports, requestedRefills, pendingDeliveries] = await Promise.all([
      prisma.patient.count(),
      prisma.doctor.count(),
      prisma.appointment.count({ where: { date: today } }),
      prisma.report.count({ where: { status: { in: ['PROCESSING', 'UPLOADED'] } } }),
      prisma.refillRequest.count({ where: { status: 'REQUESTED' } }),
      prisma.delivery.count({ where: { status: { not: 'DELIVERED' } } }),
    ]);
    return res.status(200).json({ counts: {
      patients,
      doctors,
      appointmentsToday: appointments,
      pendingReports,
      medicineRequests: requestedRefills,
      pendingDeliveries,
    }, date: dateKeyInKolkata() });
  } catch (error) {
    return next(error);
  }
});

adminRouter.get('/patients', async (req, res, next) => {
  try {
    const patients = await prisma.patient.findMany({ include: patientInclude, orderBy: { registeredAt: 'desc' } });
    return res.status(200).json({ patients: patients.map(patientResponse) });
  } catch (error) { return next(error); }
});

adminRouter.get('/patients/:patientId', async (req, res, next) => {
  try {
    const patient = await prisma.patient.findUnique({ where: { id: req.params.patientId }, include: patientInclude });
    if (!patient) throw httpError(404, 'Patient not found');
    return res.status(200).json({ patient: patientResponse(patient) });
  } catch (error) { return next(error); }
});

adminRouter.patch('/patients/:patientId/status', validate(patientStatusSchema), async (req, res, next) => {
  try {
    const patient = await prisma.$transaction(async (tx) => {
      const updated = await tx.patient.update({
        where: { id: req.params.patientId },
        data: { status: req.validated.body.status },
        include: patientInclude,
      });
      await writeAudit(tx, req.auth, `Patient ${req.validated.body.status.toLowerCase()}`, updated.patientNumber);
      return updated;
    });
    return res.status(200).json({ patient: patientResponse(patient) });
  } catch (error) { return next(error); }
});

adminRouter.get('/doctors', async (req, res, next) => {
  try {
    const doctors = await prisma.doctor.findMany({ include: doctorInclude, orderBy: { user: { name: 'asc' } } });
    return res.status(200).json({ doctors: doctors.map(doctorResponse) });
  } catch (error) { return next(error); }
});

adminRouter.post('/doctors', validate(doctorCreateSchema), async (req, res, next) => {
  try {
    const input = req.validated.body;
    const doctorId = `doc-${randomUUID()}`;
    const passwordHash = await bcrypt.hash(input.password, 12);
    const doctor = await prisma.$transaction(async (tx) => {
      const department = await tx.department.findUnique({ where: { id: input.departmentId }, select: { id: true } });
      if (!department) throw httpError(400, 'Department not found');
      await tx.user.create({ data: {
        id: doctorId,
        name: input.name,
        email: input.email,
        passwordHash,
        role: 'DOCTOR',
      } });
      const created = await tx.doctor.create({
        data: {
          id: doctorId,
          userId: doctorId,
          departmentId: input.departmentId,
          specialization: input.specialization,
          experience: input.experience,
          education: input.education,
          about: input.about,
          availableDays: input.availableDays,
          availableTime: input.availableTime,
          slots: input.slots,
          status: 'ACTIVE',
          avatar: input.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
        },
        include: doctorInclude,
      });
      await writeAudit(tx, req.auth, 'Doctor created', doctorId);
      return created;
    });
    return res.status(201).json({ doctor: doctorResponse(doctor) });
  } catch (error) { return next(error); }
});

adminRouter.patch('/doctors/:doctorId/status', validate(doctorStatusSchema), async (req, res, next) => {
  try {
    const doctor = await prisma.$transaction(async (tx) => {
      const updated = await tx.doctor.update({
        where: { id: req.params.doctorId },
        data: { status: req.validated.body.status },
        include: doctorInclude,
      });
      await writeAudit(tx, req.auth, `Doctor ${req.validated.body.status.toLowerCase()}`, updated.id);
      return updated;
    });
    return res.status(200).json({ doctor: doctorResponse(doctor) });
  } catch (error) { return next(error); }
});

adminRouter.patch('/doctors/:doctorId', validate(doctorUpdateSchema), async (req, res, next) => {
  try {
    const doctor = await prisma.$transaction(async (tx) => {
      const updated = await tx.doctor.update({
        where: { id: req.params.doctorId },
        data: req.validated.body,
        include: doctorInclude,
      });
      await writeAudit(tx, req.auth, 'Doctor updated', updated.id);
      return updated;
    });
    return res.status(200).json({ doctor: doctorResponse(doctor) });
  } catch (error) { return next(error); }
});

adminRouter.get('/departments', async (req, res, next) => {
  try {
    const departments = await prisma.department.findMany({
      include: { _count: { select: { doctors: true } } },
      orderBy: { name: 'asc' },
    });
    return res.status(200).json({ departments });
  } catch (error) { return next(error); }
});

adminRouter.post('/departments', validate(departmentSchema), async (req, res, next) => {
  try {
    const department = await prisma.$transaction(async (tx) => {
      const created = await tx.department.create({ data: { id: `dept-${randomUUID()}`, ...req.validated.body } });
      await writeAudit(tx, req.auth, 'Department created', created.id);
      return created;
    });
    return res.status(201).json({ department });
  } catch (error) { return next(error); }
});

adminRouter.patch('/departments/:departmentId', validate(departmentSchema), async (req, res, next) => {
  try {
    const department = await prisma.$transaction(async (tx) => {
      const updated = await tx.department.update({ where: { id: req.params.departmentId }, data: req.validated.body });
      await writeAudit(tx, req.auth, 'Department updated', updated.id);
      return updated;
    });
    return res.status(200).json({ department });
  } catch (error) { return next(error); }
});

adminRouter.delete('/departments/:departmentId', async (req, res, next) => {
  try {
    await prisma.$transaction(async (tx) => {
      const department = await tx.department.delete({ where: { id: req.params.departmentId } });
      await writeAudit(tx, req.auth, 'Department deleted', department.id);
    });
    return res.status(204).end();
  } catch (error) { return next(error); }
});

adminRouter.get('/stock', async (req, res, next) => {
  try {
    const medicines = await prisma.medicineStock.findMany({ orderBy: { name: 'asc' } });
    return res.status(200).json({ medicines: medicines.map((item) => ({ ...item, status: item.status.toLowerCase() })) });
  } catch (error) { return next(error); }
});

adminRouter.post('/stock', validate(stockSchema), async (req, res, next) => {
  try {
    const input = req.validated.body;
    const medicine = await prisma.$transaction(async (tx) => {
      const created = await tx.medicineStock.create({
        data: { id: `med-${randomUUID()}`, ...input, status: stockStatus(input.stock) },
      });
      await writeAudit(tx, req.auth, 'Medicine stock created', created.name);
      return created;
    });
    return res.status(201).json({ medicine: { ...medicine, status: medicine.status.toLowerCase() } });
  } catch (error) { return next(error); }
});

adminRouter.patch('/stock/:medicineId', validate(stockSchema), async (req, res, next) => {
  try {
    const input = req.validated.body;
    const medicine = await prisma.$transaction(async (tx) => {
      const updated = await tx.medicineStock.update({
        where: { id: req.params.medicineId },
        data: { ...input, status: stockStatus(input.stock) },
      });
      await writeAudit(tx, req.auth, 'Medicine stock updated', updated.name);
      return updated;
    });
    return res.status(200).json({ medicine: { ...medicine, status: medicine.status.toLowerCase() } });
  } catch (error) { return next(error); }
});

adminRouter.delete('/stock/:medicineId', async (req, res, next) => {
  try {
    await prisma.$transaction(async (tx) => {
      const medicine = await tx.medicineStock.delete({ where: { id: req.params.medicineId } });
      await writeAudit(tx, req.auth, 'Medicine stock deleted', medicine.name);
    });
    return res.status(204).end();
  } catch (error) { return next(error); }
});

adminRouter.get('/notifications', async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      include: { user: { select: { id: true, name: true, role: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return res.status(200).json({ notifications });
  } catch (error) { return next(error); }
});

adminRouter.post('/notifications', validate(notificationSchema), async (req, res, next) => {
  try {
    const input = req.validated.body;
    const notification = await prisma.$transaction(async (tx) => {
      const users = await tx.user.findMany({
        where: input.userId ? { id: input.userId } : { role: input.role },
        select: { id: true },
      });
      if (!users.length) throw httpError(404, 'Notification recipient not found');
      const created = await tx.notification.createMany({
        data: users.map(({ id: userId }) => ({
          id: `n-${randomUUID()}`,
          userId,
          title: input.title,
          message: input.message,
          type: input.type,
          read: false,
          createdAt: new Date(),
        })),
      });
      await writeAudit(tx, req.auth, 'Notification sent', input.userId ?? `role:${input.role}`);
      return created.count;
    });
    return res.status(201).json({ sent: notification });
  } catch (error) { return next(error); }
});

adminRouter.get('/audit-logs', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 100, 1), 200);
    const logs = await prisma.auditLog.findMany({
      include: { actor: { select: { email: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
    return res.status(200).json({ logs: logs.map((log) => ({
      id: log.id,
      actorId: log.actorId,
      user: log.actorName,
      email: log.actor?.email ?? null,
      role: log.role.toLowerCase(),
      action: log.action,
      resource: log.resource,
      datetime: log.createdAt.toISOString(),
    })) });
  } catch (error) { return next(error); }
});

adminRouter.use(adminCareRouter);