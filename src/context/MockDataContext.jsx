import { createContext, useContext, useMemo, useState, useCallback } from 'react';
import { reports as initialReports } from '../data/reports';
import { deliveries as initialDeliveries } from '../data/deliveries';
import { appointments as initialAppointments } from '../data/appointments';
import { notifications as initialNotifications } from '../data/notifications';
import { doctorAvailability as initialAvailability } from '../data/doctorAvailability';
import {
  approveAppointment,
  rejectAppointment,
  cancelAppointment,
  rescheduleAppointment,
} from '../services/appointmentService';
import { patients } from '../data/patients';
import { doctors } from '../data/doctors';

const MockDataContext = createContext(null);

export function MockDataProvider({ children }) {
  const [reports, setReports] = useState(initialReports);
  const [deliveries, setDeliveries] = useState(initialDeliveries);
  const [appointments, setAppointments] = useState(initialAppointments);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [doctorAvailability, setDoctorAvailability] = useState(initialAvailability);

  const addNotifications = useCallback((items) => {
    setNotifications((prev) => [...items, ...prev]);
  }, []);

  const addAppointment = useCallback((appointment) => {
    setAppointments((prev) => [...prev, appointment]);
  }, []);

  const updateAppointment = useCallback((id, patch) => {
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }, []);

  const replaceAppointment = useCallback((id, next) => {
    setAppointments((prev) => prev.map((a) => (a.id === id ? next : a)));
  }, []);

  const approveAppointmentById = useCallback(
    (id) => {
      const apt = appointments.find((a) => a.id === id);
      if (!apt) return null;
      const patient = patients.find((p) => p.id === apt.patientId);
      const doctor = doctors.find((d) => d.id === apt.doctorId);
      const result = approveAppointment(apt, patient, doctor, appointments);
      if (!result.ok) return { ok: false, error: result.error };
      replaceAppointment(id, result.appointment);
      addNotifications(result.notifications);
      return { ok: true, appointment: result.appointment };
    },
    [appointments, replaceAppointment, addNotifications],
  );

  const rejectAppointmentById = useCallback(
    (id, reason) => {
      const apt = appointments.find((a) => a.id === id);
      if (!apt) return null;
      const patient = patients.find((p) => p.id === apt.patientId);
      const doctor = doctors.find((d) => d.id === apt.doctorId);
      const { appointment, notifications: notes } = rejectAppointment(apt, patient, doctor, reason);
      replaceAppointment(id, appointment);
      addNotifications(notes);
      return appointment;
    },
    [appointments, replaceAppointment, addNotifications],
  );

  const cancelAppointmentById = useCallback(
    (id, cancelledBy = 'patient') => {
      const apt = appointments.find((a) => a.id === id);
      if (!apt) return null;
      const patient = patients.find((p) => p.id === apt.patientId);
      const doctor = doctors.find((d) => d.id === apt.doctorId);
      const { appointment, notifications: notes } = cancelAppointment(apt, patient, doctor, cancelledBy);
      replaceAppointment(id, appointment);
      addNotifications(notes);
      return appointment;
    },
    [appointments, replaceAppointment, addNotifications],
  );

  const rescheduleAppointmentById = useCallback(
    (id, newDate, newTime) => {
      const apt = appointments.find((a) => a.id === id);
      if (!apt) return { ok: false, error: 'Appointment not found' };
      const patient = patients.find((p) => p.id === apt.patientId);
      const doctor = doctors.find((d) => d.id === apt.doctorId);
      const result = rescheduleAppointment({
        appointment: apt,
        newDate,
        newTime,
        appointments,
        patient,
        doctor,
      });
      if (!result.ok) return result;
      replaceAppointment(id, result.appointment);
      addNotifications(result.notifications);
      return result;
    },
    [appointments, replaceAppointment, addNotifications],
  );

  const updateDoctorAvailability = useCallback((doctorId, patch) => {
    setDoctorAvailability((prev) => ({
      ...prev,
      [doctorId]: { ...prev[doctorId], ...patch },
    }));
  }, []);

  const value = useMemo(
    () => ({
      reports,
      setReports,
      updateReport: (id, patch) => setReports((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r))),
      deliveries,
      setDeliveries,
      updateDelivery: (id, patch) => setDeliveries((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d))),
      appointments,
      setAppointments,
      addAppointment,
      updateAppointment,
      replaceAppointment,
      approveAppointmentById,
      rejectAppointmentById,
      cancelAppointmentById,
      rescheduleAppointmentById,
      notifications,
      setNotifications,
      addNotifications,
      doctorAvailability,
      setDoctorAvailability,
      updateDoctorAvailability,
    }),
    [
      reports,
      deliveries,
      appointments,
      notifications,
      doctorAvailability,
      addAppointment,
      updateAppointment,
      replaceAppointment,
      approveAppointmentById,
      rejectAppointmentById,
      cancelAppointmentById,
      rescheduleAppointmentById,
      addNotifications,
      updateDoctorAvailability,
    ],
  );

  return <MockDataContext.Provider value={value}>{children}</MockDataContext.Provider>;
}

export function useMockData() {
  const ctx = useContext(MockDataContext);
  if (!ctx) throw new Error('useMockData must be used within MockDataProvider');
  return ctx;
}
