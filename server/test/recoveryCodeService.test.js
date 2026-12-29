import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import {
  generateRecoveryCode,
  hashRecoveryCode,
  verifyRecoveryCode,
  createPasswordResetService,
  INVALID_CREDENTIALS_MESSAGE,
} from '../src/services/passwordResetService.js';

test('generateRecoveryCode produces high-entropy URL-safe uppercase codes', () => {
  const codeA = generateRecoveryCode();
  const codeB = generateRecoveryCode();
  assert.notEqual(codeA, codeB);
  assert.match(codeA, /^[A-Z0-9_-]{22}$/);
  assert.match(codeB, /^[A-Z0-9_-]{22}$/);
});

test('hashRecoveryCode and verifyRecoveryCode work with bcrypt', async () => {
  const code = generateRecoveryCode();
  const hash = await hashRecoveryCode(code, 4);
  assert.notEqual(hash, code);
  assert.equal(await verifyRecoveryCode(code, hash), true);
  assert.equal(await verifyRecoveryCode('WRONGCODE', hash), false);
});

test('resetPassword hashes new password, increments tokenVersion without recovery code', async () => {
  const users = [
    {
      id: 'u-1',
      email: 'patient@example.test',
      role: 'PATIENT',
      passwordHash: await bcrypt.hash('OldPassword123!', 4),
      tokenVersion: 0,
      patient: { status: 'ACTIVE' },
      doctor: null,
    },
    {
      id: 'u-inactive',
      email: 'inactive@example.test',
      role: 'PATIENT',
      passwordHash: await bcrypt.hash('OldPassword123!', 4),
      tokenVersion: 0,
      patient: { status: 'INACTIVE' },
      doctor: null,
    },
    {
      id: 'u-admin',
      email: 'admin@example.test',
      role: 'ADMIN',
      passwordHash: await bcrypt.hash('OldPassword123!', 4),
      tokenVersion: 0,
      patient: null,
      doctor: null,
    },
  ];

  const prisma = {
    user: {
      async findUnique({ where }) {
        if (where.email) {
          for (const user of users) {
            if (user.email === where.email) return user;
          }
        }
        if (where.id) {
          return users.find((u) => u.id === where.id) ?? null;
        }
        return null;
      },
      async update({ where, data }) {
        const user = users.find((u) => u.id === where.id);
        if (!user) throw new Error('User not found');
        if (data.passwordHash !== undefined) user.passwordHash = data.passwordHash;
        if (data.tokenVersion?.increment) {
          user.tokenVersion = (user.tokenVersion ?? 0) + data.tokenVersion.increment;
        }
        return user;
      },
    },
    async $transaction(fn) {
      return fn(this);
    },
  };

  const service = createPasswordResetService({
    prisma,
    bcryptRounds: 10,
  });

  // Wrong email returns generic error
  await assert.rejects(
    () => service.resetPassword({ email: 'unknown@example.test', password: 'NewPassword123!' }),
    (error) => error.status === 400 && error.message === INVALID_CREDENTIALS_MESSAGE,
  );

  // Inactive user returns generic error
  await assert.rejects(
    () => service.resetPassword({ email: 'inactive@example.test', password: 'NewPassword123!' }),
    (error) => error.status === 400 && error.message === INVALID_CREDENTIALS_MESSAGE,
  );

  // Admin account reset is never allowed
  await assert.rejects(
    () => service.resetPassword({ email: 'admin@example.test', password: 'NewPassword123!' }),
    (error) => error.status === 400 && error.message === 'Contact hospital management',
  );

  // Valid reset works
  const result = await service.resetPassword({
    email: 'patient@example.test',
    password: 'NewPassword123!',
  });

  assert.equal(result.message, 'Password has been reset successfully. Please sign in with your new password.');

  const user = users.find((u) => u.id === 'u-1');
  assert.equal(user.tokenVersion, 1);
  assert.equal(await bcrypt.compare('NewPassword123!', user.passwordHash), true);
  assert.equal(await bcrypt.compare('OldPassword123!', user.passwordHash), false);
});

test('resetPassword case-insensitive email matching', async () => {
  const user = {
    id: 'u-1',
    email: 'patient@example.test',
    role: 'PATIENT',
    passwordHash: await bcrypt.hash('OldPassword123!', 4),
    tokenVersion: 0,
    patient: { status: 'ACTIVE' },
    doctor: null,
  };

  const prisma = {
    user: {
      async findUnique({ where }) {
        if (where.email?.toLowerCase() === user.email) return user;
        return null;
      },
      async update({ where, data }) {
        if (where.id === user.id) {
          if (data.passwordHash !== undefined) user.passwordHash = data.passwordHash;
          if (data.tokenVersion?.increment) user.tokenVersion += data.tokenVersion.increment;
          return user;
        }
        throw new Error('User not found');
      },
    },
    async $transaction(fn) {
      return fn(this);
    },
  };

  const service = createPasswordResetService({ prisma, bcryptRounds: 4 });

  const result = await service.resetPassword({
    email: '  PATIENT@EXAMPLE.TEST  ',
    password: 'NewPassword123!',
  });

  assert.ok(result);
  assert.equal(user.tokenVersion, 1);
});
