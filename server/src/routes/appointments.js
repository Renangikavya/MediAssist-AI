import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  approveAppointment,
  bookAppointment,
  cancelAppointment,
  getAvailableSlots,
  listAppointmentsForUser,
  rejectAppointment,
  rescheduleAppointment,
} from '../services/appointmentService.js';

export const appointmentsRouter = Router();

const dateSchema = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};

const slotQueryValidator = z.object({
  query: z.object({
    doctorId: z.string().min(1),
    date: z.string().refine(dateSchema, 'Enter a valid date'),
  }),
});

const createAppointmentValidator = z.object({
  body: z.object({
    doctorId: z.string().min(1),
    departmentId: z.string().optional(),
    date: z.string().refine(dateSchema, 'Enter a valid date'),
    time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Time must use HH:mm format'),
    appointmentType: z.enum(['NORMAL', 'SPECIAL']),
    reason: z.string().max(1000).optional(),
  }),
});

const rejectAppointmentValidator = z.object({
  body: z.object({
    rejectionReason: z.string().max(1000).optional(),
  }),
});

const rescheduleAppointmentValidator = z.object({
  body: z.object({
    date: z.string().refine(dateSchema, 'Enter a valid date'),
    time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Time must use HH:mm format'),
  }),
});

appointmentsRouter.get('/slots', authenticate, requireRole('PATIENT', 'ADMIN'), validate(slotQueryValidator), async (req, res, next) => {
  try {
    const slots = await getAvailableSlots(req.validated.query.doctorId, req.validated.query.date);
    return res.status(200).json(slots);
  } catch (error) {
    return next(error);
  }
});

appointmentsRouter.get('/', authenticate, requireRole('PATIENT', 'DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const appointments = await listAppointmentsForUser(req.auth);
    return res.status(200).json({ appointments });
  } catch (error) {
    return next(error);
  }
});

appointmentsRouter.post('/', authenticate, requireRole('PATIENT'), validate(createAppointmentValidator), async (req, res, next) => {
  try {
    const result = await bookAppointment({ user: req.auth, input: req.validated.body });
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
});

appointmentsRouter.post('/:appointmentId/approve', authenticate, requireRole('DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const result = await approveAppointment({ id: req.params.appointmentId, user: req.auth });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
});

appointmentsRouter.post('/:appointmentId/reject', authenticate, requireRole('DOCTOR', 'ADMIN'), validate(rejectAppointmentValidator), async (req, res, next) => {
  try {
    const result = await rejectAppointment({
      id: req.params.appointmentId,
      user: req.auth,
      rejectionReason: req.validated.body.rejectionReason,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
});

appointmentsRouter.post('/:appointmentId/cancel', authenticate, requireRole('PATIENT', 'ADMIN'), async (req, res, next) => {
  try {
    const result = await cancelAppointment({ id: req.params.appointmentId, user: req.auth });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
});

appointmentsRouter.patch('/:appointmentId/reschedule', authenticate, requireRole('PATIENT', 'ADMIN'), validate(rescheduleAppointmentValidator), async (req, res, next) => {
  try {
    const result = await rescheduleAppointment({
      id: req.params.appointmentId,
      user: req.auth,
      date: req.validated.body.date,
      time: req.validated.body.time,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
});
