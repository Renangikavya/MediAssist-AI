import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const ADMIN_USER_ID = 'admin';
const MIN_PASSWORD_LENGTH = 16;
const MAX_PASSWORD_BYTES = 72; // bcrypt silently truncates inputs longer than 72 bytes.

const WEAK_SUBSTRINGS = ['demo123', 'password', 'changeme', 'admin123', 'mediassist', 'qwerty', '123456'];

// Fake portfolio demo catalog (kept self-contained inside server/ so it works with rootDir: server).
const DEMO_DEPARTMENTS = [
  { id: 'dept-cardio', name: 'Cardiology', slug: 'cardiology', icon: 'Heart', description: 'Advanced heart care, diagnostics, and preventive cardiology for all ages.' },
  { id: 'dept-neuro', name: 'Neurology', slug: 'neurology', icon: 'Brain', description: 'Treatment for neurological disorders, stroke care, and brain health.' },
  { id: 'dept-ortho', name: 'Orthopedics', slug: 'orthopedics', icon: 'Bone', description: 'Bone, joint, and sports injury care with rehabilitation support.' },
  { id: 'dept-derma', name: 'Dermatology', slug: 'dermatology', icon: 'Sparkles', description: 'Skin, hair, and cosmetic dermatology with modern therapies.' },
  { id: 'dept-gm', name: 'General Medicine', slug: 'general-medicine', icon: 'Stethoscope', description: 'Primary care, chronic disease management, and wellness checkups.' },
  { id: 'dept-pedia', name: 'Pediatrics', slug: 'pediatrics', icon: 'Baby', description: 'Compassionate care for infants, children, and adolescents.' },
  { id: 'dept-ent', name: 'ENT', slug: 'ent', icon: 'AudioLines', description: 'Ear, nose, and throat conditions with surgical expertise.' },
  { id: 'dept-ophth', name: 'Ophthalmology', slug: 'ophthalmology', icon: 'Eye', description: 'Vision care, cataract surgery, and retinal treatments.' },
];

const DEMO_DOCTORS = [
  {
    id: 'doc-1',
    name: 'Dr. Priya Sharma',
    email: 'priya.sharma@mediassist.ai',
    departmentId: 'dept-cardio',
    specialization: 'Interventional Cardiology',
    experience: '14 years',
    education: 'MD Cardiology, AIIMS Delhi; Fellowship in Interventional Cardiology',
    about: 'Dr. Sharma specializes in minimally invasive cardiac procedures and preventive heart health programs.',
    availableDays: ['Mon', 'Wed', 'Fri'],
    availableTime: '9:00 AM – 1:00 PM',
    slots: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30'],
    avatar: 'PS',
    durationMinutes: 30,
    schedule: {
      Mon: { start: '09:00', end: '13:00' },
      Wed: { start: '09:00', end: '13:00' },
      Fri: { start: '09:00', end: '13:00' },
    },
  },
  {
    id: 'doc-2',
    name: 'Dr. Arun Kumar',
    email: 'arun.kumar@mediassist.ai',
    departmentId: 'dept-gm',
    specialization: 'Internal Medicine',
    experience: '11 years',
    education: 'MD Internal Medicine, CMC Vellore',
    about: 'Focused on holistic primary care and chronic disease management for adults.',
    availableDays: ['Tue', 'Thu', 'Sat'],
    availableTime: '10:00 AM – 2:00 PM',
    slots: ['10:00', '10:30', '11:00', '11:30', '12:00'],
    avatar: 'AK',
    durationMinutes: 30,
    schedule: {
      Tue: { start: '10:00', end: '14:00' },
      Thu: { start: '10:00', end: '14:00' },
      Sat: { start: '10:00', end: '13:00' },
    },
  },
  {
    id: 'doc-3',
    name: 'Dr. Meera Nair',
    email: 'meera.nair@mediassist.ai',
    departmentId: 'dept-neuro',
    specialization: 'Clinical Neurology',
    experience: '16 years',
    education: 'DM Neurology, NIMHANS Bangalore',
    about: 'Expert in headache disorders, epilepsy, and neuro-rehabilitation planning.',
    availableDays: ['Mon', 'Tue', 'Thu'],
    availableTime: '2:00 PM – 6:00 PM',
    slots: ['14:00', '14:30', '15:00', '15:30', '16:00'],
    avatar: 'MN',
    durationMinutes: 30,
    schedule: {
      Mon: { start: '14:00', end: '18:00' },
      Tue: { start: '14:00', end: '18:00' },
      Thu: { start: '14:00', end: '18:00' },
    },
  },
  {
    id: 'doc-4',
    name: 'Dr. Vikram Singh',
    email: 'vikram.singh@mediassist.ai',
    departmentId: 'dept-ortho',
    specialization: 'Joint Replacement',
    experience: '12 years',
    education: 'MS Orthopedics, PGIMER Chandigarh',
    about: 'Specializes in knee and hip replacements and sports injury recovery.',
    availableDays: ['Wed', 'Fri', 'Sat'],
    availableTime: '9:00 AM – 12:00 PM',
    slots: ['09:00', '09:30', '10:00', '10:30'],
    avatar: 'VS',
    durationMinutes: 30,
    schedule: {
      Wed: { start: '09:00', end: '12:00' },
      Fri: { start: '09:00', end: '12:00' },
      Sat: { start: '09:00', end: '12:00' },
    },
  },
  {
    id: 'doc-5',
    name: 'Dr. Ananya Reddy',
    email: 'ananya.reddy@mediassist.ai',
    departmentId: 'dept-pedia',
    specialization: 'Pediatric Care',
    experience: '9 years',
    education: 'MD Pediatrics, Osmania Medical College',
    about: 'Gentle, family-centered pediatric care including vaccinations and growth monitoring.',
    availableDays: ['Mon', 'Wed', 'Sat'],
    availableTime: '11:00 AM – 3:00 PM',
    slots: ['11:00', '11:30', '12:00', '12:30', '13:00'],
    avatar: 'AR',
    durationMinutes: 30,
    schedule: {
      Mon: { start: '11:00', end: '15:00' },
      Wed: { start: '11:00', end: '15:00' },
      Sat: { start: '11:00', end: '15:00' },
    },
  },
];

export function checkPasswordStrength(password) {
  if (typeof password !== 'string') return 'must be provided';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `must be at least ${MIN_PASSWORD_LENGTH} characters long`;
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    return `must be at most ${MAX_PASSWORD_BYTES} bytes (bcrypt limit)`;
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return 'must include uppercase, lowercase, number, and symbol characters';
  }
  const lowered = password.toLowerCase();
  if (WEAK_SUBSTRINGS.some((weak) => lowered.includes(weak))) {
    return 'must not contain common or demo words';
  }
  return null;
}

export function validateBootstrapEnv(envVars = process.env) {
  const emailSchema = z.string().trim().email().transform((value) => value.toLowerCase());
  const errors = [];

  const adminEmailRaw = envVars.BOOTSTRAP_ADMIN_EMAIL || 'admin@mediassist.ai';
  const adminEmailResult = emailSchema.safeParse(adminEmailRaw);
  if (!adminEmailResult.success) {
    errors.push('BOOTSTRAP_ADMIN_EMAIL must be a valid email address');
  }

  const adminName = (envVars.BOOTSTRAP_ADMIN_NAME || 'Demo Admin').trim();
  if (adminName.length < 2 || adminName.length > 120) {
    errors.push('BOOTSTRAP_ADMIN_NAME must be between 2 and 120 characters');
  }

  const adminPassword = envVars.BOOTSTRAP_ADMIN_PASSWORD;
  const adminStrengthError = checkPasswordStrength(adminPassword);
  if (adminStrengthError) {
    errors.push(`BOOTSTRAP_ADMIN_PASSWORD ${adminStrengthError}`);
  }

  const doctorPassword = envVars.BOOTSTRAP_DOCTOR_PASSWORD;
  const doctorStrengthError = checkPasswordStrength(doctorPassword);
  if (doctorStrengthError) {
    errors.push(`BOOTSTRAP_DOCTOR_PASSWORD ${doctorStrengthError}`);
  }

  if (adminPassword && doctorPassword && adminPassword === doctorPassword) {
    errors.push('BOOTSTRAP_DOCTOR_PASSWORD must be different from BOOTSTRAP_ADMIN_PASSWORD');
  }

  if (errors.length > 0) {
    const error = new Error(`Invalid bootstrap environment:\n- ${errors.join('\n- ')}`);
    error.code = 'INVALID_BOOTSTRAP_ENV';
    throw error;
  }

  return {
    adminEmail: adminEmailResult.data,
    adminName,
    adminPassword,
    doctorPassword,
  };
}

export async function bootstrapDemoStaff({ prisma, envVars = process.env }) {
  const config = validateBootstrapEnv(envVars);
  const adminPasswordHash = await bcrypt.hash(config.adminPassword, 12);
  const doctorPasswordHash = await bcrypt.hash(config.doctorPassword, 12);

  const summary = {
    departmentsCreated: 0,
    adminCreated: false,
    adminSkipped: false,
    doctorsCreated: [],
    doctorsSkipped: [],
  };

  await prisma.$transaction(async (tx) => {
    for (const department of DEMO_DEPARTMENTS) {
      const existingDept = await tx.department.findFirst({
        where: { OR: [{ id: department.id }, { slug: department.slug }] },
        select: { id: true },
      });
      if (!existingDept) {
        await tx.department.create({ data: department });
        summary.departmentsCreated += 1;
      }
    }

    const existingAdmin = await tx.user.findFirst({
      where: { OR: [{ id: ADMIN_USER_ID }, { email: config.adminEmail }] },
      select: { id: true },
    });
    if (existingAdmin) {
      summary.adminSkipped = true;
    } else {
      await tx.user.create({
        data: {
          id: ADMIN_USER_ID,
          name: config.adminName,
          email: config.adminEmail,
          passwordHash: adminPasswordHash,
          role: 'ADMIN',
        },
      });
      summary.adminCreated = true;
    }

    for (const doctor of DEMO_DOCTORS) {
      const existingUser = await tx.user.findFirst({
        where: { OR: [{ id: doctor.id }, { email: doctor.email }] },
        select: { id: true },
      });
      if (existingUser) {
        summary.doctorsSkipped.push(doctor.email);
        continue;
      }

      const dept = await tx.department.findFirst({
        where: { id: doctor.departmentId },
        select: { id: true },
      });
      if (!dept) {
        throw new Error(`Department ${doctor.departmentId} is missing for ${doctor.name}`);
      }

      await tx.user.create({
        data: {
          id: doctor.id,
          name: doctor.name,
          email: doctor.email,
          passwordHash: doctorPasswordHash,
          role: 'DOCTOR',
        },
      });

      await tx.doctor.create({
        data: {
          id: doctor.id,
          userId: doctor.id,
          departmentId: doctor.departmentId,
          specialization: doctor.specialization,
          experience: doctor.experience,
          education: doctor.education,
          about: doctor.about,
          availableDays: doctor.availableDays,
          availableTime: doctor.availableTime,
          slots: doctor.slots,
          status: 'ACTIVE',
          avatar: doctor.avatar,
        },
      });

      for (const [weekday, block] of Object.entries(doctor.schedule)) {
        await tx.doctorAvailability.create({
          data: {
            id: `${doctor.id}-${weekday.toLowerCase()}`,
            doctorId: doctor.id,
            weekday,
            startTime: block.start,
            endTime: block.end,
            durationMinutes: doctor.durationMinutes,
          },
        });
      }

      summary.doctorsCreated.push(doctor.email);
    }
  }, { maxWait: 10_000, timeout: 30_000 });

  return summary;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be set before running bootstrap:demo-staff.');
  }
  const prisma = new PrismaClient();
  try {
    const summary = await bootstrapDemoStaff({ prisma, envVars: process.env });
    console.log(`Departments created: ${summary.departmentsCreated}`);
    console.log(`Admin account: ${summary.adminCreated ? 'created' : 'already exists (skipped, password unchanged)'}`);
    console.log(`Demo doctors created: ${summary.doctorsCreated.length}`);
    for (const email of summary.doctorsCreated) console.log(`  + ${email}`);
    console.log(`Demo doctors skipped (already exist): ${summary.doctorsSkipped.length}`);
    console.log('Passwords were read from environment variables, bcrypt-hashed, and never printed.');
  } finally {
    await prisma.$disconnect();
  }
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  main().catch((error) => {
    console.error('Demo staff bootstrap failed:', error.message);
    process.exitCode = 1;
  });
}
