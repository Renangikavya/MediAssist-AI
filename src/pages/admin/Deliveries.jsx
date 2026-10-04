import { useMockData } from '../../context/MockDataContext';
import { patients } from '../../data/patients';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatDate';

export default function AdminDeliveries() {
  const { deliveries: list, updateDelivery } = useMockData();
  const { showToast } = useToast();

  const advance = (row) => {
    const next = row.type === 'medicine'
      ? { requested: 'approved', approved: 'preparing', preparing: 'out_for_delivery', out_for_delivery: 'delivered' }[row.status]
      : { requested: 'verified', verified: 'dispatched', dispatched: 'out_for_delivery', out_for_delivery: 'delivered' }[row.status];
    if (!next) return;
    updateDelivery(row.id, { status: next, steps: [...row.steps, next] });
    showToast(`Delivery status: ${next.replace(/_/g, ' ')}`, 'success');
  };

  const columns = [
    { key: 'deliveryId', label: 'Delivery ID' },
    { key: 'patient', label: 'Patient', render: (r) => patients.find((p) => p.id === r.patientId)?.name },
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
          {r.status === 'requested' ? 'Approve' : r.status === 'approved' ? 'Prepare' : r.status === 'preparing' ? 'Dispatch' : r.status === 'out_for_delivery' ? 'Mark Delivered' : 'Advance'}
        </Button>
      ),
    },
  ];

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Delivery management</h2>
      <Table columns={columns} data={list} />
    </div>
  );
}
