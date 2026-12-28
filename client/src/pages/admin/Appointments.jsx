import { useMemo, useState } from 'react';
import { useCareData } from '../../context/CareDataContext';
import { useToast } from '../../context/ToastContext';
import Table from '../../components/Table';
import AppointmentStatusBadge from '../../components/AppointmentStatusBadge';
import AppointmentDetailsModal from '../../components/AppointmentDetailsModal';
import PendingAppointmentCard from '../../components/PendingAppointmentCard';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import SearchBar from '../../components/ui/SearchBar';
import { filterByQuery } from '../../utils/searchFilter';
import { normalizeStatus, APPOINTMENT_STATUS } from '../../utils/appointmentUtils';
import { formatDate } from '../../utils/formatDate';
import TimeSlotSelector from '../../components/TimeSlotSelector';

export default function AdminAppointments() {
  const {
    appointments,
    appointmentsLoading,
    appointmentsError,
    approveAppointmentById,
    rejectAppointmentById,
    cancelAppointmentById,
    rescheduleAppointmentById,
  } = useCareData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [detail, setDetail] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedTime, setReschedTime] = useState('');

  const filtered = useMemo(() => {
    let rows = appointments;
    if (statusFilter) {
      rows = rows.filter((a) => normalizeStatus(a.status) === statusFilter);
    }
    return filterByQuery(rows, search, (a) =>
      [a.appointmentId, a.patientName, a.doctorName, a.department, a.date, a.status].join(' '),
    );
  }, [appointments, search, statusFilter]);

  const pending = filtered.filter((a) => normalizeStatus(a.status) === APPOINTMENT_STATUS.PENDING);

  const columns = [
    { key: 'appointmentId', label: 'ID' },
    { key: 'patient', label: 'Patient', render: (r) => r.patientName },
    { key: 'doctor', label: 'Doctor', render: (r) => r.doctorName },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'timeLabel', label: 'Time' },
    { key: 'type', label: 'Type', render: (r) => r.appointmentType },
    { key: 'status', label: 'Status', render: (r) => <AppointmentStatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="ghost" onClick={() => setDetail(r)}>View</Button>
          {normalizeStatus(r.status) === APPOINTMENT_STATUS.PENDING && (
            <>
              <Button
                size="sm"
                onClick={async () => {
                  const res = await approveAppointmentById(r.id);
                  if (res?.ok === false) showToast(res.error, 'error');
                  else if (res?.ok) showToast('Approved', 'success');
                }}
              >
                Approve
              </Button>
              <Button size="sm" variant="danger" onClick={() => setRejectTarget(r)}>Reject</Button>
            </>
          )}
          {[APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.PENDING].includes(normalizeStatus(r.status)) && (
            <>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setRescheduleTarget(r);
                  setReschedDate(r.date);
                  setReschedTime(r.time);
                }}
              >
                Reschedule
              </Button>
              <Button size="sm" variant="danger" onClick={async () => {
                const result = await cancelAppointmentById(r.id);
                if (!result.ok) showToast(result.error, 'error');
                else showToast('Cancelled', 'info');
              }}>
                Cancel
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">Appointments</h2>
      {appointmentsLoading && <p role="status" className="text-sm text-slate-500">Loading appointments...</p>}
      {appointmentsError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{appointmentsError}</p>}

      <div className="flex flex-wrap gap-3">
        <SearchBar value={search} onChange={setSearch} placeholder="Search appointments..." className="max-w-sm flex-1" />
        <Select
          className="max-w-xs"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: '', label: 'All statuses' },
            { value: APPOINTMENT_STATUS.PENDING, label: 'Pending' },
            { value: APPOINTMENT_STATUS.CONFIRMED, label: 'Confirmed' },
            { value: APPOINTMENT_STATUS.REJECTED, label: 'Rejected' },
            { value: APPOINTMENT_STATUS.CANCELLED, label: 'Cancelled' },
            { value: APPOINTMENT_STATUS.COMPLETED, label: 'Completed' },
            { value: APPOINTMENT_STATUS.NO_SHOW, label: 'No Show' },
          ]}
        />
      </div>

      {!appointmentsLoading && !appointmentsError && pending.length > 0 && (
        <section>
          <h3 className="mb-4 font-semibold">Pending requests</h3>
          <div className="grid gap-4 lg:grid-cols-2">
            {pending.map((a) => (
              <PendingAppointmentCard
                key={a.id}
                appointment={a}
                patientName={a.patientName}
                patientId={a.patientNumber}
                department={a.department}
                onApprove={async () => {
                  const res = await approveAppointmentById(a.id);
                  if (res?.ok === false) showToast(res.error, 'error');
                  else if (res?.ok) showToast('Approved', 'success');
                }}
                onReject={() => setRejectTarget(a)}
              />
            ))}
          </div>
        </section>
      )}

      {!appointmentsLoading && !appointmentsError && <Table columns={columns} data={filtered} />}

      <AppointmentDetailsModal open={!!detail} onClose={() => setDetail(null)} appointment={detail} />

      <Modal open={!!rejectTarget} onClose={() => setRejectTarget(null)} title="Reject appointment">
        <Input label="Rejection reason" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
        <Button
          className="mt-4"
          variant="danger"
          onClick={async () => {
            const result = await rejectAppointmentById(rejectTarget.id, rejectReason);
            setRejectTarget(null);
            setRejectReason('');
            if (!result.ok) showToast(result.error, 'error');
            else showToast('Rejected', 'info');
          }}
        >
          Reject
        </Button>
      </Modal>

      <Modal open={!!rescheduleTarget} onClose={() => setRescheduleTarget(null)} title="Reschedule" size="lg">
        {rescheduleTarget && (
          <>
            <Input label="Date" type="date" value={reschedDate} onChange={(e) => { setReschedDate(e.target.value); setReschedTime(''); }} />
            <div className="mt-4">
              <TimeSlotSelector
                doctorId={rescheduleTarget.doctorId}
                date={reschedDate}
                value={reschedTime}
                onChange={setReschedTime}
              />
            </div>
            <Button
              className="mt-4"
              onClick={async () => {
                const result = await rescheduleAppointmentById(rescheduleTarget.id, reschedDate, reschedTime);
                if (!result.ok) {
                  showToast(result.error, 'error');
                  return;
                }
                setRescheduleTarget(null);
                showToast('Rescheduled', 'success');
              }}
            >
              Save
            </Button>
          </>
        )}
      </Modal>
    </div>
  );
}
