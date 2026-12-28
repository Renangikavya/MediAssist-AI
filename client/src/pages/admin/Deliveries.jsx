import { useCareData } from '../../context/CareDataContext';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatDate';

export default function AdminDeliveries() {
  const { deliveries: list, careLoading, careError, advanceDeliveryById } = useCareData();
  const { showToast } = useToast();

  const advance = async (row) => {
    const result = await advanceDeliveryById(row.id);
    if (!result.ok) showToast(result.error, 'error');
    else showToast(`Delivery status: ${result.delivery.status.replace(/_/g, ' ')}`, 'success');
  };

  const columns = [
    { key: 'deliveryId', label: 'Delivery ID' },
    { key: 'patient', label: 'Patient', render: (r) => r.patientName },
    { key: 'type', label: 'Type' },
    { key: 'item', label: 'Item' },
    { key: 'address', label: 'Address' },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status="info" label={r.status.replace(/_/g, ' ')} /> },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <Button size="sm" disabled={r.status === 'delivered'} onClick={() => advance(r)}>
          {r.status === 'requested' ? (r.type === 'report' ? 'Verify' : 'Approve') : r.status === 'approved' ? 'Prepare' : ['preparing', 'verified'].includes(r.status) ? 'Dispatch' : ['dispatched', 'out_for_delivery'].includes(r.status) ? 'Mark Delivered' : 'Advance'}
        </Button>
      ),
    },
  ];

  if (careLoading) return <p className="text-sm text-slate-500">Loading deliveries...</p>;
  if (careError) return <p role="alert" className="text-sm text-red-700">{careError}</p>;

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Delivery management</h2>
      <Table columns={columns} data={list} />
    </div>
  );
}
