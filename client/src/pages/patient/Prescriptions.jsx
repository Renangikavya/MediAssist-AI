import { useToast } from '../../context/ToastContext';
import { useCareData } from '../../context/CareDataContext';
import { requestPrescriptionRefill } from '../../services/careService';
import { downloadTextFile } from '../../utils/downloadText';
import PrescriptionCard from '../../components/PrescriptionCard';
import Modal from '../../components/ui/Modal';
import { formatDate } from '../../utils/formatDate';
import { useState } from 'react';

function formatPrescription(prescription) {
  const medicines = prescription.medicines.map((medicine, index) => [
    `${index + 1}. ${medicine.name}`,
    `   Dose: ${medicine.dosage}`,
    `   Frequency: ${medicine.frequency}`,
    `   Timing: ${medicine.timing}`,
    `   Duration: ${medicine.duration}`,
  ].join('\n'));

  return [
    `Prescription: ${prescription.prescriptionId}`,
    `Doctor: ${prescription.doctorName}`,
    `Date: ${formatDate(prescription.date)}`,
    `Status: ${prescription.status}`,
    '',
    'Medicines',
    ...medicines,
  ].join('\n');
}

export default function Prescriptions() {
  const { showToast } = useToast();
  const [view, setView] = useState(null);
  const { prescriptions: list, careLoading, careError, refreshCareData } = useCareData();
  const active = list.filter((p) => p.status === 'active');
  const previous = list.filter((p) => p.status !== 'active');

  const download = (prescription) => downloadTextFile(
    `${prescription.prescriptionId}.txt`,
    formatPrescription(prescription),
  );

  const requestRefill = async (prescription) => {
    try {
      const requests = await requestPrescriptionRefill(prescription.id);
      await refreshCareData();
      showToast(`${requests.length} refill request${requests.length === 1 ? '' : 's'} submitted`, 'success');
    } catch (error) {
      showToast(error.response?.data?.error?.message || 'Unable to submit refill request', 'error');
    }
  };

  if (careLoading) return <p className="text-sm text-slate-500">Loading prescriptions...</p>;
  if (careError) return <p role="alert" className="text-sm text-red-700">{careError}</p>;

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
              doctorName={p.doctorName}
              onView={() => setView(p)}
              onDownload={() => download(p)}
              onRefill={() => requestRefill(p)}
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
              doctorName={p.doctorName}
              onView={() => setView(p)}
              onDownload={() => download(p)}
            />
          ))}
        </div>
      </section>
      <Modal open={!!view} onClose={() => setView(null)} title="Prescription preview" size="lg">
        {view && (
          <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm">{formatPrescription(view)}</pre>
        )}
      </Modal>
    </div>
  );
}
