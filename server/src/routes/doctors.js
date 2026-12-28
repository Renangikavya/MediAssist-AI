import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';

export const doctorRouter = Router();

doctorRouter.get('/me/patients', authenticate, requireRole('DOCTOR'), async (req, res, next) => {
  try {
    const doctorId = req.auth.doctor?.id;
    if (!doctorId) {
      return res.status(403).json({ error: { message: 'Doctor profile required' } });
    }

    const patients = await prisma.patient.findMany({
      where: {
        OR: [
          { appointments: { some: { doctorId } } },
          { medicalRecords: { some: { doctorId } } },
          { prescriptions: { some: { doctorId } } },
          { reports: { some: { doctorId } } },
        ],
      },
      select: {
        id: true,
        patientNumber: true,
        dateOfBirth: true,
        gender: true,
        phone: true,
        status: true,
        user: { select: { name: true, email: true } },
      },
      orderBy: { patientNumber: 'asc' },
    });

    return res.status(200).json({ patients });
  } catch (error) {
    return next(error);
  }
});