import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { setAuthCookie, clearAuthCookie } from '../auth/cookies.js';
import { serializeUser } from '../auth/serializeUser.js';
import { userProfileSelect } from '../auth/userSelect.js';
import { env } from '../config/env.js';
import { authenticate } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { validate } from '../middleware/validate.js';
import { createPasswordResetService, generateRecoveryCode, hashRecoveryCode } from '../services/passwordResetService.js';
import { dateInKolkata, dateKeyInKolkata } from '../utils/date.js';

const defaultPasswordResetService = createPasswordResetService({
  prisma,
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email().transform((value) => value.toLowerCase()),
    password: z.string().min(1),
    role: z.enum(['patient', 'doctor', 'admin']),
  }),
});

const registrationSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
    }, 'Enter a valid date of birth'),
    gender: z.enum(['Male', 'Female', 'Other']),
    phone: z.string().trim().min(7).max(30),
    email: z.string().trim().email().transform((value) => value.toLowerCase()),
    address: z.string().trim().min(5).max(500),
    password: z.string().min(8).max(72),
  }),
});

const resetPasswordSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Enter a valid email address').max(254).transform((value) => value.toLowerCase()),
    password: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password must be 72 characters or fewer'),
    confirmPassword: z.string().optional(),
  }).superRefine((body, ctx) => {
    if (body.confirmPassword !== undefined && body.confirmPassword !== body.password) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Passwords do not match',
      });
    }
  }),
});

const generateRecoveryCodeSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
  }),
});

function isActive(user) {
  return user.patient?.status !== 'INACTIVE' && user.doctor?.status !== 'INACTIVE';
}

function signSession(userId, role, tokenVersion = 0) {
  return jwt.sign({ role, tv: tokenVersion }, env.jwtSecret, {
    subject: userId,
    expiresIn: env.jwtTtlSeconds,
  });
}

export function createAuthRouter({
  passwordResetService = defaultPasswordResetService,
  forgotPasswordRateLimitOptions = {},
  resetPasswordRateLimitOptions = {},
} = {}) {
  const router = Router();

  const loginRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: { error: { message: 'Too many login attempts. Please try again later.' } },
  });
  const registrationRateLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { message: 'Too many registration attempts. Please try again later.' } },
  });
  const resetPasswordRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { message: 'Too many password reset attempts. Please try again later.' } },
    ...resetPasswordRateLimitOptions,
  });
  const generateRecoveryCodeRateLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 3,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { message: 'Too many recovery code generation attempts. Please try again later.' } },
  });

  router.post('/register', registrationRateLimit, validate(registrationSchema), async (req, res, next) => {
    try {
      const { fullName, dob, gender, phone, email, address, password } = req.validated.body;
      const id = `pat-${randomUUID()}`;
      const year = dateKeyInKolkata().slice(0, 4);
      const patientNumber = `MED-P-${year}-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`;
      const passwordHash = await bcrypt.hash(password, 12);
      const registeredAt = dateInKolkata();
      const recoveryCode = generateRecoveryCode();
      const recoveryCodeHash = await hashRecoveryCode(recoveryCode, 12);

      const user = await prisma.$transaction(async (tx) => {
        await tx.user.create({
          data: { id, name: fullName, email, passwordHash, recoveryCodeHash, role: 'PATIENT' },
        });

        await tx.patient.create({
          data: {
            id,
            userId: id,
            patientNumber,
            dateOfBirth: new Date(`${dob}T00:00:00.000Z`),
            gender,
            phone,
            address,
            registeredAt,
            status: 'ACTIVE',
          },
        });

        return tx.user.findUnique({ where: { id }, select: userProfileSelect });
      });

      return res.status(201).json({ patientId: patientNumber, user: serializeUser(user), recoveryCode });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/login', loginRateLimit, validate(loginSchema), async (req, res, next) => {
    try {
      const { email, password, role } = req.validated.body;
      const user = await prisma.user.findUnique({
        where: { email },
        select: { ...userProfileSelect, passwordHash: true, tokenVersion: true },
      });

      if (
        !user
        || user.role !== role.toUpperCase()
        || !isActive(user)
        || !(await bcrypt.compare(password, user.passwordHash))
      ) {
        return res.status(401).json({ error: { message: 'Invalid email, password, or role' } });
      }

      setAuthCookie(res, signSession(user.id, user.role, user.tokenVersion));
      return res.status(200).json({ user: serializeUser(user) });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/reset-password', resetPasswordRateLimit, validate(resetPasswordSchema), async (req, res, next) => {
    try {
      const { email, password } = req.validated.body;

      if (env.nodeEnv !== 'development' || !env.enableDemoReset) {
        return res.status(403).json({ error: { message: 'Contact hospital management' } });
      }

      const clientIp = req.ip || req.socket.remoteAddress || req.headers['x-forwarded-for'] || '';
      const isLocalhost = ['127.0.0.1', '::1', 'localhost', '::ffff:127.0.0.1', '127.0.0.1'].some((ip) => String(clientIp).includes(ip));
      if (!isLocalhost) {
        return res.status(403).json({ error: { message: 'Contact hospital management' } });
      }

      const result = await passwordResetService.resetPassword({ email, password });
      clearAuthCookie(res);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  });

  router.post('/generate-recovery-code', generateRecoveryCodeRateLimit, authenticate, validate(generateRecoveryCodeSchema), async (req, res, next) => {
    try {
      const { currentPassword } = req.validated.body;
      const userId = req.auth.id;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { passwordHash: true },
      });

      if (!user) {
        return res.status(404).json({ error: { message: 'User not found' } });
      }

      const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ error: { message: 'Invalid current password' } });
      }

      const newRecoveryCode = generateRecoveryCode();
      const newRecoveryCodeHash = await hashRecoveryCode(newRecoveryCode, 12);

      await prisma.user.update({
        where: { id: userId },
        data: { recoveryCodeHash: newRecoveryCodeHash },
      });

      return res.status(200).json({ recoveryCode: newRecoveryCode });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/logout', (req, res) => {
    clearAuthCookie(res);
    return res.status(200).json({ message: 'Logged out' });
  });

  router.get('/me', authenticate, (req, res) => {
    return res.status(200).json({ user: serializeUser(req.auth) });
  });

  return router;
}

export const authRouter = createAuthRouter();
