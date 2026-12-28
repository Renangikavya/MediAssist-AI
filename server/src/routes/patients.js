import { Router } from 'express';
import { authenticate, requirePatientOwnership, requireRole } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { getCareSummaryForPatient } from '../services/careService.js';

export const patientRouter = Router();

patientRouter.get(
  '/:patientId',
  authenticate,
  requireRole('PATIENT', 'DOCTOR', 'ADMIN'),
  requirePatientOwnership(),
  async (req, res, next) => {
    try {
      const patient = await prisma.patient.findUnique({
        where: { id: req.params.patientId },
        include: { user: { select: { name: true, email: true } } },
      });

      if (!patient) return res.status(404).json({ error: { message: 'Patient not found' } });
      const care = await getCareSummaryForPatient(patient.id);
      return res.status(200).json({ patient: { ...patient, ...care } });
    } catch (error) {
      return next(error);
    }
  },
);