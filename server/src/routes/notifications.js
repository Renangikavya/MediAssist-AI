import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/appointmentService.js';

export const notificationsRouter = Router();
notificationsRouter.use(authenticate);

const readSchema = z.object({
  body: z.object({ read: z.boolean().optional() }),
});

notificationsRouter.get('/', async (req, res, next) => {
  try {
    const notifications = await listNotificationsForUser(req.auth.id);
    return res.status(200).json({ notifications });
  } catch (error) {
    return next(error);
  }
});

notificationsRouter.patch('/read-all', async (req, res, next) => {
  try {
    await markAllNotificationsRead(req.auth.id);
    return res.status(200).json({ success: true });
  } catch (error) {
    return next(error);
  }
});

notificationsRouter.patch('/:notificationId/read', validate(readSchema), async (req, res, next) => {
  try {
    const notification = await markNotificationRead({
      id: req.params.notificationId,
      userId: req.auth.id,
      read: req.validated.body.read ?? true,
    });
    return res.status(200).json({ notification });
  } catch (error) {
    return next(error);
  }
});
