import { Link } from 'react-router-dom';
import { Calendar, Pill, FileText, ClipboardList } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import AppointmentStatusBadge from '../../components/AppointmentStatusBadge';
import StatusBadge from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useCareData } from '../../context/CareDataContext';
import { formatDate } from '../../utils/formatDate';
import { useMemo } from 'react';
import { useToast } from '../../context/ToastContext';
import { appointmentTypeLabel, isUpcomingAppointment } from '../../utils/appointmentUtils';
import { dateKeyInKolkata } from '../../utils/date';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

export default function PatientDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const patientKey = user?.id;
  const todayKey = dateKeyInKolkata();
  const {
    reports,
    appointments,
    appointmentsLoading,
    appointmentsError,
    prescriptions,
    doseSchedules: meds,
    careLoading,
    careError,
    updateDoseScheduleById,
  } = useCareData();

  const upcoming = useMemo(() => {
    const mine = appointments
      .filter((a) => a.patientId === patientKey && isUpcomingAppointment(a, todayKey))
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    return mine[0];
  }, [appointments, patientKey, todayKey]);

  const activeRx = prescriptions.filter((prescription) => prescription.status === 'active').length;
  const availableReports = reports.filter((report) => report.status === 'available').length;

  const markTaken = async (id) => {
    const result = await updateDoseScheduleById(id, 'TAKEN');
    if (!result.ok) showToast(result.error, 'error');
    else showToast('Medicine marked as taken', 'success');
  };

  if (careLoading) return <LoadingSpinner message="Loading your care summary..." />;
  if (careError) return <p role="alert" className="text-sm text-red-700">{careError}</p>;
  if (appointmentsLoading) return <LoadingSpinner message="Loading your appointments..." />;
  if (appointmentsError) return <p role="alert" className="text-sm text-red-700">{appointmentsError}</p>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{user?.name}</h2>
        <p className="text-sm text-slate-500">Patient ID: {user?.patientId}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <Calendar className="h-6 w-6 text-primary-600" />
          <p className="mt-2 text-sm text-slate-500">Upcoming Appointment</p>
          {upcoming ? (
            <>
              <p className="font-semibold">{upcoming.doctorName}</p>
              <p className="text-sm text-primary-700">{upcoming.department}</p>
              <p className="text-sm text-slate-600">{formatDate(upcoming.date)} · {upcoming.timeLabel}</p>
              <p className="mt-2 text-xs text-slate-500">{upcoming.appointmentId}</p>
              <p className="text-xs font-medium text-slate-600">{appointmentTypeLabel(upcoming.appointmentType)}</p>
              <div className="mt-2">
                <AppointmentStatusBadge status={upcoming.status} />
              </div>
              <Link to="/patient/appointments" className="mt-3 inline-block text-sm font-medium text-primary-700 hover:underline">
                View / manage
              </Link>
            </>
          ) : (
            <p className="text-sm text-slate-500">No upcoming appointments.</p>
          )}
        </Card>
        <Card>
          <ClipboardList className="h-6 w-6 text-primary-600" />
          <p className="mt-2 text-sm text-slate-500">Active Prescriptions</p>
          <p className="text-2xl font-bold text-slate-900">{activeRx}</p>
        </Card>
        <Card>
          <FileText className="h-6 w-6 text-primary-600" />
          <p className="mt-2 text-sm text-slate-500">Available Reports</p>
          <p className="text-2xl font-bold text-slate-900">{availableReports}</p>
        </Card>
        <Card>
          <Pill className="h-6 w-6 text-primary-600" />
          <p className="mt-2 text-sm text-slate-500">Medicine Reminders</p>
          <p className="text-2xl font-bold text-slate-900">{meds.filter((m) => m.status === 'pending').length} today</p>
        </Card>
      </div>

      <Card>
        <h3 className="font-semibold text-slate-900">Today&apos;s Medicines</h3>
        <ul className="mt-4 space-y-3">
          {meds.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
              <div>
                <p className="font-medium text-slate-800">{m.timeLabel}</p>
                <p className="text-sm text-slate-700">{m.medicine}</p>
                <p className="text-xs text-slate-500">{m.instruction}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={m.status === 'taken' ? 'success' : 'warning'} label={m.status} />
                {m.status === 'pending' && (
                  <Button size="sm" onClick={() => markTaken(m.id)}>Mark as Taken</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h3 className="font-semibold text-slate-900">Recent Reports</h3>
        <ul className="mt-4 space-y-2">
          {reports.slice(0, 3).map((r) => (
            <li key={r.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-4 py-3 text-sm">
              <span>{r.type}</span>
              <StatusBadge status={r.status === 'available' ? 'success' : 'warning'} label={r.status} />
            </li>
          ))}
        </ul>
        <Link to="/patient/reports" className="mt-4 inline-block text-sm font-medium text-primary-700 hover:underline">
          View all reports
        </Link>
      </Card>
    </div>
  );
}
