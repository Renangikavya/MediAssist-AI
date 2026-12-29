import { useEffect, useState } from 'react';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatDate';
import { fetchAdminPatient, fetchAdminPatients, updateAdminPatientStatus } from '../../services/adminService';

export default function AdminPatients() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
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

  const viewPatient = async (patient) => {
    try {
      setSelectedPatient(await fetchAdminPatient(patient.id));
    } catch (requestError) {
      showToast(requestError.response?.data?.error?.message || 'Unable to load patient details', 'error');
    }
  };

  const emergencyContactLabel = (contact) => {
    if (!contact) return 'Not provided';
    if (typeof contact === 'string') return contact;
    return [contact.name, contact.relation, contact.phone].filter(Boolean).join(' · ') || 'Not provided';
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
          <Button size="sm" variant="ghost" onClick={() => viewPatient(r)}>View</Button>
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
      <Modal open={!!selectedPatient} onClose={() => setSelectedPatient(null)} title={selectedPatient?.name || 'Patient details'} size="lg">
        {selectedPatient && (
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-slate-500">Patient ID</dt><dd className="font-medium">{selectedPatient.patientId}</dd></div>
            <div><dt className="text-slate-500">Status</dt><dd className="font-medium capitalize">{selectedPatient.status}</dd></div>
            <div><dt className="text-slate-500">Email</dt><dd className="font-medium">{selectedPatient.email}</dd></div>
            <div><dt className="text-slate-500">Phone</dt><dd className="font-medium">{selectedPatient.phone}</dd></div>
            <div><dt className="text-slate-500">Date of birth</dt><dd className="font-medium">{formatDate(selectedPatient.dateOfBirth)}</dd></div>
            <div><dt className="text-slate-500">Gender</dt><dd className="font-medium capitalize">{selectedPatient.gender}</dd></div>
            <div><dt className="text-slate-500">Registered</dt><dd className="font-medium">{formatDate(selectedPatient.registeredAt)}</dd></div>
            <div><dt className="text-slate-500">Emergency contact</dt><dd className="font-medium">{emergencyContactLabel(selectedPatient.emergencyContact)}</dd></div>
            <div className="sm:col-span-2"><dt className="text-slate-500">Address</dt><dd className="font-medium">{selectedPatient.address || 'Not provided'}</dd></div>
          </dl>
        )}
      </Modal>
    </div>
  );
}
