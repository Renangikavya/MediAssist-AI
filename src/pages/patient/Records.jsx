import { useState } from 'react';
import { medicalRecords } from '../../data/medicalRecords';
import { doctors } from '../../data/doctors';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatDate } from '../../utils/formatDate';

export default function Records() {
  const { user } = useAuth();
  const patientKey = user?.id || 'pat-1';
  const [loading] = useState(false);
  const [selected, setSelected] = useState(null);
  const records = medicalRecords.filter((r) => r.patientId === patientKey);

  if (loading) return <LoadingSpinner message="Loading your medical records..." />;

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="text-2xl font-bold text-slate-900">Medical history</h2>
      <p className="mt-1 text-sm text-slate-500">Timeline of consultations and care events.</p>
      <ol className="relative mt-8 space-y-6 border-l-2 border-primary-200 pl-6">
        {records.map((rec) => (
          <li key={rec.id}>
            <span className="absolute -left-[9px] mt-1 h-4 w-4 rounded-full bg-primary-600 ring-4 ring-white" />
            <button type="button" onClick={() => setSelected(rec)} className="w-full text-left">
              <Card className="transition hover:border-primary-200">
                <p className="text-sm font-semibold text-primary-700">{formatDate(rec.date)}</p>
                <p className="font-medium text-slate-900">{doctors.find((d) => d.id === rec.doctorId)?.name}</p>
                <p className="text-sm text-slate-500">{rec.department}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {rec.items.map((item) => (
                    <span key={item} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{item}</span>
                  ))}
                </div>
              </Card>
            </button>
          </li>
        ))}
      </ol>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Record details">
        {selected && (
          <div className="space-y-2 text-sm text-slate-600">
            <p><strong>Date:</strong> {formatDate(selected.date)}</p>
            <p><strong>Doctor:</strong> {doctors.find((d) => d.id === selected.doctorId)?.name}</p>
            <p><strong>Department:</strong> {selected.department}</p>
            <p><strong>Notes:</strong> {selected.notes}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
