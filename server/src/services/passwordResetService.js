import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';

export const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or credentials';

function isUserActive(user) {
  return user.patient?.status !== 'INACTIVE' && user.doctor?.status !== 'INACTIVE';
}

function createBadRequestError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export function generateRecoveryCode() {
  const bytes = randomBytes(16);
  const code = bytes.toString('base64url').toUpperCase();
  return code;
}

export async function hashRecoveryCode(code, bcryptRounds = 12) {
  return bcrypt.hash(code, bcryptRounds);
}

export async function verifyRecoveryCode(code, hash) {
  return bcrypt.compare(code, hash);
}

export function createPasswordResetService({
  prisma,
  now = () => new Date(),
  bcryptRounds = 12,
  logger = console,
}) {
  async function resetPassword({ email, password }) {
    const normalizedEmail = String(email).trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        email: true,
        role: true,
        passwordHash: true,
        tokenVersion: true,
        patient: { select: { status: true } },
        doctor: { select: { status: true } },
      },
    });

    if (!user || !isUserActive(user)) {
      throw createBadRequestError(INVALID_CREDENTIALS_MESSAGE);
    }

    if (user.role === 'ADMIN') {
      throw createBadRequestError('Contact hospital management');
    }

    const newPasswordHash = await bcrypt.hash(password, bcryptRounds);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash: newPasswordHash,
          tokenVersion: { increment: 1 },
        },
      });
    });

    return {
      message: 'Password has been reset successfully. Please sign in with your new password.',
    };
  }

  return {
    resetPassword,
  };
}
