import { useMemo, useState } from 'react';
import { patients } from '../../data/patients';
import { doctors } from '../../data/doctors';
import { useAuth } from '../../context/AuthContext';
import { useMockData } from '../../context/MockDataContext';
import Card from '../../components/ui/Card';
import Table from '../../components/Table';
import AppointmentStatusBadge from '../../components/AppointmentStatusBadge';
import Button from '../../components/ui/Button';
import SearchBar from '../../components/ui/SearchBar';
import { Link } from 'react-router-dom';
import { filterByQuery, matchesQuery } from '../../utils/searchFilter';
import { normalizeStatus, APPOINTMENT_STATUS } from '../../utils/appointmentUtils';

const DEMO_TODAY = '2026-09-18';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const doctorId = user?.doctorId || 'doc-1';
  const { appointments } = useMockData();
  const [search, setSearch] = useState('');

  const mine = appointments.filter((a) => a.doctorId === doctorId);
  const today = mine.filter((a) => a.date === DEMO_TODAY && normalizeStatus(a.status) === APPOINTMENT_STATUS.CONFIRMED);
  const upcoming = mine.filter(
    (a) => a.date > DEMO_TODAY && [APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.PENDING].includes(normalizeStatus(a.status)),
  );
  const completed = mine.filter((a) => normalizeStatus(a.status) === APPOINTMENT_STATUS.COMPLETED);
  const pendingCount = mine.filter((a) => normalizeStatus(a.status) === APPOINTMENT_STATUS.PENDING).length;

  const tableData = today.length ? today : upcoming.slice(0, 5);

  const filteredAppointments = useMemo(
    () =>
      filterByQuery(tableData, search, (a) => {
        const p = patients.find((x) => x.id === a.patientId);
        return [a.appointmentId, a.reason, a.timeLabel, a.status, p?.name, p?.patientId].join(' ');
      }),
    [tableData, search],
  );

  const searchCounts = useMemo(() => {
    if (!search.trim()) return null;
    const activePatients = patients.filter((p) => p.status === 'active');
    return {
      patients: activePatients.filter((p) => matchesQuery([p.name, p.patientId, p.phone].join(' '), search)).length,
    };
  }, [search]);

  const columns = [
    { key: 'time', label: 'Time', render: (r) => r.timeLabel },
    { key: 'patient', label: 'Patient', render: (r) => r.patientName || patients.find((p) => p.id === r.patientId)?.name },
    { key: 'pid', label: 'Patient ID', render: (r) => patients.find((p) => p.id === r.patientId)?.patientId },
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
        <h2 className="text-2xl font-bold text-slate-900">{doctors.find((d) => d.id === doctorId)?.name}</h2>
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search appointments..."
          className="w-full max-w-md"
        />
      </div>

      {searchCounts && (
        <p className="text-sm text-slate-500">
          Also found {searchCounts.patients} matching patient(s).{' '}
          <Link to="/doctor/patients" className="font-medium text-primary-700 hover:underline">Browse patients</Link>
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><p className="text-sm text-slate-500">Today&apos;s Appointments</p><p className="text-2xl font-bold">{today.length}</p></Card>
        <Card><p className="text-sm text-slate-500">Upcoming</p><p className="text-2xl font-bold">{upcoming.length}</p></Card>
        <Card><p className="text-sm text-slate-500">Completed Consultations</p><p className="text-2xl font-bold">{completed.length}</p></Card>
        <Card><p className="text-sm text-slate-500">Pending Requests</p><p className="text-2xl font-bold">{pendingCount}</p></Card>
      </div>
      <Card padding={false} className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <span className="font-semibold">Appointment table</span>
          <Link to="/doctor/appointments" className="text-sm text-primary-700 hover:underline">Manage all</Link>
        </div>
        <Table columns={columns} data={filteredAppointments} emptyMessage="No appointments scheduled." />
      </Card>
    </div>
  );
}
