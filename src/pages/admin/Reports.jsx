import { useState } from 'react';
import { useMockData } from '../../context/MockDataContext';
import { patients } from '../../data/patients';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatDate';

export default function AdminReports() {
  const { reports: list, updateReport } = useMockData();
  const [uploadOpen, setUploadOpen] = useState(false);
  const { showToast } = useToast();

  const updateStatus = (id, status) => {
    updateReport(id, { status });
    showToast(`Report marked as ${status}`, 'success');
  };

  const columns = [
    { key: 'reportId', label: 'Report ID' },
    { key: 'patient', label: 'Patient', render: (r) => patients.find((p) => p.id === r.patientId)?.name },
    { key: 'type', label: 'Report Type' },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="secondary" onClick={() => setUploadOpen(true)}>Upload</Button>
          <Button size="sm" onClick={() => updateStatus(r.id, 'verified')}>Verify</Button>
          <Button size="sm" onClick={() => updateStatus(r.id, 'available')}>Mark Available</Button>
          <Button size="sm" variant="ghost" onClick={() => showToast('Delivery requested', 'info')}>Request Delivery</Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Report management</h2>
      <Table columns={columns} data={list} />
      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload report">
        <input type="file" className="text-sm" onChange={() => showToast('File selected (mock upload)', 'success')} />
        <Button className="mt-4" onClick={() => { setUploadOpen(false); showToast('Report uploaded', 'success'); }}>Upload</Button>
      </Modal>
    </div>
  );
}
