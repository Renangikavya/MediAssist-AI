import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCareData } from '../../context/CareDataContext';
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
import { dateKeyInKolkata } from '../../utils/date';

export default function DoctorAppointments() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const doctorId = user?.doctorId;
  const todayKey = dateKeyInKolkata();
  const { appointments, appointmentsLoading, appointmentsError, approveAppointmentById, rejectAppointmentById } = useCareData();
  const [search, setSearch] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const list = appointments.filter((a) => a.doctorId === doctorId);

  const filtered = useMemo(
    () =>
      filterByQuery(list, search, (a) => {
        return [a.appointmentId, a.date, a.timeLabel, a.reason, a.status, a.patientName, a.patientNumber].join(' ');
      }),
    [list, search],
  );

  const today = filtered.filter((a) => a.date === todayKey && normalizeStatus(a.status) === APPOINTMENT_STATUS.CONFIRMED);
  const upcoming = filtered.filter(
    (a) => a.date > todayKey && [APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.PENDING].includes(normalizeStatus(a.status)),
  );
  const pending = filtered.filter(
    (a) => normalizeStatus(a.status) === APPOINTMENT_STATUS.PENDING && a.appointmentType === 'SPECIAL',
  );

  const columns = [
    { key: 'appointmentId', label: 'ID' },
    { key: 'date', label: 'Date' },
    { key: 'time', label: 'Time', render: (r) => r.timeLabel },
    { key: 'patient', label: 'Patient', render: (r) => r.patientName },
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
      {appointmentsLoading && <p role="status" className="text-sm text-slate-500">Loading appointments...</p>}
      {appointmentsError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{appointmentsError}</p>}

      {!appointmentsLoading && !appointmentsError && <section>
        <h3 className="mb-4 text-lg font-semibold text-slate-800">Pending requests</h3>
        {pending.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {pending.map((a) => {
              return (
                <PendingAppointmentCard
                  key={a.id}
                  appointment={a}
                  patientName={a.patientName}
                  patientId={a.patientNumber}
                  department={a.department}
                  onApprove={async () => {
                    const res = await approveAppointmentById(a.id);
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
      </section>}

      {!appointmentsLoading && !appointmentsError && <section>
        <h3 className="mb-4 text-lg font-semibold">Today&apos;s appointments</h3>
        <Table columns={columns} data={today} emptyMessage="No appointments today." />
      </section>}

      {!appointmentsLoading && !appointmentsError && <section>
        <h3 className="mb-4 text-lg font-semibold">Upcoming appointments</h3>
        <Table columns={columns} data={upcoming} emptyMessage="No upcoming appointments." />
      </section>}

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
          onClick={async () => {
            const result = await rejectAppointmentById(rejectTarget.id, rejectReason);
            setRejectTarget(null);
            setRejectReason('');
            if (!result.ok) showToast(result.error, 'error');
            else showToast('Request rejected', 'info');
          }}
        >
          Confirm rejection
        </Button>
      </Modal>
    </div>
  );
}
