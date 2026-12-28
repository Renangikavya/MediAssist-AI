import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createPatientChatReply } from '../services/aiChatService.js';

export const aiRouter = Router();
aiRouter.use(authenticate, requireRole('PATIENT'));

const chatSchema = z.object({
  body: z.object({
    message: z.string().trim().min(1).max(1200),
    history: z.array(z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string().trim().min(1).max(1200),
    })).max(8).default([]),
  }),
});

const requestWindows = new Map();
const LIMIT = 18;
const WINDOW_MS = 5 * 60 * 1000;

function applyUserRateLimit(req, res, next) {
  const now = Date.now();
  const key = req.auth.id;
  const current = requestWindows.get(key);
  if (!current || now - current.startedAt >= WINDOW_MS) {
    requestWindows.set(key, { startedAt: now, count: 1 });
    if (requestWindows.size > 5000) {
      for (const [userId, window] of requestWindows) {
        if (now - window.startedAt >= WINDOW_MS) requestWindows.delete(userId);
      }
    }
    return next();
  }
  if (current.count >= LIMIT) {
    res.set('Retry-After', String(Math.ceil((WINDOW_MS - (now - current.startedAt)) / 1000)));
    return res.status(429).json({ error: { message: 'Please wait a few minutes before sending another message.' } });
  }
  current.count += 1;
  return next();
}

aiRouter.post('/chat', applyUserRateLimit, validate(chatSchema), async (req, res, next) => {
  try {
    const { message, history } = req.validated.body;
    if (!req.auth.patient?.id) {
      return res.status(403).json({ error: { message: 'A patient profile is required to use chat.' } });
    }
    const reply = await createPatientChatReply({
      patientId: req.auth.patient.id,
      message,
      history,
    });
    res.set('Cache-Control', 'no-store');
    return res.status(200).json({ reply });
  } catch (error) {
    return next(error);
  }
});