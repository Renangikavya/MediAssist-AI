import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { advanceDelivery, transitionRefill, transitionReport } from '../services/careService.js';

export const adminCareRouter = Router();
const reportTransitionSchema = z.object({
  body: z.object({
    status: z.enum(['VERIFIED', 'AVAILABLE']),
  }),
});

const refillTransitionSchema = z.object({
  body: z.object({
    status: z.enum(['APPROVED', 'REJECTED']),
    rejectionReason: z.string().trim().max(1000).optional(),
  }),
});

adminCareRouter.patch('/reports/:reportId/status', validate(reportTransitionSchema), async (req, res, next) => {
  try {
    const report = await transitionReport({
      user: req.auth,
      reportId: req.params.reportId,
      status: req.validated.body.status,
      fileName: req.validated.body.fileName,
    });
    return res.status(200).json({ report });
  } catch (error) {
    return next(error);
  }
});

adminCareRouter.patch('/refills/:refillId/status', validate(refillTransitionSchema), async (req, res, next) => {
  try {
    const result = await transitionRefill({
      user: req.auth,
      refillId: req.params.refillId,
      status: req.validated.body.status,
      rejectionReason: req.validated.body.rejectionReason,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
});

adminCareRouter.post('/deliveries/:deliveryId/advance', async (req, res, next) => {
  try {
    const delivery = await advanceDelivery({ user: req.auth, deliveryId: req.params.deliveryId });
    return res.status(200).json({ delivery });
  } catch (error) {
    return next(error);
  }
});
