import { useState } from 'react';
import { patients as initial } from '../../data/patients';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatDate';

export default function AdminPatients() {
  const [list, setList] = useState(initial);
  const { showToast } = useToast();

  const columns = [
    { key: 'patientId', label: 'Patient ID' },
    { key: 'name', label: 'Name' },
    { key: 'phone', label: 'Phone' },
    { key: 'registeredAt', label: 'Registration Date', render: (r) => formatDate(r.registeredAt) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status === 'active' ? 'success' : 'neutral'} label={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => showToast(`View ${r.name} (demo)`, 'info')}>View</Button>
          <Button size="sm" variant="secondary" onClick={() => showToast('Edit (demo)', 'info')}>Edit</Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              setList((prev) => prev.map((p) => (p.id === r.id ? { ...p, status: p.status === 'active' ? 'inactive' : 'active' } : p)));
              showToast('Patient status updated', 'success');
            }}
          >
            {r.status === 'active' ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Patient management</h2>
      <Table columns={columns} data={list} />
    </div>
  );
}
