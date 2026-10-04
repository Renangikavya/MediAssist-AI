import { useState } from 'react';
import { todaySchedule } from '../../data/medicines';
import { prescriptions } from '../../data/prescriptions';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';

export default function Medicines() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const patientKey = user?.id || 'pat-1';
  const [schedule, setSchedule] = useState(todaySchedule.filter((s) => s.patientId === patientKey));

  const eligible = prescriptions
    .filter((p) => p.patientId === patientKey && p.status === 'active')
    .flatMap((p) => p.medicines.filter((m) => m.refillEligible && m.hospitalIssued));

  const updateStatus = (id, status) => {
    setSchedule((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
    showToast(`Marked as ${status}`, 'success');
  };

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
                    <Button size="sm" onClick={() => updateStatus(s.id, 'taken')}>Take</Button>
                    <Button size="sm" variant="secondary" onClick={() => updateStatus(s.id, 'skipped')}>Skip</Button>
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
              <Button size="sm" onClick={() => showToast(`Refill requested for ${m.name}`, 'success')}>Request refill</Button>
            </li>
          )) : (
            <p className="text-sm text-slate-500">No eligible medicines for refill.</p>
          )}
        </ul>
      </section>
    </div>
  );
}
