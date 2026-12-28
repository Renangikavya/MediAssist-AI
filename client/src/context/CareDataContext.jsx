import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import {
  apiErrorMessage,
  approveAppointment,
  cancelAppointment,
  createAppointment,
  fetchAppointments,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  rejectAppointment,
  rescheduleAppointment,
} from '../services/appointmentService';
import {
  advanceDeliveryStatus,
  careErrorMessage,
  fetchDeliveries,
  fetchAdminDashboard,
  fetchDoseSchedules,
  fetchMedicalRecords,
  fetchMedicineStock,
  fetchPrescriptions,
  fetchRefills,
  fetchReports,
  requestReportDelivery,
  transitionRefillStatus,
  transitionReportStatus,
  uploadReportFile,
  updateDoseScheduleStatus,
} from '../services/careService';

const CareDataContext = createContext(null);

export function CareDataProvider({ children }) {
  const [reports, setReports] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [doseSchedules, setDoseSchedules] = useState([]);
  const [medicineStock, setMedicineStock] = useState([]);
  const [refills, setRefills] = useState([]);
  const [adminDashboardCounts, setAdminDashboardCounts] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState('');
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState('');
  const [careLoading, setCareLoading] = useState(true);
  const [careError, setCareError] = useState('');
  const { user, role, loading: authLoading } = useAuth();

  const refreshCareData = useCallback(async () => {
    const apiRole = role?.toUpperCase();
    const tasks = [
      fetchReports().then(setReports),
      fetchMedicineStock().then(setMedicineStock),
    ];
    if (apiRole === 'PATIENT' || apiRole === 'DOCTOR') {
      tasks.push(fetchMedicalRecords().then(setMedicalRecords));
      tasks.push(fetchPrescriptions().then(setPrescriptions));
    }
    if (apiRole === 'PATIENT') {
      tasks.push(fetchDoseSchedules().then(setDoseSchedules));
      tasks.push(fetchDeliveries().then(setDeliveries));
      tasks.push(fetchRefills().then(setRefills));
    }
    if (apiRole === 'ADMIN') {
      tasks.push(fetchDeliveries().then(setDeliveries));
      tasks.push(fetchRefills().then(setRefills));
      tasks.push(fetchAdminDashboard().then(setAdminDashboardCounts));
    }

    setCareLoading(true);
    const results = await Promise.allSettled(tasks);
    const failure = results.find((result) => result.status === 'rejected');
    setCareError(failure ? careErrorMessage(failure.reason, 'Unable to load care records.') : '');
    setCareLoading(false);
    return !failure;
  }, [role]);

  const refreshAppointments = useCallback(async () => {
    setAppointmentsLoading(true);
    try {
      setAppointments(await fetchAppointments());
      setAppointmentsError('');
      return true;
    } catch (error) {
      setAppointmentsError(apiErrorMessage(error, 'Unable to load appointments.'));
      return false;
    } finally {
      setAppointmentsLoading(false);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    try {
      setNotifications(await fetchNotifications());
      setNotificationsError('');
      return true;
    } catch (error) {
      setNotificationsError(apiErrorMessage(error, 'Unable to load notifications.'));
      return false;
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  const refreshRemoteData = useCallback(async () => {
    const [appointmentsLoaded, notificationsLoaded] = await Promise.all([
      refreshAppointments(),
      refreshNotifications(),
    ]);
    return { appointmentsLoaded, notificationsLoaded };
  }, [refreshAppointments, refreshNotifications]);

  useEffect(() => {
    let active = true;
    if (authLoading) return () => { active = false; };

    if (!user) {
      setAppointments([]);
      setNotifications([]);
      setReports([]);
      setDeliveries([]);
      setMedicalRecords([]);
      setPrescriptions([]);
      setDoseSchedules([]);
      setMedicineStock([]);
      setRefills([]);
      setAdminDashboardCounts(null);
      setAppointmentsError('');
      setNotificationsError('');
      setCareError('');
      setAppointmentsLoading(false);
      setNotificationsLoading(false);
      setCareLoading(false);
      return () => { active = false; };
    }

    setAppointments([]);
    setNotifications([]);
    setReports([]);
    setDeliveries([]);
    setMedicalRecords([]);
    setPrescriptions([]);
    setDoseSchedules([]);
    setMedicineStock([]);
    setRefills([]);
    setAdminDashboardCounts(null);
    setAppointmentsError('');
    setNotificationsError('');
    setCareError('');
    setAppointmentsLoading(true);
    setNotificationsLoading(true);
    setCareLoading(true);

    Promise.all([refreshRemoteData(), refreshCareData()]).finally(() => {
      if (active) {
        setAppointmentsLoading(false);
        setNotificationsLoading(false);
        setCareLoading(false);
      }
    });

    return () => { active = false; };
  }, [authLoading, user?.id, role, refreshRemoteData, refreshCareData]);

  const runAppointmentAction = useCallback(async (action, fallback) => {
    try {
      const result = await action();
      if (result.appointment) {
        setAppointments((previous) => {
          const exists = previous.some((item) => item.id === result.appointment.id);
          return exists
            ? previous.map((item) => (item.id === result.appointment.id ? result.appointment : item))
            : [result.appointment, ...previous];
        });
      }
      await refreshRemoteData();
      return { ok: true, ...result };
    } catch (error) {
      return { ok: false, error: apiErrorMessage(error, fallback) };
    }
  }, [refreshRemoteData]);

  const bookAppointment = useCallback(
    (form) => runAppointmentAction(() => createAppointment(form), 'Unable to book the appointment'),
    [runAppointmentAction],
  );
  const approveAppointmentById = useCallback(
    (id) => runAppointmentAction(() => approveAppointment(id), 'Unable to approve the appointment'),
    [runAppointmentAction],
  );
  const rejectAppointmentById = useCallback(
    (id, reason) => runAppointmentAction(() => rejectAppointment(id, reason), 'Unable to reject the appointment'),
    [runAppointmentAction],
  );
  const cancelAppointmentById = useCallback(
    (id) => runAppointmentAction(() => cancelAppointment(id), 'Unable to cancel the appointment'),
    [runAppointmentAction],
  );
  const rescheduleAppointmentById = useCallback(
    (id, date, time) => runAppointmentAction(() => rescheduleAppointment(id, date, time), 'Unable to reschedule the appointment'),
    [runAppointmentAction],
  );

  const updateDoseScheduleById = useCallback(async (id, status) => {
    try {
      const updated = await updateDoseScheduleStatus(id, status);
      setDoseSchedules((previous) => previous.map((schedule) => (schedule.id === id ? updated : schedule)));
      return { ok: true, schedule: updated };
    } catch (error) {
      return { ok: false, error: careErrorMessage(error, 'Unable to update medicine schedule') };
    }
  }, []);

  const transitionReportById = useCallback(async (id, status, fileName) => {
    try {
      const updated = await transitionReportStatus(id, status, fileName);
      setReports((previous) => previous.map((report) => (report.id === id ? updated : report)));
      return { ok: true, report: updated };
    } catch (error) {
      return { ok: false, error: careErrorMessage(error, 'Unable to update report') };
    }
  }, []);

  const uploadReportById = useCallback(async (id, file) => {
    try {
      const updated = await uploadReportFile(id, file);
      setReports((previous) => previous.map((report) => (report.id === id ? updated : report)));
      return { ok: true, report: updated };
    } catch (error) {
      return { ok: false, error: careErrorMessage(error, 'Unable to upload report') };
    }
  }, []);

  const requestReportDeliveryById = useCallback(async (id) => {
    try {
      const delivery = await requestReportDelivery(id);
      setDeliveries((previous) => [delivery, ...previous]);
      return { ok: true, delivery };
    } catch (error) {
      return { ok: false, error: careErrorMessage(error, 'Unable to request report delivery') };
    }
  }, []);

  const advanceDeliveryById = useCallback(async (id) => {
    try {
      const updated = await advanceDeliveryStatus(id);
      setDeliveries((previous) => previous.map((delivery) => (delivery.id === id ? updated : delivery)));
      if (updated.status === 'delivered') {
        setRefills((previous) => previous.map((refill) => (
          refill.deliveryId === updated.deliveryId ? { ...refill, status: 'fulfilled' } : refill
        )));
      }
      return { ok: true, delivery: updated };
    } catch (error) {
      return { ok: false, error: careErrorMessage(error, 'Unable to advance delivery') };
    }
  }, []);

  const transitionRefillById = useCallback(async (id, status, reason) => {
    try {
      const result = await transitionRefillStatus(id, status, reason);
      setRefills((previous) => previous.map((refill) => (refill.id === id ? result.refill : refill)));
      if (result.delivery) setDeliveries((previous) => [result.delivery, ...previous]);
      return { ok: true, ...result };
    } catch (error) {
      return { ok: false, error: careErrorMessage(error, 'Unable to update refill request') };
    }
  }, []);

  const markNotificationReadById = useCallback(async (id) => {
    try {
      const updated = await markNotificationRead(id);
      setNotifications((previous) => previous.map((item) => (item.id === id ? updated : item)));
      setNotificationsError('');
    } catch (error) {
      setNotificationsError(apiErrorMessage(error, 'Unable to update notification.'));
    }
  }, []);

  const markAllNotificationsReadByUser = useCallback(async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((previous) => previous.map((item) => ({ ...item, read: true })));
      setNotificationsError('');
    } catch (error) {
      setNotificationsError(apiErrorMessage(error, 'Unable to update notifications.'));
    }
  }, []);

  const value = useMemo(() => ({
    reports, deliveries, medicalRecords, prescriptions, doseSchedules, medicineStock, refills,
    adminDashboardCounts, careLoading, careError, refreshCareData,
    appointments, appointmentsLoading, appointmentsError, refreshAppointments,
    bookAppointment, approveAppointmentById, rejectAppointmentById, cancelAppointmentById, rescheduleAppointmentById,
    updateDoseScheduleById, transitionReportById, uploadReportById, requestReportDeliveryById,
    advanceDeliveryById, transitionRefillById,
    notifications, notificationsLoading, notificationsError, refreshNotifications,
    markNotificationReadById, markAllNotificationsReadByUser,
  }), [
    reports, deliveries, medicalRecords, prescriptions, doseSchedules, medicineStock, refills,
    adminDashboardCounts, careLoading, careError, refreshCareData,
    appointments, appointmentsLoading, appointmentsError, refreshAppointments,
    bookAppointment, approveAppointmentById, rejectAppointmentById, cancelAppointmentById, rescheduleAppointmentById,
    updateDoseScheduleById, transitionReportById, uploadReportById, requestReportDeliveryById,
    advanceDeliveryById, transitionRefillById,
    notifications, notificationsLoading, notificationsError, refreshNotifications,
    markNotificationReadById, markAllNotificationsReadByUser,
  ]);

  return <CareDataContext.Provider value={value}>{children}</CareDataContext.Provider>;
}

export function useCareData() {
  const context = useContext(CareDataContext);
  if (!context) throw new Error('useCareData must be used within CareDataProvider');
  return context;
}
