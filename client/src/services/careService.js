import api from './api';

export async function fetchMedicalRecords() {
  const { data } = await api.get('/medical-records');
  return data.records;
}

export async function fetchPrescriptions() {
  const { data } = await api.get('/prescriptions');
  return data.prescriptions;
}

export async function fetchDoseSchedules() {
  const { data } = await api.get('/dose-schedules');
  return data.schedules;
}

export async function fetchReports() {
  const { data } = await api.get('/reports');
  return data.reports;
}

export async function fetchDeliveries() {
  const { data } = await api.get('/deliveries');
  return data.deliveries;
}

export async function fetchMedicineStock() {
  const { data } = await api.get('/medicine-stock');
  return data.medicines;
}

export async function fetchRefills() {
  const { data } = await api.get('/refills');
  return data.refills;
}

export async function fetchAdminDashboard() {
  const { data } = await api.get('/admin/dashboard');
  return data.counts;
}

export async function uploadReportFile(id, file) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post(`/files/reports/${encodeURIComponent(id)}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  });
  return data.report;
}

export async function downloadReportFile(id, fileName) {
  const { data } = await api.get(`/files/reports/${encodeURIComponent(id)}`, { responseType: 'blob' });
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName || `report-${id}`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function uploadProfilePhoto(userId, file) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post(`/files/profile-photos/${encodeURIComponent(userId)}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });
  return data.photoUrl;
}

export async function updateDoseScheduleStatus(id, status) {
  const { data } = await api.patch(`/dose-schedules/${encodeURIComponent(id)}/status`, { status: status.toUpperCase() });
  return data.schedule;
}

export async function requestPrescriptionRefill(prescriptionId, prescriptionMedicineId) {
  const { data } = await api.post(`/prescriptions/${encodeURIComponent(prescriptionId)}/refills`, {
    ...(prescriptionMedicineId ? { prescriptionMedicineId } : {}),
  });
  return data.refills;
}

export async function requestReportDelivery(reportId) {
  const { data } = await api.post(`/reports/${encodeURIComponent(reportId)}/delivery`);
  return data.delivery;
}

export async function createMedicalRecord(patientId, payload) {
  const { data } = await api.post(`/patients/${encodeURIComponent(patientId)}/medical-records`, payload);
  return data.record;
}

export async function createFollowUp(patientId, payload) {
  const { data } = await api.post(`/patients/${encodeURIComponent(patientId)}/follow-ups`, payload);
  return data.record;
}

export async function createPrescription(patientId, payload) {
  const { data } = await api.post(`/patients/${encodeURIComponent(patientId)}/prescriptions`, payload);
  return data.prescription;
}

export async function createDiagnosticReport(patientId, payload) {
  const { data } = await api.post(`/patients/${encodeURIComponent(patientId)}/reports`, payload);
  return data.report;
}

export async function completePrescription(id) {
  const { data } = await api.post(`/prescriptions/${encodeURIComponent(id)}/complete`);
  return data.prescription;
}

export async function transitionReportStatus(id, status, fileName) {
  const { data } = await api.patch(`/admin/reports/${encodeURIComponent(id)}/status`, {
    status: status.toUpperCase(),
    ...(fileName ? { fileName } : {}),
  });
  return data.report;
}

export async function transitionRefillStatus(id, status, rejectionReason) {
  const { data } = await api.patch(`/admin/refills/${encodeURIComponent(id)}/status`, {
    status: status.toUpperCase(),
    ...(rejectionReason ? { rejectionReason } : {}),
  });
  return data;
}

export async function advanceDeliveryStatus(id) {
  const { data } = await api.post(`/admin/deliveries/${encodeURIComponent(id)}/advance`);
  return data.delivery;
}

export function careErrorMessage(error, fallback = 'Request failed') {
  return error.response?.data?.error?.message || error.message || fallback;
}
