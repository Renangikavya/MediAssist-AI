import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCareData } from '../../context/CareDataContext';
import { fetchDepartments, fetchDoctors } from '../../services/catalogService';
import { useToast } from '../../context/ToastContext';
import AppointmentCard from '../../components/AppointmentCard';
import AppointmentDetailsModal from '../../components/AppointmentDetailsModal';
import TimeSlotSelector from '../../components/TimeSlotSelector';
import AppointmentTypeSelector from '../../components/AppointmentTypeSelector';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import EmptyState from '../../components/ui/EmptyState';
import AppointmentStatusBadge from '../../components/AppointmentStatusBadge';
import { formatDate } from '../../utils/formatDate';
import { addDaysToDateKey, dateKeyInKolkata, nextAvailableDate } from '../../utils/date';
import { APPOINTMENT_TYPE, normalizeStatus, APPOINTMENT_STATUS, appointmentTypeLabel } from '../../utils/appointmentUtils';

export default function PatientAppointments() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const patientKey = user?.id;
  const todayKey = dateKeyInKolkata();

  const {
    appointments,
    appointmentsLoading,
    appointmentsError,
    bookAppointment,
    cancelAppointmentById,
    rescheduleAppointmentById,
  } = useCareData();

  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([fetchDepartments(), fetchDoctors()])
      .then(([nextDepartments, nextDoctors]) => {
        if (!active) return;
        setDepartments(nextDepartments);
        setDoctors(nextDoctors);
      })
      .catch((error) => {
        if (active) setCatalogError(error.response?.data?.error?.message || 'Unable to load doctors and departments. Please try again.');
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => { active = false; };
  }, []);

  const list = useMemo(
    () => appointments.filter((a) => a.patientId === patientKey),
    [appointments, patientKey],
  );

  const [booking, setBooking] = useState(false);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    departmentId: '',
    doctorId: '',
    date: '',
    time: '',
    appointmentType: APPOINTMENT_TYPE.NORMAL,
    reason: '',
  });
  const [confirm, setConfirm] = useState(null);
  const [confirmMessage, setConfirmMessage] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [reschedForm, setReschedForm] = useState({ date: '', time: '' });
  const [detailTarget, setDetailTarget] = useState(null);
  const [slotRefresh, setSlotRefresh] = useState(0);

  useEffect(() => {
    if (catalogLoading) return;
    const doctorId = location.state?.doctorId || new URLSearchParams(window.location.search).get('doctor');
    if (doctorId) {
      const doc = doctors.find((d) => d.id === doctorId);
      if (doc) {
        setForm((f) => ({
          ...f,
          departmentId: doc.departmentId,
          doctorId: doc.id,
          date: nextAvailableDate(doc.availableDays, todayKey),
        }));
        setBooking(true);
        setStep(2);
      }
    }
  }, [location, doctors, catalogLoading, todayKey]);

  const deptDoctors = doctors.filter((d) => !form.departmentId || d.departmentId === form.departmentId);
  const selectedDoc = doctors.find((d) => d.id === form.doctorId);
  const selectedDept = departments.find((d) => d.id === form.departmentId);

  const upcoming = list.filter((a) => {
    const s = normalizeStatus(a.status);
    return [APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.PENDING].includes(s) && a.date >= todayKey;
  });
  const past = list.filter((a) => {
    const s = normalizeStatus(a.status);
    return [APPOINTMENT_STATUS.COMPLETED, APPOINTMENT_STATUS.CANCELLED, APPOINTMENT_STATUS.REJECTED, APPOINTMENT_STATUS.NO_SHOW].includes(s)
      || a.date < todayKey;
  });

  const resetBooking = () => {
    setForm({
      departmentId: '',
      doctorId: '',
      date: '',
      time: '',
      appointmentType: APPOINTMENT_TYPE.NORMAL,
      reason: '',
    });
    setStep(1);
  };

  const submitBooking = async () => {
    setLoading(true);
    const result = await bookAppointment(form);
    setLoading(false);

    if (!result.ok) {
      showToast(result.error, 'error');
      setSlotRefresh((k) => k + 1);
      setStep(4);
      return;
    }

    setConfirm(result.appointment);
    setConfirmMessage(result.message);
    setBooking(false);
    resetBooking();
    showToast(result.message, 'success');
  };

  const canNext = () => {
    if (step === 1) return !!form.departmentId;
    if (step === 2) return !!form.doctorId;
    if (step === 3) return !!form.date;
    if (step === 4) return !!form.time;
    if (step === 5) return !!form.appointmentType;
    return true;
  };

  if (catalogLoading || appointmentsLoading) return <p role="status" className="py-10 text-center text-sm text-slate-500">Loading appointments and booking options...</p>;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-slate-900">Appointments</h2>
        <Button disabled={Boolean(catalogError) || doctors.length === 0 || departments.length === 0} onClick={() => { setBooking(true); resetBooking(); }}>Book new appointment</Button>
      </div>
      {catalogError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{catalogError}</p>}
      {appointmentsError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{appointmentsError}</p>}

      <section>
        <h3 className="mb-4 font-semibold text-slate-800">Upcoming</h3>
        {upcoming.length ? (
          <div className="space-y-4">
            {upcoming.map((a) => (
              <AppointmentCard
                key={a.id}
                appointment={a}
                doctorName={a.doctorName}
                department={a.department}
                actions={
                  <>
                    <Button size="sm" variant="ghost" onClick={() => setDetailTarget(a)}>View Details</Button>
                    {[APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.PENDING].includes(normalizeStatus(a.status)) && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setRescheduleTarget(a);
                            setReschedForm({ date: a.date, time: a.time });
                          }}
                        >
                          Reschedule
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setCancelTarget(a)}>Cancel</Button>
                      </>
                    )}
                  </>
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState title="No upcoming appointments." action={<Button onClick={() => setBooking(true)}>Book now</Button>} />
        )}
      </section>

      <section>
        <h3 className="mb-4 font-semibold text-slate-800">Past & closed</h3>
        <div className="space-y-4">
          {past.map((a) => (
            <AppointmentCard
              key={a.id}
              appointment={a}
              doctorName={a.doctorName}
              department={a.department}
              actions={<Button size="sm" variant="ghost" onClick={() => setDetailTarget(a)}>View Details</Button>}
            />
          ))}
        </div>
      </section>

      <Modal open={booking} onClose={() => setBooking(false)} title="Book appointment" size="lg">
        <p className="mb-4 text-sm text-slate-500">Step {step} of 7</p>

        {step === 1 && (
          <Select
            label="Select department"
            value={form.departmentId}
            onChange={(e) => setForm({ ...form, departmentId: e.target.value, doctorId: '', time: '' })}
            options={[{ value: '', label: 'Choose...' }, ...departments.map((d) => ({ value: d.id, label: d.name }))]}
          />
        )}
        {step === 2 && (
          <Select
            label="Select doctor"
            value={form.doctorId}
            onChange={(e) => setForm({ ...form, doctorId: e.target.value, time: '' })}
            options={[{ value: '', label: 'Choose...' }, ...deptDoctors.map((d) => ({ value: d.id, label: d.name }))]}
          />
        )}
        {step === 3 && (
          <Input
            label="Select date"
            type="date"
            min={addDaysToDateKey(todayKey, 1)}
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value, time: '' })}
          />
        )}
        {step === 4 && selectedDoc && (
          <TimeSlotSelector
            key={`${form.date}-${slotRefresh}`}
            doctorId={selectedDoc.id}
            date={form.date}
            value={form.time}
            onChange={(time) => setForm({ ...form, time })}
          />
        )}
        {step === 5 && <AppointmentTypeSelector value={form.appointmentType} onChange={(t) => setForm({ ...form, appointmentType: t })} />}
        {step === 6 && (
          <div className="space-y-4">
            <Input
              label="Reason / notes (optional)"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="Describe your visit or special request"
            />
            <Card className="text-sm space-y-2">
              <p><strong>Doctor:</strong> {selectedDoc?.name}</p>
              <p><strong>Department:</strong> {selectedDept?.name}</p>
              <p><strong>Date:</strong> {formatDate(form.date)}</p>
              <p><strong>Time:</strong> {form.time}</p>
              <p><strong>Type:</strong> {appointmentTypeLabel(form.appointmentType)}</p>
            </Card>
            {form.appointmentType === APPOINTMENT_TYPE.SPECIAL && (
              <p className="text-sm text-amber-800">Special requests require doctor or admin approval before confirmation.</p>
            )}
          </div>
        )}
        {step === 7 && (
          <Card className="text-sm space-y-2">
            <p className="font-medium text-slate-900">Review and submit</p>
            <p>Doctor: {selectedDoc?.name}</p>
            <p>Department: {selectedDept?.name}</p>
            <p>Date: {formatDate(form.date)} · Time: {form.time}</p>
            <p>Type: {appointmentTypeLabel(form.appointmentType)}</p>
            {form.reason && <p>Reason: {form.reason}</p>}
          </Card>
        )}

        <div className="mt-6 flex justify-between">
          <Button variant="secondary" disabled={step === 1 || loading} onClick={() => setStep((s) => s - 1)}>Back</Button>
          {step < 7 ? (
            <Button
              onClick={() => setStep((s) => s + 1)}
              disabled={!canNext() || (step === 4 && !form.time)}
            >
              Next
            </Button>
          ) : (
            <Button onClick={submitBooking} disabled={loading}>
              {loading
                ? 'Please wait...'
                : form.appointmentType === APPOINTMENT_TYPE.NORMAL
                  ? 'Confirm Appointment'
                  : 'Submit Request'}
            </Button>
          )}
        </div>
      </Modal>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={normalizeStatus(confirm?.status) === APPOINTMENT_STATUS.PENDING ? 'Request submitted' : 'Appointment confirmed'}>
        {confirm && (
          <div className="space-y-2 text-sm">
            <p className="text-slate-700">{confirmMessage}</p>
            <p><strong>Appointment ID:</strong> {confirm.appointmentId}</p>
            <p><strong>Doctor:</strong> {confirm.doctorName}</p>
            <p><strong>Department:</strong> {confirm.department}</p>
            <p><strong>Date:</strong> {formatDate(confirm.date)}</p>
            <p><strong>Time:</strong> {confirm.timeLabel}</p>
            <p><strong>Type:</strong> {appointmentTypeLabel(confirm.appointmentType)}</p>
            <AppointmentStatusBadge status={confirm.status} />
          </div>
        )}
      </Modal>

      <AppointmentDetailsModal
        open={!!detailTarget}
        onClose={() => setDetailTarget(null)}
        appointment={detailTarget}
      />

      <ConfirmationModal
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title="Cancel appointment"
        message="Are you sure you want to cancel this appointment?"
        confirmLabel="Cancel appointment"
        variant="danger"
        onConfirm={async () => {
          const result = await cancelAppointmentById(cancelTarget.id);
          setCancelTarget(null);
          if (!result.ok) showToast(result.error, 'error');
          else showToast('Appointment cancelled', 'info');
        }}
      />

      <Modal open={!!rescheduleTarget} onClose={() => setRescheduleTarget(null)} title="Reschedule appointment" size="lg">
        {rescheduleTarget && (
          <>
            <Input
              label="New date"
              type="date"
              min={addDaysToDateKey(todayKey, 1)}
              value={reschedForm.date}
              onChange={(e) => setReschedForm({ ...reschedForm, date: e.target.value, time: '' })}
              className="mb-4"
            />
            <TimeSlotSelector
              doctorId={rescheduleTarget.doctorId}
              date={reschedForm.date}
              value={reschedForm.time}
              onChange={(time) => setReschedForm({ ...reschedForm, time })}
            />
            <Button
              className="mt-4"
              disabled={!reschedForm.date || !reschedForm.time}
              onClick={async () => {
                const result = await rescheduleAppointmentById(
                  rescheduleTarget.id,
                  reschedForm.date,
                  reschedForm.time,
                );
                if (!result.ok) {
                  showToast(result.error, 'error');
                  return;
                }
                setRescheduleTarget(null);
                showToast('Appointment rescheduled', 'success');
              }}
            >
              Save changes
            </Button>
          </>
        )}
      </Modal>
    </div>
  );
}
