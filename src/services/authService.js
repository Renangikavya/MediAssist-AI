import { patients, demoAccounts } from '../data/patients';
import { doctorUsers } from '../data/doctorUsers';

const ADMIN_USER = {
  id: 'admin-1',
  email: 'admin@mediassist.ai',
  password: 'demo123',
  name: 'Admin User',
  role: 'admin',
};

export async function login({ email, password, role }) {
  await delay(400);
  const normalized = email.trim().toLowerCase();

  if (role === 'patient') {
    const patient = patients.find((p) => p.email.toLowerCase() === normalized && p.password === password);
    if (!patient) throw new Error('Invalid patient credentials.');
    return { role: 'patient', user: { ...patient, role: 'patient' } };
  }

  if (role === 'doctor') {
    const doc = doctorUsers.find((d) => d.email.toLowerCase() === normalized && d.password === password);
    if (!doc) throw new Error('Invalid doctor credentials.');
    return { role: 'doctor', user: { ...doc, role: 'doctor' } };
  }

  if (role === 'admin') {
    if (normalized === ADMIN_USER.email && password === ADMIN_USER.password) {
      return { role: 'admin', user: { ...ADMIN_USER } };
    }
    throw new Error('Invalid admin credentials.');
  }

  throw new Error('Please select a role.');
}

export async function registerPatient(form) {
  await delay(600);
  const idNum = String(Math.floor(Math.random() * 9000) + 1000).padStart(4, '0');
  return {
    patientId: `MED-P-2026-${idNum}`,
    ...form,
  };
}

export { demoAccounts };

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
