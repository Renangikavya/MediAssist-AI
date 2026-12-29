import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import {
  bootstrapDemoStaff,
  checkPasswordStrength,
  validateBootstrapEnv,
} from '../scripts/bootstrapDemoStaff.js';

const STRONG_ADMIN_PW = 'Kx9#pQ2!vL7@mN4$zR';
const STRONG_DOCTOR_PW = 'Wt6&cB3*hJ8^yF5%nG';

test('checkPasswordStrength enforces length, bcrypt limit, character classes, and rejects demo words', () => {
  assert.equal(checkPasswordStrength(undefined), 'must be provided');
  assert.match(checkPasswordStrength('Short1!'), /at least 16/);
  assert.match(checkPasswordStrength(`${'A1!a'.repeat(19)}`), /72 bytes/);
  assert.match(checkPasswordStrength('alllowercase123456!'), /uppercase, lowercase, number, and symbol/);
  assert.match(checkPasswordStrength('Demo123!StrongPass99'), /common or demo words/);
  assert.match(checkPasswordStrength('MediAssist!987654321'), /common or demo words/);
  assert.equal(checkPasswordStrength(STRONG_ADMIN_PW), null);
});

test('validateBootstrapEnv requires strong distinct passwords and valid email', () => {
  assert.throws(
    () => validateBootstrapEnv({}),
    (error) => error.code === 'INVALID_BOOTSTRAP_ENV'
      && /BOOTSTRAP_ADMIN_PASSWORD/.test(error.message)
      && /BOOTSTRAP_DOCTOR_PASSWORD/.test(error.message),
  );

  assert.throws(
    () => validateBootstrapEnv({
      BOOTSTRAP_ADMIN_EMAIL: 'not-an-email',
      BOOTSTRAP_ADMIN_PASSWORD: STRONG_ADMIN_PW,
      BOOTSTRAP_DOCTOR_PASSWORD: STRONG_ADMIN_PW,
    }),
    (error) => error.code === 'INVALID_BOOTSTRAP_ENV'
      && /BOOTSTRAP_ADMIN_EMAIL/.test(error.message)
      && /must be different/.test(error.message),
  );

  const valid = validateBootstrapEnv({
    BOOTSTRAP_ADMIN_EMAIL: '  Admin@Example.ORG ',
    BOOTSTRAP_ADMIN_NAME: 'Portfolio Admin',
    BOOTSTRAP_ADMIN_PASSWORD: STRONG_ADMIN_PW,
    BOOTSTRAP_DOCTOR_PASSWORD: STRONG_DOCTOR_PW,
  });
  assert.equal(valid.adminEmail, 'admin@example.org');
  assert.equal(valid.adminName, 'Portfolio Admin');
  assert.equal(valid.adminPassword, STRONG_ADMIN_PW);
  assert.equal(valid.doctorPassword, STRONG_DOCTOR_PW);
});

test('bootstrapDemoStaff creates admin and demo doctors once with bcrypt hashes and skips existing users', async () => {
  const departments = new Map();
  const users = new Map();
  const doctors = new Map();
  const availabilities = new Map();
  let userUpdates = 0;

  const tx = {
    department: {
      findFirst: async ({ where }) => {
        for (const dept of departments.values()) {
          if (where.OR) {
            if (where.OR.some((clause) => (clause.id && dept.id === clause.id) || (clause.slug && dept.slug === clause.slug))) {
              return { id: dept.id };
            }
          } else if (where.id && dept.id === where.id) {
            return { id: dept.id };
          }
        }
        return null;
      },
      create: async ({ data }) => {
        departments.set(data.id, data);
        return data;
      },
    },
    user: {
      findFirst: async ({ where }) => {
        for (const user of users.values()) {
          if (where.OR.some((clause) => (clause.id && user.id === clause.id) || (clause.email && user.email === clause.email))) {
            return { id: user.id };
          }
        }
        return null;
      },
      create: async ({ data }) => {
        users.set(data.id, data);
        return data;
      },
      update: async () => {
        userUpdates += 1;
        throw new Error('bootstrapDemoStaff must never overwrite existing users');
      },
      upsert: async () => {
        userUpdates += 1;
        throw new Error('bootstrapDemoStaff must never upsert existing users');
      },
    },
    doctor: {
      create: async ({ data }) => {
        doctors.set(data.id, data);
        return data;
      },
    },
    doctorAvailability: {
      create: async ({ data }) => {
        availabilities.set(data.id, data);
        return data;
      },
    },
  };

  const prisma = {
    $transaction: async (callback) => callback(tx),
  };

  const envVars = {
    BOOTSTRAP_ADMIN_EMAIL: 'portfolio-admin@example.test',
    BOOTSTRAP_ADMIN_NAME: 'Portfolio Admin',
    BOOTSTRAP_ADMIN_PASSWORD: STRONG_ADMIN_PW,
    BOOTSTRAP_DOCTOR_PASSWORD: STRONG_DOCTOR_PW,
  };

  const firstRun = await bootstrapDemoStaff({ prisma, envVars });
  assert.equal(firstRun.adminCreated, true);
  assert.equal(firstRun.adminSkipped, false);
  assert.equal(firstRun.departmentsCreated, 8);
  assert.equal(firstRun.doctorsCreated.length, 5);
  assert.equal(firstRun.doctorsSkipped.length, 0);
  assert.equal(doctors.size, 5);
  assert.ok(availabilities.size > 0);
  assert.equal(userUpdates, 0);

  const adminUser = users.get('admin');
  assert.equal(adminUser.role, 'ADMIN');
  assert.equal(adminUser.email, 'portfolio-admin@example.test');
  assert.notEqual(adminUser.passwordHash, STRONG_ADMIN_PW);
  assert.equal(await bcrypt.compare(STRONG_ADMIN_PW, adminUser.passwordHash), true);

  const doc1 = users.get('doc-1');
  assert.equal(doc1.role, 'DOCTOR');
  assert.equal(await bcrypt.compare(STRONG_DOCTOR_PW, doc1.passwordHash), true);

  // Second run must be a no-op and must never overwrite existing passwords.
  const secondRun = await bootstrapDemoStaff({
    prisma,
    envVars: {
      ...envVars,
      BOOTSTRAP_ADMIN_PASSWORD: 'Pq8!tR4@xN2#kL9$mV',
      BOOTSTRAP_DOCTOR_PASSWORD: 'Jh5^wC7&bM3*dS6%qZ',
    },
  });
  assert.equal(secondRun.adminCreated, false);
  assert.equal(secondRun.adminSkipped, true);
  assert.equal(secondRun.departmentsCreated, 0);
  assert.equal(secondRun.doctorsCreated.length, 0);
  assert.equal(secondRun.doctorsSkipped.length, 5);
  assert.equal(userUpdates, 0);
  assert.equal(await bcrypt.compare(STRONG_ADMIN_PW, users.get('admin').passwordHash), true);
});
