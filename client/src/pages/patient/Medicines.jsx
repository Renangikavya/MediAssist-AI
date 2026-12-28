import { useMemo } from 'react';
import { useToast } from '../../context/ToastContext';
import { useCareData } from '../../context/CareDataContext';
import { requestPrescriptionRefill } from '../../services/careService';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';

export default function Medicines() {
  const { showToast } = useToast();
  const {
    doseSchedules: schedule,
    prescriptions,
    careLoading,
    careError,
    updateDoseScheduleById,
    refreshCareData,
  } = useCareData();

  const eligible = useMemo(() => prescriptions
    .filter((prescription) => prescription.status === 'active')
    .flatMap((prescription) => prescription.medicines
      .filter((medicine) => medicine.refillEligible && medicine.hospitalIssued)
      .map((medicine) => ({ ...medicine, prescriptionId: prescription.id }))), [prescriptions]);

  const updateStatus = async (id, status) => {
    const result = await updateDoseScheduleById(id, status);
    if (!result.ok) showToast(result.error, 'error');
    else showToast(`Marked as ${status}`, 'success');
  };

  const requestRefill = async (medicine) => {
    try {
      await requestPrescriptionRefill(medicine.prescriptionId, medicine.id);
      await refreshCareData();
      showToast(`Refill requested for ${medicine.name}`, 'success');
    } catch (error) {
      showToast(error.response?.data?.error?.message || 'Unable to request refill', 'error');
    }
  };

  if (careLoading) return <p className="text-sm text-slate-500">Loading medicine schedule...</p>;
  if (careError) return <p role="alert" className="text-sm text-red-700">{careError}</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Today&apos;s medication schedule</h2>
      <Card>
        <ul className="space-y-4">
          {schedule.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-50 pb-4 last:border-0">
              <div>
                <p className="font-semibold text-slate-800">{s.timeLabel}</p>
                <p>{s.medicine}</p>
                <p className="text-sm text-slate-500">{s.instruction}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={s.status === 'taken' ? 'success' : s.status === 'skipped' ? 'neutral' : 'warning'} label={s.status} />
                {s.status === 'pending' && (
                  <>
                    <Button size="sm" onClick={() => updateStatus(s.id, 'TAKEN')}>Take</Button>
                    <Button size="sm" variant="secondary" onClick={() => updateStatus(s.id, 'SKIPPED')}>Skip</Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <section>
        <h3 className="font-semibold text-slate-900">Request medicine refill</h3>
        <p className="mt-1 text-sm text-slate-500">Only medicines from valid hospital prescriptions appear here.</p>
        <ul className="mt-4 space-y-2">
          {eligible.length ? eligible.map((m) => (
            <li key={m.name} className="flex items-center justify-between rounded-xl border border-slate-100 bg-white p-4">
              <span>{m.name} · {m.dosage}</span>
              <Button size="sm" disabled={m.refillStatus === 'requested' || m.refillStatus === 'approved'} onClick={() => requestRefill(m)}>
                {m.refillStatus === 'requested' ? 'Requested' : m.refillStatus === 'approved' ? 'Approved' : 'Request refill'}
              </Button>
            </li>
          )) : (
            <p className="text-sm text-slate-500">No eligible medicines for refill.</p>
          )}
        </ul>
      </section>
    </div>
  );
}
