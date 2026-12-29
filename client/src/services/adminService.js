import api from './api';

export async function fetchAdminPatients() {
  const { data } = await api.get('/admin/patients');
  return data.patients;
}

export async function fetchAdminPatient(patientId) {
  const { data } = await api.get(`/admin/patients/${encodeURIComponent(patientId)}`);
  return data.patient;
}

export async function updateAdminPatientStatus(patientId, status) {
  const { data } = await api.patch(`/admin/patients/${encodeURIComponent(patientId)}/status`, { status: status.toUpperCase() });
  return data.patient;
}

export async function fetchAdminDoctors() {
  const { data } = await api.get('/admin/doctors');
  return data.doctors;
}

export async function updateAdminDoctorStatus(doctorId, status) {
  const { data } = await api.patch(`/admin/doctors/${encodeURIComponent(doctorId)}/status`, { status: status.toUpperCase() });
  return data.doctor;
}

export async function fetchAdminDepartments() {
  const { data } = await api.get('/admin/departments');
  return data.departments;
}

export async function fetchAdminNotifications() {
  const { data } = await api.get('/admin/notifications');
  return data.notifications.map((item) => ({
    ...item,
    role: item.user.role.toLowerCase(),
    date: item.createdAt,
  }));
}

export async function fetchAdminAuditLogs() {
  const { data } = await api.get('/admin/audit-logs');
  return data.logs;
}

export async function createAdminDoctor(payload) {
  const { data } = await api.post('/admin/doctors', payload);
  return data.doctor;
}

export async function updateAdminDoctor(doctorId, payload) {
  const { data } = await api.patch(`/admin/doctors/${encodeURIComponent(doctorId)}`, payload);
  return data.doctor;
}