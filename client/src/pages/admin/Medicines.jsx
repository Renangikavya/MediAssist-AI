import { useCareData } from '../../context/CareDataContext';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function AdminMedicines() {
  const { medicineStock, refills, careLoading, careError, transitionRefillById } = useCareData();
  const { showToast } = useToast();

  const columns = [
    { key: 'name', label: 'Medicine' },
    { key: 'stock', label: 'Stock', render: (r) => `Stock: ${r.stock}` },
    {
      key: 'status',
      label: 'Status',
      render: (r) => {
        const map = { available: 'success', low_stock: 'warning', out_of_stock: 'danger' };
        const label = r.status === 'low_stock' ? 'Low Stock' : r.status === 'out_of_stock' ? 'Out of Stock' : 'Available';
        return <StatusBadge status={map[r.status]} label={label} />;
      },
    },
  ];

  const refillColumns = [
    { key: 'patientName', label: 'Patient', render: (row) => `${row.patientName} · ${row.patientNumber}` },
    { key: 'medicine', label: 'Medicine', render: (row) => `${row.medicine.name} · ${row.medicine.dosage}` },
    { key: 'prescriptionNumber', label: 'Prescription', render: (row) => row.prescriptionNumber },
    { key: 'requestedAt', label: 'Requested', render: (row) => new Date(row.requestedAt).toLocaleDateString() },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status === 'requested' ? 'warning' : row.status === 'approved' ? 'success' : 'neutral'} label={row.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => row.status === 'requested' ? (
        <div className="flex gap-2">
          <Button size="sm" onClick={() => updateRefill(row.id, 'APPROVED')}>Approve</Button>
          <Button size="sm" variant="danger" onClick={() => updateRefill(row.id, 'REJECTED')}>Reject</Button>
        </div>
      ) : row.deliveryId ? <span className="text-xs text-slate-500">Delivery {row.deliveryId}</span> : null,
    },
  ];

  const updateRefill = async (id, status) => {
    const result = await transitionRefillById(id, status);
    if (!result.ok) showToast(result.error, 'error');
    else showToast(status === 'APPROVED' ? 'Refill approved; delivery created' : 'Refill rejected', 'success');
  };

  if (careLoading) return <p className="text-sm text-slate-500">Loading medicine inventory...</p>;
  if (careError) return <p role="alert" className="text-sm text-red-700">{careError}</p>;

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Medicine management</h2>
      <Table columns={columns} data={medicineStock} />
      <h3 className="mb-4 mt-10 text-lg font-semibold">Refill requests</h3>
      <Table columns={refillColumns} data={refills} emptyMessage="No refill requests." />
    </div>
  );
}
