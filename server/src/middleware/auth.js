import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { AUTH_COOKIE_NAME } from '../auth/cookies.js';
import { userProfileSelect } from '../auth/userSelect.js';

function sendUnauthorized(res) {
  return res.status(401).json({ error: { message: 'Authentication required' } });
}

export async function authenticate(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) return sendUnauthorized(res);

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      return sendUnauthorized(res);
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { ...userProfileSelect, tokenVersion: true },
    });

    if (!user || user.role !== payload.role) return sendUnauthorized(res);
    const tokenVersion = typeof payload.tv === 'number' ? payload.tv : 0;
    if (tokenVersion !== user.tokenVersion) return sendUnauthorized(res);
    if (user.patient?.status === 'INACTIVE' || user.doctor?.status === 'INACTIVE') {
      return sendUnauthorized(res);
    }

    const { tokenVersion: _tokenVersion, ...safeUser } = user;
    req.auth = safeUser;
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.NotBeforeError) {
      return sendUnauthorized(res);
    }
    return next(error);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth) return sendUnauthorized(res);
    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({ error: { message: 'You do not have permission to access this resource' } });
    }
    return next();
  };
}

export function requirePatientOwnership(paramName = 'patientId') {
  return async (req, res, next) => {
    if (!req.auth) return sendUnauthorized(res);

    const patientId = req.params[paramName];
    if (req.auth.role === 'ADMIN') return next();
    if (req.auth.role === 'PATIENT' && req.auth.patient?.id === patientId) return next();

    if (req.auth.role === 'DOCTOR' && req.auth.doctor) {
      try {
        const access = await prisma.patient.findFirst({
          where: {
            id: patientId,
            OR: [
              { appointments: { some: { doctorId: req.auth.doctor.id } } },
              { medicalRecords: { some: { doctorId: req.auth.doctor.id } } },
              { prescriptions: { some: { doctorId: req.auth.doctor.id } } },
              { reports: { some: { doctorId: req.auth.doctor.id } } },
            ],
          },
          select: { id: true },
        });

        if (access) return next();
      } catch (error) {
        return next(error);
      }
    }

    // Return the same response for missing and out-of-scope patient IDs.
    return res.status(404).json({ error: { message: 'Patient not found' } });
  };
}