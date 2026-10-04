import { useMemo, useState } from 'react';
import { patients } from '../../data/patients';
import { useAuth } from '../../context/AuthContext';
import { useMockData } from '../../context/MockDataContext';
import { useToast } from '../../context/ToastContext';
import Table from '../../components/Table';
import AppointmentStatusBadge from '../../components/AppointmentStatusBadge';
import SearchBar from '../../components/ui/SearchBar';
import PendingAppointmentCard from '../../components/PendingAppointmentCard';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import { Link } from 'react-router-dom';
import { filterByQuery } from '../../utils/searchFilter';
import { normalizeStatus, APPOINTMENT_STATUS } from '../../utils/appointmentUtils';

const DEMO_TODAY = '2026-09-18';

export default function DoctorAppointments() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const doctorId = user?.doctorId || 'doc-1';
  const { appointments, approveAppointmentById, rejectAppointmentById } = useMockData();
  const [search, setSearch] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const list = appointments.filter((a) => a.doctorId === doctorId);

  const filtered = useMemo(
    () =>
      filterByQuery(list, search, (a) => {
        const p = patients.find((x) => x.id === a.patientId);
        return [a.appointmentId, a.date, a.timeLabel, a.reason, a.status, p?.name, p?.patientId].join(' ');
      }),
    [list, search],
  );

  const today = filtered.filter((a) => a.date === DEMO_TODAY && normalizeStatus(a.status) === APPOINTMENT_STATUS.CONFIRMED);
  const upcoming = filtered.filter(
    (a) => a.date > DEMO_TODAY && [APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.PENDING].includes(normalizeStatus(a.status)),
  );
  const pending = filtered.filter(
    (a) => normalizeStatus(a.status) === APPOINTMENT_STATUS.PENDING && a.appointmentType === 'SPECIAL',
  );

  const columns = [
    { key: 'appointmentId', label: 'ID' },
    { key: 'date', label: 'Date' },
    { key: 'time', label: 'Time', render: (r) => r.timeLabel },
    { key: 'patient', label: 'Patient', render: (r) => r.patientName || patients.find((p) => p.id === r.patientId)?.name },
    { key: 'status', label: 'Status', render: (r) => <AppointmentStatusBadge status={r.status} /> },
    {
      key: 'action',
      label: 'Action',
      render: (r) => (
        <Link to={`/doctor/patients/${r.patientId}`}>
          <Button size="sm" variant="secondary">View</Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Appointments</h2>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by patient, ID, date, reason..." className="w-full max-w-sm" />
      </div>

      <section>
        <h3 className="mb-4 text-lg font-semibold text-slate-800">Pending requests</h3>
        {pending.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {pending.map((a) => {
              const p = patients.find((x) => x.id === a.patientId);
              return (
                <PendingAppointmentCard
                  key={a.id}
                  appointment={a}
                  patientName={a.patientName || p?.name}
                  patientId={p?.patientId}
                  department={a.department}
                  onApprove={() => {
                    const res = approveAppointmentById(a.id);
                    if (res?.ok === false) showToast(res.error, 'error');
                    else if (res?.ok) showToast('Appointment approved', 'success');
                  }}
                  onReject={() => setRejectTarget(a)}
                />
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No pending special appointment requests.</p>
        )}
      </section>

      <section>
        <h3 className="mb-4 text-lg font-semibold">Today&apos;s appointments</h3>
        <Table columns={columns} data={today} emptyMessage="No appointments today." />
      </section>

      <section>
        <h3 className="mb-4 text-lg font-semibold">Upcoming appointments</h3>
        <Table columns={columns} data={upcoming} emptyMessage="No upcoming appointments." />
      </section>

      <Modal open={!!rejectTarget} onClose={() => setRejectTarget(null)} title="Reject request">
        <p className="text-sm text-slate-600">Optional rejection reason for {rejectTarget?.appointmentId}</p>
        <Input
          className="mt-3"
          label="Reason"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Please choose an earlier follow-up slot"
        />
        <Button
          className="mt-4"
          variant="danger"
          onClick={() => {
            rejectAppointmentById(rejectTarget.id, rejectReason);
            setRejectTarget(null);
            setRejectReason('');
            showToast('Request rejected', 'info');
          }}
        >
          Confirm rejection
        </Button>
      </Modal>
    </div>
  );
}
