import { useState } from 'react';
import { useMockData } from '../../context/MockDataContext';
import { doctors } from '../../data/doctors';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ReportCard from '../../components/ReportCard';
import Modal from '../../components/ui/Modal';
import { reportAiExplanation } from '../../data/aiResponses';

export default function PatientReports() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const patientKey = user?.id || 'pat-1';
  const [detail, setDetail] = useState(null);
  const { reports } = useMockData();
  const list = reports.filter((r) => r.patientId === patientKey);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">My medical reports</h2>
      <div className="space-y-4">
        {list.map((r) => (
          <ReportCard
            key={r.id}
            report={r}
            doctorName={doctors.find((d) => d.id === r.doctorId)?.name}
            onView={() => setDetail(r)}
            onDownload={() => showToast('Report downloaded (demo)', 'success')}
            onDelivery={() => showToast('Physical delivery requested', 'success')}
          />
        ))}
      </div>
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.type} size="lg">
        {detail && (
          <div className="space-y-4 text-sm">
            <p>{detail.summary}</p>
            <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
              <p className="font-medium text-amber-900">Explain this report</p>
              <p className="mt-2 text-amber-800">{reportAiExplanation}</p>
              <p className="mt-2 text-amber-800">Summary: {detail.summary}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
