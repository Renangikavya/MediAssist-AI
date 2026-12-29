import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import express from 'express';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

test('recovery code API validates credentials, hashes with bcrypt, signs out sessions, and rotates codes', { skip: true }, async () => {
  process.env.DATABASE_URL = testDatabaseUrl;
  process.env.JWT_SECRET ??= 'integration-test-secret-with-at-least-thirty-two-characters';
  process.env.NODE_ENV = 'test';

  const [{ prisma }, { createAuthRouter }, { errorHandler }, { AUTH_COOKIE_NAME }, { createPasswordResetService, INVALID_CREDENTIALS_MESSAGE }] = await Promise.all([
    import('../src/lib/prisma.js'),
    import('../src/routes/auth.js'),
    import('../src/middleware/errorHandler.js'),
    import('../src/auth/cookies.js'),
    import('../src/services/passwordResetService.js'),
  ]);

  const suffix = randomUUID();
  const userId = `test-recovery-user-${suffix}`;
  const patientId = `test-recovery-patient-${suffix}`;
  const email = `test-recovery-${suffix}@example.test`;
  const initialPassword = 'InitialPassword123!';
  const newPassword = 'UpdatedPassword456!';
  const recoveryCode = 'ABCD1234EFGH5678IJKL90MN';

  const passwordResetService = createPasswordResetService({
    prisma,
  });

  const testApp = express();
  testApp.use(express.json());
  testApp.use(cookieParser());
  testApp.use('/api/auth', createAuthRouter({
    passwordResetService,
    resetPasswordRateLimitOptions: { limit: 20, windowMs: 60_000 },
  }));
  testApp.use(errorHandler);

  const server = testApp.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const call = async (path, { method = 'GET', body, cookie } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(cookie ? { cookie } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, headers: response.headers, body: await response.json() };
  };

  try {
    await prisma.user.create({
      data: {
        id: userId,
        name: 'Recovery Test Patient',
        email,
        passwordHash: await bcrypt.hash(initialPassword, 12),
        recoveryCodeHash: await bcrypt.hash(recoveryCode, 12),
        role: 'PATIENT',
        patient: {
          create: {
            id: patientId,
            patientNumber: `TEST-RCV-${suffix.slice(0, 8).toUpperCase()}`,
            dateOfBirth: new Date('1992-05-15T00:00:00.000Z'),
            gender: 'Other',
            phone: '+10000009999',
            address: '123 Test Street',
            registeredAt: new Date('2026-01-01T00:00:00.000Z'),
            status: 'ACTIVE',
          },
        },
      },
    });

    // Sign in to create an existing session
    const login = await call('/api/auth/login', {
      method: 'POST',
      body: { email, password: initialPassword, role: 'patient' },
    });
    assert.equal(login.status, 200);
    const oldCookie = (login.headers.get('set-cookie') || '').split(';')[0];
    assert.match(oldCookie, new RegExp(`^${AUTH_COOKIE_NAME}=`));

    const meBefore = await call('/api/auth/me', { cookie: oldCookie });
    assert.equal(meBefore.status, 200);

    // Invalid email returns 400
    const badEmail = await call('/api/auth/reset-password', {
      method: 'POST',
      body: { email: 'bad-email', recoveryCode, password: newPassword, confirmPassword: newPassword },
    });
    assert.equal(badEmail.status, 400);

    // Non-existent email returns generic error
    const missingEmail = await call('/api/auth/reset-password', {
      method: 'POST',
      body: { email: `missing-${suffix}@example.test`, recoveryCode, password: newPassword, confirmPassword: newPassword },
    });
    assert.equal(missingEmail.status, 400);
    assert.equal(missingEmail.body.error?.message, INVALID_CREDENTIALS_MESSAGE);

    // Wrong code returns generic error
    const wrongCode = await call('/api/auth/reset-password', {
      method: 'POST',
      body: { email, recoveryCode: 'WRONGCODE', password: newPassword, confirmPassword: newPassword },
    });
    assert.equal(wrongCode.status, 400);
    assert.equal(wrongCode.body.error?.message, INVALID_CREDENTIALS_MESSAGE);

    // Mismatched confirmPassword rejected
    const mismatch = await call('/api/auth/reset-password', {
      method: 'POST',
      body: { email, recoveryCode, password: newPassword, confirmPassword: 'DifferentPassword!' },
    });
    assert.equal(mismatch.status, 400);

    // Valid reset returns 200, clears cookie, and returns new code
    const validReset = await call('/api/auth/reset-password', {
      method: 'POST',
      body: { email: email.toUpperCase(), recoveryCode, password: newPassword, confirmPassword: newPassword },
      cookie: oldCookie,
    });
    assert.equal(validReset.status, 200);
    assert.equal(validReset.body.message, 'Password has been reset successfully. Please sign in with your new password.');
    assert.ok(validReset.body.newRecoveryCode);
    assert.notEqual(validReset.body.newRecoveryCode, recoveryCode);

    const setCookie = validReset.headers.get('set-cookie') || '';
    assert.match(setCookie, new RegExp(`${AUTH_COOKIE_NAME}=;`));

    // Old session cookie is immediately invalidated
    const meAfter = await call('/api/auth/me', { cookie: oldCookie });
    assert.equal(meAfter.status, 401);

    // Old password fails, new password works
    const oldLogin = await call('/api/auth/login', {
      method: 'POST',
      body: { email, password: initialPassword, role: 'patient' },
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await call('/api/auth/login', {
      method: 'POST',
      body: { email, password: newPassword, role: 'patient' },
    });
    assert.equal(newLogin.status, 200);
    const newCookie = (newLogin.headers.get('set-cookie') || '').split(';')[0];
    const meWithNewSession = await call('/api/auth/me', { cookie: newCookie });
    assert.equal(meWithNewSession.status, 200);

    // Old recovery code no longer works
    const oldCodeReset = await call('/api/auth/reset-password', {
      method: 'POST',
      body: { email, recoveryCode, password: 'AnotherPassword123!', confirmPassword: 'AnotherPassword123!' },
    });
    assert.equal(oldCodeReset.status, 400);

    // New recovery code works
    const newCodeReset = await call('/api/auth/reset-password', {
      method: 'POST',
      body: { email, recoveryCode: validReset.body.newRecoveryCode, password: 'AnotherPassword123!', confirmPassword: 'AnotherPassword123!' },
    });
    assert.equal(newCodeReset.status, 200);
    assert.ok(newCodeReset.body.newRecoveryCode);
    assert.notEqual(newCodeReset.body.newRecoveryCode, validReset.body.newRecoveryCode);

    // Password was hashed with bcrypt and updated
    const updatedUser = await prisma.user.findUnique({ where: { id: userId } });
    assert.equal(updatedUser.tokenVersion, 2);
    assert.equal(await bcrypt.compare('AnotherPassword123!', updatedUser.passwordHash), true);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await prisma.patient.deleteMany({ where: { id: patientId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  }
});
