import api from './api';

export async function fetchAppointments() {
  const { data } = await api.get('/appointments');
  return data.appointments;
}

export async function fetchAvailableSlots(doctorId, date) {
  const { data } = await api.get('/appointments/slots', { params: { doctorId, date } });
  return data;
}

export async function createAppointment(form) {
  const { data } = await api.post('/appointments', form);
  return data;
}

export async function approveAppointment(id) {
  const { data } = await api.post(`/appointments/${encodeURIComponent(id)}/approve`);
  return data;
}

export async function rejectAppointment(id, rejectionReason) {
  const { data } = await api.post(`/appointments/${encodeURIComponent(id)}/reject`, { rejectionReason });
  return data;
}

export async function cancelAppointment(id) {
  const { data } = await api.post(`/appointments/${encodeURIComponent(id)}/cancel`);
  return data;
}

export async function rescheduleAppointment(id, date, time) {
  const { data } = await api.patch(`/appointments/${encodeURIComponent(id)}/reschedule`, { date, time });
  return data;
}

export async function fetchNotifications() {
  const { data } = await api.get('/notifications');
  return data.notifications;
}

export async function markNotificationRead(id) {
  const { data } = await api.patch(`/notifications/${encodeURIComponent(id)}/read`, { read: true });
  return data.notification;
}

export async function markAllNotificationsRead() {
  await api.patch('/notifications/read-all');
}

export function apiErrorMessage(error, fallback) {
  return error.response?.data?.error?.message || error.message || fallback;
}
