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
import { dateInKolkata, dateKeyInKolkata } from '../utils/date.js';

export const authRouter = Router();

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

function isActive(user) {
  return user.patient?.status !== 'INACTIVE' && user.doctor?.status !== 'INACTIVE';
}

function signSession(userId, role) {
  return jwt.sign({ role }, env.jwtSecret, {
    subject: userId,
    expiresIn: env.jwtTtlSeconds,
  });
}

authRouter.post('/register', registrationRateLimit, validate(registrationSchema), async (req, res, next) => {
  try {
    const { fullName, dob, gender, phone, email, address, password } = req.validated.body;
    const id = `pat-${randomUUID()}`;
    const year = dateKeyInKolkata().slice(0, 4);
    const patientNumber = `MED-P-${year}-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`;
    const passwordHash = await bcrypt.hash(password, 12);
    const registeredAt = dateInKolkata();

    const user = await prisma.$transaction(async (tx) => {
      await tx.user.create({
        data: { id, name: fullName, email, passwordHash, role: 'PATIENT' },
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

    return res.status(201).json({ patientId: patientNumber, user: serializeUser(user) });
  } catch (error) {
    return next(error);
  }
});

authRouter.post('/login', loginRateLimit, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password, role } = req.validated.body;
    const user = await prisma.user.findUnique({
      where: { email },
      select: { ...userProfileSelect, passwordHash: true },
    });

    if (
      !user
      || user.role !== role.toUpperCase()
      || !isActive(user)
      || !(await bcrypt.compare(password, user.passwordHash))
    ) {
      return res.status(401).json({ error: { message: 'Invalid email, password, or role' } });
    }

    setAuthCookie(res, signSession(user.id, user.role));
    return res.status(200).json({ user: serializeUser(user) });
  } catch (error) {
    return next(error);
  }
});

authRouter.post('/logout', (req, res) => {
  clearAuthCookie(res);
  return res.status(200).json({ message: 'Logged out' });
});

authRouter.get('/me', authenticate, (req, res) => {
  return res.status(200).json({ user: serializeUser(req.auth) });
});