import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { validate } from '../middleware/validate.js';

export const catalogRouter = Router();

const doctorQuerySchema = z.object({
  query: z.object({
    departmentId: z.string().trim().min(1).max(200).optional(),
  }),
});

catalogRouter.get('/departments', async (req, res, next) => {
  try {
    const departments = await prisma.department.findMany({
      select: { id: true, name: true, slug: true, icon: true, description: true },
      orderBy: { name: 'asc' },
    });
    return res.status(200).json({ departments });
  } catch (error) {
    return next(error);
  }
});

catalogRouter.get('/doctors', validate(doctorQuerySchema), async (req, res, next) => {
  try {
    const doctors = await prisma.doctor.findMany({
      where: {
        status: 'ACTIVE',
        ...(req.validated.query.departmentId ? { departmentId: req.validated.query.departmentId } : {}),
      },
      select: {
        id: true,
        specialization: true,
        experience: true,
        education: true,
        about: true,
        availableDays: true,
        availableTime: true,
        slots: true,
        avatar: true,
        department: { select: { id: true, name: true } },
        user: { select: { name: true, profilePhotoKey: true } },
      },
      orderBy: { user: { name: 'asc' } },
    });
    return res.status(200).json({ doctors: doctors.map((doctor) => ({
      id: doctor.id,
      name: doctor.user.name,
      departmentId: doctor.department.id,
      department: doctor.department.name,
      specialization: doctor.specialization,
      experience: doctor.experience,
      education: doctor.education,
      about: doctor.about,
      availableDays: doctor.availableDays,
      availableTime: doctor.availableTime,
      slots: doctor.slots,
      status: 'active',
      avatar: doctor.avatar,
      profilePhotoUrl: doctor.user.profilePhotoKey
        ? `/api/files/profile-photos/${encodeURIComponent(doctor.id)}`
        : null,
    })) });
  } catch (error) {
    return next(error);
  }
});
