import { useEffect, useState } from 'react';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatDate';
import { fetchAdminPatients, updateAdminPatientStatus } from '../../services/adminService';

export default function AdminPatients() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    fetchAdminPatients()
      .then(setList)
      .catch((requestError) => setError(requestError.response?.data?.error?.message || 'Unable to load patients'))
      .finally(() => setLoading(false));
  }, []);

  const toggleStatus = async (patient) => {
    const status = patient.status === 'active' ? 'inactive' : 'active';
    try {
      const updated = await updateAdminPatientStatus(patient.id, status);
      setList((previous) => previous.map((item) => (item.id === patient.id ? updated : item)));
      showToast('Patient status updated', 'success');
    } catch (requestError) {
      showToast(requestError.response?.data?.error?.message || 'Unable to update patient status', 'error');
    }
  };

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
          <Button size="sm" variant="ghost" onClick={() => showToast(`${r.name} · ${r.email}`, 'info')}>View</Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => toggleStatus(r)}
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
      {loading ? <p className="text-sm text-slate-500">Loading patients...</p> : error ? <p role="alert" className="text-sm text-red-700">{error}</p> : <Table columns={columns} data={list} />}
    </div>
  );
}
