import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requirePatientOwnership, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { dateKeyInKolkata } from '../utils/date.js';
import {
  completePrescription,
  createMedicalRecord,
  createPrescription,
  createReport,
  createRefillRequests,
  createReportDelivery,
  getCareSummaryForPatient,
  listDeliveries,
  listDoseSchedules,
  listMedicalRecords,
  listMedicineStock,
  listPrescriptions,
  listRefillRequests,
  listReports,
  updateDoseStatus,
} from '../services/careService.js';

export const careRouter = Router();
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}, 'Enter a valid date');

const recordSchema = z.object({
  body: z.object({
    date: dateString.optional(),
    followUpDate: dateString.optional(),
    items: z.array(z.string().trim().min(1).max(100)).min(1).max(20),
    notes: z.string().trim().min(1).max(5000),
  }),
});

const followUpSchema = z.object({
  body: z.object({
    date: dateString.refine((value) => value >= dateKeyInKolkata(), 'Follow-up date must be today or later'),
    notes: z.string().trim().max(2000).optional(),
  }),
});

const prescriptionSchema = z.object({
  body: z.object({
    medicines: z.array(z.object({
      name: z.string().trim().min(1).max(160),
      dosage: z.string().trim().min(1).max(100),
      frequency: z.string().trim().min(1).max(100),
      timing: z.string().trim().min(1).max(200),
      duration: z.string().trim().min(1).max(100),
      instructions: z.string().trim().max(500).optional(),
      refillEligible: z.boolean().default(false),
      hospitalIssued: z.boolean().default(true),
    })).min(1).max(20),
  }),
});

const doseStatusSchema = z.object({
  body: z.object({ status: z.enum(['TAKEN', 'SKIPPED']) }),
});

const refillSchema = z.object({
  body: z.object({ prescriptionMedicineId: z.string().min(1).optional() }).default({}),
});

const reportSchema = z.object({
  body: z.object({
    type: z.string().trim().min(2).max(120),
    summary: z.string().trim().min(1).max(5000),
    date: dateString.optional(),
  }),
});

async function runList(res, next, method, user, key) {
  try {
    const items = await method(user);
    return res.status(200).json({ [key]: items });
  } catch (error) {
    return next(error);
  }
}

careRouter.get('/medical-records', authenticate, requireRole('PATIENT', 'DOCTOR', 'ADMIN'), (req, res, next) =>
  runList(res, next, listMedicalRecords, req.auth, 'records'));
careRouter.get('/prescriptions', authenticate, requireRole('PATIENT', 'DOCTOR', 'ADMIN'), (req, res, next) =>
  runList(res, next, listPrescriptions, req.auth, 'prescriptions'));
careRouter.get('/dose-schedules', authenticate, requireRole('PATIENT'), (req, res, next) =>
  runList(res, next, listDoseSchedules, req.auth, 'schedules'));
careRouter.get('/reports', authenticate, requireRole('PATIENT', 'DOCTOR', 'ADMIN'), (req, res, next) =>
  runList(res, next, listReports, req.auth, 'reports'));
careRouter.get('/deliveries', authenticate, requireRole('PATIENT', 'ADMIN'), (req, res, next) =>
  runList(res, next, listDeliveries, req.auth, 'deliveries'));
careRouter.get('/medicine-stock', authenticate, requireRole('PATIENT', 'DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    return res.status(200).json({ medicines: await listMedicineStock() });
  } catch (error) {
    return next(error);
  }
});
careRouter.get('/refills', authenticate, requireRole('PATIENT', 'ADMIN'), (req, res, next) =>
  runList(res, next, listRefillRequests, req.auth, 'refills'));

careRouter.post('/patients/:patientId/medical-records', authenticate, requireRole('DOCTOR'), requirePatientOwnership(), validate(recordSchema), async (req, res, next) => {
  try {
    const record = await createMedicalRecord({ user: req.auth, patientId: req.params.patientId, input: req.validated.body });
    return res.status(201).json({ record });
  } catch (error) {
    return next(error);
  }
});

careRouter.post('/patients/:patientId/follow-ups', authenticate, requireRole('DOCTOR'), requirePatientOwnership(), validate(followUpSchema), async (req, res, next) => {
  try {
    const record = await createMedicalRecord({
      user: req.auth,
      patientId: req.params.patientId,
      input: {
        date: dateKeyInKolkata(),
        followUpDate: req.validated.body.date,
        items: ['Follow-up'],
        notes: req.validated.body.notes || `Follow-up planned for ${req.validated.body.date}.`,
      },
    });
    return res.status(201).json({ record });
  } catch (error) {
    return next(error);
  }
});

careRouter.post('/patients/:patientId/prescriptions', authenticate, requireRole('DOCTOR'), requirePatientOwnership(), validate(prescriptionSchema), async (req, res, next) => {
  try {
    const prescription = await createPrescription({ user: req.auth, patientId: req.params.patientId, input: req.validated.body });
    return res.status(201).json({ prescription });
  } catch (error) {
    return next(error);
  }
});

careRouter.post('/patients/:patientId/reports', authenticate, requireRole('DOCTOR'), requirePatientOwnership(), validate(reportSchema), async (req, res, next) => {
  try {
    const report = await createReport({ user: req.auth, patientId: req.params.patientId, input: req.validated.body });
    return res.status(201).json({ report });
  } catch (error) {
    return next(error);
  }
});

careRouter.post('/prescriptions/:prescriptionId/refills', authenticate, requireRole('PATIENT'), validate(refillSchema), async (req, res, next) => {
  try {
    const refills = await createRefillRequests({
      user: req.auth,
      prescriptionId: req.params.prescriptionId,
      prescriptionMedicineId: req.validated.body.prescriptionMedicineId,
    });
    return res.status(201).json({ refills });
  } catch (error) {
    return next(error);
  }
});

careRouter.patch('/dose-schedules/:scheduleId/status', authenticate, requireRole('PATIENT'), validate(doseStatusSchema), async (req, res, next) => {
  try {
    const schedule = await updateDoseStatus({
      user: req.auth,
      scheduleId: req.params.scheduleId,
      status: req.validated.body.status,
    });
    return res.status(200).json({ schedule });
  } catch (error) {
    return next(error);
  }
});

careRouter.post('/reports/:reportId/delivery', authenticate, requireRole('PATIENT', 'ADMIN'), async (req, res, next) => {
  try {
    const delivery = await createReportDelivery({ user: req.auth, reportId: req.params.reportId });
    return res.status(201).json({ delivery });
  } catch (error) {
    return next(error);
  }
});

careRouter.post('/prescriptions/:prescriptionId/complete', authenticate, requireRole('DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const prescription = await completePrescription({ user: req.auth, prescriptionId: req.params.prescriptionId });
    return res.status(200).json({ prescription });
  } catch (error) {
    return next(error);
  }
});
