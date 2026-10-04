import { prescriptions } from '../../data/prescriptions';
import { doctors } from '../../data/doctors';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PrescriptionCard from '../../components/PrescriptionCard';
import Modal from '../../components/ui/Modal';
import { useState } from 'react';

export default function Prescriptions() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const patientKey = user?.id || 'pat-1';
  const [view, setView] = useState(null);
  const list = prescriptions.filter((p) => p.patientId === patientKey);
  const active = list.filter((p) => p.status === 'active');
  const previous = list.filter((p) => p.status !== 'active');

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Prescriptions</h2>
      <section>
        <h3 className="mb-4 font-semibold">Active</h3>
        <div className="space-y-4">
          {active.map((p) => (
            <PrescriptionCard
              key={p.id}
              prescription={p}
              doctorName={doctors.find((d) => d.id === p.doctorId)?.name}
              onView={() => setView(p)}
              onDownload={() => showToast('Prescription download started (demo)', 'info')}
              onRefill={() => showToast('Refill request submitted for eligible medicines', 'success')}
            />
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-4 font-semibold">Previous</h3>
        <div className="space-y-4">
          {previous.map((p) => (
            <PrescriptionCard
              key={p.id}
              prescription={p}
              doctorName={doctors.find((d) => d.id === p.doctorId)?.name}
              onView={() => setView(p)}
              onDownload={() => showToast('Download started', 'info')}
            />
          ))}
        </div>
      </section>
      <Modal open={!!view} onClose={() => setView(null)} title="Prescription preview" size="lg">
        {view && (
          <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm">{JSON.stringify(view, null, 2)}</pre>
        )}
      </Modal>
    </div>
  );
}
