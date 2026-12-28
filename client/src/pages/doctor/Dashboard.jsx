import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCareData } from '../../context/CareDataContext';
import Card from '../../components/ui/Card';
import Table from '../../components/Table';
import AppointmentStatusBadge from '../../components/AppointmentStatusBadge';
import Button from '../../components/ui/Button';
import SearchBar from '../../components/ui/SearchBar';
import { Link } from 'react-router-dom';
import { filterByQuery, matchesQuery } from '../../utils/searchFilter';
import { normalizeStatus, APPOINTMENT_STATUS } from '../../utils/appointmentUtils';
import { dateKeyInKolkata } from '../../utils/date';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const doctorId = user?.doctorId;
  const todayKey = dateKeyInKolkata();
  const { appointments, appointmentsLoading, appointmentsError } = useCareData();
  const [search, setSearch] = useState('');

  const mine = appointments.filter((a) => a.doctorId === doctorId);
  const today = mine.filter((a) => a.date === todayKey && normalizeStatus(a.status) === APPOINTMENT_STATUS.CONFIRMED);
  const upcoming = mine.filter(
    (a) => a.date > todayKey && [APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.PENDING].includes(normalizeStatus(a.status)),
  );
  const completed = mine.filter((a) => normalizeStatus(a.status) === APPOINTMENT_STATUS.COMPLETED);
  const pendingCount = mine.filter((a) => normalizeStatus(a.status) === APPOINTMENT_STATUS.PENDING).length;

  const tableData = today.length ? today : upcoming.slice(0, 5);

  const filteredAppointments = useMemo(
    () =>
      filterByQuery(tableData, search, (a) => {
        return [a.appointmentId, a.reason, a.timeLabel, a.status, a.patientName, a.patientNumber].join(' ');
      }),
    [tableData, search],
  );

  const searchCounts = useMemo(() => {
    if (!search.trim()) return null;
    const matchedPatientIds = new Set(mine
      .filter((appointment) => matchesQuery([appointment.patientName, appointment.patientNumber].join(' '), search))
      .map((appointment) => appointment.patientId));
    return {
      patients: matchedPatientIds.size,
    };
  }, [mine, search]);

  const columns = [
    { key: 'time', label: 'Time', render: (r) => r.timeLabel },
    { key: 'patient', label: 'Patient', render: (r) => r.patientName },
    { key: 'pid', label: 'Patient ID', render: (r) => r.patientNumber },
    { key: 'reason', label: 'Reason', render: (r) => r.reason },
    { key: 'status', label: 'Status', render: (r) => <AppointmentStatusBadge status={r.status} /> },
    {
      key: 'action',
      label: 'Action',
      render: (r) => (
        <Link to={`/doctor/patients/${r.patientId}`}>
          <Button size="sm" variant="secondary">View Patient</Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-2xl font-bold text-slate-900">{user?.name}</h2>
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search appointments..."
          className="w-full max-w-md"
        />
      </div>
      {appointmentsLoading && <p role="status" className="text-sm text-slate-500">Loading your appointments...</p>}
      {appointmentsError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{appointmentsError}</p>}

      {searchCounts && (
        <p className="text-sm text-slate-500">
          Also found {searchCounts.patients} matching patient(s).{' '}
          <Link to="/doctor/patients" className="font-medium text-primary-700 hover:underline">Browse patients</Link>
        </p>
      )}

      {!appointmentsLoading && !appointmentsError && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><p className="text-sm text-slate-500">Today&apos;s Appointments</p><p className="text-2xl font-bold">{today.length}</p></Card>
        <Card><p className="text-sm text-slate-500">Upcoming</p><p className="text-2xl font-bold">{upcoming.length}</p></Card>
        <Card><p className="text-sm text-slate-500">Completed Consultations</p><p className="text-2xl font-bold">{completed.length}</p></Card>
        <Card><p className="text-sm text-slate-500">Pending Requests</p><p className="text-2xl font-bold">{pendingCount}</p></Card>
      </div>}
      {!appointmentsLoading && !appointmentsError && <Card padding={false} className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <span className="font-semibold">Appointment table</span>
          <Link to="/doctor/appointments" className="text-sm text-primary-700 hover:underline">Manage all</Link>
        </div>
        <Table columns={columns} data={filteredAppointments} emptyMessage="No appointments scheduled." />
      </Card>}
    </div>
  );
}
