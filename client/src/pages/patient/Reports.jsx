import { useState } from 'react';
import { useCareData } from '../../context/CareDataContext';
import { useToast } from '../../context/ToastContext';
import ReportCard from '../../components/ReportCard';
import Modal from '../../components/ui/Modal';
import { reportAiExplanation } from '../../data/aiResponses';
import { downloadTextFile } from '../../utils/downloadText';
import { downloadReportFile } from '../../services/careService';

export default function PatientReports() {
  const { showToast } = useToast();
  const [detail, setDetail] = useState(null);
  const { reports: list, deliveries, careLoading, careError, requestReportDeliveryById } = useCareData();

  const requestDelivery = async (report) => {
    const result = await requestReportDeliveryById(report.id);
    if (!result.ok) showToast(result.error, 'error');
    else showToast('Physical delivery requested', 'success');
  };

  if (careLoading) return <p className="text-sm text-slate-500">Loading reports...</p>;
  if (careError) return <p role="alert" className="text-sm text-red-700">{careError}</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">My medical reports</h2>
      <div className="space-y-4">
        {list.map((r) => (
          <ReportCard
            key={r.id}
            report={r}
            doctorName={r.doctorName}
            deliveryRequested={deliveries.some((delivery) => delivery.reportId === r.id)}
            onView={() => setDetail(r)}
            onDownload={async () => {
              try {
                if (r.hasFile && r.status === 'available') await downloadReportFile(r.id, r.fileName || `${r.reportId}`);
                else downloadTextFile(`${r.reportId}.txt`, `${r.type}\n${r.summary}\n`);
              } catch {
                showToast('Unable to download this report', 'error');
              }
            }}
            onDelivery={() => requestDelivery(r)}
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
