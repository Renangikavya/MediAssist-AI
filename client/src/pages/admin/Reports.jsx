import { useState } from 'react';
import { useCareData } from '../../context/CareDataContext';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatDate';

export default function AdminReports() {
  const { reports: list, deliveries, careLoading, careError, transitionReportById, uploadReportById, requestReportDeliveryById } = useCareData();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTarget, setUploadTarget] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const { showToast } = useToast();

  const updateStatus = async (id, status, fileName) => {
    const result = await transitionReportById(id, status, fileName);
    if (!result.ok) showToast(result.error, 'error');
    else showToast(`Report marked as ${status.toLowerCase()}`, 'success');
    return result;
  };

  const columns = [
    { key: 'reportId', label: 'Report ID' },
    { key: 'patient', label: 'Patient', render: (r) => r.patientName },
    { key: 'type', label: 'Report Type' },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.status === 'processing' && (
            <Button size="sm" variant="secondary" onClick={() => { setUploadTarget(r); setUploadOpen(true); }}>Upload</Button>
          )}
          {r.status === 'uploaded' && <Button size="sm" onClick={() => updateStatus(r.id, 'verified')}>Verify</Button>}
          {r.status === 'verified' && <Button size="sm" onClick={() => updateStatus(r.id, 'available')}>Mark Available</Button>}
          {r.status === 'available' && (
            <Button size="sm" variant="ghost" disabled={deliveries.some((delivery) => delivery.reportId === r.id)} onClick={async () => {
              const result = await requestReportDeliveryById(r.id);
              if (!result.ok) showToast(result.error, 'error');
              else showToast('Delivery requested', 'success');
            }}>Request Delivery</Button>
          )}
        </div>
      ),
    },
  ];

  if (careLoading) return <p className="text-sm text-slate-500">Loading reports...</p>;
  if (careError) return <p role="alert" className="text-sm text-red-700">{careError}</p>;

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Report management</h2>
      <Table columns={columns} data={list} />
      <Modal open={uploadOpen} onClose={() => { setUploadOpen(false); setSelectedFile(null); }} title="Upload report">
        <p className="mb-3 text-sm text-slate-600">PDF, PNG, or JPEG; maximum file size 10 MB.</p>
        <input type="file" className="text-sm" accept="application/pdf,image/png,image/jpeg,.pdf,.png,.jpg,.jpeg" onChange={(event) => {
          const file = event.target.files?.[0] || null;
          if (file && file.size > 10 * 1024 * 1024) {
            showToast('Maximum report file size is 10 MB', 'error');
            event.target.value = '';
            setSelectedFile(null);
            return;
          }
          setSelectedFile(file);
        }} />
        <Button className="mt-4" disabled={!selectedFile || !uploadTarget} onClick={async () => {
          const result = await uploadReportById(uploadTarget.id, selectedFile);
          if (!result.ok) {
            showToast(result.error, 'error');
            return;
          }
          showToast('Report file uploaded', 'success');
          setUploadOpen(false);
          setUploadTarget(null);
          setSelectedFile(null);
        }}>Upload file</Button>
      </Modal>
    </div>
  );
}
